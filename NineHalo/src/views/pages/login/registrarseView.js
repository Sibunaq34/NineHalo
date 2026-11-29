import '../../../assets/css/authViews.css'

export function renderRegistrar() {
  return `
    <main class="container auth-screen registro-screen">
      <a class="button-icon login-back" href="/login" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="auth-heading registro-heading">
        <h1 class="auth-title">Crear Cuenta</h1>
        <p class="auth-description">Completa los campos para crear tu cuenta. Te enviaremos un código para verificar tu correo electrónico.</p>
      </header>
      <section class="card auth-card registro-card" aria-label="Formulario de registro">
        <div class="card-body auth-card__body">
          <div class="alert" data-register-feedback role="status" aria-live="polite" tabindex="-1" hidden></div>
          <form class="registro-form" data-register-form novalidate>
            <div class="mb-3 auth-fields">
              <label class="form-label" for="id">Identificación</label>
              <input type="text" class="form-control" id="id" name="id" placeholder="Identificación"
                inputmode="numeric" autocomplete="off" maxlength="9" required aria-describedby="id-error tse-status">
              <div class="invalid-feedback" id="id-error"></div><p id="tse-status" role="status" aria-live="polite" hidden></p>

              <label class="form-label" for="nombre">Nombre</label>
              <input class="form-control" type="text" id="nombre" name="nombre" placeholder="Nombre"
                readonly maxlength="100" autocomplete="given-name" required aria-describedby="nombre-error">
              <div class="invalid-feedback" id="nombre-error"></div>

              <label class="form-label" for="apellidos">Apellidos</label>
              <input class="form-control" type="text" id="apellidos" name="apellidos" placeholder="Apellidos"
                readonly maxlength="100" autocomplete="family-name" required aria-describedby="apellidos-error">
              <div class="invalid-feedback" id="apellidos-error"></div>

              <label class="form-label" for="telefono">Teléfono</label>
              <input class="form-control" type="text" inputmode="numeric" id="telefono" name="telefono"
                placeholder="Teléfono" maxlength="20" autocomplete="tel" required aria-describedby="telefono-error">
              <div class="invalid-feedback" id="telefono-error"></div>

              <label class="form-label" for="correo">Correo electrónico</label>
              <input class="form-control" type="email" id="correo" name="correo" placeholder="Correo electrónico"
                maxlength="150" autocomplete="email" required aria-describedby="correo-error">
              <div class="invalid-feedback" id="correo-error"></div>

              <label class="form-label" for="password">Contraseña</label>
              <input class="form-control" type="password" id="password" name="password" placeholder="Contraseña"
                minlength="8" maxlength="16" autocomplete="new-password" required aria-describedby="password-error">
              <div class="invalid-feedback" id="password-error"></div>
            </div>
            <fieldset class="registro-ubicacion">
              <legend>Ubicación</legend>
              <p class="text-muted">Selecciona tu país para continuar con las siguientes opciones.</p>
              ${[['id_pais', 'País'], ['id_provincia', 'Provincia'], ['id_canton', 'Cantón'], ['id_distrito', 'Distrito']].map(([name, label], index) => `
                <div class="ubicacion-field mb-3" data-location-field="${name}" ${index ? 'hidden' : ''}>
                  <label class="form-label" for="${name}">${label}</label>
                  <select class="form-select" id="${name}" name="${name}" required disabled aria-describedby="${name}-error">
                    <option value="">Selecciona una opción</option>
                  </select>
                  <div class="invalid-feedback" id="${name}-error"></div>
                </div>
              `).join('')}
              <p class="small" data-location-status role="status" aria-live="polite"></p>
              <button class="btn btn-outline-primary btn-sm mb-3" type="button" data-location-retry hidden>Reintentar carga</button>
            </fieldset>
            <aside class="informacion" aria-labelledby="registro-requisitos-title">
              <h2 id="registro-requisitos-title">Requisitos de contraseña</h2>
              <ul>
                <li>Mínimo 8 caracteres</li>
                <li>Máximo 16 caracteres</li>
                <li>Al menos 1 número y una letra mayúscula</li>
              </ul>
            </aside>
            <button class="auth-submit" type="submit" data-register-submit>Registrarse</button>
          </form>
        </div>
      </section>
    </main>
  `
}
