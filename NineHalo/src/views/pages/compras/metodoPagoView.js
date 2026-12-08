import '../../../assets/css/authViews.css'
import '../../../assets/css/carritoView.css'
import { renderBackLink } from '../../components/backLink.js'
import { escapeHtml, formatDolares } from '../../../utils/licenseUtils.js'
import { getTipoCambio, convertirColones, formatColones } from '../../../services/tipoCambioService.js'
import { orderTotal } from './carritoView.js'

export const paymentMethods = {
  tarjeta: { title: 'Tarjeta', description: 'Visa, Mastercard o American Express', icon: 'credit-card-2-front' },
  sinpe: { title: 'SINPE', description: 'Paga con tu número de teléfono', icon: 'phone' },
  paypal: { title: 'PayPal', description: 'Continúa con tu cuenta PayPal', icon: 'paypal' }
}

export function renderMetodoPago(checkout) {
  const quote = getTipoCambio(), usd = checkout.resumen_pedido?.total ?? orderTotal(checkout.items)
  const pendingMethod = checkout.pago?.metodo || (checkout.pago ? 'tarjeta' : null)
  return `<main class="container checkout-screen checkout-mobile-screen">
    ${renderBackLink('/carrito', 'Volver al carrito')}
    <header class="cart-heading"><div><p class="checkout-step">PASO 1 DE 2</p><h1>¿Cómo quieres pagar?</h1><p>Selecciona tu método de pago.</p></div></header>
    <div class="alert alert-info checkout-exchange" role="note"><i class="bi bi-currency-exchange" aria-hidden="true"></i><div><strong>USD 1 = ${formatColones(quote.venta)}</strong><p>${quote.provisional ? 'Referencia guardada de un pedido anterior.' : 'Tipo de cambio de venta del BCCR · '+escapeHtml(quote.fecha)} </p></div></div>
    <section class="card checkout-card checkout-mini-summary" aria-label="Resumen de compra"><div class="card-body">${checkout.resumen_pedido?.descuento>0?`<span>Subtotal: ${formatDolares(checkout.resumen_pedido?.subtotal??usd)} · Descuento: −${formatDolares(checkout.resumen_pedido?.descuento??0)}</span>` : ''}<span>Total en colones</span><strong>${formatColones(convertirColones(usd, quote))}</strong><small>${checkout.items.reduce((sum, item) => sum + item.cantidad, 0)} licencias · Cobro actual: ${formatDolares(usd)} USD</small></div></section>
    ${checkout.ultimo_rechazo&&!pendingMethod?`<p class="alert alert-warning" role="status">${escapeHtml(checkout.ultimo_rechazo.mensaje)}</p>`:''}
    ${pendingMethod ? '<p class="alert alert-warning small mt-3" role="status">Este pedido tiene un pago en curso. Continúa con el mismo método para revisar su resultado.</p>' : ''}
    <nav class="checkout-methods" aria-label="Métodos de pago">${Object.entries(paymentMethods).map(([method, data]) => {
      const blocked = pendingMethod && pendingMethod !== method
      const content = `<span class="checkout-method__icon"><i class="bi bi-${data.icon}" aria-hidden="true"></i></span><span class="checkout-method__copy"><strong>${data.title}</strong><span>${blocked ? 'Hay otro pago en curso' : data.description}</span></span><i class="bi bi-chevron-right" aria-hidden="true"></i>`
      return blocked ? `<div class="checkout-method checkout-method--disabled" aria-disabled="true">${content}</div>` : `<a class="checkout-method" href="/compra/${method}" data-link aria-label="${escapeHtml(pendingMethod ? `Revisar pago con ${data.title}` : `Pagar con ${data.title}`)}">${content}</a>`
    }).join('')}</nav>
  </main>`
}
