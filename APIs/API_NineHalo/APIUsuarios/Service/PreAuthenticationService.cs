using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace APINineHalo.Services;

public sealed record LoginChallenge(int UserId, string PasswordHash, string? EnrollmentId);

/// <summary>Protege la autorización temporal que permite solicitar el segundo factor.</summary>
public class PreAuthenticationService
{
    public const int ExpirationSeconds = 300;
    private readonly ITimeLimitedDataProtector _protector;

    public PreAuthenticationService(IDataProtectionProvider provider)
    {
        _protector = provider.CreateProtector("NineHalo.Login.PreAuthentication.v2")
            .ToTimeLimitedDataProtector();
    }

    public string CreateToken(int idUsuario, string passwordHash, string? enrollmentId) => _protector.Protect(
        JsonSerializer.Serialize(new LoginChallenge(idUsuario, passwordHash, enrollmentId)), TimeSpan.FromSeconds(ExpirationSeconds));

    public LoginChallenge? Unprotect(string token) =>
        JsonSerializer.Deserialize<LoginChallenge>(_protector.Unprotect(token));
}
