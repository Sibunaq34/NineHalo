
import { renderLoginView } from '../views/pages/login/loginView.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { iniciarSesion } from '../services/loginService.js'
import { clearLoginChallenge, saveLoginChallenge } from '../services/loginChallengeService.js'

export function loginController(rootElement, navigate) {
  return {
    render() {
      rootElement.innerHTML = renderMainLayout(renderLoginView())

      clearLoginChallenge()
      const form = rootElement.querySelector('[data-login-form]')
      const feedback = document.createElement('p')

      feedback.className = 'perfil-feedback'
      feedback.setAttribute('role', 'status')
      feedback.setAttribute('aria-live', 'polite')
      form.append(feedback)

      if (window.history.state?.cuentaCreada) {
        window.history.replaceState({}, '', window.location.href)
        feedback.className = 'alert alert-success mt-3'
        feedback.textContent = 'Tu cuenta fue creada. Inicia sesión para vincular Google Authenticator.'
      }

      const submitButton = form.querySelector('button[type="submit"]')

      form.addEventListener('submit', async event => {
        event.preventDefault()
        feedback.textContent = ''
        feedback.className = 'perfil-feedback'
        submitButton.disabled = true

        try {
          const challenge = await iniciarSesion({
            correo: form.querySelector('#correo').value.trim(),
            password: form.querySelector('#contrasena').value
          })

          if (!form.isConnected) return
          saveLoginChallenge(challenge)

          navigate('/login/verificar')

        } catch (error) {
          feedback.textContent = error.message
        } finally {
          submitButton.disabled = false
        }
      })
    }
  }
}
