import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderBackLink } from '../views/components/backLink.js'
import { renderFacturaDocumento } from '../views/components/factura.js'
import { renderCompraState } from '../views/pages/compras/formularioCompraView.js'
import { leerResultadoCompra, guardarResultadoCompra, obtenerFactura, obtenerFacturas } from '../services/facturaService.js'
import { hasValidSession, getSessionUserId } from '../services/sessionService.js'
import { escapeHtml, formatDolares } from '../utils/licenseUtils.js'

export function resultadoCompraController(root, navigate, historyView = false) {
  return { render }
  async function render() {
    if (!hasValidSession()) { root.innerHTML = renderMainLayout(renderCompraState('Inicia sesión', 'Inicia sesión para consultar tu factura.', { href: '/login', linkText: 'Ir al inicio de sesión' })); return }
    const result = leerResultadoCompra(), actor = getSessionUserId()
    if (!result?.key) { root.innerHTML = renderMainLayout(renderCompraState('No hay una compra seleccionada', 'Puedes consultar tus compras en Mis facturas.', { href: '/facturas', linkText: 'Ir a mis facturas' })); return }
    const frame = body => renderMainLayout(`<main class="container checkout-screen checkout-mobile-screen">${renderBackLink(historyView ? '/facturas' : '/', historyView ? 'Volver a mis facturas' : 'Volver al inicio')}${body}</main>`)
    if (result.status === 'error' && !historyView) {
      root.innerHTML = frame(`<section class="card checkout-card"><div class="card-body purchase-result purchase-result--error"><i class="bi bi-exclamation-circle" aria-hidden="true"></i><h1>${result.paid ? 'Falta confirmar tu compra' : 'No pudimos confirmar la compra'}</h1><p>${escapeHtml(result.message)}</p>${result.paid ? '<p>El pago ya fue recibido. Revisa su confirmación sin volver a pagar.</p>' : '<p>Tu carrito se conserva. Revisa el resultado antes de intentar otro pago.</p>'}<a class="btn btn-primary btn-primary-action w-100" href="/compra/${['tarjeta', 'sinpe', 'paypal'].includes(result.method) ? result.method : 'tarjeta'}" data-link>${result.paid ? 'Confirmar compra sin volver a pagar' : 'Revisar pago'}</a><a class="btn btn-outline-primary w-100" href="/facturas" data-link>Mis facturas</a></div></section>`)
      return
    }
    root.innerHTML = frame('<p role="status">Consultando la factura guardada…</p>')
    const marker = root.firstElementChild
    try {
      const invoice = await obtenerFactura(result.key)
      if (!marker.isConnected || !hasValidSession() || getSessionUserId() !== actor) return
      const heading = historyView ? '<h1 class="h4 mb-3">Tu factura</h1>' : `
        <header class="purchase-result purchase-result--success">
          <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
          <h1>Pago exitoso</h1>
          <p>Tu compra fue confirmada y tus licencias ya están activas.</p>
        </header>
        <section class="card checkout-card mb-3" aria-labelledby="purchase-next-steps">
          <div class="card-body">
            <h2 class="mb-2" id="purchase-next-steps">¿Qué sigue?</h2>
            <p class="mb-0">Ve al sistema anticheat e inserta la licencia comprada.</p>
          </div>
        </section>`
      root.innerHTML = frame(`${heading}${renderFacturaDocumento(invoice)}<div class="receipt-actions"><a class="btn btn-primary btn-primary-action w-100" href="/licencia" data-link>Ver mis licencias</a><a class="btn btn-outline-primary w-100" href="/facturas" data-link>Mis facturas</a><a class="btn btn-link" href="/crear-ticket" data-invoice-help data-link>Solicitar ayuda con esta compra</a></div>`)
      root.querySelector('[data-invoice-help]').addEventListener('click',()=>{
        sessionStorage.setItem('ninehalo.claim-invoice.'+actor,invoice.numero)
      })
    } catch (error) {
      if (!marker.isConnected) return
      root.innerHTML = frame(`<section class="card checkout-card"><div class="card-body"><h1 class="h5">No pudimos mostrar la factura</h1><p role="alert">${escapeHtml(error.message)}</p><p>Esta consulta no realiza cargos.</p><button class="btn btn-primary w-100" data-receipt-retry>Volver a consultar</button></div></section>`)
      root.querySelector('[data-receipt-retry]').addEventListener('click', render)
    }
  }
}
export function facturasController(root, navigate) {
  return { render }
  async function render() {
    if (!hasValidSession()) { root.innerHTML = renderMainLayout(renderCompraState('Inicia sesión', 'Inicia sesión para consultar tus facturas.', { href: '/login' })); return }
    const actor = getSessionUserId()
    const frame = body => renderMainLayout(`<main class="container checkout-screen checkout-mobile-screen">${renderBackLink('/perfil', 'Volver al perfil')}<header class="cart-heading"><div><h1>Mis facturas</h1><p>Comprobantes guardados de tus compras.</p></div></header>${body}</main>`)
    root.innerHTML = frame('<p role="status">Cargando tus facturas…</p>')
    const marker = root.firstElementChild
    try {
      const invoices = await obtenerFacturas()
      if (!marker.isConnected || !hasValidSession() || getSessionUserId() !== actor) return
      root.innerHTML = frame(invoices.length ? `<div class="receipt-list">${invoices.map(invoice => `<button class="checkout-method receipt-list__item" type="button" data-invoice-key="${escapeHtml(invoice.clave_operacion)}"><i class="bi bi-receipt" aria-hidden="true"></i><span><strong>${escapeHtml(invoice.numero)}</strong><small>${escapeHtml(new Date(invoice.fecha_utc).toLocaleDateString('es-CR'))} · ${formatDolares(invoice.total_usd)} USD</small></span><i class="bi bi-chevron-right" aria-hidden="true"></i></button>`).join('')}</div>` : '<p class="alert alert-info">Todavía no tienes facturas de compras confirmadas.</p>')
      root.querySelectorAll('[data-invoice-key]').forEach(button => button.addEventListener('click', () => { guardarResultadoCompra({ status: 'success', key: button.dataset.invoiceKey }); navigate('/factura') }))
    } catch (error) {
      if (!marker.isConnected) return
      root.innerHTML = frame(`<p class="alert alert-warning" role="alert">${escapeHtml(error.message)}</p><button class="btn btn-primary" data-receipts-retry>Volver a consultar</button>`)
      root.querySelector('[data-receipts-retry]').addEventListener('click', render)
    }
  }
}
