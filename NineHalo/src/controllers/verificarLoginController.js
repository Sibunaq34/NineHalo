import { beginAuthenticatorLogin, verifyAuthenticatorLogin } from '../services/authenticatorService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderVerificarLoginView } from '../views/pages/verificacion/verificarLoginView.js'
import { getLoginChallenge, clearLoginChallenge } from '../services/loginChallengeService.js'
import { setSession } from '../services/sessionService.js'
import { getSelectedLicenseId } from '../services/licenciaService.js'

export function verificarLoginController(rootElement, navigate) {
  return { render() {
    const challenge = getLoginChallenge()
    if (!challenge) {
      rootElement.innerHTML = renderMainLayout(renderVerificarLoginView(false))
      rootElement.querySelector('[data-login-code-form]').hidden = true
      rootElement.querySelector('[data-feedback]').textContent = 'La autorización temporal expiró. Vuelve a iniciar sesión.'
      return
    }

    const needsSetup = !challenge.authenticator_enabled
    const token = challenge.pre_auth_token
    rootElement.innerHTML = renderMainLayout(renderVerificarLoginView(needsSetup))
    const form = rootElement.querySelector('[data-login-code-form]')
    const feedback = rootElement.querySelector('[data-feedback]')
    const expiration = rootElement.querySelector('[data-expiration]')
    const retry = rootElement.querySelector('[data-qr-retry]')
    const enrollment = rootElement.querySelector('[data-enrollment]')
    const submit = form.querySelector('button[type="submit"]')
    let enrollmentId
    const isCurrent = () => form.isConnected && getLoginChallenge()?.pre_auth_token === token

    function expire() {
      clearLoginChallenge()
      feedback.textContent = 'La autorización temporal expiró. Vuelve a iniciar sesión.'
      expiration.textContent = ''
      form.hidden = true
      if (retry) retry.hidden = true
      if (enrollment) {
        enrollment.hidden = true
        enrollment.querySelector('img').removeAttribute('src')
        enrollment.querySelector('code').textContent = ''
      }
    }

    function updateExpiration() {
      const remaining = Math.ceil((challenge.expires_at - Date.now()) / 1000)
      if (remaining <= 0) {
        expire()
        return false
      }
      expiration.textContent = `Autorización: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
      return true
    }

    async function loadSetup() {
      retry.hidden = true
      feedback.textContent = 'Cargando el código QR…'
      try {
        const setup = await beginAuthenticatorLogin(token)
        if (!isCurrent()) return
        if (!setup?.id_vinculacion || !setup.qr_png || !setup.secreto) {
          throw new Error('El servidor devolvió un QR incompleto.')
        }
        const img = enrollment.querySelector('img')
        img.src = `data:image/png;base64,${setup.qr_png}`
        await img.decode()
        if (!isCurrent()) return
        enrollmentId = setup.id_vinculacion
        enrollment.querySelector('code').textContent = setup.secreto
        enrollment.hidden = false
        form.hidden = false
        feedback.textContent = ''
      } catch (error) {
        if (!isCurrent()) return
        if (error.status === 401) { expire(); return }
        feedback.textContent = `No se pudo cargar el QR. ${error.message}`
        retry.hidden = error.status === 409
      }
    }

    updateExpiration()
    const timer = setInterval(() => {
      if (!form.isConnected || !updateExpiration()) clearInterval(timer)
    }, 1000)

    if (needsSetup) {
      retry.addEventListener('click', loadSetup)
      loadSetup()
    }

    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (submit.disabled || !isCurrent()) return
      const codigo = form.elements.codigo.value.trim()
      if (!/^[0-9]{6}$/.test(codigo)) {
        feedback.textContent = 'Ingresa exactamente seis dígitos.'
        return
      }
      submit.disabled = true
      feedback.textContent = ''
      try {
        const result = await verifyAuthenticatorLogin(token, codigo, enrollmentId)
        if (!isCurrent()) return
        setSession(result.access_token)
        clearLoginChallenge()
        clearInterval(timer)
        const pending = sessionStorage.getItem('ninehalo.compraPendiente') === 'true'
        sessionStorage.removeItem('ninehalo.compraPendiente')
        navigate(pending && getSelectedLicenseId() ? '/compra' : '/')
      } catch (error) {
        if (!isCurrent()) return
        if (error.status === 401) { expire(); return }
        feedback.textContent = error.message
        submit.disabled = error.status === 409 || error.status === 403
      }
    })
  } }
}
