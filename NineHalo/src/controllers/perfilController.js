import { createPerfilModel } from '../models/perfilModel.js'
import { clearSession, getSessionUserId, hasValidSession } from '../services/sessionService.js'
import { disableSupportPush } from '../services/supportPushService.js'
import { getPerfil, updatePerfil } from '../services/perfilService.js'
import { changePassword } from '../services/passwordService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderPerfilEditor, renderPerfilView, renderPerfilLoading, renderPerfilError } from '../views/pages/perfilView.js'
import { renderCarritoState } from '../views/pages/compras/carritoView.js'
import { Modal } from 'bootstrap'
import { conectarUbicacion } from './ubicacionController.js'
import { prefersReducedMotion } from '../services/accessibilityService.js'

export function perfilController(rootElement, navigate) {
  let profile = createPerfilModel()
  let generation = 0
  return { render }

  function renderGuest() {
    clearSession()
    rootElement.innerHTML = renderMainLayout(renderCarritoState(
      'Inicia sesión para ver tu perfil',
      'Debes iniciar sesión para consultar y administrar tu cuenta.',
      { login: true, heading: 'Mi perfil', description: 'Administra la información de tu cuenta.', icon: 'bi-person' },
    ))
  }

  async function render() {
    const idUsuario = getSessionUserId()
    if (!hasValidSession() || !idUsuario) {
      renderGuest()
      return
    }
    const current = ++generation
    rootElement.innerHTML = renderMainLayout(renderPerfilLoading())
    const loadingScreen = rootElement.querySelector('.perfil-screen')
    try {
      const data = await getPerfil(idUsuario)
      if (current !== generation || !loadingScreen.isConnected) return
      profile = createPerfilModel(data)
      rootElement.innerHTML = renderMainLayout(renderPerfilView(profile))
      configureEvents()
    } catch (error) {
      if (current !== generation || !loadingScreen.isConnected) return
      if (error.status === 401) {
        renderGuest()
        return
      }
      rootElement.innerHTML = renderMainLayout(renderPerfilError(error.message || 'No fue posible consultar tu cuenta.'))
      rootElement.querySelector('[data-profile-retry]').addEventListener('click', render)
    }
  }

  function configureEvents() {
    const screen = rootElement.querySelector('.perfil-screen')
    const editor = rootElement.querySelector('[data-profile-editor]')
    const feedback = rootElement.querySelector('[data-profile-feedback]')
    const confirmationElement = rootElement.querySelector('[data-profile-confirmation]')
    const confirmationModal = new Modal(confirmationElement)
    const confirmButton = rootElement.querySelector('[data-profile-confirm]')
    let pendingChanges = null
    let locationEditor = null

    function showFeedback(message, type = 'danger') {
      feedback.className = `alert alert-${type} mt-3 mb-0`
      feedback.textContent = message
      feedback.hidden = false
    }

    screen.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-profile-action]')
      if (!button || !screen.contains(button)) return
      const action = button.dataset.profileAction

      if (action === 'logout') {
        button.disabled = true
        await disableSupportPush().catch(() => {})
        clearSession()
        if (navigate) navigate('/login')
        else window.location.assign('/login')
      } else if (action === 'cancel') {
        editor.hidden = true
        editor.innerHTML = ''
      } else if (action === 'edit' || action === 'password') {
        editor.innerHTML = renderPerfilEditor(profile, action)
        locationEditor = action === 'edit' ? conectarUbicacion(editor.querySelector('form'), profile) : null
        editor.hidden = false
        editor.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'nearest' })
      }
    })

    screen.addEventListener('submit', async (event) => {
      const form = event.target.closest('[data-profile-form]')
      if (!form || !screen.contains(form)) return
      event.preventDefault()
      feedback.hidden = true

      try {
        if (form.dataset.profileForm === 'edit') {
          if (locationEditor?.isLoading()) {
            showFeedback('Espera a que termine de cargar tu ubicación.')
            return
          }
          if (!form.checkValidity()) {
            form.reportValidity()
            return
          }

          pendingChanges = Object.fromEntries(new FormData(form).entries())
          const locationFields = ['id_pais', 'id_provincia', 'id_canton', 'id_distrito']
          const hasLocation = locationFields.some(name => form.elements[name].value)
          if (hasLocation || profile.id_distrito) {
            if (locationFields.some(name => form.elements[name].disabled || !Number.isSafeInteger(Number(form.elements[name].value)) || Number(form.elements[name].value) <= 0)) {
              pendingChanges = null
              showFeedback('Completa las cuatro selecciones de ubicación antes de guardar.')
              return
            }
            for (const name of locationFields) pendingChanges[name] = Number(form.elements[name].value)
          } else {
            for (const name of locationFields) delete pendingChanges[name]
          }
          confirmationModal.show()
        } else {
          const currentPassword = form.elements.currentPassword
          const newPassword = form.elements.newPassword
          let valid = true
          for (const field of [currentPassword, newPassword]) {
            const fieldValid = field.value.length > 0
            field.classList.toggle('is-invalid', !fieldValid)
            valid = fieldValid && valid
          }
          if (!valid) return

          const submitButton = form.querySelector('[type="submit"]')
          submitButton.disabled = true
          submitButton.textContent = 'Actualizando...'
          try {
            const response = await changePassword(getSessionUserId(), {
              currentPassword: currentPassword.value,
              newPassword: newPassword.value,
            })
            form.reset()
            showFeedback(response.message || 'La contraseña se actualizó correctamente.', 'success')
          } finally {
            submitButton.disabled = false
            submitButton.textContent = 'Solicitar cambio'
          }
        }
      } catch (error) {
        showFeedback(error.message)
      }
    })

    confirmButton.addEventListener('click', async () => {
      if (!pendingChanges) return

      confirmButton.disabled = true
      try {
        const updatedProfile = await updatePerfil(getSessionUserId(), pendingChanges)
        profile = createPerfilModel(updatedProfile)
        await new Promise(resolve => {
          confirmationElement.addEventListener('hidden.bs.modal', resolve, { once: true })
          confirmationModal.hide()
        })
        confirmationModal.dispose()
        if (!screen.isConnected) return
        rootElement.innerHTML = renderMainLayout(renderPerfilView(profile))
        configureEvents()
        const updatedFeedback = rootElement.querySelector('[data-profile-feedback]')
        updatedFeedback.className = 'alert alert-success mt-3 mb-0'
        updatedFeedback.textContent = 'Perfil actualizado correctamente.'
        updatedFeedback.hidden = false
      } catch (error) {
        confirmationModal.hide()
        showFeedback(error.message)
      } finally {
        pendingChanges = null
        confirmButton.disabled = false
      }
    })
  }
}

