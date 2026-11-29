import { api } from './api.js'

export async function previsualizarCupon(codigo, items) {
  try {
    const { data } = await api.post('/api/compras/cupones/previsualizar', {
      codigo, items: items.map(({ id_licencia, cantidad, precio_unitario }) => ({ id_licencia, cantidad, precio_unitario }))
    }, { timeout: 12000 })
    const result = data?.data
    if (data?.success !== true || !result || ![result.subtotal, result.descuento, result.total].every(Number.isFinite)
        || result.total < 0 || result.descuento < 0 || Math.abs(result.subtotal - result.descuento - result.total) > 0.001) throw new Error('No se pudo confirmar el descuento.')
    return result
  } catch (error) { throw new Error(error.response?.data?.message || error.message || 'No fue posible validar el cupón. Puedes continuar sin cupón.') }
}
