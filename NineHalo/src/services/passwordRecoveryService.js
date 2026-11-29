import { api } from './api.js'

async function post(path, body) {
  try {
    const { data } = await api.post(`/api/login/recuperacion/${path}`, body)
    if (data?.success !== true) throw new Error(data?.message || 'No se pudo completar la recuperación.')
    return data.data
  } catch (error) {
    throw new Error(error.response?.data?.message || error.message || 'No se pudo conectar con NineHalo.')
  }
}
export const recoverWithQuestions = body => post('preguntas', body)
export const recoverWithAuthenticator = body => post('autenticador', body)
export const resetRecoveredPassword = body => post('restablecer', body)
