import axios from 'axios'
import { api } from './api.js'

function chatId(value) {
  const id = String(value ?? '')
  if (!/^[1-9]\d*$/.test(id)) throw new TypeError('El identificador de conversación no es válido.')
  return id
}
function normalizeError(error) {
  if (axios.isCancel(error)) return error
  if (axios.isAxiosError(error)) {
    error.status = error.response?.status
    error.message = error.status === 401 ? 'Tu sesión expiró. Inicia sesión nuevamente.'
      : error.response?.data?.message || (error.response ? 'No fue posible completar la operación.' : 'No fue posible conectar con soporte. Inténtalo nuevamente.')
  }
  return error
}
async function query(path, options) {
  try {
    const { data } = await api.get(path, options)
    if (data?.success !== true || !Array.isArray(data.data)) throw new Error(data?.message || 'La respuesta de soporte no tiene el formato esperado.')
    return data.data
  } catch (error) { throw normalizeError(error) }
}
export function obtenerConversaciones(signal) {
  return query('/api/conversaciones', { signal })
}
export function obtenerMensajes(id, pagina = 1, signal) {
  if (!Number.isInteger(pagina) || pagina < 1) throw new TypeError('La página no es válida.')
  return query(`/api/conversaciones/${chatId(id)}/mensajes`, { params: { pagina, tamano: 50 }, signal })
}
export async function enviarMensaje(id, contenido) {
  const text = String(contenido ?? '').trim()
  if (!text || text.length > 10000) throw new TypeError('Escribe un mensaje de hasta 10000 caracteres.')
  try {
    const response = await api.post(`/api/conversaciones/${chatId(id)}/mensajes`, { contenido: text })
    if (response.status !== 201 || response.data?.success !== true || !response.data?.data?.id_mensaje) {
      throw new Error(response.data?.message || 'No se pudo confirmar el envío del mensaje.')
    }
    return response.data.data
  } catch (error) { throw normalizeError(error) }
}
