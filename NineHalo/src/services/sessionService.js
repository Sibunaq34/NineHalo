const SESSION_KEY = 'ninehalo.session'
function parseClaims(token) {
  const part = token.split('.')[1]
  if (!part) throw new Error('JWT inválido.')
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}
function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null')
    if (!session?.access_token || !Number.isInteger(session.id_usuario) || session.id_usuario <= 0 ||
        !Number.isFinite(session.expires_at) || Date.now() >= session.expires_at) return null
    return session
  } catch { return null }
}
export function setSession(accessToken) {
  if (typeof accessToken !== 'string' || !accessToken) throw new TypeError('Se requiere un JWT.')
  const claims = parseClaims(accessToken)
  const userId = Number(claims.sub ?? claims.nameid ?? claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'])
  const expiration = Number(claims.exp) * 1000
  if (!Number.isInteger(userId) || userId <= 0 || !Number.isFinite(expiration) || Date.now() >= expiration) {
    throw new Error('El JWT no contiene un identificador de usuario o expiración válidos.')
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id_usuario: userId, access_token: accessToken, expires_at: expiration }))
}
export function hasValidSession() { return readSession() !== null }
export function getSessionUserId() { return readSession()?.id_usuario ?? null }
export function getAccessToken() { return readSession()?.access_token ?? null }
export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem('ninehalo.profile')
  sessionStorage.removeItem('ninehalo.user')
}
