import axios from 'axios'
import { api } from './api.js'

function validateUserId(idUsuario) {
  const id = Number(idUsuario)
  if (!Number.isInteger(id) || id <= 0) {
    throw new TypeError('El id del usuario es inválido.')
  }
  return id
}

function apiError(error, fallback) {
  if (!axios.isAxiosError(error)) return error
  const status = error.response?.status
  const responseMessage = error.response?.data?.message
  const message = typeof responseMessage === 'string' ? responseMessage : ''
  error.status = status

  if (!error.response) {
    error.message = 'No fue posible comunicarse con el servidor. Inténtalo nuevamente.'
  } else if (status === 400) {
    error.message = message || 'Los datos enviados no son válidos.'
  } else if (status === 401) {
    error.message = 'Tu sesión expiró. Inicia sesión nuevamente.'
  } else if (status === 403) {
    error.message = message || 'No tienes permiso para acceder a esta conversación.'
  } else if (status >= 500) {
    error.message = fallback
  } else {
    error.message = message || fallback
  }
  return error
}

/** Consulta una página del historial real del usuario autenticado. */
export async function obtenerTickets(idUsuario, pagina = 1) {
  const id = validateUserId(idUsuario)
  if (!Number.isInteger(pagina) || pagina < 1) {
    throw new TypeError('El número de página es inválido.')
  }

  try {
    const response = await api.get(`/api/tickets/${id}`, { params: { pagina } })
    const payload = response.data
    const data = payload?.data

    if (payload?.success !== true || !data || !Array.isArray(data.tickets)) {
      const error = new Error(payload?.message || 'La respuesta del historial no tiene el formato esperado.')
      error.code = 'INVALID_TICKETS_RESPONSE'
      throw error
    }

    return {
      tickets: data.tickets,
      pagina: Number.isInteger(data.pagina) && data.pagina > 0 ? data.pagina : pagina,
      tamano_pagina: Number.isInteger(data.tamano_pagina) && data.tamano_pagina >= 0
        ? data.tamano_pagina
        : null,
      total_tickets: Number.isInteger(data.total_tickets) && data.total_tickets >= 0
        ? data.total_tickets
        : null,
      total_paginas: Number.isInteger(data.total_paginas) && data.total_paginas >= 0
        ? data.total_paginas
        : null,
      message: payload.message,
    }
  } catch (error) {
    throw apiError(error, 'No fue posible cargar el historial de tickets.')
  }
}

/** Crea un ticket usando exclusivamente el id de usuario obtenido de la sesión. */
export async function crearTicket(idUsuario, { titulo, detalle, idCompra }) {
  const id = validateUserId(idUsuario)

  try {
    const response = await api.post('/api/tickets', {
      id_usuario: id,
      id_compra: idCompra,
      titulo,
      detalle,
    })
    const payload = response.data
    if (response.status !== 201 || payload?.success !== true) {
      const error = new Error(payload?.message || 'No se pudo crear el ticket.')
      error.code = 'TICKET_CREATION_UNCONFIRMED'
      throw error
    }
    return payload
  } catch (error) {
    throw apiError(error, 'Ocurrió un problema al crear el ticket. Inténtalo nuevamente.')
  }
}

