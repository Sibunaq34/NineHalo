import { api } from './api.js'
import { getSessionUserId } from './sessionService.js'

async function read(request) {
  try {
    const { data } = await request()
    if (data?.success !== true || data.data == null) throw new Error('No se pudo confirmar la factura.')
    return data.data
  } catch (error) { throw new Error(error.response?.data?.message || error.message || 'No fue posible consultar tu factura.') }
}
const path = key => `/api/compras/carrito/${encodeURIComponent(key)}`
export const prepararFacturacion = (key, datos) => read(() => api.put(`${path(key)}/facturacion`, datos, { timeout: 15000 }))
export const obtenerFacturacion = key => read(() => api.get(`${path(key)}/facturacion`, { timeout: 8000 }))
export const obtenerFactura = key => read(() => api.get(`${path(key)}/factura`, { timeout: 15000 }))
export const obtenerFacturas = () => read(() => api.get('/api/compras/facturas', { timeout: 15000 }))
export function guardarResultadoCompra(result) {
  sessionStorage.setItem(`ninehalo.purchase-result.${getSessionUserId()}`, JSON.stringify(result))
}
export function leerResultadoCompra() {
  try { return JSON.parse(sessionStorage.getItem(`ninehalo.purchase-result.${getSessionUserId()}`)) } catch { return null }
}
