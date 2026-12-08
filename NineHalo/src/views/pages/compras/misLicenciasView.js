import '../../../assets/css/carritoView.css'
import { escapeHtml, formatDolares } from '../../../utils/licenseUtils.js'
import { renderBackLink } from '../../components/backLink.js'
import { renderLicenseDescription } from '../../components/licenseDescription.js'

const dateFormat = new Intl.DateTimeFormat('es-CR', { dateStyle: 'long', timeZone: 'UTC' })

function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? 'Sin fecha registrada' : dateFormat.format(date)
}

export function renderMisLicencias(content) {
  return `
    <section class="container checkout-screen py-4 py-md-5" aria-labelledby="mis-licencias-title">
      ${renderBackLink('/perfil', 'Volver al perfil')}
      <header class="cart-heading"><h1 id="mis-licencias-title">Mis licencias</h1></header>
      ${content}
    </section>
  `
}

export function renderFiltrosLicencias() {
  return `
    <form class="card checkout-card mb-4" aria-label="Filtrar licencias compradas" data-license-filters>
      <div class="card-body">
        <div class="row g-3">
          <div class="col-12 col-md-4">
            <label class="form-label" for="license-type">Tipo de licencia</label>
            <select class="form-select" id="license-type" name="idLicencia">
              <option value="">Todos los tipos</option>
            </select>
          </div>
          <div class="col-12 col-sm-6 col-md-4">
            <label class="form-label" for="license-from">Compra desde</label>
            <input class="form-control" type="date" id="license-from" name="desde" min="1000-01-01" max="9999-12-31">
          </div>
          <div class="col-12 col-sm-6 col-md-4">
            <label class="form-label" for="license-to">Compra hasta</label>
            <input class="form-control" type="date" id="license-to" name="hasta" min="1000-01-01" max="9999-12-31">
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2 mt-3">
          <button class="btn btn-primary btn-primary-action" type="submit">Buscar</button>
          <button class="btn btn-outline-primary" type="button" data-license-clear>Limpiar filtros</button>
        </div>
      </div>
    </form>
    <div data-license-results></div>
  `
}

export function renderPaginaLicencias({ licencias, pagina, tieneSiguiente }, filtered) {
  const cards = licencias.length
    ? `<div class="row g-3">${licencias.map(renderLicenciaComprada).join('')}</div>`
    : `<p class="alert alert-info" role="status">${filtered
      ? 'No hay licencias que coincidan con estos filtros.'
      : 'No hay licencias en esta página.'}</p>`

  if (pagina === 1 && !tieneSiguiente) return licencias.length || filtered
    ? cards : '<p class="alert alert-info" role="status">Aún no tienes licencias compradas.</p>'

  return `${cards}
    <nav class="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-4" aria-label="Paginación de Mis licencias">
      <button class="btn btn-outline-primary" type="button" data-license-page="${pagina - 1}" ${pagina === 1 ? 'disabled' : ''}>Anterior</button>
      <span role="status">Página ${pagina}</span>
      <button class="btn btn-outline-primary" type="button" data-license-page="${pagina + 1}" ${tieneSiguiente ? '' : 'disabled'}>Siguiente</button>
    </nav>`
}

export function renderLicenciaComprada(license, index) {
  return `
    <div class="col-12 col-lg-6">
      <article class="card checkout-card h-100">
        <div class="card-body d-flex flex-column">
          <h2 class="mb-2">${escapeHtml(license.nombre)}</h2>
          ${renderLicenseDescription(license.descripcion ?? '')}
          <dl class="row mt-3 mb-3">
            <dt class="col-sm-6">Fecha de compra</dt><dd class="col-sm-6">${formatDate(license.fechaCompra)}</dd>
            <dt class="col-sm-6">Fecha de vencimiento</dt><dd class="col-sm-6">${formatDate(license.fechaVencimiento)}</dd>
            <dt class="col-sm-6">Duración</dt><dd class="col-sm-6">${escapeHtml(license.duracionMeses)} meses</dd>
            <dt class="col-sm-6">Máximo de juegos</dt><dd class="col-sm-6">${escapeHtml(license.maxJuegos)}</dd>
            <dt class="col-sm-6">Precio pagado</dt><dd class="col-sm-6">${formatDolares(license.precio)} USD</dd>
            <dt class="col-sm-6">Factura</dt><dd class="col-sm-6 text-break">${escapeHtml(license.numeroFactura || 'Sin factura asociada')}</dd>
          </dl>
          ${license.numeroFactura ? `<button class="btn btn-danger mt-auto align-self-start" type="button" data-refund-license="${index}">Reembolsar</button>` : ''}
        </div>
      </article>
    </div>
  `
}
