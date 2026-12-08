import '../../../assets/css/authViews.css'

export function renderLoginView() {
  return `
    <main class="container auth-screen login-screen">
      <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="auth-heading login-heading">
        <h1 class="auth-title">Iniciar Sesión</h1>
        <p class="auth-description">Ingrese su correo y contraseña</p>
      </header>
      <section class="card auth-card login-card" aria-label="Formulario de inicio de sesión">
        <div class="card-body auth-card__body">
          <form class="login-form" data-login-form>
            <div class="auth-fields">
              <input type="email" class="form-control" id="correo" autocomplete="username" maxlength="150" required placeholder="Correo electrónico *">
              <input type="password" class="form-control" id="contrasena" autocomplete="current-password" required placeholder="Contraseña *">
            </div>
            <button class="button-icon auth-submit" type="submit">Continuar</button>
            <p class="text-center"><a href="/recuperar-contrasena" data-link>Olvidé mi contraseña</a></p>
            <p class="login-register">¿No tienes cuenta? <a class="link-offset-2 link-underline link-underline-opacity-0" href="/registrar" data-link>Regístrate</a></p>
          </form>
        </div>
      </section>
    </main>
  `
}
