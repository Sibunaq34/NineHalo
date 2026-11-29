import axios from 'axios'
import { api } from './api.js'

/** Actualiza la contraseña del usuario autenticado. */
export async function changePassword(idUsuario, { currentPassword, newPassword }) {
  const id = Number(idUsuario)
  if (!Number.isInteger(id) || id <= 0) {
    throw new TypeError('El id del usuario es inválido.')
  }

  try {
    const response = await api.put(`/api/perfil/${id}/password`, {
      password_actual: currentPassword,
      password_nueva: newPassword,
    })
    if (!response.data?.success) {
      const error = new Error(response.data?.message || 'No fue posible cambiar la contraseña.')
      error.status = response.status
      throw error
    }
    return response.data
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error

    const status = error.response?.status
    const responseMessage = error.response?.data?.message
    const message = typeof responseMessage === 'string' ? responseMessage : ''
    if (!error.response) {
      error.message = 'No fue posible comunicarse con el servidor. Inténtalo nuevamente.'
    } else if (status === 400 || status === 404) {
      error.message = message || (status === 400
        ? 'Los datos enviados no son válidos.'
        : 'No se encontró el usuario.')
    } else if (status >= 500) {
      error.message = 'Ocurrió un problema al cambiar la contraseña. Inténtalo nuevamente más tarde.'
    } else {
      error.message = message || 'No fue posible cambiar la contraseña.'
    }
    throw error
  }
}
