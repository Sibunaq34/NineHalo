import { escapeHtml, formatDolares } from '../../utils/licenseUtils.js'
import { formatColones } from '../../services/tipoCambioService.js'

export function renderFacturaResumen(details, { issued = false } = {}) {
  return `<section class="checkout-bill ${issued ? 'checkout-bill--issued' : ''}" aria-label="Factura">
    <h2>Factura</h2>
    <ul>${details.items.map(item => `<li><span><strong>${item.cantidad} × ${escapeHtml(item.nombre)}</strong><small>${formatColones(item.subtotal_crc / item.cantidad)} por licencia</small></span><b>${formatColones(item.subtotal_crc)}</b></li>`).join('')}</ul>
    ${details.subtotal_usd!=null?`<p>Subtotal: ${formatDolares(details.subtotal_usd)} USD</p><p>Descuento${details.cupon?' ('+escapeHtml(details.cupon)+')':''}: −${formatDolares(details.descuento_usd||0)} USD</p>`:''}
    <div class="checkout-bill__total"><span>${issued ? 'Total' : 'Total estimado'}</span><strong>${formatColones(details.total_crc)}</strong></div>
    <p class="checkout-bill__charge">${issued ? 'Pagado' : 'Importe a cobrar'}: <strong>${formatDolares(details.total_usd)} USD</strong></p>
    <p class="checkout-bill__rate">USD 1 = ${formatColones(details.tipo_cambio)}${details.cambio_provisional ? ' · Referencia provisional del pedido' : ' · BCCR'+(details.fecha_tipo_cambio ? ' · '+escapeHtml(details.fecha_tipo_cambio) : '')}</p>
  </section>`
}
export function renderFacturaDocumento(invoice) {
  const details = invoice.detalle
  const date = new Date(invoice.fecha_utc)
  return `<section class="card checkout-card"><div class="card-body">
    <div class="receipt-heading"><span class="receipt-brand">Nine Halo</span><span class="badge text-bg-success">Pagada</span></div>
    <p class="receipt-number">${escapeHtml(invoice.numero)}</p>
    <p class="small text-muted">${escapeHtml(Number.isNaN(date.getTime()) ? invoice.fecha_utc : date.toLocaleString('es-CR'))}</p>
    <dl class="receipt-customer"><dt>A nombre de</dt><dd>${escapeHtml(details.nombre)}</dd>${details.ubicacion ? `<dt>Ubicación</dt><dd>${escapeHtml(details.ubicacion)}</dd>` : ''}${details.direccion ? `<dt>Dirección</dt><dd>${escapeHtml(details.direccion)}</dd>` : ''}</dl>
    ${renderFacturaResumen(details, { issued: true })}
    <dl class="receipt-payment"><div><dt>Método</dt><dd>${escapeHtml(({ tarjeta: 'Tarjeta', sinpe: 'SINPE', paypal: 'PayPal' })[details.metodo] || details.metodo)}</dd></div><div><dt>Transacción</dt><dd>${escapeHtml(invoice.transaccion)}</dd></div></dl>
    <p class="small text-muted mb-0">Conserva el número de factura para consultar esta compra o solicitar ayuda.</p>
  </div></section>`
}
