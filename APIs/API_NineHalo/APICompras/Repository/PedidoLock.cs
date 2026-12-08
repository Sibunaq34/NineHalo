using System.Data;
using Dapper;
using APINineHalo.Entities;
namespace APINineHalo.Repository;

public sealed class PagoControl {
 public string Estado {get;set;}="LEGADO";
 public string? Metodo {get;set;}
 public Guid? Intento {get;set;}
 public string? Codigo {get;set;}
 public string? Respuesta {get;set;}
}
public static class PedidoLock {
 public static async Task TakeAsync(IDbConnection db,int actor,Guid key){if(await db.ExecuteScalarAsync<int>("sp_nh_compras_tomar_bloqueo",new{lockName=$"nhcart:{actor}:{key:N}"}, commandType: CommandType.StoredProcedure)!=1)throw new CartPurchaseException("El pedido se está procesando. Vuelve a consultar su estado.",409,false);}
 public static async Task ReleaseAsync(IDbConnection db,int actor,Guid key){try{await db.ExecuteScalarAsync<int>("sp_nh_compras_liberar_bloqueo",new{lockName=$"nhcart:{actor}:{key:N}"}, commandType: CommandType.StoredProcedure);}catch{if(db is MySql.Data.MySqlClient.MySqlConnection mysql)MySql.Data.MySqlClient.MySqlConnection.ClearPool(mysql);}}
 public static Task<PagoControl?> ReadAsync(IDbConnection db,int actor,Guid key,IDbTransaction? tx=null)=>db.QuerySingleOrDefaultAsync<PagoControl>("sp_nh_compras_control_leer",new{actor,key=key.ToString()},tx, commandType: CommandType.StoredProcedure);
 public static Task LegacyAsync(IDbConnection db,int actor,Guid key,IDbTransaction? tx=null)=>db.ExecuteAsync("sp_nh_compras_control_legado",new{actor,key=key.ToString()},tx, commandType: CommandType.StoredProcedure);
}
