
using APINineHalo.Entities;
using APINineHalo.Services;
using System.Security.Claims;

namespace APINineHalo.Endpoints
{
    public static class UsuarioEndpoints
    {
        public static void MapUsuarioEndpoints(
            this WebApplication app)
        {
            // =====================================
            // REGISTRAR CUENTA
            // =====================================

            app.MapPost("/api/registro", async (
                IUsuarioService usuarioService,
                RegisterRequest request) =>
            {
                var (success, message, idUsuario) =
                    await usuarioService.RegisterAsync(request);

                if (!success)
                {
                    if (message.Contains(
                        "ya registrados",
                        StringComparison.OrdinalIgnoreCase))
                    {
                        return Results.Conflict(new
                        {
                            success = false,
                            message,
                            data = (object?)null
                        });
                    }

                    return Results.BadRequest(new
                    {
                        success = false,
                        message,
                        data = (object?)null
                    });
                }

                if (!idUsuario.HasValue)
                {
                    return Results.Problem(
                        "No se recibió el identificador del usuario.");
                }

                return Results.Json(new
                {
                    success = true,
                    message = "Cuenta creada. Inicia sesión para configurar Google Authenticator.",
                    data = new
                    {
                        id_usuario = idUsuario.Value,
                        correo_verificado = false
                    }
                }, statusCode: StatusCodes.Status201Created);
            })
            .WithName("RegisterUser");

            // =====================================
            // INICIAR SESION
            // =====================================

            app.MapPost("/api/login", async (
                ILoginService service,
                LoginRequest request, HttpResponse response) =>
            {
                response.Headers.CacheControl = "no-store";
                if (request == null)
                {
                    return Results.BadRequest(new
                    {
                        success = false,
                        message = "Datos inválidos.",
                        data = (object?)null
                    });
                }

                var (success, message, data) =
                    await service.LoginAsync(
                        request.Correo,
                        request.Password
                    );

                if (!success)
                {
                    return Results.Json(new
                    {
                        success = false,
                        message,
                        data = (object?)null
                    }, statusCode:
                        StatusCodes.Status401Unauthorized);
                }

                return Results.Ok(new
                {
                    success = true,
                    message,
                    data
                });
            })
            .WithName("Login");

            // =====================================
            // CAMBIAR CONTRASEÑA
            // =====================================

            app.MapPut("/api/perfil/{id:int}/password",
                async (
                    IUsuarioService service,
                    ClaimsPrincipal user,
                    int id,
                    ChangePasswordRequest request) =>
                {
                    string? userIdClaim =
                        user.FindFirst(
                            ClaimTypes.NameIdentifier
                        )?.Value;

                    if (!int.TryParse(
                        userIdClaim,
                        out int authenticatedUserId))
                    {
                        return Results.Unauthorized();
                    }

                    if (id != authenticatedUserId)
                    {
                        return Results.Forbid();
                    }

                    var (success, message) =
                        await service.ChangePasswordAsync(
                            authenticatedUserId,
                            request
                        );

                    if (!success)
                    {
                        return Results.BadRequest(new
                        {
                            success = false,
                            message,
                            data = (object?)null
                        });
                    }

                    return Results.Ok(new
                    {
                        success = true,
                        message,
                        data = (object?)null
                    });
                })
                .RequireAuthorization()
                .WithName("ChangePassword");
        }
    }
}
