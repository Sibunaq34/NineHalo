import { api } from './api.js'
let current = null
export function getTipoCambio() { return current }
export async function consultarTipoCambio() {
  try {
    const { data } = await api.get('/api/compras/tipo-cambio', { timeout: 18000 })
    const quote = data?.data
    if (data?.success !== true || quote?.fuente !== 'BCCR' || quote.provisional !== false || !Number.isFinite(quote.venta) || quote.venta <= 0 || !quote.fecha || !quote.id) throw new Error('El servidor no entregó un tipo de cambio válido del BCCR.')
    current = quote
    return current
  } catch (error) { throw new Error(error.response?.data?.message || error.message || 'No se pudo consultar el tipo de cambio del BCCR.') }
}
export function usarTipoCambioPedido(context) {
  if (!Number.isFinite(context?.tipo_cambio) || context.tipo_cambio <= 0) return null
  current = { venta: context.tipo_cambio, provisional: context.cambio_provisional, fuente: context.fuente_tipo_cambio || 'Referencia del pedido', fecha: context.fecha_tipo_cambio, id: context.tipo_cambio_id }
  return current
}
export function formatColones(value) {
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC' }).format(value)
}
export function convertirColones(dollars, quote = getTipoCambio()) {
  if (!quote || !Number.isFinite(quote.venta) || quote.venta <= 0) throw new Error('No hay un tipo de cambio válido para calcular el total.')
  return Math.round(Math.round(dollars * 100) * quote.venta) / 100
}
