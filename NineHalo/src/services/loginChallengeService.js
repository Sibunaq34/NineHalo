
const KEY = 'ninehalo.loginChallenge'

// Guardar token temporal después de validar credenciales
export function saveLoginChallenge({ pre_auth_token, expires_in }) {
  if (
      typeof pre_auth_token !== 'string' ||
      !pre_auth_token.trim()
  ) {
    throw new Error('Token temporal inválido.')
  }

  const seconds = Number(expires_in) || 300

  sessionStorage.setItem(KEY, JSON.stringify({
    pre_auth_token,
    pre_auth_expires_at: Date.now() + seconds * 1000,
    id_verificacion: null,
    expires_at: null
  }))
}

// Obtener desafío temporal
export function getLoginChallenge() {
  try {
    const challenge = JSON.parse(
        sessionStorage.getItem(KEY) || 'null'
    )

    if (!challenge) return null

    if (
        challenge.pre_auth_token &&
        Date.now() >= challenge.pre_auth_expires_at
    ) {
      clearLoginChallenge()
      return null
    }

    if (
        challenge.id_verificacion &&
        Date.now() >= challenge.expires_at
    ) {
      clearLoginChallenge()
      return null
    }

    return challenge

  } catch {
    clearLoginChallenge()
    return null
  }
}

// Guardar el desafío después del envío del correo
export function saveEmailChallenge({ id_verificacion, expires_in }) {
  const challenge = getLoginChallenge()
  const id = Number(id_verificacion)

  if (!challenge) {
    throw new Error('La autenticación ha expirado.')
  }

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Identificador de verificación inválido.')
  }

  sessionStorage.setItem(KEY, JSON.stringify({
    ...challenge,
    method: 'email',
    id_verificacion: id,
    expires_at: Date.now() +
        (Number(expires_in) || 300) * 1000
  }))
}

// Eliminar desafío
export function clearLoginChallenge() {
  sessionStorage.removeItem(KEY)
}

export function saveAuthenticatorChallenge() {
  const challenge=getLoginChallenge()
  if(!challenge?.pre_auth_token)throw new Error('La autorización temporal expiró. Inicia sesión nuevamente.')
  sessionStorage.setItem(KEY,JSON.stringify({...challenge,method:'totp',id_verificacion:null,expires_at:challenge.pre_auth_expires_at}))
}
