using System.Data;
using Dapper;
using APINineHalo.Entities;
using APINineHalo.Services;

namespace APINineHalo.Repository;

public sealed class PayPalOrder
{
    public decimal Monto { get; set; }
    public string Moneda { get; set; } = "";
    public string Entorno { get; set; } = "";
    public string? Paypal_Order_Id { get; set; }
    public string? Capture_Id { get; set; }
    public DateTime Creado_Utc { get; set; }
}

public sealed class PayPalRepository(IDbConnectionF factory, PayPalOptions options)
{
    public Task<PayPalOrder?> ReadAsync(IDbConnection connection, int actor, Guid key, IDbTransaction? transaction = null) =>
        connection.QuerySingleOrDefaultAsync<PayPalOrder>(
            "sp_nh_compras_paypal_leer",
            new { actor, key = key.ToString() }, transaction, commandType: CommandType.StoredProcedure);

    // The operation lock also serializes registration; it is released even on HTTP errors.
    public async Task<T> WithOrderAsync<T>(int actor, Guid key, Func<IDbConnection, PayPalOrder, List<CartPurchaseDto>, Task<T>> action)
    {
        using var connection = factory.CreateConnection();
        connection.Open();
        var lockName = $"nhcart:{actor}:{key:N}";
        if (await connection.ExecuteScalarAsync<int>("sp_nh_compras_tomar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure) != 1)
            throw new CartPurchaseException("Este pedido se está procesando. Espera y vuelve a revisar el pago.", 409, false);
        try
        {
            var active = await connection.ExecuteScalarAsync<int>("sp_nh_compras_usuario_activo", new { actor }, commandType: CommandType.StoredProcedure);
            if (active != 1) throw new CartPurchaseException("La cuenta debe estar activa.", 403);
            var rows = (await connection.QueryAsync<CartPurchaseDto>("sp_nh_compras_filas_pedido", new { actor, reference = $"cart:{actor}:{key:N}:%" }, commandType: CommandType.StoredProcedure)).ToList();
            if (rows.Count == 0) throw new CartPurchaseException("El pedido no existe para este usuario.", 404);
            if (rows.Any(row => row.Estado is not ("PENDIENTE" or "ACTIVA"))) throw new CartPurchaseException("El pedido no permite pagos.", 409);
            var amount = rows.Sum(row => row.Precio_Pagado);
            if (amount <= 0) throw new CartPurchaseException("El pedido debe tener un importe mayor a cero.", 400);
            var parameters = new { actor, key = key.ToString(), amount, currency = options.Currency, environment = options.Environment };
            var order = await ReadAsync(connection, actor, key);
            if (order is null)
            {
                if (rows.Any(row => row.Estado != "PENDIENTE")) throw new CartPurchaseException("Este pedido ya fue pagado con otro medio.", 409);
                var control=await PedidoLock.ReadAsync(connection,actor,key);
                if(control?.Estado is not ("LIBRE" or "RECHAZADO"))throw new CartPurchaseException("Hay un pago pendiente de verificar. No se iniciará PayPal.",409,false);
                using var transaction = connection.BeginTransaction();
                await connection.ExecuteAsync("sp_nh_compras_paypal_control_iniciar",
                    new { actor, key = key.ToString() }, transaction, commandType: CommandType.StoredProcedure);
                await connection.ExecuteAsync("sp_nh_compras_paypal_insertar", parameters, transaction, commandType: CommandType.StoredProcedure);
                order = await ReadAsync(connection, actor, key, transaction)
                    ?? throw new InvalidOperationException("No se pudo leer el pedido de PayPal recién creado.");
                transaction.Commit();
            }
            if (order.Monto != amount || order.Moneda != options.Currency || order.Entorno != options.Environment)
                throw new CartPurchaseException("La configuración o el importe del pedido cambió. Revisa el pago antes de continuar.", 409, false);
            return await action(connection, order, rows);
        }
        finally
        {
            try { await connection.ExecuteScalarAsync<int>("sp_nh_compras_liberar_bloqueo", new { lockName }, commandType: CommandType.StoredProcedure); }
            catch { if (connection is MySql.Data.MySqlClient.MySqlConnection mysql) MySql.Data.MySqlClient.MySqlConnection.ClearPool(mysql); }
        }
    }
    public Task SaveOrderAsync(IDbConnection connection, int actor, Guid key, string orderId) =>
        connection.ExecuteAsync("sp_nh_compras_paypal_guardar_orden", new { actor, key = key.ToString(), orderId }, commandType: CommandType.StoredProcedure);
    public Task SaveCaptureAsync(IDbConnection connection, int actor, Guid key, string captureId) =>
        connection.ExecuteAsync("sp_nh_compras_paypal_guardar_captura", new { actor, key = key.ToString(), captureId }, commandType: CommandType.StoredProcedure);
}
