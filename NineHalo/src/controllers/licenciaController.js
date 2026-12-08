import { getLicenciasCompradas } from '../services/licenciaService.js'
import { getSessionUserId, hasValidSession } from '../services/sessionService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderMisLicencias, renderFiltrosLicencias, renderPaginaLicencias } from '../views/pages/compras/misLicenciasView.js'
import { escapeHtml } from '../utils/licenseUtils.js'

export function licenciaController(root, navigate) {
  return { render }

  function render() {
    const actor = getSessionUserId()
    const paint = content => { root.innerHTML = renderMainLayout(renderMisLicencias(content)) }
    if (!hasValidSession() || !actor) {
      paint('<p>Inicia sesión para consultar tus licencias.</p><a class="btn btn-primary" href="/login" data-link>Iniciar sesión</a>')
      return
    }

    paint(renderFiltrosLicencias())
    const form = root.querySelector('[data-license-filters]')
    const results = root.querySelector('[data-license-results]')
    const { idLicencia, desde, hasta } = form.elements
    let filters = {}
    let generation = 0

    function validateDates() {
      const reversed = desde.value && hasta.value && desde.valueAsNumber > hasta.valueAsNumber
      hasta.setCustomValidity(reversed ? 'La fecha final debe ser igual o posterior a la inicial.' : '')
    }

    form.addEventListener('input', validateDates)
    form.addEventListener('submit', event => {
      event.preventDefault()
      validateDates()
      if (!form.reportValidity()) return
      filters = { idLicencia: idLicencia.value, desde: desde.value, hasta: hasta.value }
      loadPage(1)
    })
    form.querySelector('[data-license-clear]').addEventListener('click', () => {
      form.reset()
      validateDates()
      filters = {}
      loadPage(1)
    })

    return loadPage(1)

    async function loadPage(pagina) {
      const request = ++generation
      const query = { ...filters, pagina }
      const isCurrent = () => request === generation && results.isConnected && window.location.pathname === '/licencia' &&
        hasValidSession() && getSessionUserId() === actor
      results.innerHTML = '<p role="status">Cargando tus licencias…</p>'

      try {
        const page = await getLicenciasCompradas(query)
        if (!isCurrent()) return

        const selectedType = idLicencia.value
        idLicencia.replaceChildren(new Option('Todos los tipos', ''),
          ...page.tipos.map(type => new Option(type.nombre, type.idLicencia)))
        idLicencia.value = selectedType
        if (idLicencia.selectedIndex < 0) idLicencia.value = ''

        results.innerHTML = renderPaginaLicencias(page, Boolean(query.idLicencia || query.desde || query.hasta))
        results.querySelectorAll('[data-license-page]:enabled').forEach(button => {
          button.addEventListener('click', () => loadPage(Number(button.dataset.licensePage)))
        })
        results.querySelectorAll('[data-refund-license]').forEach(button => {
          button.addEventListener('click', () => {
            if (!isCurrent()) return
            const license = page.licencias[Number(button.dataset.refundLicense)]
            navigate('/crear-ticket', {
              refund: { actor, purchaseId: license.idCompra, invoice: license.numeroFactura },
            })
          })
        })
      } catch (error) {
        if (!isCurrent()) return
        results.innerHTML = `<p class="alert alert-danger" role="alert">${escapeHtml(error.message)}</p><button class="btn btn-primary" type="button" data-license-retry>Reintentar</button>`
        results.querySelector('[data-license-retry]').addEventListener('click', () => loadPage(pagina))
      }
    }
  }
}
