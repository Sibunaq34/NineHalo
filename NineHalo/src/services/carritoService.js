import { getSessionUserId, hasValidSession } from './sessionService.js'

export const MAX_QUANTITY = 20
export const MAX_CART_UNITS = 50
const prefix = 'ninehalo.cart.'
function account() {
  const id = getSessionUserId()
  if (!hasValidSession() || !id) throw new Error('Debes iniciar sesión para agregar licencias o consultar tu carrito.')
  return id
}
const signature = items => JSON.stringify(items.map(({ id_licencia, cantidad }) => [id_licencia, cantidad]).sort((a,b) => a[0]-b[0]))
function read(key, fallback) { try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback } catch { return fallback } }
function validItems(items) {
  return Array.isArray(items) && items.length <= 10 && items.every(item => Number.isInteger(item?.id_licencia) && item.id_licencia > 0 && Number.isInteger(item.cantidad) && item.cantidad >= 1 && item.cantidad <= MAX_QUANTITY)
    && new Set(items.map(item => item.id_licencia)).size === items.length && items.reduce((sum,item) => sum+item.cantidad,0) <= MAX_CART_UNITS
}
export function getCart() {
  const id = account(), items = read(prefix+id, [])
  return validItems(items) ? items.map(({id_licencia,cantidad}) => ({id_licencia,cantidad})) : []
}
export function getCartCount() {
  if (!hasValidSession()) return 0
  return getCart().reduce((sum,item) => sum+item.cantidad,0)
}
export function getCheckout() {
  const id = account(), value = read(prefix+id+'.checkout', null)
  if (!value || typeof value.clave_operacion !== 'string' || !validItems(value.items) || !value.items.length
    || !value.items.every(item => Number.isFinite(item.precio_unitario) && item.precio_unitario >= 0)) return null
  return value
}
function save(items) {
  const id = account()
  const checkout = getCheckout()
  if (checkout?.enviado) throw new Error('Hay un pedido por confirmar. Abre Finalizar compra para consultar el resultado antes de cambiar el carrito.')
  if (!validItems(items)) throw new Error(`Puedes agregar hasta ${MAX_QUANTITY} unidades por licencia y ${MAX_CART_UNITS} en total.`)
  sessionStorage.setItem(prefix+id, JSON.stringify(items))
  sessionStorage.removeItem(prefix+id+'.checkout')
  window.dispatchEvent(new Event('ninehalo:cart-changed'))
}
export function addToCart(idLicencia) {
  if (!Number.isInteger(idLicencia) || idLicencia <= 0) throw new TypeError('La licencia no es válida.')
  const items = getCart(), existing = items.find(item => item.id_licencia === idLicencia)
  if (existing) existing.cantidad++
  else items.push({id_licencia:idLicencia,cantidad:1})
  save(items)
}
export function setCartQuantity(idLicencia, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_QUANTITY) throw new Error(`La cantidad debe estar entre 1 y ${MAX_QUANTITY}.`)
  const items = getCart(), item = items.find(item => item.id_licencia === idLicencia)
  if (!item) throw new Error('Esta licencia ya no está en el carrito.')
  item.cantidad=cantidad; save(items)
}
export function removeFromCart(idLicencia) { save(getCart().filter(item => item.id_licencia !== idLicencia)) }
export function prepareCheckout(licenses) {
  const existing = getCheckout()
  if (existing?.enviado || existing?.registrado) return existing
  const items = getCart()
  if (!items.length) throw new Error('Agrega una licencia antes de finalizar la compra.')
  const catalog = new Map(licenses.map(license => [license.id_licencia,license]))
  if (items.some(item => !catalog.has(item.id_licencia))) throw new Error('Quita las licencias que ya no están disponibles antes de continuar.')
  const checkout = { clave_operacion:crypto.randomUUID(), items:items.map(item => ({...item,nombre:catalog.get(item.id_licencia).nombre,precio_unitario:catalog.get(item.id_licencia).precio})), enviado:false }
  if(existing && JSON.stringify(existing.items)===JSON.stringify(checkout.items))return existing
  sessionStorage.setItem(prefix+account()+'.checkout', JSON.stringify(checkout))
  return checkout
}
export function markCheckoutSent(key) {
  const checkout = getCheckout()
  if (!checkout || checkout.clave_operacion !== key || signature(checkout.items) !== signature(getCart())) throw new Error('El carrito cambió. Regresa al carrito para revisar tu pedido.')
  checkout.enviado=true
  sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout))
}
export function releaseCheckout(key) {
  const checkout = getCheckout()
  if (checkout?.clave_operacion === key && !checkout.registrado && !checkout.pago) { checkout.enviado=false; sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout)) }
}
export function completeCheckout(key) {
  const id=account(), checkout=getCheckout()
  if (!checkout || checkout.clave_operacion!==key) return
  const purchased=new Map(checkout.items.map(item=>[item.id_licencia,item.cantidad]))
  const remaining=getCart().map(item=>({...item,cantidad:item.cantidad-(purchased.get(item.id_licencia)||0)})).filter(item=>item.cantidad>0)
  sessionStorage.setItem(prefix+id,JSON.stringify(remaining)); sessionStorage.removeItem(prefix+id+'.checkout')
  window.dispatchEvent(new Event('ninehalo:cart-changed'))
}
export function setCheckoutPayment(key, pago) {
 const checkout=getCheckout()
 if(!checkout||checkout.clave_operacion!==key)throw new Error('El pedido cambió.')
 checkout.pago=pago
 sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout))
}

export function setCheckoutCoupon(key, code, preview=null) {
 const checkout=getCheckout()
 if(!checkout||checkout.clave_operacion!==key||checkout.enviado||checkout.registrado||checkout.pago)throw new Error('El pedido ya está registrado. Conserva su cupón al reintentar.')
 checkout.cupon=code||null;checkout.previsualizacion=preview
 sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout))
 return checkout
}
export function setCheckoutResult(key,result){
 const checkout=getCheckout()
 if(!checkout||checkout.clave_operacion!==key)throw new Error('El pedido cambió.')
 checkout.registrado=true;checkout.enviado=true
 checkout.resumen_pedido={subtotal:result.subtotal??result.total,descuento:result.descuento??0,total:result.total,cupon:result.cupon??null,items:result.items||[]}
 sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout))
}

export function syncCheckoutPayment(key,state){
 const checkout=getCheckout();if(!checkout||checkout.clave_operacion!==key)throw new Error('El pedido cambió.')
 checkout.pago_servidor=state
 if(state.estado==='RECHAZADO'){
  checkout.pago=null;checkout.ultimo_rechazo={codigo:state.codigo,metodo:state.metodo,mensaje:state.respuesta?.mensaje||'El pago fue rechazado sin cobro.'}
 }else if(state.bloqueado){
  const old=checkout.pago
  if(state.metodo==='sinpe'||state.metodo==='tarjeta'){
   const response=state.respuesta?.data
   checkout.pago=state.estado==='CONFIRMADO'&&response?.constancia?{metodo:state.metodo,estado:'confirmado',constancia:response.constancia,transaccionId:response.transaccionId}:{...(old||{}),metodo:state.metodo,estado:old?.estado==='confirmado'?'confirmado':'incierto'}
  }else checkout.pago={...(old||{}),metodo:state.metodo||old?.metodo||'sinpe',estado:old?.estado==='confirmado'?'confirmado':state.metodo==='paypal'?'pendiente':'incierto'}
 }
 sessionStorage.setItem(prefix+account()+'.checkout',JSON.stringify(checkout));return checkout
}
export function clearCancelledCheckout(key){
 const checkout=getCheckout();if(!checkout||checkout.clave_operacion!==key)return
 sessionStorage.removeItem(prefix+account()+'.checkout')
 window.dispatchEvent(new Event('ninehalo:cart-changed'))
}
