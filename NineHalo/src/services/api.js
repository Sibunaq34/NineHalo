
import axios from 'axios'
import { getAccessToken } from './sessionService.js'

// URL del API Gateway de Nine Halo
export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'https://boring-jang.138-59-135-33.plesk.page/'

export const api = axios.create({
  baseURL: API_BASE_URL,
})

// Agregar JWT automáticamente a las solicitudes
api.interceptors.request.use(
    (config) => {
      const token = getAccessToken()

      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`)
      }

      return config
    },
    (error) => Promise.reject(error)
)
