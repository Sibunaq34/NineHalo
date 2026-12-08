/**
 * Router sencillo con History API. Para agregar una pantalla, añade una ruta
 * al objeto `routes` desde main.js.
 */
export function createRouter({ rootElement, routes, fallback = '/' }) {
  let generation = 0
  async function renderRoute(pathname = window.location.pathname) {
    const current = ++generation
    if (!routes[pathname]) {
      pathname = fallback
      window.history.replaceState({}, '', pathname)
    }
    const render = routes[pathname] ?? routes[fallback]

    if (!render) {
      throw new Error(`No hay una ruta configurada para ${pathname} ni para ${fallback}`)
    }

    try {
      await render()
      if (current === generation && window.location.hash) {
        const target = document.getElementById(window.location.hash.slice(1))
        if (target && rootElement.contains(target)) target.scrollIntoView({ block: 'start' })
      }
    } catch (error) {
      if (current !== generation) return
      console.error('No se pudo cargar la pantalla:', error)
      const message = document.createElement('main')
      message.className = 'container py-5'
      message.setAttribute('role', 'alert')
      message.innerHTML = '<h1 class="h4">No pudimos cargar esta pantalla</h1><p>Inténtalo de nuevo. Si el problema continúa, reinicia el proyecto desde su carpeta.</p><button class="btn btn-primary me-2" type="button">Reintentar</button><a href="/" data-link class="button-icon login-back" aria-label="Volver al inicio"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>'
      message.querySelector('button').addEventListener('click', () => window.location.reload())
      rootElement.replaceChildren(message)
    }
  }

  function handleClick(event) {
    const link = event.target.closest('a[data-link]')

    if (!link || event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    const destination = new URL(link.href, window.location.origin)
    if (destination.origin !== window.location.origin) return

    event.preventDefault()
    window.history.pushState({}, '', destination.pathname + destination.hash)
    renderRoute(destination.pathname)
  }

  rootElement.addEventListener('click', handleClick)
  window.addEventListener('popstate', () => renderRoute())

  return {
    render: () => renderRoute(),
    navigate(pathname, state = {}) {
      window.history.pushState(state, '', pathname)
      renderRoute(pathname)
    },
  }
}
