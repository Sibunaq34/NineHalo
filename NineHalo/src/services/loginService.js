import axios from 'axios'
import { api } from './api.js'

function normalizeError(error) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return new Error('No fue posible conectarse con Nine Halo.')
    return new Error(error.response.data?.message || `La operación falló (HTTP ${error.response.status}).`)
  }
  return error
}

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
        !payload?.data?.pre_auth_token ||
        typeof payload.data.authenticator_enabled !== 'boolean'
    ) {
      throw new Error(
          payload?.message || 'No se pudo iniciar sesión.'
      )
    }

    return {
      pre_auth_token: payload.data.pre_auth_token,
      expires_in: payload.data.expires_in,
      authenticator_enabled: payload.data.authenticator_enabled
    }

  } catch (error) {
    throw normalizeError(error)
  }
}
