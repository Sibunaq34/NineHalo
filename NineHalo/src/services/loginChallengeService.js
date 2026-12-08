const KEY = 'ninehalo.loginChallenge'

export function saveLoginChallenge({ pre_auth_token, expires_in, authenticator_enabled }) {
  if (typeof pre_auth_token !== 'string' || !pre_auth_token ||
      !Number.isFinite(expires_in) || expires_in <= 0 || typeof authenticator_enabled !== 'boolean') {
    throw new Error('La autorización temporal es inválida.')
  }
  sessionStorage.setItem(KEY, JSON.stringify({
    pre_auth_token,
    authenticator_enabled,
    expires_at: Date.now() + expires_in * 1000,
  }))
}

export function getLoginChallenge() {
  try {
    const challenge = JSON.parse(sessionStorage.getItem(KEY))
    if (typeof challenge?.pre_auth_token === 'string' &&
        typeof challenge.authenticator_enabled === 'boolean' && challenge.expires_at > Date.now()) {
      return challenge
    }
  } catch {
    // A stale or malformed entry cannot resume a login.
  }
  clearLoginChallenge()
  return null
}

export function clearLoginChallenge() {
  sessionStorage.removeItem(KEY)
}
