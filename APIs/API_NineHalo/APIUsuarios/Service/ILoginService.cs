
using APINineHalo.Entities;

namespace APINineHalo.Services
{
    public interface ILoginService
    {
        Task<(bool Success, string Message,
            LoginPreparationDto? Data)>
            LoginAsync(string correo, string password);

        Task<(bool Success, string Message, string? AccessToken)>
            VerifyAuthenticatorAsync(VerifyAuthenticatorRequest request);
        Task<(bool Success, string Message, string? AccessToken)>
            ConfirmAuthenticatorAsync(ConfirmAuthenticatorLoginRequest request);
    }
}

