import axios from 'axios'
import { api } from './api.js'
async function request(method,url,body) {
  try {
    const response=await api.request({method,url,data:body})
    if(response.data?.success!==true)throw new Error(response.data?.message||'No fue posible completar la verificación.')
    return response.data.data
  } catch(error) {
    if(axios.isAxiosError(error)){
      error.status=error.response?.status
      error.message=error.response?.data?.message||'No fue posible conectar con el servidor. Inténtalo nuevamente.'
    }
    throw error
  }
}
export const authenticatorStatus=()=>request('get','/api/perfil/autenticador')
export const beginAuthenticator=password=>request('post','/api/perfil/autenticador/vincular',{password})
export const confirmAuthenticator=(id,codigo)=>request('post','/api/perfil/autenticador/confirmar',{id_vinculacion:id,codigo})
export const disableAuthenticator=(id,password,codigo)=>request('post','/api/perfil/autenticador/desactivar',{id_vinculacion:id,password,codigo})
export const loginAuthenticatorStatus=token=>request('post','/api/login/autenticador/estado',{pre_auth_token:token})
export async function verifyAuthenticatorLogin(token,codigo){
  const result=await request('post','/api/login/autenticador/verificar',{pre_auth_token:token,codigo})
  if(typeof result?.access_token!=='string'||!result.access_token)throw new Error('No se recibió una sesión válida.')
  return result
}
