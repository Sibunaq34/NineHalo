import { api } from './api.js'
export async function consultarPersona(id) {
 try {
 const {data} = await api.get('/api/personas/'+encodeURIComponent(id), {timeout:10000})
 if(!data?.ok || data.data?.cedula!==id || !data.data?.nombre || !data.data?.primerApellido) throw new Error('Respuesta del TSE inválida.')
 return data.data
 } catch(error) { throw new Error(error.response?.data?.mensaje || 'No fue posible consultar el TSE. Reintenta.') }
}
