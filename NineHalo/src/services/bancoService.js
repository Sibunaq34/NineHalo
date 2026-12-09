import { api } from './api.js'
export function detectarTarjeta(numero) {
 const n=numero.replace(/\D/g,'')
 if(n.length<2)return ''
 if(/^4/.test(n))return 'visa'
 if(/^3[47]/.test(n))return 'amex'
 if(/^(5[1-5]|2[2-7])/.test(n))return 'mastercard'
 return ''
}
export async function pagarPedido(metodo,datos,monto,pedido){
 if(!['tarjeta','sinpe'].includes(metodo))throw new Error('Selecciona tarjeta o SINPE.')
 try{
 const {data}=await api.post('/api/compras/carrito/'+encodeURIComponent(pedido.clave_operacion)+'/pagar/'+metodo,datos,{timeout:24000})
 if(data?.ok!==true||!data.data?.transaccionId || !data.data?.constancia)throw new Error('Respuesta no confirmada.')
 return data.data
 }catch(error){
 const failure=new Error(error.response?.data?.mensaje||'No se pudo confirmar el cobro. Consulta el banco antes de volver a pagar.')
 failure.codigo=error.response?.data?.codigo
 failure.status=error.response?.status
 failure.noEnviado=failure.status===503&&failure.codigo==='BANCO_NO_CONFIGURADO'&&error.response?.data?.definitivo===true
 failure.rechazado=error.response?.data?.ok===false&&error.response?.data?.definitivo===true&&['FONDOS_INSUFICIENTES','BANCO_RECHAZADO'].includes(failure.codigo)&&[400,404,422].includes(error.response.status)
 throw failure
 }
}
