import { setCheckoutResult } from './carritoService.js'
import axios from 'axios'
import { api } from './api.js'
export async function registrarPedidoCarrito(checkout) {
  try {
    const response=await api.post('/api/compras/carrito',{clave_operacion:checkout.clave_operacion,...(checkout.cupon?{cupon:checkout.cupon}:{}),items:checkout.items.map(({id_licencia,cantidad,precio_unitario})=>({id_licencia,cantidad,precio_unitario}))})
    const result=response.data?.data
    if(response.status!==201||response.data?.success!==true||!Array.isArray(result?.compras)||!result.compras.length||!Number.isFinite(result.total)||!['PENDIENTE','ACTIVA'].includes(result.estado))throw new Error('No se pudo confirmar el resultado. Vuelve a consultar con este mismo pedido.')
    setCheckoutResult(checkout.clave_operacion,result)
    return result
  } catch(error) {
    if(axios.isAxiosError(error)) {
      error.cuponRechazado=error.response?.data?.cupon_rechazado===true
      error.status=error.response?.status
      error.rechazado=error.response?.data?.rechazado===true||error.status===401
      error.message=error.response?.data?.message||'No se pudo confirmar el resultado. Puedes reintentar este mismo pedido sin duplicarlo.'
    }
    throw error
  }
}

export async function confirmarPagoPedido(checkout,constancia) {
 try {
  const {data}=await api.post('/api/compras/carrito/'+encodeURIComponent(checkout.clave_operacion)+'/confirmar-pago',{constancia},{timeout:15000})
  if(data?.success!==true||data.data?.estado!=='ACTIVA'||!Array.isArray(data.data?.compras)||!data.data.compras.length)throw new Error()
  return data.data
 }catch(error){throw new Error(error.response?.data?.message||'El pago ya fue realizado, pero falta confirmar la activación. Reintenta la confirmación sin volver a pagar.')}
}

export async function consultarEstadoPago(key){
 try{const {data}=await api.get('/api/compras/carrito/'+encodeURIComponent(key)+'/estado-pago',{timeout:35000});if(!data?.success||!data.data)throw new Error('No se pudo verificar el pago.');return data.data}catch(error){throw new Error(error.response?.data?.message||'No se pudo verificar el pago. Conserva el pedido y consulta al banco o soporte antes de pagar otra vez.')}
}
export async function cancelarPedido(key){
 try{const {data}=await api.post('/api/compras/carrito/'+encodeURIComponent(key)+'/cancelar',{}, {timeout:15000});if(!data?.success||data.data?.estado!=='CANCELADO')throw new Error('La cancelación no pudo confirmarse.');return data.data}catch(error){throw new Error(error.response?.data?.message||'No se pudo confirmar la cancelación. El pedido se conserva; vuelve a consultar su estado.')}
}
