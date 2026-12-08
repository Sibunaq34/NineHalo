using System.Diagnostics;
using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using APINineHalo.Services;
using Dapper;
using Microsoft.AspNetCore.DataProtection;
using MySql.Data.MySqlClient;

var root = Path.GetFullPath(args.Single());
var connectionString = Environment.GetEnvironmentVariable("NINEHALO_TEST_CONNECTION")
    ?? throw new InvalidOperationException("Set NINEHALO_TEST_CONNECTION to a disposable local MySQL or MariaDB instance.");
var connection = new MySqlConnectionStringBuilder(connectionString) { Database = "", ConnectionTimeout = 5 };
var database = "ninehalo_login_verify_" + Guid.NewGuid().ToString("N");
var work = Directory.CreateDirectory(Path.Combine(root, "dist", database));
var keys = work.CreateSubdirectory("keys");
var jwtSecret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
var processes = new List<Process>();
var checks = 0;
const int apiPort = 18645, gatewayPort = 18646;
const string password = "PruebaTOTP5";

using var admin = new MySqlConnection(connection.ConnectionString);
await admin.OpenAsync();
await admin.ExecuteAsync($"CREATE DATABASE `{database}`");
try
{
    connection.Database = database;
    using var db = new MySqlConnection(connection.ConnectionString);
    await db.OpenAsync();
    await db.ExecuteAsync(await File.ReadAllTextAsync(Path.Combine(root, "login-verification", "Fixture.sql")));
    var migrations = Path.Combine(root, "APIUsuarios", "Migrations");
    await db.ExecuteAsync(await File.ReadAllTextAsync(Path.Combine(migrations, "20261027_usuario_totp.sql")));
    var registrationSql = await File.ReadAllTextAsync(Path.Combine(migrations, "20261201_registro_sin_correo.sql"));
    foreach (var batch in registrationSql.Replace("DELIMITER $$", "").Replace("DELIMITER ;", "").Split("$$"))
        if (!string.IsNullOrWhiteSpace(batch)) await db.ExecuteAsync(batch);

    var hash = BCrypt.Net.BCrypt.HashPassword(password, workFactor: 4);
    await db.ExecuteAsync("""
        INSERT INTO usuario(id_usuario,correo,password_hash,estado,correo_verificado) VALUES
        (1,'existente@test.invalid',@hash,'ACTIVO',0),
        (2,'bloqueado@test.invalid',@hash,'BLOQUEADO',0);
        INSERT INTO usuario_rol VALUES (1,1),(2,1);
        """, new { hash });

    var apiEnvironment = new Dictionary<string, string>
    {
        ["ConnectionStrings__DefaultConnection"] = connection.ConnectionString,
        ["Jwt__SecretKey"] = jwtSecret,
        ["Jwt__Issuer"] = "ninehalo-test",
        ["Jwt__Audience"] = "ninehalo-test",
        ["Jwt__ExpirationMinutes"] = "15",
        ["DataProtection__KeysPath"] = keys.FullName
    };
    var api = await StartAsync("APIUsuarios", apiPort, apiEnvironment);
    await StartAsync("Gateway", gatewayPort, new()
    {
        ["ReverseProxy__Clusters__usuario-cluster__Destinations__usuario__Address"] = $"http://127.0.0.1:{apiPort}/"
    });
    using var http = new HttpClient(new HttpClientHandler { UseProxy = false }) { BaseAddress = new Uri($"http://127.0.0.1:{gatewayPort}"), Timeout = TimeSpan.FromSeconds(10) };

    object Registration(string email, string id, string candidatePassword) => new
    {
        id, nombre = "Cuenta", apellidos = "Prueba", telefono = "88888888", correo = email,
        password = candidatePassword, id_pais = 1, id_provincia = 1, id_canton = 1, id_distrito = 1
    };

    var created = await RequestAsync("POST", "/api/registro", 201, Registration("nueva@test.invalid", "111111111", password));
    int newUser = created.GetProperty("id_usuario").GetInt32();
    Check(!created.GetProperty("correo_verificado").GetBoolean() && !created.TryGetProperty("codigo_enviado", out _),
        "registration returns no email challenge");
    Check(await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM usuario WHERE id_usuario=@newUser AND estado='ACTIVO' AND correo_verificado=0", new { newUser }) == 1,
        "registration persists active status and an unverified email");
    await RequestAsync("POST", "/api/registro", 409, Registration("NUEVA@test.invalid", "222222222", password));
    await RequestAsync("POST", "/api/registro", 400, Registration("correo-invalido", "333333333", password));
    await RequestAsync("POST", "/api/registro", 400, Registration("otra@test.invalid", "333333333", "nocumple"));
    await RequestAsync("POST", "/api/registro/verificar-codigo", 404, new { });
    await RequestAsync("POST", "/api/login/enviar-codigo", 404, new { });
    await RequestAsync("POST", "/api/login/verificar-codigo", 404, new { });
    await RequestAsync("POST", "/api/login", 401, new { correo = "bloqueado@test.invalid", password });

    var pending = await PrepareAsync("nueva@test.invalid", false);
    await RequestAsync("GET", "/api/perfil/autenticador", 401, bearer: pending);
    var setup = await EnrollAsync(pending);
    string attempt = InvalidCode(setup.Secret);
    await ConfirmAsync(pending, setup.Id, attempt, 400);
    string firstCode = Code(setup.Secret, -1);
    AssertJwt(await ConfirmAsync(pending, setup.Id, firstCode, 200), newUser);
    await ConfirmAsync(pending, setup.Id, firstCode, 409);

    var existing = await PrepareAsync("existente@test.invalid", false);
    var otherSetup = await EnrollAsync(existing);
    string previous = Code(otherSetup.Secret, -1);
    AssertJwt(await ConfirmAsync(existing, otherSetup.Id, previous, 200), 1);

    Stop(api);
    Check(keys.GetFiles("key-*.xml").Length > 0, "Data Protection key ring persisted to disk");
    api = await StartAsync("APIUsuarios", apiPort, apiEnvironment);

    var linked = await PrepareAsync("existente@test.invalid", true);
    await RequestAsync("POST", "/api/login/autenticador/vincular", 401, new { pre_auth_token = linked });
    string acceptedCode = Code(otherSetup.Secret);
    AssertJwt(await VerifyAsync(linked, acceptedCode, 200), 1);
    await VerifyAsync(linked, acceptedCode, 400);

    var protector = DataProtectionProvider.Create(keys, options => options.SetApplicationName("NineHalo.APIUsuarios"))
        .CreateProtector("NineHalo.Login.PreAuthentication.v2").ToTimeLimitedDataProtector();
    string expired = protector.Protect(JsonSerializer.Serialize(new LoginChallenge(1, hash, otherSetup.Id)), TimeSpan.FromSeconds(-1));
    await VerifyAsync(expired, Code(otherSetup.Secret, 1), 401);

    await db.ExecuteAsync("UPDATE usuario SET estado='BLOQUEADO' WHERE id_usuario=1");
    await VerifyAsync(linked, Code(otherSetup.Secret, 1), 403);
    Stop(api);
    await StartAsync("APIUsuarios", apiPort, apiEnvironment);

    string newChallenge = await PrepareAsync("nueva@test.invalid", true);
    string badCode = InvalidCode(setup.Secret);
    for (int i = 0; i < 5; i++) await VerifyAsync(newChallenge, badCode, 400);
    await VerifyAsync(newChallenge, Code(setup.Secret), 429);
    Check(await db.ExecuteScalarAsync<bool>("SELECT bloqueado_hasta > UTC_TIMESTAMP() FROM usuario_totp WHERE id_usuario=@newUser", new { newUser }),
        "five failed codes trigger a persisted account lockout");
    Console.WriteLine($"PASS: {checks} registration, gateway, TOTP, JWT and key persistence checks.");

    async Task<JsonElement> RequestAsync(string method, string path, int expected, object? body = null, string? bearer = null)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), path);
        if (body is not null) request.Content = JsonContent.Create(body);
        if (bearer is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        using var response = await http.SendAsync(request);
        Check((int)response.StatusCode == expected, $"{method} {path} expected {expected}, got {(int)response.StatusCode}");
        var text = await response.Content.ReadAsStringAsync();
        if (text.Length == 0) return default;
        using var doc = JsonDocument.Parse(text);
        var data = doc.RootElement.TryGetProperty("data", out var value) ? value : default;
        if (expected >= 400)
            Check(data.ValueKind != JsonValueKind.Object || !data.TryGetProperty("access_token", out _), "rejection does not issue JWT");
        return data.ValueKind == JsonValueKind.Undefined ? default : data.Clone();
    }

    async Task<string> PrepareAsync(string correo, bool enabled)
    {
        var data = await RequestAsync("POST", "/api/login", 200, new { correo, password });
        Check(data.GetProperty("authenticator_enabled").GetBoolean() == enabled &&
            data.GetProperty("expires_in").GetInt32() == 300 && !data.TryGetProperty("access_token", out _),
            "password grants a five-minute challenge with enrollment status");
        return data.GetProperty("pre_auth_token").GetString()!;
    }

    async Task<(string Id, byte[] Secret)> EnrollAsync(string token)
    {
        var data = await RequestAsync("POST", "/api/login/autenticador/vincular", 200, new { pre_auth_token = token });
        byte[] png = Convert.FromBase64String(data.GetProperty("qr_png").GetString()!);
        Check(png.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71 }) && !data.TryGetProperty("access_token", out _),
            "QR setup returns a PNG and no JWT");
        return (data.GetProperty("id_vinculacion").GetString()!, Decode(data.GetProperty("secreto").GetString()!));
    }

    Task<JsonElement> ConfirmAsync(string token, string id, string codigo, int expected) =>
        RequestAsync("POST", "/api/login/autenticador/confirmar", expected, new { pre_auth_token = token, id_vinculacion = id, codigo });

    Task<JsonElement> VerifyAsync(string token, string codigo, int expected) =>
        RequestAsync("POST", "/api/login/autenticador/verificar", expected, new { pre_auth_token = token, codigo });

    void AssertJwt(JsonElement session, int user)
    {
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(session.GetProperty("access_token").GetString());
        Check(jwt.Subject == user.ToString() && jwt.Claims.Any(c => c.Value == "USUARIO"), "JWT retains actor and database role");
    }
}
finally
{
    foreach (var process in processes) Stop(process);
    await admin.ExecuteAsync($"DROP DATABASE `{database}`");
}

void Check(bool condition, string description)
{
    if (!condition) throw new InvalidOperationException(description);
    checks++;
}

async Task<Process> StartAsync(string app, int port, Dictionary<string, string> environment)
{
    var start = new ProcessStartInfo("dotnet")
    {
        WorkingDirectory = Path.Combine(root, app), UseShellExecute = false, CreateNoWindow = true,
        RedirectStandardOutput = true, RedirectStandardError = true
    };
    start.ArgumentList.Add(Path.Combine(root, app, "bin", "Debug", "net10.0", app + ".dll"));
    start.Environment["ASPNETCORE_URLS"] = $"http://127.0.0.1:{port}";
    start.Environment["ASPNETCORE_ENVIRONMENT"] = "Production";
    foreach (var (key, value) in environment) start.Environment[key] = value;
    var process = Process.Start(start)!;
    processes.Add(process);
    var errors = process.StandardError.ReadToEndAsync();
    var output = process.StandardOutput.ReadToEndAsync();
    using var probe = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromSeconds(2) };
    for (int i = 0; i < 100 && !process.HasExited; i++)
    {
        try
        {
            using var response = await probe.GetAsync($"http://127.0.0.1:{port}/health-probe");
            return process;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException) { await Task.Delay(100); }
    }
    throw new InvalidOperationException($"Could not start {app}. " + (process.HasExited ? await errors + await output : ""));
}

void Stop(Process process)
{
    if (!process.HasExited) { process.Kill(entireProcessTree: true); process.WaitForExit(); }
}

static string Code(byte[] secret, int offset = 0) =>
    TotpAlgorithm.GenerateCode(secret, DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 30 + offset);

static string InvalidCode(byte[] secret)
{
    var codes = Enumerable.Range(-2, 5).Select(step => Code(secret, step)).ToHashSet();
    return Enumerable.Range(0, 10).Select(i => i.ToString("D6")).First(code => !codes.Contains(code));
}

static byte[] Decode(string base32)
{
    const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    int bits = 0, buffer = 0;
    var bytes = new List<byte>();
    foreach (char c in base32)
    {
        buffer = (buffer << 5) | alphabet.IndexOf(c);
        bits += 5;
        if (bits >= 8) { bits -= 8; bytes.Add((byte)(buffer >> bits)); }
    }
    return bytes.ToArray();
}
