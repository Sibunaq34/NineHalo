import axios from 'axios'
import { api } from './api.js'

const KEY = 'ninehalo_registro_verificacion'

export function guardarVerificacionRegistro({ id_verificacion, expires_in }) {
    sessionStorage.setItem(KEY, JSON.stringify({
        id_verificacion,
        expira_en: Date.now() + expires_in * 1000,
    }))
}

export function obtenerVerificacionRegistro() {
    try {
        const data = JSON.parse(sessionStorage.getItem(KEY) || 'null')
        if (!Number.isSafeInteger(data?.id_verificacion) || data.id_verificacion <= 0 || !Number.isFinite(data.expira_en)) return null
        return data
    } catch {
        return null
    }
}

export function limpiarVerificacionRegistro() {
    sessionStorage.removeItem(KEY)
}

export async function verificarCodigoRegistro(id_verificacion, codigo) {
    try {
        const response = await api.post('/api/registro/verificar-codigo', { id_verificacion, codigo })
        if (response.data?.success !== true) throw new Error(response.data?.message || 'No se pudo verificar el correo.')
        return response.data
    } catch (error) {
        if (axios.isAxiosError(error)) {
            throw new Error(error.response?.data?.message || (error.response ? 'No se pudo verificar el código.' : 'No se pudo conectar con el servidor.'))
        }
        throw error
    }
}
