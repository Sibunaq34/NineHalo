import { api } from './api.js'

async function consultar(path, signal) {
  const response = await api.get(`/api/ubicaciones/${path}`, { signal, timeout: 15000 })
  const payload = response.data
  if (payload?.success !== true || !Array.isArray(payload.data) ||
      payload.data.some(row => !Number.isSafeInteger(row.id) || row.id <= 0 || typeof row.descripcion !== 'string')) {
    throw new Error('No se pudo leer el catálogo de ubicaciones.')
  }
  return payload.data
}

export const consultarPaises = signal => consultar('paises', signal)
export const consultarProvincias = (id, signal) => consultar(`paises/${id}/provincias`, signal)
export const consultarCantones = (id, signal) => consultar(`provincias/${id}/cantones`, signal)
export const consultarDistritos = (id, signal) => consultar(`cantones/${id}/distritos`, signal)
