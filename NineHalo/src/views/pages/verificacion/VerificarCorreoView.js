import { renderBackLink } from '../../components/backLink.js'
import '../../../assets/css/authViews.css'

export function renderVerificarCorreo() {
    return `
    <main class="container auth-screen registro-screen">${renderBackLink('/login', 'Volver al inicio de sesión')}
      <header class="auth-heading registro-heading">
        <h1 class="auth-title">Verificar correo electrónico</h1>
        <p class="auth-description">Ingresa el código de 6 dígitos enviado a tu correo. Vence en 5 minutos desde su emisión.</p>
      </header>
      <section class="card auth-card registro-card" aria-label="Verificar correo">
        <div class="card-body auth-card__body">
          <p data-verification-expiry role="status"></p>
          <div class="alert" data-verification-feedback role="alert" hidden></div>
          <form data-verification-form novalidate>
            <label class="form-label" for="codigo-registro">Código de verificación</label>
            <input class="form-control" id="codigo-registro" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
            <button class="auth-submit mt-3" data-verification-submit type="submit">Verificar correo</button>
          </form>
        </div>
      </section>
    </main>
  `
}
