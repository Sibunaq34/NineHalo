import '../../assets/css/carritoView.css'
import '../../assets/css/authViews.css'
import '../../assets/css/perfilView.css'
import { renderUbicacionFields } from '../components/ubicacionFields.js'

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character])

export function renderPerfilView(profile) {
  // Un guion representa visualmente los null de la API sin inventar una licencia.
  const safe = Object.fromEntries(Object.entries(profile).map(([key, value]) => [key, escapeHtml(value ?? '—')]))
  const headingName = [profile.nombre, profile.apellidos].filter((value) => value && value !== 'No disponible').join(' ')

  return `
    <main class="container perfil-screen py-4 py-md-5">
      <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="perfil-heading">
        <div class="perfil-avatar" aria-hidden="true"><i class="bi bi-person"></i></div>
        <div class="perfil-heading__text">
          <h1>${escapeHtml(headingName || 'Perfil')}</h1>
          <p>${safe.correo}</p>
        </div>
      </header>

      <a class="checkout-method mb-3" href="/licencia" data-link><span class="checkout-method__icon"><i class="bi bi-key" aria-hidden="true"></i></span><span class="checkout-method__copy"><strong>Mis licencias</strong><span>Consulta sus detalles y fechas de vencimiento</span></span><i class="bi bi-chevron-right" aria-hidden="true"></i></a>
      <a class="checkout-method mb-3" href="/facturas" data-link><span class="checkout-method__icon"><i class="bi bi-receipt" aria-hidden="true"></i></span><span class="checkout-method__copy"><strong>Mis facturas</strong><span>Consulta tus compras y comprobantes</span></span><i class="bi bi-chevron-right" aria-hidden="true"></i></a>
      <section class="card perfil-card" aria-labelledby="perfil-personales-title">
        <div class="card-body">
          <h2 id="perfil-personales-title">Datos personales</h2>
          <dl class="perfil-details">
            <div><dt>Cédula</dt><dd>${safe.cedula}</dd></div>
            <div><dt>Nombre</dt><dd>${safe.nombre}</dd></div>
            <div><dt>Apellidos</dt><dd>${safe.apellidos}</dd></div><div><dt>Teléfono</dt><dd>${safe.telefono}</dd></div>
            <div><dt>Correo electrónico</dt><dd>${safe.correo}</dd></div>
          </dl>
        </div>
      </section>

      <section class="card perfil-card" aria-labelledby="perfil-ubicacion-title">
        <div class="card-body">
          <h2 id="perfil-ubicacion-title">Ubicación</h2>
          ${profile.id_distrito ? `<dl class="perfil-details">
            <div><dt>País</dt><dd>${safe.pais}</dd></div>
            <div><dt>${profile.pais === 'Nicaragua' ? 'Departamento / región' : profile.pais === 'Panamá' ? 'Provincia / comarca' : 'Provincia'}</dt><dd>${safe.provincia}</dd></div>
            <div><dt>${profile.pais === 'Nicaragua' ? 'Municipio' : profile.pais === 'Panamá' ? 'Distrito' : 'Cantón'}</dt><dd>${safe.canton}</dd></div>
            <div><dt>${profile.pais === 'Nicaragua' ? 'Barrio / comunidad' : profile.pais === 'Panamá' ? 'Corregimiento' : 'Distrito'}</dt><dd>${safe.distrito}</dd></div>
          </dl>` : '<p class="text-muted mb-0">Aún no has registrado una ubicación. Puedes agregarla en Editar perfil.</p>'}
        </div>
      </section>

      <section class="card perfil-card" aria-labelledby="perfil-licencia-title">
        <div class="card-body">
          <h2 id="perfil-licencia-title">Licencia</h2>
          <dl class="perfil-details perfil-details--license">
            <div><dt>Tipo de licencia</dt><dd>${safe.tipoLicencia}</dd></div>
            <div><dt>Fecha de vencimiento</dt><dd>${safe.fechaVencimiento}</dd></div>
          </dl>
        </div>
      </section>

      <section class="perfil-actions" aria-label="Opciones del perfil">
        <a class="perfil-action" href="/perfil/accesibilidad" data-link><i class="bi bi-universal-access" aria-hidden="true"></i>Accesibilidad<i class="bi bi-chevron-right" aria-hidden="true"></i></a>
        <button class="perfil-action" type="button" data-profile-action="edit"><i class="bi bi-pencil-square" aria-hidden="true"></i>Editar perfil<i class="bi bi-chevron-right" aria-hidden="true"></i></button>
        <a class="perfil-action" href="/perfil/autenticador" data-link><i class="bi bi-shield-lock" aria-hidden="true"></i>Google Authenticator<i class="bi bi-chevron-right" aria-hidden="true"></i></a>
        <button class="perfil-action" type="button" data-profile-action="password"><i class="bi bi-lock" aria-hidden="true"></i>Cambiar contraseña<i class="bi bi-chevron-right" aria-hidden="true"></i></button>
        <button class="perfil-action perfil-action--logout" type="button" data-profile-action="logout"><i class="bi bi-box-arrow-right" aria-hidden="true"></i>Cerrar sesión<i class="bi bi-chevron-right" aria-hidden="true"></i></button>
      </section>
      <div class="perfil-feedback" role="status" aria-live="polite" data-profile-feedback hidden></div>
      <section class="perfil-editor" data-profile-editor hidden></section>

      <div class="modal fade" tabindex="-1" aria-labelledby="profile-confirmation-title" aria-hidden="true" data-profile-confirmation>
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content perfil-confirmation">
            <div class="modal-header"><h2 class="modal-title fs-5" id="profile-confirmation-title">Confirmar cambios</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
            <div class="modal-body">¿Desea guardar los cambios realizados en su perfil?</div>
            <div class="modal-footer"><button type="button" class="btn btn-outline-secondary btn-cancelar" data-bs-dismiss="modal">Cancelar</button><button type="button" class="btn btn-primary" data-profile-confirm>Confirmar cambios</button></div>
          </div>
        </div>
      </div>
    </main>
  `
}

export function renderPerfilEditor(profile, mode) {
  if (mode === 'password') {
    return `<form class="card perfil-card perfil-editor__card" data-profile-form="password" novalidate><div class="card-body"><h2>Cambiar contraseña</h2><label class="form-label" for="profile-current-password">Contraseña actual</label><input class="form-control" id="profile-current-password" name="currentPassword" type="password" autocomplete="current-password" required><div class="invalid-feedback">Ingresa tu contraseña actual.</div><label class="form-label" for="profile-new-password">Nueva contraseña</label><input class="form-control" id="profile-new-password" name="newPassword" type="password" autocomplete="new-password" required><div class="invalid-feedback">Ingresa una contraseña nueva.</div><button class="auth-submit mt-3" type="submit">Solicitar cambio</button><button class="btn btn-cancelar mt-2 w-100" type="button" data-profile-action="cancel">Cancelar</button></div></form>`
  }
  return `<form class="card perfil-card perfil-editor__card" data-profile-form="edit"><div class="card-body"><h2>Editar perfil</h2><label class="form-label" for="profile-name">Nombre</label><input class="form-control" id="profile-name" name="nombre" maxlength="100" value="${escapeHtml(profile.nombre === 'No disponible' ? '' : profile.nombre)}" required><label class="form-label" for="profile-surnames">Apellidos</label><input class="form-control" id="profile-surnames" name="apellidos" maxlength="100" value="${escapeHtml(profile.apellidos === 'No disponible' ? '' : profile.apellidos)}" required><label class="form-label" for="profile-email">Correo electrónico</label><input class="form-control" id="profile-email" name="correo" type="email" maxlength="150" value="${escapeHtml(profile.correo === 'No disponible' ? '' : profile.correo)}" required>${renderUbicacionFields()}<button class="auth-submit mt-3" type="submit">Guardar cambios</button><button class="btn btn-cancelar mt-2 w-100" type="button" data-profile-action="cancel">Cancelar</button></div></form>`
}

export function renderPerfilLoading() {
  return `<main class="container perfil-screen py-4 py-md-5"><section class="card perfil-card"><div class="card-body text-center py-5" role="status"><span class="spinner-border text-primary" aria-hidden="true"></span><p class="mt-3 mb-0">Cargando la información de tu cuenta...</p></div></section></main>`
}
export function renderPerfilError(message) {
  return `<main class="container perfil-screen py-4 py-md-5"><section class="card perfil-card"><div class="card-body text-center py-5"><i class="bi bi-exclamation-triangle text-danger fs-2" aria-hidden="true"></i><h1 class="h4 mt-3">No se pudo cargar tu perfil</h1><p role="alert">${escapeHtml(message)}</p><button class="btn btn-primary" type="button" data-profile-retry>Intentar de nuevo</button><a href="/" data-link class="button-icon login-back" aria-label="Volver al inicio"><i class="bi bi-arrow-left" aria-hidden="true"></i></a></div></section></main>`
}

