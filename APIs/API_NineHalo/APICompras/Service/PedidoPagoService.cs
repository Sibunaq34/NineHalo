using System.Data;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Net.Http.Json;
using Dapper;
using APINineHalo.Entities;
using APINineHalo.Repository;
namespace APINineHalo.Services;

public sealed record BankResult(int Status,JsonElement Body);
public sealed class PedidoPagoService(IDbConnectionF factory,IHttpClientFactory clients,IConfiguration config,IWebHostEnvironment environment,
 PayPalRepository paypalOrders, PayPalCheckoutService paypalCheckout, ILogger<PedidoPagoService> logger){
 string ReadSecret(){
  var secret=config["PAYMENT_SIGNING_KEY"]??File.ReadAllText(Path.Combine(environment.ContentRootPath,".payment-signing-key")).Trim();
  if(secret.Length<32 || string.IsNullOrWhiteSpace(secret))throw new InvalidOperationException("Falta una clave de firma bancaria válida.");
  return secret;
 }
 static string Ticket(int actor,Guid key,Guid attempt,string method,decimal amount,string action,string secret){
  static string B64(byte[] b)=>Convert.ToBase64String(b).TrimEnd('=').Replace('+','-').Replace('/','_');
  var payload=B64(JsonSerializer.SerializeToUtf8Bytes(new{usuario=actor,pedido=key,intento=attempt,metodo=method,centavos=(amount*100).ToString("0",System.Globalization.CultureInfo.InvariantCulture),accion=action,exp=DateTimeOffset.UtcNow.AddMinutes(2).ToUnixTimeSeconds()}));
  return payload+"."+B64(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret),Encoding.UTF8.GetBytes(payload)));
 }
 async Task<List<CartPurchaseDto>> Rows(IDbConnection db,int actor,Guid key,IDbTransaction? tx=null){var rows=(await db.QueryAsync<CartPurchaseDto>("sp_nh_compras_filas_pedido_bloqueadas",new{actor,reference=$"cart:{actor}:{key:N}:%"},tx, commandType: CommandType.StoredProcedure)).ToList();if(rows.Count==0)throw new CartPurchaseException("El pedido no existe para este usuario.",404);return rows;}
 public async Task<BankResult> PayAsync(int actor,Guid key,string method,JsonElement data){
  if(method is not ("sinpe" or "tarjeta"))throw new CartPurchaseException("Selecciona un método bancario válido.");
  if(data.ValueKind!=JsonValueKind.Object)throw new CartPurchaseException("Los datos del pago no son válidos.");
  using var db=factory.CreateConnection();db.Open();await PedidoLock.TakeAsync(db,actor,key);
  try{
   if(await db.ExecuteScalarAsync<int>("sp_nh_compras_usuario_activo",new{actor}, commandType: CommandType.StoredProcedure)!=1)throw new CartPurchaseException("La cuenta debe estar activa.",403);
   var rows=await Rows(db,actor,key);if(rows.Any(r=>r.Estado!="PENDIENTE"))throw new CartPurchaseException("Este pedido ya no permite pagos.",409,false);
   var state=await PedidoLock.ReadAsync(db,actor,key);if(state?.Estado is not ("LIBRE" or "RECHAZADO"))throw new CartPurchaseException("Hay un pago pendiente de verificar. No se realizará otro cobro.",409,false);
   if(await db.ExecuteScalarAsync<int>("sp_nh_compras_paypal_existe",new{actor,key=key.ToString()}, commandType: CommandType.StoredProcedure)>0)throw new CartPurchaseException("Revisa el pago PayPal antes de cambiar de método.",409,false);
   var amount=rows.Sum(r=>r.Precio_Pagado);var attempt=Guid.NewGuid();
   string secret;
   Uri destination;
   try{secret=ReadSecret();destination=Destination($"/api/pagos/{method}");}
   catch(Exception ex)when(ex is IOException or UnauthorizedAccessException or InvalidOperationException){
    logger.LogError(ex,"No se pudo cargar la configuración necesaria para iniciar un pago bancario.");
    return new(503,JsonSerializer.SerializeToElement(new{ok=false,codigo="BANCO_NO_CONFIGURADO",mensaje="El pago bancario no está disponible. Este intento no se envió al banco.",definitivo=true}));
   }
   var body=new Dictionary<string,object?>{{"monto",amount},{"pedido",new{id_usuario=actor,clave_operacion=key}}};
   foreach(var field in method=="sinpe"?new[]{"telefono"}:new[]{"numeroTarjeta","cvv","fechaVencimiento"})if(data.TryGetProperty(field,out var value)&&value.ValueKind==JsonValueKind.String)body[field]=value.GetString();
   using var request=new HttpRequestMessage(HttpMethod.Post,destination);
   request.Headers.Add("X-NineHalo-Intent",Ticket(actor,key,attempt,method,amount,"pagar",secret));
   request.Content=JsonContent.Create(body);
   using var client=clients.CreateClient("Banco");
   await db.ExecuteAsync("sp_nh_compras_control_iniciar",new{actor,key=key.ToString(),method,attempt=attempt.ToString()}, commandType: CommandType.StoredProcedure);
   try{
    using var response=await client.SendAsync(request);var payload=await response.Content.ReadFromJsonAsync<JsonElement>();
    return await StoreAsync(db,actor,key,method,amount,new((int)response.StatusCode,payload),secret);
   }catch(Exception ex)when(ex is HttpRequestException or TaskCanceledException or JsonException or InvalidOperationException or KeyNotFoundException or CartPurchaseException){
    logger.LogWarning("El intento bancario {Attempt} requiere conciliación ({ErrorType}).",attempt,ex.GetType().Name);
    await db.ExecuteAsync("sp_nh_compras_control_incierto",new{actor,key=key.ToString()}, commandType: CommandType.StoredProcedure);return Uncertain();
   }
  }finally{await PedidoLock.ReleaseAsync(db,actor,key);}
 }
 Uri Destination(string path){var root=config["Banco:GatewayUrl"]??"http://localhost:5253";if(!Uri.TryCreate(root,UriKind.Absolute,out var uri)||(!uri.IsLoopback&&uri.Scheme!="https"))throw new InvalidOperationException("Configura la URL del gateway bancario.");return new Uri(uri,path);}
 static BankResult Uncertain()=>new(409,JsonSerializer.SerializeToElement(new{ok=false,codigo="PAGO_INCIERTO",mensaje="No se pudo verificar el pago. No vuelvas a pagar ni canceles hasta consultar su resultado con el banco o soporte.",definitivo=false}));
 async Task<BankResult> StoreAsync(IDbConnection db,int actor,Guid key,string method,decimal amount,BankResult result,string secret){
  var p=result.Body;string state="INCIERTO",code="PAGO_INCIERTO";
  if(result.Status==200&&p.TryGetProperty("ok",out var ok)&&ok.ValueKind==JsonValueKind.True){
   var proof=p.GetProperty("data").GetProperty("constancia").GetString();var receipt=PaymentProof.Validate(proof,secret,actor,key);if(receipt.Monto!=amount||receipt.Metodo!=method)throw new InvalidOperationException("El comprobante no coincide.");state="CONFIRMADO";code="PAGO_CONFIRMADO";
  }else if(result.Status is 400 or 404 or 422 && p.TryGetProperty("ok",out var rejected)&&rejected.ValueKind==JsonValueKind.False &&p.TryGetProperty("definitivo",out var definite)&&definite.ValueKind==JsonValueKind.True&&p.TryGetProperty("codigo",out var errorCode)&&errorCode.ValueKind==JsonValueKind.String){state="RECHAZADO";code=errorCode.GetString()!;}
  await db.ExecuteAsync("sp_nh_compras_control_resultado",new{actor,key=key.ToString(),state,code,json=p.GetRawText()}, commandType: CommandType.StoredProcedure);
  if(state=="INCIERTO")logger.LogWarning("El banco devolvió HTTP {Status} sin un resultado verificable para el pedido {Order}.",result.Status,key);
  return state=="INCIERTO"?Uncertain():result;
 }
 public async Task<object> StatusAsync(int actor,Guid key){
  using var db=factory.CreateConnection();db.Open();await PedidoLock.TakeAsync(db,actor,key);
  try{var rows=await Rows(db,actor,key);await PedidoLock.LegacyAsync(db,actor,key);var state=(await PedidoLock.ReadAsync(db,actor,key))!;
   if(rows.All(r=>r.Estado=="ACTIVA"))return new{estado="ACTIVA",metodo=state.Metodo,bloqueado=true,cancelable=false,intento=state.Intento,codigo="PAGO_CONFIRMADO",respuesta=state.Respuesta is null?(JsonElement?)null:JsonSerializer.Deserialize<JsonElement>(state.Respuesta)};
   if(state.Estado is "EN_CURSO" or "INCIERTO" && state.Metodo is "sinpe" or "tarjeta" &&state.Intento is Guid attempt){
    try{var secret=ReadSecret();using var request=new HttpRequestMessage(HttpMethod.Get,Destination($"/api/pagos/intentos/{attempt}"));request.Headers.Add("X-NineHalo-Intent",Ticket(actor,key,attempt,state.Metodo,rows.Sum(r=>r.Precio_Pagado),"consultar",secret));using var client=clients.CreateClient("Banco");using var response=await client.SendAsync(request);var result=await response.Content.ReadFromJsonAsync<JsonElement>();
     if(response.IsSuccessStatusCode&&result.GetProperty("encontrado").GetBoolean()&&result.GetProperty("http_status").ValueKind==JsonValueKind.Number){await StoreAsync(db,actor,key,state.Metodo,rows.Sum(r=>r.Precio_Pagado),new(result.GetProperty("http_status").GetInt32(),result.GetProperty("respuesta")),secret);state=(await PedidoLock.ReadAsync(db,actor,key))!;}
    }catch(Exception ex)when(ex is IOException or UnauthorizedAccessException or HttpRequestException or TaskCanceledException or JsonException or InvalidOperationException or KeyNotFoundException or CartPurchaseException){}
   }
   var paypal=await paypalOrders.ReadAsync(db,actor,key);
   var free=(state.Estado is "LIBRE" or "RECHAZADO") && paypal is null;
   var cancelable=free;
   if(paypal is not null && state.Estado!="CANCELADO"){
    state.Metodo="paypal";
    if(state.Estado=="EN_CURSO" && rows.All(row=>row.Estado=="PENDIENTE")){
     try{cancelable=await paypalCheckout.CanCancelAsync(actor,key,paypal,rows.Sum(row=>row.Precio_Pagado));}
     catch(CartPurchaseException){/* Keep the order blocked if PayPal cannot confirm its state. */}
    }
   }
   return new{estado=state.Estado,metodo=state.Metodo,bloqueado=!free,cancelable,intento=state.Intento,codigo=state.Codigo,respuesta=state.Respuesta is null?(JsonElement?)null:JsonSerializer.Deserialize<JsonElement>(state.Respuesta)};
  }finally{await PedidoLock.ReleaseAsync(db,actor,key);}
 }
 public async Task<object> CancelAsync(int actor,Guid key){
  using var db=factory.CreateConnection();db.Open();await PedidoLock.TakeAsync(db,actor,key);
  try{using var tx=db.BeginTransaction();var rows=await Rows(db,actor,key,tx);var state=await PedidoLock.ReadAsync(db,actor,key,tx);
   if(state?.Estado=="CANCELADO"){tx.Commit();return new{clave_operacion=key,estado="CANCELADO"};}
   if(rows.Any(r=>r.Estado!="PENDIENTE"))throw new CartPurchaseException("El pedido ya no está pendiente y no se puede cancelar.",409,false);
   var paypal=await paypalOrders.ReadAsync(db,actor,key,tx);
   var cancelable=paypal is null
    ? state?.Estado is "LIBRE" or "RECHAZADO"
    : state?.Estado=="EN_CURSO" && await paypalCheckout.CanCancelAsync(actor,key,paypal,rows.Sum(row=>row.Precio_Pagado));
   if(!cancelable)throw new CartPurchaseException("No se puede cancelar: el pedido tiene un pago activo, incierto o confirmado. Revisa su resultado con el proveedor o soporte.",409,false);
   await db.ExecuteAsync("sp_nh_compras_cancelar_compras",new{actor,ids=JsonSerializer.Serialize(rows.Select(row => row.Id_Compra))},tx, commandType: CommandType.StoredProcedure);
   await db.ExecuteAsync("sp_nh_compras_control_cancelar",new{actor,key=key.ToString()},tx, commandType: CommandType.StoredProcedure);tx.Commit();return new{clave_operacion=key,estado="CANCELADO"};
  }finally{await PedidoLock.ReleaseAsync(db,actor,key);}
 }
}
