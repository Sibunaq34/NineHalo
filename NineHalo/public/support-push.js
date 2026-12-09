self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('Nine Halo · Soporte', {
    body: 'Tienes una nueva respuesta de soporte. Abre Mis tickets para leerla.',
    icon: '/icons/icon-192.png',
    tag: 'ninehalo-support',
  }))
})

self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'ninehalo-support') return
  event.notification.close()
  event.waitUntil((async () => {
    const destination = new URL('/tickets', self.location.origin)
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const openTickets = windows.find(client => client.url === destination.href)
    if (openTickets) return openTickets.focus()

    const appWindow = windows.find(client => new URL(client.url).origin === destination.origin)
    if (appWindow) {
      const opened = await appWindow.navigate(destination.href)
      if (opened) return opened.focus()
    }
    return self.clients.openWindow(destination.href)
  })())
})
