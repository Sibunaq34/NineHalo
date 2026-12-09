using System.Data;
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

    public SupportPush(IConfiguration configuration)
    {
        var privateKey = configuration["Push:PrivateKey"];
        subject = configuration["Push:Subject"];
        if (string.IsNullOrWhiteSpace(privateKey) && string.IsNullOrWhiteSpace(subject)) return;
        if (string.IsNullOrWhiteSpace(privateKey) || !Uri.TryCreate(subject, UriKind.Absolute, out var contact) ||
            contact.Scheme is not ("mailto" or "https"))
            throw new InvalidOperationException("Configura Push:PrivateKey y Push:Subject para Web Push.");

        using var key = ECDsa.Create();
        key.ImportPkcs8PrivateKey(Convert.FromBase64String(privateKey), out _);
        var point = key.ExportParameters(false);
        if (point.Curve.Oid.Value != ECCurve.NamedCurves.nistP256.Oid.Value)
            throw new InvalidOperationException("La clave de Web Push debe usar P-256.");
        PublicKey = Base64UrlEncoder.Encode([4, ..point.Q.X!, ..point.Q.Y!]);
        signer = ECDsa.Create(key.ExportParameters(true));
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
