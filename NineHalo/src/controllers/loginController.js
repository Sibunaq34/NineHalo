
import { renderLoginView } from '../views/pages/login/loginView.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { iniciarSesion } from '../services/loginService.js'
import { saveLoginChallenge } from '../services/loginChallengeService.js'

export function loginController(rootElement, navigate) {
  return {
    render() {
      rootElement.innerHTML = renderMainLayout(renderLoginView())

      const form = rootElement.querySelector('[data-login-form]')
      const feedback = document.createElement('p')

      feedback.className = 'perfil-feedback'
      feedback.setAttribute('role', 'status')
      feedback.setAttribute('aria-live', 'polite')
      form.append(feedback)

      const submitButton = form.querySelector('button[type="submit"]')

      form.addEventListener('submit', async event => {
        event.preventDefault()
        feedback.textContent = ''
        submitButton.disabled = true

        try {
          const challenge = await iniciarSesion({
            correo: form.querySelector('#correo').value.trim(),
            password: form.querySelector('#contrasena').value
          })

          // Guardar temporalmente el desafío 2FA
          saveLoginChallenge(challenge)

          // Navegar a la selección del método
          navigate('/login/metodo')

        } catch (error) {
          feedback.textContent = error.message
        } finally {
          submitButton.disabled = false
        }
      })
    }
  }
}
