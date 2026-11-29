import { previsualizarCupon } from '../services/cuponService.js'
import { setCheckoutCoupon } from '../services/carritoService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { getLicencias } from '../services/licenciaService.js'
import { hasValidSession } from '../services/sessionService.js'
import { getCart, getCheckout, setCartQuantity, removeFromCart, prepareCheckout } from '../services/carritoService.js'
import { renderCarrito, renderCarritoState } from '../views/pages/compras/carritoView.js'

export function carritoController(rootElement,navigate) {
  let licenses=[], generation=0
  const guest=()=>{rootElement.innerHTML=renderMainLayout(renderCarritoState('Inicia sesión para ver tu carrito','Debes iniciar sesión para consultar tu carrito y agregar licencias.',{login:true}))}
  const authenticated=()=>{if(!hasValidSession()){guest();return false}return true}
  return {render:load}
  async function load(){
    if(!authenticated())return
    if(!getCart().length){paint();return}
    const request=++generation
    rootElement.innerHTML=renderMainLayout(renderCarritoState('Cargando tu carrito...','Consultando las licencias y sus precios actuales.'))
    const marker=rootElement.querySelector('.cart-screen')
    try { licenses=await getLicencias();if(request===generation&&marker.isConnected&&authenticated())paint() }
    catch(error){if(request!==generation||!marker.isConnected)return;rootElement.innerHTML=renderMainLayout(renderCarritoState('No se pudo cargar el carrito',error.message,{retry:true}));rootElement.querySelector('[data-cart-retry]').addEventListener('click',load)}
  }
  function paint(message='',error=false){
    if(!authenticated())return
    const items=getCart()
    if(!items.length){rootElement.innerHTML=renderMainLayout(renderCarritoState('Tu carrito está vacío','Explora las licencias y agrega la que mejor se adapte a tus juegos.',{empty:true}));return}
    rootElement.innerHTML=renderMainLayout(renderCarrito(items,licenses,{pending:Boolean(getCheckout()?.enviado),checkout:getCheckout()}))
    const screen=rootElement.querySelector('[data-cart-screen]')
    if(message){const notice=screen.querySelector('[data-cart-feedback]');notice.textContent=message;notice.className=`alert alert-${error?'warning':'success'}`}
    screen.addEventListener('click',async event=>{
      if(!authenticated())return
      const plus=event.target.closest('[data-cart-plus]'),minus=event.target.closest('[data-cart-minus]'),remove=event.target.closest('[data-cart-remove]')
      try {
        if(event.target.closest('[data-coupon-remove]')){setCheckoutCoupon(getCheckout().clave_operacion,null);paint('Cupón eliminado. Puedes continuar con el precio normal.');return}
        if(event.target.closest('[data-coupon-apply]')){
          const code=screen.querySelector('[data-coupon-code]').value.trim().toUpperCase()
          if(!code){paint('Ingresa un código de descuento.',true);return}
          const checkout=prepareCheckout(licenses), request=++generation
          setCheckoutCoupon(checkout.clave_operacion,null)
          screen.querySelector('[data-coupon-apply]').disabled=true
          screen.querySelector('[data-cart-checkout]').disabled=true
          try{
            const preview=await previsualizarCupon(code,checkout.items)
            if(request!==generation||!screen.isConnected||!authenticated())return
            setCheckoutCoupon(checkout.clave_operacion,code,preview);paint('Cupón aplicado. El importe definitivo se confirma al registrar el pedido.')
          }catch(error){if(request===generation&&screen.isConnected&&authenticated())paint(error.message,true)}
          return
        }
        if(plus||minus){const id=Number((plus||minus).dataset[plus?'cartPlus':'cartMinus']);const current=getCart().find(item=>item.id_licencia===id);setCartQuantity(id,current.cantidad+(plus?1:-1));paint('Cantidad actualizada. Si usabas un cupón, aplícalo nuevamente.');rootElement.querySelector(`[data-cart-${plus?'plus':'minus'}="${id}"]`)?.focus();return}
        if(remove){removeFromCart(Number(remove.dataset.cartRemove));paint('Licencia eliminada del carrito.');return}
        if(event.target.closest('[data-cart-checkout]')){prepareCheckout(licenses);navigate('/compra')}
      }catch(error){paint(error.message,true)}
    })
    screen.addEventListener('change',event=>{
      const input=event.target.closest('[data-cart-quantity]');if(!input||!authenticated())return
      try{setCartQuantity(Number(input.dataset.cartQuantity),Number(input.value));paint('Cantidad actualizada.')}catch(error){paint(error.message,true)}
    })
  }
}
