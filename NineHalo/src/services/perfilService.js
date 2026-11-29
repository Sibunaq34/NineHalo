import axios from 'axios'
import { api } from './api.js'

function userId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new TypeError('El identificador de usuario no es válido.')
  return id
}
function profileData(payload) {
  const profile = payload?.data
  if (payload?.success !== true || !profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error(payload?.message || 'La respuesta del perfil no tiene el formato esperado.')
  }
  return profile
}
function profileError(error) {
  if (axios.isAxiosError(error)) {
    error.status = error.response?.status
    error.message = error.status === 401 ? 'Tu sesión expiró. Inicia sesión nuevamente.'
      : error.status === 403 ? 'No tienes permiso para consultar o editar este perfil.'
      : !error.response ? 'No fue posible conectar con el servidor para cargar tu perfil.'
      : error.response?.data?.message || 'No fue posible completar la operación del perfil.'
  }
  return error
}
export async function obtenerPerfil(idUsuario) {
  const id = userId(idUsuario)
  try { return profileData((await api.get(`/api/perfil/${id}`)).data) }
  catch (error) { throw profileError(error) }
}
export const getPerfil = obtenerPerfil
export async function updatePerfil(idUsuario, { nombre, apellidos, correo, id_pais, id_provincia, id_canton, id_distrito }) {
  const id = userId(idUsuario)
  try { return profileData((await api.put(`/api/perfil/${id}`, { nombre, apellidos, correo, id_pais, id_provincia, id_canton, id_distrito })).data) }
  catch (error) { throw profileError(error) }
}
