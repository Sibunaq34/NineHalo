import '../../../assets/css/authenticatorView.css'
import { escapeHtml } from '../../../utils/licenseUtils.js'
export function renderAuthenticator(status=null){
  return `<main class="container authenticator-screen py-4 py-md-5" data-authenticator-screen>
            <a class="button-icon login-back" href="/perfil" data-link aria-label="Volver al inicio">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="authenticator-heading">
                <span><i class="bi bi-shield-lock" aria-hidden="true"></i></span>
                <div>
                    <h1>Google Authenticator</h1>
                    <p>Verifica tu identidad con un código de tu teléfono.</p>
                </div>
            </header>
            <div data-authenticator-feedback role="status" aria-live="polite"></div>
            <section class="card authenticator-card">
              <div class="card-body" data-authenticator-content>
                      ${status===null?'<div class="text-center py-4" role="status"><span class="spinner-border text-primary" aria-hidden="true"></span><p class="mt-3">Consultando la configuración...</p></div>':status.habilitado?`<span class="badge text-bg-success mb-3">Activado</span><h2>Tu app está vinculada</h2><p>Puedes elegir Google Authenticator al iniciar sesión. El código por correo sigue disponible como alternativa.</p><hr><h3>Desactivar la app</h3><p class="small text-muted">Para desvincularla, confirma tu contraseña y un código nuevo de la app. Si perdiste el teléfono, puedes seguir accediendo por correo y contactar con soporte.</p><form data-authenticator-disable><label class="form-label" for="authenticator-password">Contraseña actual</label><input class="form-control mb-3" id="authenticator-password" name="password" type="password" autocomplete="current-password" required maxlength="1024"><label class="form-label" for="authenticator-code">Código de la app</label><input class="form-control mb-3" id="authenticator-code" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" required><div class="form-check mb-3"><input id="authenticator-remove" class="form-check-input" type="checkbox" required><label class="form-check-label" for="authenticator-remove">Quiero desactivar Google Authenticator en mi cuenta.</label></div><button class="btn btn-outline-danger" type="submit">Desactivar Google Authenticator</button></form>`:`<span class="badge text-bg-secondary mb-3">Sin vincular</span><h2>Añade tu app de autenticación</h2><ol class="authenticator-steps"><li>Confirma tu contraseña actual.</li><li>Escanea el QR con Google Authenticator.</li><li>Ingresa un código de la app para activar la vinculación.</li></ol><p class="small text-muted">El QR y la clave se generan dentro de NineHalo. El correo seguirá disponible como alternativa de acceso.</p><form data-authenticator-begin><label class="form-label" for="authenticator-password">Contraseña actual</label><input class="form-control mb-3" id="authenticator-password" name="password" type="password" autocomplete="current-password" required maxlength="1024"><button class="btn btn-primary btn-primary-action" type="submit">Generar código QR</button></form>`
              }</div>
            </section>
           </main>`
}
export function renderAuthenticatorSetup(setup){
  return `<h2>Escanea el código QR</h2><p>En Google Authenticator, pulsa <strong>+</strong> y selecciona <strong>Escanear un código QR</strong>.</p><div class="authenticator-qr"><img src="data:image/png;base64,${escapeHtml(setup.qr_png)}" width="240" height="240" alt="QR para vincular tu cuenta con Google Authenticator"></div><details class="authenticator-manual"><summary>¿No puedes escanearlo? Ingresar la clave manualmente</summary><p>Selecciona una clave basada en el tiempo y escribe:</p><code>${escapeHtml(setup.secreto)}</code></details><p class="small text-muted mt-3">Esta vinculación vence en 10 minutos. No compartas el QR ni la clave.</p><form data-authenticator-confirm><label class="form-label" for="authenticator-code">Código de seis dígitos de la app</label><input class="form-control mb-3" id="authenticator-code" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" required><div class="d-flex gap-2 flex-wrap"><button class="btn btn-primary btn-primary-action" type="submit">Confirmar y activar</button><a class="btn btn-outline-secondary" href="/perfil" data-link>Cancelar</a><a class="btn btn-link" href="/perfil/autenticador" data-link>Comenzar de nuevo</a></div></form>`
}
