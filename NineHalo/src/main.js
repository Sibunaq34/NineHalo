import { getCartCount } from './services/carritoService.js'
import 'bootstrap/dist/css/bootstrap.min.css'
import './assets/css/app.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import { createHomeController } from './controllers/homeController.js'
import { createRouter } from './router.js'
import { applyAccessibilitySettings, prefersReducedMotion } from './services/accessibilityService.js'
applyAccessibilitySettings()
const appElement = document.querySelector('#app')

if (appElement) {
  appElement.addEventListener('click', event => {
    const button = event.target.closest('[data-theme-toggle]')
    if (!button) return

    const root = document.documentElement
    const theme = root.dataset.bsTheme === 'dark' ? 'light' : 'dark'
    root.dataset.bsTheme = theme
    button.setAttribute('aria-pressed', String(theme === 'dark'))
    try { localStorage.setItem('ninehalo.theme', theme) } catch {
      // The theme still applies for this page session when storage is unavailable.
    }

    if (!prefersReducedMotion()) {
      const icon = button.querySelector('.theme-toggle__icon')
      icon.getAnimations().forEach(animation => animation.cancel())
      icon.animate([
        { transform: 'rotate(-65deg) scale(.65)', opacity: .45 },
        { transform: 'rotate(12deg) scale(1.12)', offset: .7 },
        { transform: 'rotate(0) scale(1)', opacity: 1 },
      ], { duration: 320, easing: 'ease-out' })
    }
  })

  const lazyPage = (pathname, loadController, controllerName, ...args) => async () => {
    const module = await loadController()
    if (window.location.pathname !== pathname) return
    return module[controllerName](appElement, ...args).render()
  }

  const router = createRouter({
    rootElement: appElement,
    routes: {
      '/': () => createHomeController(appElement, (path) => router.navigate(path)).render(),
      '/login': lazyPage('/login', () => import('./controllers/loginController.js'), 'loginController', (path) => router.navigate(path)),
      '/recuperar-contrasena': lazyPage('/recuperar-contrasena', () => import('./controllers/passwordRecoveryController.js'), 'passwordRecoveryController', (path) => router.navigate(path)),
      '/restablecer-contrasena': lazyPage('/restablecer-contrasena', () => import('./controllers/passwordRecoveryController.js'), 'recoveredPasswordController'),
      '/login/verificar': lazyPage('/login/verificar', () => import('./controllers/verificarLoginController.js'), 'verificarLoginController', (path) => router.navigate(path)),
      '/registrar': lazyPage('/registrar', () => import('./controllers/registrarController.js'), 'registrarController', (path, state) => router.navigate(path, state)),
      '/carrito': lazyPage('/carrito', () => import('./controllers/carritoController.js'), 'carritoController', (path) => router.navigate(path)),
      '/compra/resultado': lazyPage('/compra/resultado', () => import('./controllers/facturaController.js'), 'resultadoCompraController', (path) => router.navigate(path)),
      '/facturas': lazyPage('/facturas', () => import('./controllers/facturaController.js'), 'facturasController', (path) => router.navigate(path)),
      '/factura': lazyPage('/factura', () => import('./controllers/facturaController.js'), 'resultadoCompraController', (path) => router.navigate(path), true),
      '/compra': lazyPage('/compra', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path)),
      '/compra/tarjeta': lazyPage('/compra/tarjeta', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'tarjeta'),
      '/compra/sinpe': lazyPage('/compra/sinpe', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'sinpe'),
      '/compra/paypal': lazyPage('/compra/paypal', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'paypal'),
      '/licencia': lazyPage('/licencia', () => import('./controllers/licenciaController.js'), 'licenciaController', (path, state) => router.navigate(path, state)),
      '/perfil/autenticador': lazyPage('/perfil/autenticador', () => import('./controllers/authenticatorController.js'), 'authenticatorController', (path) => router.navigate(path)),
      '/perfil/accesibilidad': lazyPage('/perfil/accesibilidad', () => import('./controllers/accessibilityController.js'), 'accessibilityController'),
      '/perfil': lazyPage('/perfil', () => import('./controllers/perfilController.js'), 'perfilController', (path) => router.navigate(path)),
      '/estadisticas': lazyPage('/estadisticas', () => import('./controllers/estadisticasController.js'), 'estadisticasController'),
      '/ayuda': lazyPage('/ayuda', () => import('./controllers/ayudaController.js'), 'ayudaController'),
      '/crear-ticket': lazyPage('/crear-ticket', () => import('./controllers/crearTicketController.js'), 'crearTicketController'),
      '/tickets': lazyPage('/tickets', () => import('./controllers/ticketsController.js'), 'ticketsController', (path) => router.navigate(path)),
    },
  })
  const startupScreen = document.querySelector('#startup-screen')
  function finishStartup() {
    startupScreen?.remove()
    appElement.removeAttribute('inert')
  }
  const startupTimeout = window.setTimeout(finishStartup, 8000)
  router.render().finally(() => {
    window.clearTimeout(startupTimeout)
    finishStartup()
  })
}

window.addEventListener('ninehalo:cart-changed', () => {
  const count=getCartCount()
  document.querySelectorAll('[data-cart-count]').forEach(badge=>{badge.textContent=String(count);badge.hidden=!count;badge.setAttribute('aria-label',`${count} productos en el carrito`)})
})

