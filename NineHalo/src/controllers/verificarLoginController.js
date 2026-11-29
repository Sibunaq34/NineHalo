import { verifyAuthenticatorLogin } from '../services/authenticatorService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderVerificarLoginView } from '../views/pages/verificacion/verificarLoginView.js'
import { getLoginChallenge, clearLoginChallenge } from '../services/loginChallengeService.js'
import { verificarCodigoLogin } from '../services/loginService.js'
import { setSession } from '../services/sessionService.js'
import { getSelectedLicenseId } from '../services/licenciaService.js'
export function verificarLoginController(rootElement, navigate) {
  return { async render() {
      const challenge = getLoginChallenge()
      if (!challenge) { navigate('/login'); return }
      if (challenge.method !== 'totp' && !challenge.id_verificacion) { navigate('/login/metodo'); return }
      rootElement.innerHTML = renderMainLayout(renderVerificarLoginView(challenge.method))
      const form = rootElement.querySelector('[data-login-code-form]')
      const feedback = form.querySelector('[data-feedback]')
      const expiration = form.querySelector('[data-expiration]')
      const button = form.querySelector('button[type="submit"]')
      const input = form.elements.codigo
      const updateExpiration = () => {
        const remaining = Math.max(0, Math.ceil((challenge.expires_at - Date.now()) / 1000))
        expiration.textContent = remaining ? `${challenge.method === 'totp' ? 'Usa un código nuevo de la app. Autorización' : 'Tiempo restante'}: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2,'0')}` : 'El código ha expirado. Inicia sesión de nuevo.'
        if (!remaining) button.disabled = true
      }
      updateExpiration()
      // UI timer tied to this view, cleared on route change via connectivity check.
      const interval = setInterval(() => {
        if (!form.isConnected) { clearInterval(interval); return }
        updateExpiration()
      }, 1000)
      form.addEventListener('submit', async event => {
        event.preventDefault()
        const codigo = input.value.trim()
        if (!/^\d{6}$/.test(codigo)) { feedback.textContent = 'Ingresa exactamente seis dígitos.'; return }
        if (!getLoginChallenge()) { feedback.textContent = 'El código ha expirado. Inicia sesión de nuevo.'; return }
        button.disabled = true
        feedback.textContent = ''
        try {
          const result = challenge.method === 'totp'
            ? await verifyAuthenticatorLogin(challenge.pre_auth_token,codigo)
            : await verificarCodigoLogin({ id_verificacion: challenge.id_verificacion, codigo })
          if (!form.isConnected || getLoginChallenge()?.pre_auth_token !== challenge.pre_auth_token) return
          setSession(result.access_token)
          clearLoginChallenge()
          const pending = sessionStorage.getItem('ninehalo.compraPendiente') === 'true'
          sessionStorage.removeItem('ninehalo.compraPendiente')
          navigate(pending && getSelectedLicenseId() ? '/compra' : '/')
        } catch (error) {
          if (!form.isConnected) return
          feedback.textContent = error.message
          button.disabled = !getLoginChallenge()
        }
      })
    } }
}
