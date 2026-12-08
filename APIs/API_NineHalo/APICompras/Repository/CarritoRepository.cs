using APINineHalo.Entities;
using Dapper;
using System.Data;
using System.Text.Json;
namespace APINineHalo.Repository;

public class CarritoRepository(IDbConnectionF dbFactory, ILogger<CarritoRepository> logger)
{
    public async Task<List<CartPurchaseDto>> RegisterAsync(int actor, Guid key, List<CartPurchaseItem> items)
    {
        using var connection = dbFactory.CreateConnection();
        connection.Open();
        // Every retry of one user's operation shares a database-level lock.
        // Unit references survive process restarts without a schema migration.
        string lockName = $"nhcart:{actor}:{key:N}", prefix = $"cart:{actor}:{key:N}:";
        var acquired = await connection.ExecuteScalarAsync<int>("sp_nh_compras_tomar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure);
        if (acquired != 1) throw new CartPurchaseException("El pedido se está procesando. Vuelve a consultar este mismo pedido.", 409, false);
        try
        {
            using var transaction = connection.BeginTransaction();
            var user = await connection.ExecuteScalarAsync<int>("sp_nh_compras_usuario_activo", new { actor }, transaction, commandType: CommandType.StoredProcedure);
            if (user != 1) throw new CartPurchaseException("Tu cuenta debe estar activa para registrar un pedido.", 403);
            var existing = (await connection.QueryAsync<CartPurchaseDto>("sp_nh_compras_filas_pedido", new { actor, reference = prefix + "%" }, transaction, commandType: CommandType.StoredProcedure)).ToList();
            if (existing.Count > 0)
            {
                await PedidoLock.LegacyAsync(connection, actor, key, transaction);
                if ((await PedidoLock.ReadAsync(connection, actor, key, transaction))?.Estado == "CANCELADO") throw new CartPurchaseException("El pedido fue cancelado. Regresa al carrito para crear uno nuevo.", 409, false);
                var frozen = await PedidoResumenRepository.ReadAsync(connection, transaction, actor, key);
                if (frozen is not null)
                {
                    if (!PedidoResumenRepository.Matches(frozen, items)) throw new CartPurchaseException("Esta operación ya corresponde a otro pedido. Conserva su clave al reintentar.", 409, false);
                    transaction.Commit(); return existing;
                }
                var matches = existing.Count == items.Sum(item => item.Cantidad)
                    && items.All(item => existing.Count(row => row.Id_Licencia == item.Id_Licencia &&
                        row.Precio_Pagado == item.Precio_Unitario!.Value) == item.Cantidad);
                if (!matches) throw new CartPurchaseException("Esta operación ya corresponde a otro pedido. Consulta su estado antes de continuar.", 409, false);
                await PedidoResumenRepository.SaveAsync(connection, transaction, actor, key, items, existing);
                transaction.Commit();
                return existing;
            }
            var ids = items.Select(item => item.Id_Licencia).Order().ToArray();
            var licenses = (await connection.QueryAsync<LicenseSnapshot>("sp_nh_compras_licencias_activas",
                new { ids = JsonSerializer.Serialize(ids) }, transaction, commandType: CommandType.StoredProcedure)).ToDictionary(row => row.Id_Licencia);
            if (licenses.Count != items.Count) throw new CartPurchaseException("Una licencia ya no está disponible. Revisa tu carrito.", 409);
            if (items.Any(item => licenses[item.Id_Licencia].Precio != item.Precio_Unitario)) throw new CartPurchaseException("El precio de una licencia cambió. Revisa los precios actuales en tu carrito.", 409);
            var result = new List<CartPurchaseDto>();
            int index = 0;
            foreach (var item in items.OrderBy(item => item.Id_Licencia))
            {
                var license = licenses[item.Id_Licencia];
                var price = license.Precio;
                for (int unit = 0; unit < item.Cantidad; unit++)
                {
                    var id = await connection.ExecuteScalarAsync<ulong>("sp_nh_compras_insertar_compra", new { actor, id = item.Id_Licencia, price, months = license.Duracion_Meses, games = license.Max_Juegos, reference = prefix + index++ }, transaction, commandType: CommandType.StoredProcedure);
                    await connection.ExecuteAsync("sp_registrar_bitacora", new { p_actor = actor, p_accion = "COMPRA_CREADA", p_entidad = "compra" }, transaction, commandType: CommandType.StoredProcedure);
                    result.Add(new() { Id_Compra = id, Id_Licencia = item.Id_Licencia, Precio_Pagado = price, Estado = "PENDIENTE" });
                }
            }
            await PedidoResumenRepository.SaveAsync(connection, transaction, actor, key, items, result);
            await connection.ExecuteAsync("sp_nh_compras_control_nuevo", new { actor, operation = key.ToString() }, transaction, commandType: CommandType.StoredProcedure);
            transaction.Commit();
            return result;
        }
        finally
        {
            try { await connection.ExecuteScalarAsync<int>("sp_nh_compras_liberar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure); }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "No se pudo liberar el bloqueo del pedido; se descarta la conexión.");
                // A named lock must never survive in a pooled connection.
                if (connection is MySql.Data.MySqlClient.MySqlConnection mysql) MySql.Data.MySqlClient.MySqlConnection.ClearPool(mysql);
            }
        }
    }

    public async Task<List<CartPurchaseDto>> ConfirmAsync(int actor, Guid key, decimal amount, string bankTransaction, string provider = "bank", string? method = null)
    {
        using var connection = dbFactory.CreateConnection();
        connection.Open();
        if (provider is not ("bank" or "paypal") || bankTransaction.Length is < 1 or > 32 || bankTransaction.Any(c => !char.IsAsciiLetterOrDigit(c)))
            throw new CartPurchaseException("La referencia de pago no es válida.", 400);
        method ??= provider == "paypal" ? "paypal" : "tarjeta";
        if (method is not ("tarjeta" or "sinpe" or "paypal") || (provider == "paypal") != (method == "paypal")) throw new CartPurchaseException("El método de pago no es válido.");
        await PedidoLock.TakeAsync(connection, actor, key);
        var lockName = $"nhpay:{provider}:{bankTransaction}";
        if (await connection.ExecuteScalarAsync<int>("sp_nh_compras_tomar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure) != 1) { await PedidoLock.ReleaseAsync(connection, actor, key); throw new CartPurchaseException("La confirmación se está procesando. Reintenta sin volver a pagar.", 409, false); }
        try
        {
            using var transaction = connection.BeginTransaction();
            var prefix = $"cart:{actor}:{key:N}:";
            var suffix = $"|{provider}:{bankTransaction}";
            var rows = (await connection.QueryAsync<CartPurchaseDto>("sp_nh_compras_filas_pedido_bloqueadas", new { actor, reference = prefix + "%" }, transaction, commandType: CommandType.StoredProcedure)).ToList();
            if (rows.Count == 0) throw new CartPurchaseException("El pedido no existe para este usuario.", 404);
            if (rows.Sum(row => row.Precio_Pagado) != amount) throw new CartPurchaseException("El monto del pago no coincide con el total del pedido.", 409);
            var used = await connection.QueryAsync<ulong>("sp_nh_compras_referencia_pago", new { reference = "%" + suffix }, transaction, commandType: CommandType.StoredProcedure);
            if (used.Any(id => !rows.Any(row => row.Id_Compra == id))) throw new CartPurchaseException("Esta transacción ya se aplicó a otro pedido.", 409);
            if (rows.All(row => row.Estado == "ACTIVA"))
            {
                if (used.Count() != rows.Count) throw new CartPurchaseException("El pedido ya tiene otro pago confirmado.", 409);
                await FacturaRepository.EmitAsync(connection, transaction, actor, key, amount, provider, bankTransaction, method);
                await connection.ExecuteAsync("sp_nh_compras_control_confirmar", new { actor, operation = key.ToString() }, transaction, commandType: CommandType.StoredProcedure);
                transaction.Commit(); return rows;
            }
            if (rows.Any(row => row.Estado != "PENDIENTE")) throw new CartPurchaseException("El estado del pedido no permite activar sus licencias.", 409);
            var active = await connection.ExecuteScalarAsync<int>("sp_nh_compras_usuario_activo", new { actor }, transaction, commandType: CommandType.StoredProcedure);
            if (active != 1) throw new CartPurchaseException("La cuenta debe estar activa.", 403);
            await connection.ExecuteAsync("sp_nh_compras_activar_compras",
                new { actor, suffix, ids = JsonSerializer.Serialize(rows.Select(row => row.Id_Compra)) }, transaction, commandType: CommandType.StoredProcedure);
            await connection.ExecuteAsync("sp_registrar_bitacora", new { p_actor = actor, p_accion = "PAGO_CONFIRMADO", p_entidad = "compra" }, transaction, commandType: CommandType.StoredProcedure);
            await FacturaRepository.EmitAsync(connection, transaction, actor, key, amount, provider, bankTransaction, method);
            await connection.ExecuteAsync("sp_nh_compras_control_confirmar", new { actor, operation = key.ToString() }, transaction, commandType: CommandType.StoredProcedure);
            transaction.Commit();
            foreach (var row in rows) row.Estado = "ACTIVA";
            return rows;
        }
        finally
        {
            await PedidoLock.ReleaseAsync(connection, actor, key);
            try { await connection.ExecuteScalarAsync<int>("sp_nh_compras_liberar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure); }
            catch { if (connection is MySql.Data.MySqlClient.MySqlConnection mysql) MySql.Data.MySqlClient.MySqlConnection.ClearPool(mysql); }
        }
    }
    public async Task<PedidoResumen?> GetSummaryAsync(int actor, Guid key) { using var connection = dbFactory.CreateConnection(); return await PedidoResumenRepository.ReadAsync(connection, null, actor, key); }
    private class LicenseSnapshot
    {
        public int Id_Licencia { get; set; }
        public decimal Precio { get; set; }
        public int Duracion_Meses { get; set; }
        public int Max_Juegos { get; set; }
    }
}
