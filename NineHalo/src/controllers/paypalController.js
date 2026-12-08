import { getPayPalConfig, cargarPayPal, crearOrdenPayPal, capturarOrdenPayPal } from '../services/paypalService.js'
import { registrarPedidoCarrito } from '../services/pedidoService.js'
import { markCheckoutSent } from '../services/carritoService.js'

export function conectarPayPal({ form, checkout, submit, isCurrent, getPayment, setPayment, setBusy, showError, onSuccess, refreshCancellation, beforeCreate }) {
  const section = form.querySelector('[data-paypal-section]')
  const status = section.querySelector('[data-paypal-status]')
  const target = section.querySelector('[data-paypal-buttons]')
  let buttons, loading = false, busy = false
  const selected = () => form.elements.metodo.value === 'paypal'
  const lockMethods = () => {
    const payment = getPayment()
    if (payment && payment.metodo !== 'paypal') {
      for (const radio of form.querySelectorAll('[name="metodo"]')) radio.disabled = true
      return
    }
    if (payment?.metodo === 'paypal') {
      for (const radio of form.querySelectorAll('[name="metodo"]')) radio.disabled = radio.value !== 'paypal'
      form.querySelector('[name="metodo"][value="paypal"]').checked = true
    }
  }
  function setWorking(value) {
    busy = value
    setBusy(value)
    for (const radio of form.querySelectorAll('[name="metodo"]')) radio.disabled = value
    lockMethods()
    submit.disabled = value
  }
  const fail = error => {
    if (!isCurrent()) return
    setWorking(false)
    update()
    showError(error.message || 'PayPal no pudo completar el pago. Revisa el resultado antes de intentar otro pago.')
  }
  async function capture() {
    if (busy || !isCurrent()) return
    setWorking(true)
    status.textContent = 'Confirmando pago y activando licencias…'
    try {
      const result = await capturarOrdenPayPal(checkout.clave_operacion)
      if (!isCurrent()) return
      if (result.estado !== 'ACTIVA' || !result.transaccion_id || !Array.isArray(result.compras) || !result.compras.length) throw new Error('La activación no pudo confirmarse. Vuelve a revisar este mismo pago.')
      setPayment({ ...getPayment(), metodo: 'paypal', estado: 'confirmado', transaccionId: result.transaccion_id })
      await onSuccess(result, { metodo: 'paypal', estado: 'confirmado', transaccionId: result.transaccion_id })
    } catch (error) {
      if (!isCurrent()) return
      setWorking(false)
      if (await refreshCancellation()) {
        status.textContent = 'PayPal todavía espera tu aprobación. Puedes volver a abrirlo o cancelar el pedido.'
      } else {
        fail(error)
      }
    }
    finally { if (isCurrent()) { setWorking(false); update() } }
  }
  async function update() {
    if (!isCurrent()) return
    lockMethods()
    const payment = getPayment()
    const active = selected()
    section.hidden = !active
    submit.hidden = active && payment?.metodo !== 'paypal'
    if (active && payment?.metodo === 'paypal') submit.textContent = 'Revisar pago PayPal y activar licencias'
    if (!active || buttons || loading) return
    loading = true
    status.textContent = 'Cargando PayPal…'
    try {
      const config = await getPayPalConfig()
      const sdk = await cargarPayPal(config)
      if (!isCurrent()) return
      status.textContent = config.environment === 'Sandbox' ? 'PayPal de prueba: utiliza tu cuenta Personal Sandbox. No se cobra dinero real.' : 'Paga de forma segura con tu cuenta PayPal.'
      buttons = sdk.Buttons({
        fundingSource: sdk.FUNDING.PAYPAL,
        style: { layout: 'vertical', label: 'pay', shape: 'rect' },
        onClick(_data, actions) {
          if (busy || !isCurrent() || !form.reportValidity()) return actions.reject()
          return actions.resolve()
        },
        async createOrder() {
          if (!isCurrent()) throw new Error('La sesión cambió. Inicia sesión nuevamente.')
          setWorking(true)
          try {
            markCheckoutSent(checkout.clave_operacion)
            const order = await registrarPedidoCarrito(checkout)
            if (!isCurrent()) throw new Error('La sesión cambió.')
            if (order.estado === 'ACTIVA') throw new Error('Este pedido ya está activo. Revisa tus licencias.')
            if(beforeCreate)await beforeCreate()
            if(!isCurrent())throw new Error('La sesión cambió.')
            // Reserve this checkout for PayPal even when the create response is lost.
            setPayment({ metodo: 'paypal', estado: 'pendiente' })
            const result = await crearOrdenPayPal(checkout.clave_operacion)
            if (!isCurrent()) throw new Error('La sesión cambió.')
            if (!result.order_id) throw new Error('No se pudo confirmar la orden de PayPal.')
            setPayment({ metodo: 'paypal', estado: 'pendiente', orderId: result.order_id })
            lockMethods()
            return result.order_id
          } catch (error) { fail(error); throw error }
        },
        async onApprove() {
          setWorking(false)
          await capture()
        },
        async onCancel() {
          if (!isCurrent()) return
          setWorking(false)
          status.textContent = 'Cerraste PayPal. Consultando si puedes cancelar el pedido…'
          update()
          const cancelable = await refreshCancellation()
          if (!isCurrent() || busy) return
          status.textContent = cancelable
            ? 'Puedes cancelar el pedido o abrir PayPal nuevamente.'
            : 'Vuelve a revisar el estado del pago antes de cancelar el pedido.'
        },
        onError(error) { fail(error) }
      })
      if (!buttons.isEligible()) throw new Error('PayPal no está disponible en este navegador.')
      await buttons.render(target)
    } catch (error) {
      if (buttons) { try { await buttons.close() } catch { /* SDK cleanup only. */ } buttons = null }
      if (isCurrent()) status.textContent = error.message
    } finally { loading = false }
  }
  form.addEventListener('change', update)
  update()
  return { capture }
}
