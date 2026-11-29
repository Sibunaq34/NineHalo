import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderPasswordRecoveryView, renderRecoveredPasswordView } from '../views/pages/login/passwordRecoveryView.js'
import { recoverWithQuestions, recoverWithAuthenticator, resetRecoveredPassword } from '../services/passwordRecoveryService.js'
import { clearLoginChallenge } from '../services/loginChallengeService.js'

// Sólo en memoria: la autorización no se guarda en URL ni almacenamiento del navegador.
let authorization = null

export function passwordRecoveryController(root, navigate) {
  return { render() {
    authorization = null
    root.innerHTML = renderMainLayout(renderPasswordRecoveryView())
    const form = root.querySelector('[data-recovery-form]')
    const app = form.querySelector('[data-authenticator-fields]')
    const questions = form.querySelector('[data-question-fields]')
    const code = form.elements.codigo
    const feedback = form.querySelector('[data-recovery-feedback]')
    const button = form.querySelector('button[type="submit"]')
    let busy = false
    form.addEventListener('change', () => {
      const isApp = form.elements.metodo.value === 'authenticator'
      app.hidden = !isApp; code.disabled = !isApp; code.required = isApp
      questions.hidden = isApp; questions.disabled = isApp
      feedback.textContent = ''
    })
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (busy) return
      busy = true; button.disabled = true; feedback.textContent = 'Verificando tu identidad...'
      const values = Object.fromEntries(new FormData(form))
      try {
        const grant = values.metodo === 'questions' ? await recoverWithQuestions(values) : await recoverWithAuthenticator(values)
        if (!form.isConnected) return
        if (!grant?.token) throw new Error('No se recibió la autorización para continuar.')
        authorization = { token: grant.token, expiresAt: Date.now() + Number(grant.expires_in) * 1000 }
        navigate('/restablecer-contrasena')
      } catch (error) { if (form.isConnected) feedback.textContent = error.message }
      finally { busy = false; button.disabled = false }
    })
  } }
}

export function recoveredPasswordController(root) {
  return { render() {
    if (authorization?.expiresAt <= Date.now()) authorization = null
    root.innerHTML = renderMainLayout(renderRecoveredPasswordView(Boolean(authorization)))
    const form = root.querySelector('[data-reset-form]')
    if (!form) return
    const grant = authorization
    const feedback = form.querySelector('[data-reset-feedback]')
    const button = form.querySelector('button[type="submit"]')
    let busy = false
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (busy) return
      const values = Object.fromEntries(new FormData(form))
      if (values.password_nueva !== values.confirmacion) { feedback.textContent = 'Las contraseñas no coinciden.'; return }
      if (new TextEncoder().encode(values.password_nueva).length > 72) { feedback.textContent = 'La contraseña supera el máximo de 72 bytes. Usa menos caracteres.'; return }
      if (!grant || grant.expiresAt <= Date.now()) { authorization = null; feedback.textContent = 'La autorización expiró. Inicia la recuperación nuevamente.'; return }
      busy = true; button.disabled = true; feedback.textContent = 'Guardando contraseña...'
      try {
        await resetRecoveredPassword({ ...values, token: grant.token })
        authorization = null; clearLoginChallenge()
        if (!form.isConnected) return
        form.reset()
        for (const input of form.querySelectorAll('input')) input.disabled = true
        feedback.textContent = 'Contraseña restablecida. Ya puedes volver a iniciar sesión.'
        button.hidden = true
      } catch (error) { if (form.isConnected) feedback.textContent = error.message; button.disabled = false }
      finally { busy = false }
    })
  } }
}
