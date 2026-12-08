import axios from 'axios'
import { api } from './api.js'

const SELECTED_LICENSE_KEY = 'ninehalo.selectedLicenseId'

export async function getLicenciasCompradas({ pagina, idLicencia, desde, hasta }) {
  const params = { pagina, idLicencia: idLicencia || undefined, desde: desde || undefined, hasta: hasta || undefined }
  const { data: payload } = await api.get('/api/compras', { params }).catch(error => {
    throw new Error(error.response?.data?.message || 'No fue posible consultar tus licencias.')
  })
  const result = payload?.data
  if (payload?.success !== true || !Array.isArray(result?.licencias) || !Array.isArray(result?.tipos) ||
      result.pagina !== pagina || typeof result.tieneSiguiente !== 'boolean') {
    throw new Error('No fue posible consultar tus licencias.')
  }
  return result
}

export async function getLicencias() {
  let response
  try {
    response = await api.get('/api/licencias')
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const payload = error.response?.data
      const message = !error.response
        ? 'No fue posible conectarse con el servidor de NineHalo.'
        : payload?.message || 'No fue posible consultar las licencias.'
      const requestError = new Error(message)
      requestError.status = status
      throw requestError
    }

    throw error
  }

  const payload = response.data
  if (payload?.success === false) {
    throw new Error(payload.message || 'No fue posible consultar las licencias.')
  }

  const licenses = Array.isArray(payload) ? payload : payload?.data
  if (!Array.isArray(licenses)) {
    throw new Error('La respuesta de licencias no tiene el formato esperado.')
  }

  return licenses.map((license, index) =>
      normalizeLicense(license, index)
  )
}


function normalizeLicense(license, index = 0) {
  if (!license || typeof license !== 'object' || Array.isArray(license)) {
    throw new Error(
        `Licencia en posición ${index}: el elemento no es un objeto válido.`
    )
  }

  const id = Number(license.id_licencia)
  const price = Number(license.precio)

  const errors = []

  if (!Number.isInteger(id) || id <= 0) {
    errors.push(`id_licencia inválido: ${JSON.stringify(license.id_licencia)}`)
  }

  if (typeof license.nombre !== 'string' || !license.nombre.trim()) {
    errors.push(`nombre inválido: ${JSON.stringify(license.nombre)}`)
  }

  if (
      license.precio === null ||
      license.precio === undefined ||
      license.precio === '' ||
      !Number.isFinite(price) ||
      price < 0
  ) {
    errors.push(`precio inválido: ${JSON.stringify(license.precio)}`)
  }

  if (license.descripcion != null && typeof license.descripcion !== 'string') {
    errors.push(
        `descripción inválida: ${JSON.stringify(license.descripcion)}`
    )
  }

  if (errors.length > 0) {
    console.error('Licencia inválida recibida de la API:', license)
    throw new Error(
        `Licencia ${index + 1}: ${errors.join('; ')}`
    )
  }

  return {
    id_licencia: id,
    nombre: license.nombre,
    precio: price,
    descripcion: license.descripcion?.trim() || '',
  }
}


export function setSelectedLicenseId(id) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new TypeError('Se requiere un id de licencia válido.')
  }
  sessionStorage.setItem(SELECTED_LICENSE_KEY, String(id))
}

export function getSelectedLicenseId() {
  const storedId = sessionStorage.getItem(SELECTED_LICENSE_KEY)
  if (storedId === null) return null

  const id = Number(storedId)
  if (Number.isInteger(id) && id > 0) return id

  clearSelectedLicenseId()
  return null
}

export function clearSelectedLicenseId() {
  sessionStorage.removeItem(SELECTED_LICENSE_KEY)
}


export async function getLicenciaActual(idUsuario) {
  if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
    throw new TypeError('El identificador del usuario no es válido.')
  }

  try {
    const response = await api.get(`/api/licencias/usuario/${idUsuario}`)
    const payload = response.data

    if (payload?.success !== true) {
      throw new Error(
          payload?.message || 'No fue posible consultar la licencia actual.'
      )
    }

    // null significa que el usuario no tiene una licencia activa.
    if (payload.data === null) {
      return null
    }

    const licencia = payload.data
    const idLicencia = Number(licencia.id_licencia)

    if (!Number.isInteger(idLicencia) || idLicencia <= 0) {
      throw new Error('La licencia actual recibida no es válida.')
    }

    return {
      id_licencia: idLicencia,
      nombre: licencia.nombre,
      precio: Number(licencia.precio),
      fecha_compra: licencia.fecha_compra,
      fecha_vencimiento: licencia.fecha_vencimiento,
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
          error.response?.data?.message ||
          'No fue posible consultar la licencia actual del usuario.'
      )
    }

    throw error
  }
}
