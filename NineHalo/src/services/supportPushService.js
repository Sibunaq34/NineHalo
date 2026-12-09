import { api } from './api.js'
import { getSessionUserId } from './sessionService.js'

const ownerKey = 'ninehalo.supportPushOwner'
const subscriptionUrl = '/api/tickets/push/suscripcion'

function owner() {
  try { return localStorage.getItem(ownerKey) } catch { return null }
}

export function supportsPush() {
  return window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export async function getPushConfiguration() {
  const { data } = await api.get('/api/tickets/push/config', { timeout: 5000 })
  if (!data?.data?.public_key) return null
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.active) throw new Error('La PWA aún no está lista para recibir avisos. Vuelve a abrir Mis tickets.')
  const subscription = await registration.pushManager.getSubscription()
  return { registration, publicKey: data.data.public_key,
    active: Boolean(subscription && Notification.permission === 'granted' && owner() === String(getSessionUserId())) }
}

export async function enableSupportPush({ registration, publicKey }) {
  const actor = getSessionUserId()
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Permite las notificaciones de NineHalo en los ajustes del navegador.')
  if (!actor || getSessionUserId() !== actor) throw new Error('Inicia sesión para activar las notificaciones.')

  const applicationServerKey = Uint8Array.from(atob(publicKey.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0))
  let subscription = await registration.pushManager.getSubscription()
  if (subscription) {
    const currentKey = new Uint8Array(subscription.options.applicationServerKey)
    if (currentKey.length !== applicationServerKey.length || currentKey.some((value, index) => value !== applicationServerKey[index])) {
      await subscription.unsubscribe()
      subscription = null
    }
  }
  const created = !subscription
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
  try {
    if (getSessionUserId() !== actor) throw new Error('Inicia sesión para activar las notificaciones.')
    await api.put(subscriptionUrl, { endpoint: subscription.endpoint }, { timeout: 5000 })
    try { localStorage.setItem(ownerKey, String(actor)) } catch { /* The subscription is still active. */ }
  } catch (error) {
    if (created) await subscription.unsubscribe().catch(() => {})
    throw error
  }
}

export async function disableSupportPush() {
  if (!supportsPush() || owner() !== String(getSessionUserId())) return
  const registration = await navigator.serviceWorker.getRegistration()
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription) {
    const removed = await Promise.allSettled([
      subscription.unsubscribe(),
      api.delete(subscriptionUrl, { data: { endpoint: subscription.endpoint }, timeout: 3000 }),
    ])
    if (removed.every(result => result.status === 'rejected')) throw new Error('No se pudieron desactivar las notificaciones. Intenta de nuevo.')
  }
  try { localStorage.removeItem(ownerKey) } catch { /* The subscription was still removed. */ }
}
