import '../../../assets/css/authViews.css'
export function renderVerificarLoginView(method = 'email') {
  return `
    <main class="container auth-screen login-screen">
      <header class="auth-heading login-heading">
        <h1 class="auth-title">Código de verificación</h1>
        <p class="auth-description">${method === 'totp' ? 'Abre Google Authenticator e ingresa el código actual de seis dígitos.' : 'Ingresa el código de seis dígitos enviado a tu correo.'}</p>
      </header>
      <section class="card auth-card login-card"><div class="card-body auth-card__body">
        <form data-login-code-form>
          <label for="codigo-login" class="form-label">Código</label>
          <input id="codigo-login" class="form-control mb-2" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" required>
          <p data-expiration role="status" class="small text-muted"></p>
          <p data-feedback role="alert"></p>
          <button type="submit" class="btn btn-primary w-100">Verificar código</button>
          <a class="btn btn-link w-100 mt-2" href="/login/metodo" data-link>Elegir otro método</a>
        </form>
      </div></section>
    </main>`
}
