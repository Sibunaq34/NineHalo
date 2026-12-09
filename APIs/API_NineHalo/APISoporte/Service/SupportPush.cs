using System.Data;
using System.Formats.Asn1;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using APINineHalo.Repository;
using Dapper;
using Microsoft.IdentityModel.Tokens;

namespace APINineHalo.Services;

public sealed class SupportPush : IDisposable
{
    private readonly ECDsa? signer;
    private readonly string? subject;
    public string? PublicKey { get; }

    public SupportPush(IConfiguration configuration, ILogger<SupportPush> logger)
    {
        var privateKey = configuration["Push:PrivateKey"];
        subject = configuration["Push:Subject"];
        if (string.IsNullOrWhiteSpace(privateKey) && string.IsNullOrWhiteSpace(subject)) return;
        if (string.IsNullOrWhiteSpace(privateKey) || !Uri.TryCreate(subject, UriKind.Absolute, out var contact) ||
            contact.Scheme is not ("mailto" or "https"))
        {
            logger.LogWarning("Web Push desactivado: revisa Push__PrivateKey y Push__Subject.");
            return;
        }

        byte[] encodedKey;
        try { encodedKey = Convert.FromBase64String(privateKey); }
        catch (FormatException)
        {
            logger.LogWarning("Web Push desactivado: el valor de Push__PrivateKey recibido por APISoporte no es Base64 válido.");
            return;
        }

        ECDsa? key = null;
        try
        {
            var parameters = ReadVapidParameters(encodedKey);
            try
            {
                // IIS can reject the Windows PKCS#8 import without a user profile.
                // Import EC parameters directly into the ephemeral signing key.
                key = ECDsa.Create(parameters);
            }
            finally { CryptographicOperations.ZeroMemory(parameters.D!); }
            var publicKey = Base64UrlEncoder.Encode([4, ..parameters.Q.X!, ..parameters.Q.Y!]);
            signer = key;
            key = null;
            PublicKey = publicKey;
        }
        catch (AsnContentException)
        {
            logger.LogWarning("Web Push desactivado: la clave debe ser PKCS#8 P-256 e incluir el punto público.");
        }
        catch (CryptographicException error)
        {
            logger.LogWarning("Web Push desactivado: el servidor no pudo cargar la clave PKCS#8. Código criptográfico: 0x{ErrorCode:X8}.", error.HResult);
        }
        finally
        {
            key?.Dispose();
            CryptographicOperations.ZeroMemory(encodedKey);
        }
    }

    private static ECParameters ReadVapidParameters(byte[] encodedKey)
    {
        const string EcPublicKey = "1.2.840.10045.2.1";
        const string P256 = "1.2.840.10045.3.1.7";
        var reader = new AsnReader(encodedKey, AsnEncodingRules.DER);
        var info = reader.ReadSequence();
        if (info.ReadInteger() != 0) throw new AsnContentException();
        var algorithm = info.ReadSequence();
        if (algorithm.ReadObjectIdentifier() != EcPublicKey || algorithm.ReadObjectIdentifier() != P256)
            throw new AsnContentException();
        algorithm.ThrowIfNotEmpty();
        if (!info.TryReadPrimitiveOctetString(out var privateKey)) throw new AsnContentException();
        info.ThrowIfNotEmpty();
        reader.ThrowIfNotEmpty();

        var inner = new AsnReader(privateKey, AsnEncodingRules.DER);
        var ec = inner.ReadSequence();
        if (ec.ReadInteger() != 1 || !ec.TryReadPrimitiveOctetString(out var scalar) || scalar.Length != 32)
            throw new AsnContentException();
        var curveTag = new Asn1Tag(TagClass.ContextSpecific, 0, isConstructed: true);
        if (ec.HasData && ec.PeekTag().HasSameClassAndValue(curveTag))
        {
            var curve = ec.ReadSequence(curveTag);
            if (curve.ReadObjectIdentifier() != P256) throw new AsnContentException();
            curve.ThrowIfNotEmpty();
        }
        var point = ec.ReadSequence(new Asn1Tag(TagClass.ContextSpecific, 1, isConstructed: true));
        var bytes = point.ReadBitString(out var unusedBits);
        if (unusedBits != 0 || bytes.Length != 65 || bytes[0] != 4) throw new AsnContentException();
        point.ThrowIfNotEmpty();
        ec.ThrowIfNotEmpty();
        inner.ThrowIfNotEmpty();
        return new ECParameters
        {
            Curve = ECCurve.NamedCurves.nistP256,
            D = scalar.ToArray(),
            Q = new ECPoint { X = bytes[1..33], Y = bytes[33..65] }
        };
    }

    public static bool TryGetEndpoint(string? value, out Uri endpoint)
    {
        endpoint = null!;
        if (value is not { Length: > 0 and <= 2048 } || value.Any(c => c <= ' ' || c > '~') ||
            !Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Scheme != "https" || !uri.IsDefaultPort ||
            uri.UserInfo.Length != 0 || uri.Fragment.Length != 0 || uri.AbsolutePath == "/") return false;

        var host = uri.IdnHost;
        if (host is not ("fcm.googleapis.com" or "updates.push.services.mozilla.com" or "web.push.apple.com") &&
            !host.EndsWith(".push.services.mozilla.com", StringComparison.Ordinal) &&
            !host.EndsWith(".web.push.apple.com", StringComparison.Ordinal) &&
            !host.EndsWith(".notify.windows.com", StringComparison.Ordinal)) return false;
        endpoint = uri;
        return true;
    }

    public HttpRequestMessage CreateRequest(Uri endpoint)
    {
        var header = Base64UrlEncoder.Encode("{\"typ\":\"JWT\",\"alg\":\"ES256\"}");
        var claims = Base64UrlEncoder.Encode(JsonSerializer.SerializeToUtf8Bytes(new
        {
            aud = endpoint.GetLeftPart(UriPartial.Authority),
            exp = DateTimeOffset.UtcNow.AddHours(1).ToUnixTimeSeconds(),
            sub = subject
        }));
        var signed = $"{header}.{claims}";
        var signature = signer!.SignData(Encoding.ASCII.GetBytes(signed), HashAlgorithmName.SHA256,
            DSASignatureFormat.IeeeP1363FixedFieldConcatenation);
        var request = new HttpRequestMessage(HttpMethod.Post, endpoint) { Content = new ByteArrayContent([]) };
        request.Headers.Add("TTL", "3600");
        request.Headers.Add("Topic", "ninehalo-support");
        request.Headers.TryAddWithoutValidation("Authorization", $"vapid t={signed}.{Base64UrlEncoder.Encode(signature)}, k={PublicKey}");
        return request;
    }

    public void Dispose() => signer?.Dispose();
}

public sealed class SupportPushDispatcher(IDbConnectionF factory, SupportPush push, IHttpClientFactory clients,
    ILogger<SupportPushDispatcher> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (push.PublicKey is null) return;
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try { await DispatchAsync(stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogWarning(ex, "No se pudo consultar la cola de notificaciones de soporte."); }
        }
    }

    private async Task DispatchAsync(CancellationToken token)
    {
        using var connection = factory.CreateConnection();
        CommandDefinition Procedure(string name, object? parameters = null) =>
            new(name, parameters, commandType: CommandType.StoredProcedure, cancellationToken: token);
        var pending = await connection.QueryAsync<Delivery>(Procedure("sp_soporte_push_pendientes"));
        using var client = clients.CreateClient("SupportPush");

        foreach (var delivery in pending)
        {
            var claim = await connection.ExecuteScalarAsync<int>(Procedure("sp_soporte_push_reservar", new { p_id = delivery.Id }));
            if (claim == 0) continue;
            var completed = true;
            if (SupportPush.TryGetEndpoint(delivery.Endpoint, out var endpoint))
            {
                try
                {
                    using var request = push.CreateRequest(endpoint);
                    using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
                    completed = response.IsSuccessStatusCode;
                    if (response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
                    {
                        await connection.ExecuteAsync(Procedure("sp_soporte_push_desuscribir",
                            new { p_actor = delivery.Actor, p_endpoint = delivery.Endpoint }));
                        completed = true;
                    }
                    if (!completed) logger.LogWarning("El proveedor push devolvió HTTP {Status} para el envío {Id}.", (int)response.StatusCode, delivery.Id);
                }
                catch (HttpRequestException) { completed = false; }
                catch (OperationCanceledException) when (!token.IsCancellationRequested) { completed = false; }
            }
            if (completed) await connection.ExecuteAsync(Procedure("sp_soporte_push_finalizar", new { p_id = delivery.Id }));
        }
    }

    private sealed class Delivery
    {
        public ulong Id { get; set; }
        public string Endpoint { get; set; } = "";
        public int Actor { get; set; }
    }
}
