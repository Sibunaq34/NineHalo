import { consultarPersona } from '../services/tseService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderRegistrar } from '../views/pages/login/registrarseView.js'
import { registrarUsuario } from '../services/registroService.js'
import { guardarVerificacionRegistro } from '../services/verificacionCorreoService.js'
import { conectarUbicacion } from './ubicacionController.js'

const namePattern = /^\p{L}[\p{L}\p{M}]*(?: +\p{L}[\p{L}\p{M}]*)*$/u
const digitPattern = /^\d+$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validationMessages = {
  id: 'La identificación debe contener exactamente 9 dígitos.',
  nombre: 'Ingresa un nombre válido usando solo letras y espacios (máximo 100 caracteres).',
  apellidos: 'Ingresa apellidos válidos usando solo letras y espacios (máximo 100 caracteres).',
  telefono: 'El teléfono es obligatorio y solo puede contener números (máximo 20 dígitos).',
  correo: 'Ingresa un correo electrónico válido (máximo 150 caracteres).',
  password: 'La contraseña debe tener de 8 a 16 caracteres, al menos un número y una mayúscula.',
  id_pais: 'Selecciona un país.',
  id_provincia: 'Selecciona una provincia, comarca o departamento.',
  id_canton: 'Selecciona un cantón, distrito o municipio.',
  id_distrito: 'Selecciona un distrito, corregimiento o comunidad.',
}

function validateForm(form) {
  const values = {
    id: form.elements.id.value,
    nombre: form.elements.nombre.value.trim(),
    apellidos: form.elements.apellidos.value.trim(),
    telefono: form.elements.telefono.value,
    correo: form.elements.correo.value.trim(),
    password: form.elements.password.value,
  }

  const valid = {
    id: values.id.length === 9 && digitPattern.test(values.id),
    nombre: values.nombre.length > 0 && values.nombre.length <= 100 && namePattern.test(values.nombre),
    apellidos: values.apellidos.length > 0 && values.apellidos.length <= 100 && namePattern.test(values.apellidos),
    telefono: values.telefono.length > 0 && values.telefono.length <= 20 && digitPattern.test(values.telefono),
    correo: values.correo.length <= 150 && emailPattern.test(values.correo),
    password: values.password.length >= 8 &&
        values.password.length <= 16 &&
        /\d/.test(values.password) &&
        /[A-Z]/.test(values.password),
  }

  for (const name of ['id_pais', 'id_provincia', 'id_canton', 'id_distrito']) {
    values[name] = Number(form.elements[name].value)
    valid[name] = !form.elements[name].disabled && Number.isSafeInteger(values[name]) && values[name] > 0
  }

  return { values, valid }
}

function setFieldError(form, fieldName, message) {
  const input = form.elements[fieldName]
  const feedback = form.querySelector(`#${fieldName}-error`)
  input.classList.toggle('is-invalid', Boolean(message))
  input.classList.toggle('is-valid', !message)
  feedback.textContent = message || ''
}

export function registrarController(rootElement, navigate) {
  return {
    render() {
      rootElement.innerHTML = renderMainLayout(renderRegistrar())
      const form = rootElement.querySelector('[data-register-form]')
      const feedback = rootElement.querySelector('[data-register-feedback]')
      const submitButton = rootElement.querySelector('[data-register-submit]')
      const fieldNames = ['id', 'nombre', 'apellidos', 'telefono', 'correo', 'password', 'id_pais', 'id_provincia', 'id_canton', 'id_distrito']
      conectarUbicacion(form)
      let registered = false
      let verifiedId = '', version = 0, timer
      const status = form.querySelector('#tse-status')
      const showIdentityStatus = message => { status.textContent = message; status.hidden = !message }
      const lookup = async () => {
        const id = form.elements.id.value, request = ++version
        verifiedId = ''
        form.elements.nombre.value = form.elements.apellidos.value = ''
        if (!/^\d{9}$/.test(id)) { showIdentityStatus(''); return }
        showIdentityStatus('Consultando TSE…')
        try {
          const persona = await consultarPersona(id)
          if (request !== version || !form.isConnected) return
          form.elements.nombre.value = persona.nombre
          form.elements.apellidos.value = [persona.primerApellido, persona.segundoApellido].filter(Boolean).join(' ')
          verifiedId = id
          showIdentityStatus('')
        } catch (error) { if (request === version) showIdentityStatus(error.message + ' Corrige o vuelve a ingresar la cédula para reintentar.') }
      }
      form.elements.id.addEventListener('input', () => {
        form.elements.id.value = form.elements.id.value.replace(/\D/g, '').slice(0, 9)
        clearTimeout(timer); ++version; verifiedId = ''
        form.elements.nombre.value = form.elements.apellidos.value = ''
        showIdentityStatus('')
        if (/^\d{9}$/.test(form.elements.id.value)) {
          showIdentityStatus('Consultando TSE…')
          timer = setTimeout(lookup, 350)
        }
      })

      for (const fieldName of ['telefono']) {
        form.elements[fieldName].addEventListener('input', (event) => {
          event.target.value = event.target.value.replace(/\D/g, '').slice(0, 20)
        })
      }

      form.addEventListener('input', (event) => {
        if (fieldNames.includes(event.target.name)) {
          event.target.classList.remove('is-valid', 'is-invalid')
          form.querySelector(`#${event.target.name}-error`).textContent = ''
        }
      })

      form.addEventListener('submit', async (event) => {
        event.preventDefault()
        if (registered || submitButton.disabled) return

        feedback.hidden = true
        const { values, valid } = validateForm(form)
        let isValid = true
        for (const fieldName of fieldNames) {
          setFieldError(form, fieldName, valid[fieldName] ? '' : validationMessages[fieldName])
          isValid = valid[fieldName] && isValid
        }
        if (verifiedId !== values.id) { showIdentityStatus('Espera a que termine la consulta automática de tu cédula antes de registrarte.'); return }
        if (!isValid) return

        submitButton.disabled = true
        submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Registrando...'

        try {
          const resultado = await registrarUsuario(values)
          registered = true
          form.reset()
          form.hidden = true

          if (resultado.codigo_enviado && resultado.id_verificacion) {
            guardarVerificacionRegistro(resultado)
            navigate('/verificar-correo')
            return
          }

          feedback.className = 'alert alert-warning'
          feedback.textContent = 'Tu cuenta fue creada, pero no se pudo enviar el código de verificación. No intentes registrarte otra vez; el reenvío de códigos todavía no está disponible.'
          feedback.hidden = false
          feedback.focus()
        } catch (error) {
          const fieldErrors = error.fieldErrors || {}
          for (const [fieldName, message] of Object.entries(fieldErrors)) {
            if (fieldNames.includes(fieldName)) setFieldError(form, fieldName, message)
          }
          feedback.className = 'alert alert-danger'
          feedback.textContent = error.message || 'No fue posible completar el registro.'
          feedback.hidden = false
        } finally {
          if (!registered) {
            submitButton.disabled = false
            submitButton.textContent = 'Registrarse'
          }
        }
      })

    }
  }
}
