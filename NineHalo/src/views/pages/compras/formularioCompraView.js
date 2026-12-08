import '../../../assets/css/authViews.css'
import '../../../assets/css/carritoView.css'
import { renderPaymentFields } from '../../components/paymentFields.js'
import { renderBackLink } from '../../components/backLink.js'
import { renderFacturaResumen } from '../../components/factura.js'
import { escapeHtml, formatDolares } from '../../../utils/licenseUtils.js'
import { getTipoCambio, convertirColones } from '../../../services/tipoCambioService.js'
import { paymentMethods } from './metodoPagoView.js'
import { orderTotal } from './carritoView.js'

export function renderCompra(checkout, method = 'tarjeta') {
  const total = checkout.resumen_pedido?.total ?? orderTotal(checkout.items), quote = getTipoCambio(), payment = paymentMethods[method]
  const fields = renderPaymentFields(method)
  const paypal = fields.match(/<section[^>]*data-paypal-section[^>]*>[\s\S]*?<\/section>/)?.[0] || ''
  const summary = { subtotal_usd:checkout.resumen_pedido?.subtotal??total, descuento_usd:checkout.resumen_pedido?.descuento??0, cupon:checkout.resumen_pedido?.cupon, total_usd: total, total_crc: convertirColones(total, quote), tipo_cambio: quote.venta, cambio_provisional: quote.provisional, fuente_tipo_cambio: quote.fuente, fecha_tipo_cambio: quote.fecha,
    items: checkout.items.map(item => ({ nombre: item.nombre || `Licencia #${item.id_licencia}`, cantidad: item.cantidad, subtotal_crc: convertirColones(checkout.resumen_pedido?.items?.find(row=>row.id_licencia===item.id_licencia)?.total ?? Math.round(item.precio_unitario * 100) * item.cantidad / 100, quote) })) }
  return `<main class="container checkout-screen checkout-mobile-screen">
    ${renderBackLink('/compra', 'Volver a los métodos de pago')}
    <header class="cart-heading"><span class="cart-heading__icon"><i class="bi bi-${payment.icon}" aria-hidden="true"></i></span><div><p class="checkout-step">PASO 2 DE 2</p><h1>Pagar con ${payment.title}</h1><p>Completa tus datos y revisa el total.</p></div></header>
    <section class="card checkout-card"><div class="card-body">
      <form data-purchase-form novalidate>${fields.replace(paypal, '')}
        <div data-invoice-summary>${renderFacturaResumen(summary)}</div>
        <div class="form-check my-3"><input class="form-check-input" type="checkbox" id="checkout-confirm" required ${checkout.enviado ? 'checked' : ''}><label class="form-check-label" for="checkout-confirm">He revisado la factura y el importe a pagar.</label></div>
        ${paypal}
        <button class="btn btn-primary btn-primary-action w-100" type="submit" data-purchase-submit>${checkout.enviado ? 'Consultar y confirmar resultado' : `Pagar ${formatDolares(total)} USD`}</button>
        <div class="mt-3 mb-0" data-purchase-feedback role="status" aria-live="polite"></div>
      </form>
    </div></section>
  </main>`
}
export function renderCompraState(title, message, { href = '/carrito', linkText = 'Volver al carrito', retry = false } = {}) {
  return `<main class="container checkout-screen checkout-mobile-screen">${renderBackLink(href, linkText)}<section class="card cart-state"><div class="card-body"><h1 class="h4">${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>${retry ? '<button type="button" class="btn btn-primary" data-purchase-retry>Reintentar</button>' : ''}</div></section></main>`
}
