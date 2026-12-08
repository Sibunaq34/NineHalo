import haloImage from '../../assets/images/halo-90.webp'
import '../../assets/css/homeView.css'
import { escapeHtml, formatDolares } from '../../utils/licenseUtils.js'
import { renderLicenseDescription } from '../components/licenseDescription.js'

export function renderHomeView(data, licenseState = {}) {
  const darkMode = document.documentElement.dataset.bsTheme === 'dark'
  return `
    <main class="container home-screen py-3 py-md-5">
      <header class="app-brand-header">
        <h1 class="app-brand">
          <img class="app-brand__icon" src="${haloImage}" alt="" width="45" height="45"> Nine Halo
        </h1>
        <button class="theme-toggle" type="button" data-theme-toggle aria-label="Modo oscuro" aria-pressed="${darkMode}">
          <span class="theme-toggle__icon" aria-hidden="true">
            <i class="bi bi-moon-stars-fill"></i><i class="bi bi-sun-fill"></i>
          </span>
        </button>
      </header>

      <div class="row justify-content-center">
        <div class="col-12 col-lg-9 col-xl-8">
          <section class="card home-card">
            <div class="card-body home-card__body">
              <h2 class="card-title home-card__title">${escapeHtml(data.title)}</h2>
              <p class="card-text home-card__description">${escapeHtml(data.description)}</p>

                <a
                  class="home-info-link"
                  href="http://localhost:63342/Emprendimiento/index.html?_ijt=je3v6vj575urrro8fvov41kj58&_ij_reload=RELOAD_ON_SAVE"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Más información
                </a>


                <div class="home-info-grid">
                  <a href="/estadisticas" data-link class="home-info-tile">
                    <i class="bi bi-bar-chart-line" aria-hidden="true"></i>
                    <p>Estadísticas</p>
                  </a>
                
                  <a href="/tickets" data-link class="home-info-tile">
                    <i class="bi bi-ticket-detailed" aria-hidden="true"></i>
                    <p>Tickets</p>
                  </a>
                
                  <a href="/perfil" data-link class="home-info-tile">
                    <i class="bi bi-person-circle" aria-hidden="true"></i>
                    <p>Perfil</p>
                  </a>
                </div>

            <div class="licencias-section">
            <div class="Noticias">
                <h2><i class="bi bi-megaphone"></i>¿Qué hay de nuevo?</h2>
                <p>¿Ya está disponible la nueva actualización 1.5, con esto mejoras de rendimiento y mejoras para el kernel de Linux 7.0. Ahora dectecta nuevos cheats que utilizan hypervisor y otras correcciones...</p>
                <a
                  class="home-info-link"
                  href="http://localhost:63342/Emprendimiento/index.html?_ijt=je3v6vj575urrro8fvov41kj58&_ij_reload=RELOAD_ON_SAVE"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Más información
                </a>
            </div>
              ${renderLicenseCatalog(licenseState)}
            </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  `
}

function renderLicenseCatalog(licenseState) {
  return `
    <section id="licencias-catalogo" aria-labelledby="licencias-title">
      <h2 id="licencias-title" class="licencias-title">Licencias</h2>
      <div data-cart-feedback tabindex="-1" role="status" aria-live="polite" hidden></div>
      ${renderLicenseState(licenseState)}
    </section>
  `
}

function renderLicenseState({
                              status = 'loading',
                              licenses = [],
                              licenciaActual = null,
                              error = '',
                            }) {
  if (status === 'loading') {
    return `
      <div class="alert alert-info text-center" role="status" aria-live="polite">
        <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        Cargando licencias...
      </div>
    `
  }

  if (status === 'error') {
    return `
      <div class="alert alert-danger text-center" role="alert">
        <p class="mb-2">${escapeHtml(error)}</p>
        <button type="button" class="btn btn-outline-danger" data-license-retry>
          Reintentar
        </button>
      </div>
    `
  }

  if (licenses.length === 0) {
    if (licenciaActual) {
      return `
        <div class="alert alert-success text-center" role="status">
          <i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i>
          Tu licencia actual tiene todos los beneficios
        </div>
      `
    }

    return `
      <p class="alert alert-info text-center" role="status">
        No hay licencias disponibles en este momento.
      </p>
    `
  }

  const buttonText = 'Agregar al carrito'

  const cards = licenses.map((license) => `
    <article class="licencia_plan">
      <h3>${escapeHtml(license.nombre)}</h3>

      <p class="license-price">
        ${formatDolares(license.precio)}
      </p>

      ${renderLicenseDescription(license.descripcion)}

      <div class="compra">
        <button
          type="button"
          data-purchase-action
          data-license-id="${license.id_licencia}">
          ${buttonText}
        </button>
      </div>
    </article>
  `).join('')

  return `
    ${licenciaActual
      ? `
        <div class="alert alert-info text-center mx-3" role="status">
          Tu licencia actual es:
          <strong>${escapeHtml(licenciaActual.nombre)}</strong>.
          Puedes actualizar a una licencia superior.
        </div>
      `
      : ''
  }

    <div class="licencias">
      ${cards}
    </div>
  `
}


/** Inserta el HTML generado en el elemento raíz de la aplicación. */
export function mountHomeView(rootElement, data) {
  rootElement.innerHTML = renderHomeView(data)
}

