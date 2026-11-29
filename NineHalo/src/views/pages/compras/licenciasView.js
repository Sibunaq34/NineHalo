import { escapeHtml, formatDolares } from '../../../utils/licenseUtils.js'

export function renderAvisoCompraSinSesion() {
  return `
    <section class="container py-4 purchase-login-prompt" aria-labelledby="purchase-login-title">
      <div class="alert alert-info text-center mx-auto" role="status">
        <h1 class="h4 alert-heading" id="purchase-login-title">Inicia sesión para continuar</h1>
        <p>Para continuar con la compra, debes iniciar sesión o crear una cuenta en NineHalo.</p>
        <div class="d-flex flex-column flex-sm-row justify-content-center gap-2 mt-3">
          <a class="btn btn-primary" href="/login" data-link>Iniciar sesión</a>
          <a class="btn btn-outline-primary" href="/registrar" data-link>Registrarse</a>
        </div>
      </div>
    </section>
  `
}


export function renderLicencias({
                                  status = 'loading',
                                  licenses = [],
                                  licenciaActual = null,
                                  error = '',
                                } = {}) {
  let content

  if (status === 'loading') {
    content = `
      <div class="alert alert-info text-center" role="status" aria-live="polite">
        <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        Cargando licencias...
      </div>
    `
  } else if (status === 'error') {
    content = `
      <div class="alert alert-danger text-center" role="alert">
        <p>${escapeHtml(error)}</p>
        <button type="button" class="btn btn-outline-danger" data-license-retry>
          Reintentar
        </button>
      </div>
    `
  } else if (licenses.length === 0) {
    if (licenciaActual) {
      content = `
        <div class="alert alert-success text-center" role="status">
          <i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i>
          Ya cuentas con la última versión de la licencia:
          <strong>${escapeHtml(licenciaActual.nombre)}</strong>.
        </div>
      `
    } else {
      content = `
        <p class="alert alert-info text-center" role="status">
          No hay licencias disponibles en este momento.
        </p>
      `
    }
  } else {
    const buttonText = 'Agregar al carrito'

    const cards = licenses.map((license) => `
      <div class="col-md-4">
        <article class="card h-100 shadow-sm">
          <div class="card-body text-center d-flex flex-column">
            <h2 class="card-title">
              ${escapeHtml(license.nombre)}
            </h2>

            <h3 class="my-3">
              ${formatDolares(license.precio)}
            </h3>

            <p class="fw-semibold">Incluye:</p>

            ${license.detalles.length
        ? `
                <ul class="text-start">
                  ${license.detalles.map((detail) => `
                    <li>${escapeHtml(detail)}</li>
                  `).join('')}
                </ul>
              `
        : `
                <p class="text-muted">
                  No hay detalles disponibles para este plan.
                </p>
              `
    }

            <button
              type="button"
              class="btn btn-primary btn-comprar mt-auto"
              data-license-id="${license.id_licencia}">
              ${buttonText}
            </button>
          </div>
        </article>
      </div>
    `).join('')

    content = `
      ${licenciaActual
        ? `
          <div class="alert alert-info text-center mb-4" role="status">
            Tu licencia actual es:
            <strong>${escapeHtml(licenciaActual.nombre)}</strong>.
            Puedes actualizar a una licencia superior.
          </div>
        `
        : ''
    }

      <div class="row justify-content-center g-4">
        ${cards}
      </div>
    `
  }

  return `
    <main class="container py-4">
      <div class="text-center mb-5">
        <h1>Licencias NineHalo</h1>
        <p class="text-muted">
          ${licenciaActual
      ? 'Consulta las opciones disponibles para actualizar tu licencia.'
      : 'Selecciona la licencia que deseas adquirir.'}
        </p>
      </div>

      <div data-cart-feedback tabindex="-1" role="status" aria-live="polite" hidden></div>${content}
    </main>
  `
}

