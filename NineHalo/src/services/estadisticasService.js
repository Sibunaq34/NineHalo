import axios from 'axios'
import { api } from './api.js'

/** Obtiene las estadísticas reales asociadas a la licencia del usuario. */

export async function obtenerEstadisticas(idUsuario) {
  const id = Number(idUsuario)

  if (!Number.isInteger(id) || id <= 0) {
    const error = new TypeError('El id del usuario es inválido.')
    error.status = 400
    throw error
  }

  try {
    const response = await api.get(`/api/estadisticas/${id}`)
    const payload = response.data

    if (!payload?.success) {
      const error = new Error(
          payload?.message || 'No fue posible consultar las estadísticas.'
      )
      error.status = response.status
      error.response = { status: response.status, data: payload }
      throw error
    }

    if (!Array.isArray(payload.data)) throw new Error('La respuesta de estadísticas no tiene el formato esperado.')
    return payload.data.map(row => {
      const banned = Number(row.jugadores_baneados)
      if (!Number.isFinite(banned) || banned < 0 || !Number.isInteger(banned)) {
        throw new Error('Se recibió una cantidad de jugadores inválida.')
      }
      return { ...row, plataforma: String(row.plataforma || 'Sin plataforma'), jugadores_baneados: banned }
    })
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        error.message = 'No fue posible establecer la conexion.'
      } else {
        const status = error.response.status
        const payload = error.response.data

        error.status = status

        if (status === 403 && payload?.requiereLicencia) {
          error.code = 'LICENCIA_REQUERIDA'
          error.message =
              payload.message ||
              'Necesitas una licencia activa para consultar las estadísticas.'
        } else if (status === 500) {
          error.message =
              'No fue posible consultar las estadísticas. Inténtalo nuevamente.'
        } else {
          error.message =
              payload?.message ||
              'No fue posible consultar las estadísticas.'
        }
      }
    }

    throw error
  }
}

