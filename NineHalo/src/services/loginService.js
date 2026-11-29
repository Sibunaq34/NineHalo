import axios from 'axios'
import { api } from './api.js'

function normalizeError(error) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return new Error('No fue posible conectarse con Nine Halo.')
    return new Error(error.response.data?.message || `La operación falló (HTTP ${error.response.status}).`)
  }
  return error
}

/** La API actual ENVÍA el correo durante este primer paso. */
export async function iniciarSesion({ correo, password }) {
  try {
    const response = await api.post('/api/login', {
      correo,
      password
    })

    const payload = response.data

    if (
        !payload?.success ||
        !payload?.data?.requires_2fa ||
        !payload?.data?.pre_auth_token
    ) {
      throw new Error(
          payload?.message || 'No se pudo iniciar sesión.'
      )
    }

    return {
      pre_auth_token: payload.data.pre_auth_token,
      expires_in: payload.data.expires_in
    }

  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
          error.response?.data?.message ||
          'No fue posible conectarse con Nine Halo.'
      )
    }

    throw error
  }
}

export async function verificarCodigoLogin({ id_verificacion, codigo }) {
  try {
    const response = await api.post('/api/login/verificar-codigo', {
      id_verificacion,
      codigo: String(codigo),
    })
    const payload = response.data
    if (payload?.success !== true || typeof payload.data?.access_token !== 'string' ||
        payload.data.access_token.length === 0) {
      throw new Error(payload?.message || 'La respuesta del segundo factor no es válida.')
    }
    return payload.data
  } catch (error) {
    throw normalizeError(error)
  }
}

export async function enviarCodigoLogin(preAuthToken) {
  const response = await api.post('/api/login/enviar-codigo', {
    pre_auth_token: preAuthToken
  })

  if (!response.data?.success) {
    throw new Error(
        response.data?.message || 'No se pudo enviar el código.'
    )
  }

  return response.data.data
}
