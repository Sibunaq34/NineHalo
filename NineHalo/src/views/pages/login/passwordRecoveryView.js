import { renderBackLink } from '../../components/backLink.js'
import '../../../assets/css/authViews.css'

export function renderPasswordRecoveryView() {
  return `<main class="container auth-screen login-screen">${renderBackLink('/login', 'Volver al inicio de sesión')}
    <header class="auth-heading"><h1 class="auth-title">Recuperar contraseña</h1><p>Elige cómo verificar tu identidad.</p></header>
    <section class="card auth-card"><div class="card-body auth-card__body">
      <form data-recovery-form>
        <label for="recovery-email">Correo de tu cuenta</label>
        <input class="form-control mb-3" id="recovery-email" name="correo" type="email" autocomplete="email" maxlength="150" required>
        <fieldset><legend class="fs-6">Método de recuperación</legend>
          <label class="d-block mb-2"><input type="radio" name="metodo" value="authenticator" checked> Google Authenticator</label>
          <label class="d-block mb-3"><input type="radio" name="metodo" value="questions"> Preguntas de verificación</label>
        </fieldset>
        <div data-authenticator-fields>
          <p class="small">Usa la app que vinculaste previamente a tu cuenta.</p>
          <label for="recovery-code">Código de seis dígitos</label>
          <input class="form-control mb-3" id="recovery-code" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
        </div>
        <fieldset data-question-fields hidden disabled>
          <legend class="fs-6">Responde correctamente ambas preguntas</legend>
          <label for="recovery-id">¿Cuál es tu identificación?</label>
          <input class="form-control mb-3" id="recovery-id" name="identificacion" maxlength="100" autocomplete="off" required>
          <label for="recovery-phone">¿Cuál es tu teléfono registrado?</label>
          <input class="form-control mb-3" id="recovery-phone" name="telefono" type="tel" inputmode="numeric" maxlength="100" autocomplete="off" required>
        </fieldset>
        <p data-recovery-feedback role="status" aria-live="polite"></p>
        <button class="btn btn-primary w-100" type="submit">Verificar y continuar</button>
      </form>
    </div></section></main>`
}

export function renderRecoveredPasswordView(authorized) {
  return `<main class="container auth-screen login-screen">${renderBackLink('/login', 'Volver al inicio de sesión')}<header class="auth-heading"><h1 class="auth-title">Cambiar contraseña</h1></header>
    <section class="card auth-card"><div class="card-body auth-card__body">
    ${authorized ? `<p>Identidad verificada. Crea una contraseña nueva en los próximos diez minutos.</p>
      <form data-reset-form>
        <label for="reset-password">Nueva contraseña</label>
        <input class="form-control mb-3" id="reset-password" name="password_nueva" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
        <label for="reset-confirmation">Confirmar contraseña</label>
        <input class="form-control mb-3" id="reset-confirmation" name="confirmacion" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
        <p class="small">Al menos 8 caracteres. Debe ser diferente a la anterior.</p>
        <p data-reset-feedback role="status" aria-live="polite"></p>
        <button class="btn btn-primary w-100" type="submit">Guardar contraseña</button>
      </form>` : `<p>Primero verifica tu identidad para cambiar la contraseña. Si recargaste la página, inicia la recuperación nuevamente.</p><a class="btn btn-primary w-100" href="/recuperar-contrasena" data-link>Verificar mi identidad</a>`}
    </div></section></main>`
}
