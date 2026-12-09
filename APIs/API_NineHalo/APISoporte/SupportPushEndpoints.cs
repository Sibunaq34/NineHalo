using System.Data;
using System.Security.Claims;
using APINineHalo.Repository;
using APINineHalo.Services;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace APINineHalo.Endpoints;

public static class SupportPushEndpoints
{
    public static void MapSupportPushEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/tickets/push").RequireAuthorization();
        group.MapGet("/config", (SupportPush push) => ApiSecurity.Ok(new { public_key = push.PublicKey }));
        group.MapPut("/suscripcion", async (Subscription request, ClaimsPrincipal user, IDbConnectionF factory, SupportPush push) =>
        {
            if (!SupportPush.TryGetEndpoint(request.Endpoint, out _)) return ApiSecurity.Error("La suscripción push no es válida.");
            if (push.PublicKey is null) return ApiSecurity.Error("Las notificaciones aún no están configuradas.", 503);
            using var db = factory.CreateConnection();
            await db.ExecuteAsync("sp_soporte_push_suscribir", new { p_actor = user.Actor(), p_endpoint = request.Endpoint },
                commandType: CommandType.StoredProcedure);
            return ApiSecurity.Ok(null);
        });
        group.MapDelete("/suscripcion", async ([FromBody] Subscription request, ClaimsPrincipal user, IDbConnectionF factory) =>
        {
            if (!SupportPush.TryGetEndpoint(request.Endpoint, out _)) return ApiSecurity.Error("La suscripción push no es válida.");
            using var db = factory.CreateConnection();
            await db.ExecuteAsync("sp_soporte_push_desuscribir", new { p_actor = user.Actor(), p_endpoint = request.Endpoint },
                commandType: CommandType.StoredProcedure);
            return ApiSecurity.Ok(null);
        });
    }

    public sealed record Subscription(string Endpoint);
}
