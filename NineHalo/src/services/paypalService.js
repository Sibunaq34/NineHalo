import { api } from './api.js'

async function request(path, method = 'get') {
  try {
    const { data } = await api[method](path, ...(method === 'post' ? [{}, { timeout: 65000 }] : [{ timeout: 15000 }]))
    if (!data?.success || !data.data) throw new Error('Respuesta de PayPal no confirmada.')
    return data.data
  } catch (error) {
    throw new Error(error.response?.data?.message || error.message || 'No fue posible consultar PayPal. Revisa el pago antes de intentar otro cobro.')
  }
}
export const getPayPalConfig = () => request('/api/compras/paypal/config')
export const crearOrdenPayPal = key => request(`/api/compras/carrito/${encodeURIComponent(key)}/paypal/orden`, 'post')
export const capturarOrdenPayPal = key => request(`/api/compras/carrito/${encodeURIComponent(key)}/paypal/capturar`, 'post')

let sdkPromise, sdkClient
export function cargarPayPal(config) {
  if (sdkPromise && sdkClient === config.client_id) return sdkPromise
  if (!config.enabled || !config.client_id) return Promise.reject(new Error('PayPal todavía no está configurado. Puedes pagar con tarjeta o SINPE.'))
  sdkClient = config.client_id
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const params = new URLSearchParams({ 'client-id': config.client_id, currency: config.currency, intent: 'capture', components: 'buttons', locale: 'es_ES' })
    script.src = `https://www.paypal.com/sdk/js?${params}`
    script.dataset.namespace = 'nineHaloPayPal'
    script.async = true
    const fail = () => { clearTimeout(timer); script.remove(); sdkPromise = null; reject(new Error('No se pudo cargar PayPal. Comprueba la conexión y vuelve a seleccionar PayPal.')) }
    const timer = setTimeout(fail, 20000)
    script.onload = () => {
      clearTimeout(timer)
      if (window.nineHaloPayPal) resolve(window.nineHaloPayPal)
      else fail()
    }
    script.onerror = fail
    document.head.append(script)
  })
  return sdkPromise
}
