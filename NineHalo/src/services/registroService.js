import axios from 'axios'
import { api } from './api.js'

const fieldNames = {
  id: 'id',
  identificacion: 'id',
  cedula: 'id',
  nombre: 'nombre',
  apellidos: 'apellidos',
  apellido: 'apellidos',
  telefono: 'telefono',
  correo: 'correo',
  email: 'correo',
  password: 'password',
  contrasena: 'password',
  id_pais: 'id_pais',
  id_provincia: 'id_provincia',
  id_canton: 'id_canton',
  id_distrito: 'id_distrito',
}

function readFieldErrors(payload) {
  const errors = payload?.errors
  if (!errors || typeof errors !== 'object') return {}

  return Object.entries(errors).reduce((result, [key, messages]) => {
    const field = fieldNames[key.toLowerCase()]
    const message = Array.isArray(messages) ? messages[0] : messages
    if (field && typeof message === 'string') result[field] = message
    return result
  }, {})
}

function registrationError(message, { status, fieldErrors = {}, code } = {}) {
  const error = new Error(message)
  error.status = status
  error.fieldErrors = fieldErrors
  error.code = code
  return error
}

/** Registra una cuenta usando el contrato definido por POST /api/registro. */
export async function registrarUsuario({ id, nombre, apellidos, telefono, correo, password, id_pais, id_provincia, id_canton, id_distrito }) {
  try {
    const response = await api.post('/api/registro', {
      id,
      nombre,
      apellidos,
      telefono,
      correo,
      password,
      id_pais,
      id_provincia,
      id_canton,
      id_distrito,
    })

    if (response.status !== 201 || response.data?.success !== true) {
      throw registrationError(
          'El servidor devolvió una respuesta inesperada. Inténtalo nuevamente.',
          { status: response.status, code: 'UNEXPECTED_RESPONSE' },
      )
    }

    const data = response.data.data
    if (!data || !Number.isSafeInteger(data.id_usuario) || data.id_usuario <= 0 || typeof data.codigo_enviado !== 'boolean' || typeof data.correo_verificado !== 'boolean') {
      throw registrationError('La respuesta del registro está incompleta.', { code: 'UNEXPECTED_RESPONSE' })
    }
    if (data.codigo_enviado && (!Number.isSafeInteger(data.id_verificacion) || data.id_verificacion <= 0 || !Number.isFinite(data.expires_in) || data.expires_in <= 0)) {
      throw registrationError('No se recibió un desafío de verificación válido.', { code: 'UNEXPECTED_RESPONSE' })
    }
    return data
  } catch (error) {
    if (error.code === 'UNEXPECTED_RESPONSE') throw error

    if (!axios.isAxiosError(error)) {
      throw registrationError(
          'No fue posible completar el registro. Inténtalo nuevamente.',
          { code: 'UNEXPECTED_RESPONSE' },
      )
    }

    const status = error.response?.status
    const payload = error.response?.data
    const fieldErrors = readFieldErrors(payload)
    const backendMessage = typeof payload?.message === 'string' ? payload.message : ''

    if (!error.response) {
      throw registrationError(
          'No fue posible comunicarse con el servidor. Verifica tu conexión e inténtalo nuevamente.',
          { code: 'CONNECTION_ERROR' },
      )
    }

    if (status === 409) {
      throw registrationError(
          backendMessage || 'La identificación o el correo electrónico ya están registrados.',
          { status, fieldErrors, code: 'DUPLICATE_ACCOUNT' },
      )
    }

    if (status === 400) {
      throw registrationError(
          backendMessage || 'Revisa los datos ingresados e inténtalo nuevamente.',
          { status, fieldErrors, code: 'INVALID_DATA' },
      )
    }

    if (status >= 500) {
      throw registrationError(
          'Ocurrió un problema al registrar la cuenta. Inténtalo nuevamente más tarde.',
          { status, code: 'SERVER_ERROR' },
      )
    }

    throw registrationError(
        'No fue posible completar el registro. Inténtalo nuevamente.',
        { status, fieldErrors, code: 'UNEXPECTED_RESPONSE' },
    )
  }
}
