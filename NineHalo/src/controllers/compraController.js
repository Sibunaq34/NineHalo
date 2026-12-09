import { confirmarCancelacionPedido } from '../views/components/cancelarPedidoModal.js'
import { consultarTipoCambio, usarTipoCambioPedido, getTipoCambio } from '../services/tipoCambioService.js'
import { prepararFacturacion, obtenerFacturacion, obtenerFactura, guardarResultadoCompra } from '../services/facturaService.js'
import { conectarUbicacion } from './ubicacionController.js'
import { renderFacturaResumen } from '../views/components/factura.js'
import { renderMetodoPago } from '../views/pages/compras/metodoPagoView.js'
import { renderBackLink } from '../views/components/backLink.js'
import { conectarPayPal } from './paypalController.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderCompra, renderCompraState } from '../views/pages/compras/formularioCompraView.js'
import { hasValidSession, getSessionUserId } from '../services/sessionService.js'
import { getCheckout, markCheckoutSent, completeCheckout, setCheckoutPayment, releaseCheckout, syncCheckoutPayment, clearCancelledCheckout } from '../services/carritoService.js'
import { registrarPedidoCarrito, confirmarPagoPedido, consultarEstadoPago, cancelarPedido } from '../services/pedidoService.js'
import { detectarTarjeta, pagarPedido } from '../services/bancoService.js'
import { renderCarritoState } from '../views/pages/compras/carritoView.js'
export function compraController(rootElement, navigate, method = null) {
 return {render}
 async function render(){
  if(!hasValidSession()){rootElement.innerHTML=renderMainLayout(renderCarritoState('Inicia sesión para continuar','Debes iniciar sesión para finalizar la compra.',{login:true}));return}
  let checkout=getCheckout()
  if(!checkout){rootElement.innerHTML=renderMainLayout(renderCompraState('Revisa tu carrito','Agrega tus licencias y selecciona Finalizar compra para continuar.'));return}
  const actor=getSessionUserId()
  rootElement.innerHTML=renderMainLayout(renderCompraState('Consultando el tipo de cambio','Obteniendo la referencia del BCCR para calcular tu factura.'))
  const marker=rootElement.firstElementChild
  try{
    let stored=null
    try{stored=await obtenerFacturacion(checkout.clave_operacion)}catch{}
    if(!marker.isConnected||getSessionUserId()!==actor)return
    if(stored && (!stored.cambio_provisional || checkout.pago) && (!method||stored.metodo===method))usarTipoCambioPedido(stored)
    else await consultarTipoCambio()
    if(!marker.isConnected||getSessionUserId()!==actor)return
  }catch(error){
    if(!marker.isConnected)return
    rootElement.innerHTML=renderMainLayout(renderCompraState('Tipo de cambio no disponible',error.message,{retry:true}))
    rootElement.querySelector('[data-purchase-retry]').addEventListener('click',render)
    return
  }
  try{
    if(checkout.registrado){const previous=await consultarEstadoPago(checkout.clave_operacion);if(!marker.isConnected||getSessionUserId()!==actor)return;if(previous.estado==='CANCELADO'){clearCancelledCheckout(checkout.clave_operacion);navigate('/carrito');return}}
    markCheckoutSent(checkout.clave_operacion)
    await registrarPedidoCarrito(checkout)
    if(!marker.isConnected||getSessionUserId()!==actor)return
    const serverState=await consultarEstadoPago(checkout.clave_operacion)
    if(!marker.isConnected||getSessionUserId()!==actor)return
    checkout=syncCheckoutPayment(checkout.clave_operacion,serverState)
  }catch(error){
    if(!marker.isConnected||getSessionUserId()!==actor)return
    if(error.rechazado)releaseCheckout(checkout.clave_operacion)
    rootElement.innerHTML=renderMainLayout(renderCompraState('Revisa tu pedido',error.message,{retry:true}))
    rootElement.querySelector('[data-purchase-retry]')?.addEventListener('click',render)
    return
  }
  if(!method || (checkout.pago?.metodo && checkout.pago.metodo!==method)){
    rootElement.innerHTML=renderMainLayout(renderMetodoPago(checkout))
    connectCancel()
    return
  }
  rootElement.innerHTML=renderMainLayout(renderCompra(checkout,method))
  connectCancel()
  function connectCancel(){
    const host=rootElement.querySelector('.checkout-mobile-screen')||rootElement
    const area=document.createElement('section');area.className='my-4';area.setAttribute('aria-label','Cancelar pedido')
    const button=document.createElement('button');button.type='button';button.className='btn btn-outline-danger w-100';button.textContent='Cancelar pedido';button.dataset.cancelOrder=''
    button.disabled = checkout.pago_servidor?.cancelable !== true ||
      (Boolean(checkout.pago) && checkout.pago_servidor?.metodo !== 'paypal')
    const feedback=document.createElement('p');feedback.className='small mt-2';feedback.setAttribute('role','status')
    if(button.disabled)feedback.textContent=checkout.pago_servidor?.estado==='LEGADO'?'Este pedido es anterior al registro de intentos. Contacta al banco o soporte con la clave '+checkout.clave_operacion+' para verificar si hubo un cobro. No realices otro pago.':'Hay un pago activo, incierto o confirmado. Revisa su resultado antes de cancelar. Usa la clave '+checkout.clave_operacion+' al consultar con soporte.'
    let confirming=false
    button.addEventListener('click',async()=>{
      if(button.disabled||confirming)return
      confirming=true
      const confirmed=await confirmarCancelacionPedido(button)
      confirming=false
      if(!confirmed||!host.isConnected||getSessionUserId()!==actor)return
      button.disabled=true
      try{await cancelarPedido(checkout.clave_operacion);if(!host.isConnected||getSessionUserId()!==actor)return;clearCancelledCheckout(checkout.clave_operacion);navigate('/carrito')}
      catch(error){if(host.isConnected){feedback.textContent=error.message;try{const state=await consultarEstadoPago(checkout.clave_operacion);button.disabled=state.cancelable!==true}catch{button.disabled=true}}}
    })
    area.append(button,feedback);host.append(area)
  }
  const form=rootElement.querySelector('[data-purchase-form]'),submit=form.querySelector('[data-purchase-submit]'),feedback=form.querySelector('[data-purchase-feedback]')
  const account=getSessionUserId()
  let submitting=false,pago=checkout.pago
  const isCurrent=()=>form.isConnected&&hasValidSession()&&getSessionUserId()===account
  const showFailure=message=>{
    if(!isCurrent())return
    guardarResultadoCompra({status:'error',key:checkout.clave_operacion,method,paid:pago?.estado==='confirmado',message})
    navigate('/compra/resultado')
  }
  const showSuccess=async(activated,payment)=>{
    if(!isCurrent())return
    const invoice=activated.factura || await obtenerFactura(checkout.clave_operacion)
    if(!invoice?.numero || !invoice.detalle)throw new Error('El pago fue recibido, pero falta confirmar la factura. Revisa esta misma compra sin volver a pagar.')
    if(!isCurrent())return
    guardarResultadoCompra({status:'success',key:checkout.clave_operacion,method})
    completeCheckout(checkout.clave_operacion)
    navigate('/compra/resultado')
  }
  const billingRequest=()=>({metodo:method,tipo_cambio_id:getTipoCambio()?.id,...(method==='tarjeta'?{
    nombre:form.elements.nombre_facturacion.value.trim(),direccion:form.elements.direccion_facturacion.value.trim(),
    ...Object.fromEntries(['id_pais','id_provincia','id_canton','id_distrito'].map(name=>[name,Number(form.elements[name].value)]))
  }:{})})
  const prepareInvoice=async()=>{
    const snapshot=await prepararFacturacion(checkout.clave_operacion,billingRequest())
    if(isCurrent())form.querySelector('[data-invoice-summary]').innerHTML=renderFacturaResumen(snapshot)
    return snapshot
  }
  if(method==='tarjeta' && !['confirmado', 'incierto'].includes(pago?.estado)){
    submit.disabled=true
    ;(async()=>{
      let saved=null
      try{saved=await obtenerFacturacion(checkout.clave_operacion)}catch{}
      if(!isCurrent())return
      if(saved?.metodo==='tarjeta'){
        if(!form.elements.nombre_facturacion.value)form.elements.nombre_facturacion.value=saved.nombre
        if(!form.elements.direccion_facturacion.value)form.elements.direccion_facturacion.value=saved.direccion
      }
      await conectarUbicacion(form,saved||{}).ready
      if(isCurrent())submit.disabled=false
    })()
  }
  const paypal=conectarPayPal({form,checkout,submit,isCurrent,
    getPayment:()=>pago,
    setPayment:payment=>{if(isCurrent()){setCheckoutPayment(checkout.clave_operacion,payment);pago=payment}},
    setBusy:value=>{
      submitting=value
      if(value)rootElement.querySelector('[data-cancel-order]').disabled=true
    },
    showError:showFailure,
    beforeCreate:prepareInvoice,
    onSuccess:showSuccess,
    refreshCancellation:async()=>{
      const cancel=rootElement.querySelector('[data-cancel-order]')
      try{
        const state=await consultarEstadoPago(checkout.clave_operacion)
        if(!isCurrent()||submitting)return false
        checkout=syncCheckoutPayment(checkout.clave_operacion,state)
        cancel.disabled=state.cancelable!==true
        if(!cancel.disabled)cancel.nextElementSibling.textContent=''
        return !cancel.disabled
      }catch{return false}
    }
  })
  form.addEventListener('change',()=>{
   for(const fields of form.querySelectorAll('[data-payment-fields]')){
    const active=fields.dataset.paymentFields===form.elements.metodo.value
    fields.hidden=!active;fields.disabled=!active
   }
  })
  rootElement.querySelector('.login-back').addEventListener('click',event=>{
    if(submitting){event.preventDefault();event.stopPropagation()}
  })
  form.elements.fechaVencimiento.addEventListener('input',event=>{
    const digits=event.target.value.replace(/\D/g,'').slice(0,4)
    event.target.value=digits.slice(0,2)+(digits.length>2?'/'+digits.slice(2):'')
  })
  form.elements.cvv.addEventListener('input',event=>{event.target.value=event.target.value.replace(/\D/g,'').slice(0,event.target.maxLength)})
  form.elements.numeroTarjeta.addEventListener('input',event=>{
   event.target.value=event.target.value.replace(/\D/g,'').slice(0,16)
   const brand=detectarTarjeta(event.target.value),labels={visa:'Visa',mastercard:'Mastercard',amex:'American Express'}
   const badge=form.querySelector('[data-card-brand]')
   const icons={
    visa:'<svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true"><rect width="40" height="24" rx="3" fill="#1434cb"/><text x="4" y="17" fill="white" font-size="13" font-weight="bold" font-style="italic">VISA</text></svg>',
    mastercard:'<svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true"><circle cx="15" cy="12" r="10" fill="#eb001b"/><circle cx="25" cy="12" r="10" fill="#f79e1b" fill-opacity=".85"/></svg>',
    amex:'<svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true"><rect width="40" height="24" rx="3" fill="#0873b9"/><text x="3" y="16" fill="white" font-size="11" font-weight="bold">AMEX</text></svg>'
   }
   badge.innerHTML=brand?icons[brand]+'<span class="visually-hidden">'+labels[brand]+'</span>':'Tarjeta'
   badge.style.color=({visa:'#1434cb',mastercard:'#b73320',amex:'#0873b9'})[brand]||''
   form.elements.cvv.maxLength=brand==='amex'?4:3
   form.elements.cvv.pattern=brand==='amex'?'[0-9]{4}':'[0-9]{3}'
   form.elements.numeroTarjeta.pattern=brand==='amex'?'[0-9]{15}':'[0-9]{16}'
  })
  const showRejected=message=>{
   feedback.className='alert alert-warning mb-3';form.prepend(feedback)
   feedback.replaceChildren(document.createTextNode(message))
   if(method==='sinpe'){
    form.elements.telefono.autocomplete='off';form.elements.telefono.value=''
    const retry=document.createElement('button');retry.type='button';retry.className='btn btn-outline-primary w-100 mt-3';retry.textContent='Usar otro número SINPE';retry.addEventListener('click',()=>{form.elements.telefono.value='';form.elements.telefono.focus()});feedback.append(retry)
   }
   const change=document.createElement('button');change.type='button';change.className='btn btn-outline-primary w-100 mt-2';change.textContent='Cambiar de método';change.addEventListener('click',()=>navigate('/compra'));feedback.append(change)
  }
  if(checkout.ultimo_rechazo&&!pago)showRejected(checkout.ultimo_rechazo.mensaje)
  if(pago?.estado==='confirmado'){
   submit.textContent='Confirmar activación sin volver a pagar'
   feedback.textContent='Tu pago fue confirmado. Puedes completar la activación sin realizar otro cobro.'
  }
  if(pago?.estado==='incierto'){
   submit.textContent='Consultar estado del pago'
   feedback.textContent='El cobro está pendiente de verificar. Puedes consultar su estado desde aquí.'
  }
  form.addEventListener('submit',async event=>{
   event.preventDefault()
   if(form.elements.metodo.value==='paypal'||pago?.metodo==='paypal'){if(!submitting)await paypal.capture();return}
   if(submitting)return
   if(!hasValidSession()||getSessionUserId()!==account){render();return}
   if(pago?.estado==='incierto'){
    submitting=true;submit.disabled=true;submit.textContent='Consultando pago…'
    try{
     const state=await consultarEstadoPago(checkout.clave_operacion)
     if(!isCurrent())return
     if(state.estado==='CANCELADO'){
      clearCancelledCheckout(checkout.clave_operacion)
      navigate('/carrito')
      return
     }
     if(state.estado==='ACTIVA'){await showSuccess({});return}
     checkout=syncCheckoutPayment(checkout.clave_operacion,state)
     pago=checkout.pago
     if(state.estado==='RECHAZADO'){await render();return}
     feedback.textContent=pago?.estado==='confirmado'
       ? 'El banco confirmó el pago. Ya puedes completar la activación.'
       : 'El banco aún no confirmó el resultado. Puedes volver a consultar más tarde.'
    }catch(error){if(isCurrent())feedback.textContent=error.message}
    finally{
     submitting=false
     if(isCurrent()){
      submit.disabled=false
      submit.textContent=pago?.estado==='confirmado'?'Confirmar activación sin volver a pagar':'Consultar estado del pago'
     }
    }
    return
   }
   if(pago?.estado!=='confirmado'&&!form.reportValidity())return
   if(method==='tarjeta' && pago?.estado!=='confirmado' && ['id_pais','id_provincia','id_canton','id_distrito'].some(name=>form.elements[name].disabled||!form.elements[name].value)){
     feedback.textContent='Completa la ubicación de facturación antes de pagar.';return
   }
   rootElement.querySelector('[data-cancel-order]')?.setAttribute('disabled','')
   submitting=true;submit.disabled=true;submit.textContent='Confirmando pedido…';feedback.textContent=''
   try{
    markCheckoutSent(checkout.clave_operacion)
    const result=await registrarPedidoCarrito(checkout)
    if(!hasValidSession()||getSessionUserId()!==account||!form.isConnected)return
    if(result.estado==='ACTIVA'){await showSuccess(result,pago);return}
    if(pago?.estado!=='confirmado'){
     await prepareInvoice()
     const method=form.elements.metodo.value
     const datos=method==='tarjeta'?{numeroTarjeta:form.elements.numeroTarjeta.value,cvv:form.elements.cvv.value,fechaVencimiento:form.elements.fechaVencimiento.value}:{telefono:form.elements.telefono.value}
     pago={metodo:method,estado:'incierto'};setCheckoutPayment(checkout.clave_operacion,pago)
     submit.textContent='Procesando pago…'
     try{
      const response=await pagarPedido(method,datos,result.total,{clave_operacion:checkout.clave_operacion,id_usuario:Number(account)})
      pago={metodo:method,estado:'confirmado',transaccionId:response.transaccionId,constancia:response.constancia}
      if(!hasValidSession()||getSessionUserId()!==account)return
      setCheckoutPayment(checkout.clave_operacion,pago)
     }catch(error){
      if((error.rechazado||error.noEnviado)&&hasValidSession()&&getSessionUserId()===account){
       pago=null;setCheckoutPayment(checkout.clave_operacion,null)
       checkout=syncCheckoutPayment(checkout.clave_operacion,await consultarEstadoPago(checkout.clave_operacion))
      }
      throw error
     }finally{form.elements.numeroTarjeta.value='';form.elements.cvv.value=''}
    }
    submit.textContent='Activando licencias…'
    const activated=await confirmarPagoPedido(checkout,pago.constancia)
    if(!hasValidSession()||getSessionUserId()!==account)return
    await showSuccess(activated,pago)
   }catch(error){
    if(error.rechazado&&!pago&&hasValidSession()&&getSessionUserId()===account)releaseCheckout(checkout.clave_operacion)
    if(error.rechazado&&!pago){
      showRejected(error.codigo==='FONDOS_INSUFICIENTES'&&method==='sinpe'?'La cuenta SINPE no tiene fondos suficientes':error.message)
      const cancel=rootElement.querySelector('[data-cancel-order]');if(cancel)cancel.disabled=checkout.pago_servidor?.cancelable!==true
    }else showFailure(error.message||'No fue posible confirmar el pago. Tu carrito se conserva.')
   }finally{
    submitting=false;submit.disabled=false
    submit.textContent=pago?.estado==='incierto'?'Consultar estado del pago':pago?.estado==='confirmado'?'Confirmar activación sin volver a pagar':'Reintentar pago'
   }
  })
 }
}
