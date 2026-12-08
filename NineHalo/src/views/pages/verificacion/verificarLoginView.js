import '../../../assets/css/authViews.css'

export function renderVerificarLoginView(needsSetup) {
  return `
    <main class="container auth-screen login-screen">
      <header class="auth-heading login-heading">
        <h1 class="auth-title">${needsSetup ? 'Vincula Google Authenticator' : 'Código de Google Authenticator'}</h1>
        <p class="auth-description">${needsSetup ? 'Abre Google Authenticator, toca + y escanea el código QR. Si usas el mismo dispositivo, ingresa la clave de configuración.' : 'Abre Google Authenticator e ingresa el código actual de seis dígitos.'}</p>
      </header>
      <section class="card auth-card login-card"><div class="card-body auth-card__body">
        ${needsSetup ? `
          <div data-enrollment class="text-center mb-3" hidden>
            <img class="img-fluid" width="200" height="200" alt="Código QR de Google Authenticator">
            <p class="mt-2 mb-1">Clave de configuración</p>
            <code class="text-break"></code>
          </div>
          <button data-qr-retry type="button" class="btn btn-outline-primary w-100 mb-2" hidden>Volver a cargar el QR</button>
        ` : ''}
        <p data-expiration role="status" class="small text-muted"></p>
        <p data-feedback role="alert"></p>
        <form data-login-code-form novalidate ${needsSetup ? 'hidden' : ''}>
          <label for="codigo-login" class="form-label">Código de seis dígitos</label>
          <input id="codigo-login" class="form-control mb-3" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
          <button type="submit" class="btn btn-primary w-100">${needsSetup ? 'Confirmar vinculación' : 'Verificar código'}</button>
        </form>
        <a class="btn btn-link w-100 mt-2" href="/login" data-link>Volver al inicio de sesión</a>
      </div></section>
    </main>`
}
