import { getCartCount } from './services/carritoService.js'
import 'bootstrap/dist/css/bootstrap.min.css'
import './assets/css/app.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import { createHomeController } from './controllers/homeController.js'
import { createRouter } from './router.js'
const appElement = document.querySelector('#app')

if (appElement) {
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
      '/login/metodo': lazyPage('/login/metodo', () => import('./controllers/seleccionarMetodoController.js'), 'seleccionarMetodoController', (path) => router.navigate(path)),
      '/login/verificar': lazyPage('/login/verificar', () => import('./controllers/verificarLoginController.js'), 'verificarLoginController', (path) => router.navigate(path)),
      '/registrar': lazyPage('/registrar', () => import('./controllers/registrarController.js'), 'registrarController', (path) => router.navigate(path)),
      '/verificar-correo': lazyPage('/verificar-correo', () => import('./controllers/verificarCorreoController.js'), 'verificarCorreoController', (path) => router.navigate(path)),
      '/carrito': lazyPage('/carrito', () => import('./controllers/carritoController.js'), 'carritoController', (path) => router.navigate(path)),
      '/compra/resultado': lazyPage('/compra/resultado', () => import('./controllers/facturaController.js'), 'resultadoCompraController', (path) => router.navigate(path)),
      '/facturas': lazyPage('/facturas', () => import('./controllers/facturaController.js'), 'facturasController', (path) => router.navigate(path)),
      '/factura': lazyPage('/factura', () => import('./controllers/facturaController.js'), 'resultadoCompraController', (path) => router.navigate(path), true),
      '/compra': lazyPage('/compra', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path)),
      '/compra/tarjeta': lazyPage('/compra/tarjeta', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'tarjeta'),
      '/compra/sinpe': lazyPage('/compra/sinpe', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'sinpe'),
      '/compra/paypal': lazyPage('/compra/paypal', () => import('./controllers/compraController.js'), 'compraController', (path) => router.navigate(path), 'paypal'),
      '/licencia': lazyPage('/licencia', () => import('./controllers/licenciaController.js'), 'licenciaController', (path) => router.navigate(path)),
      '/perfil/autenticador': lazyPage('/perfil/autenticador', () => import('./controllers/authenticatorController.js'), 'authenticatorController', (path) => router.navigate(path)),
      '/perfil': lazyPage('/perfil', () => import('./controllers/perfilController.js'), 'perfilController', (path) => router.navigate(path)),
      '/estadisticas': lazyPage('/estadisticas', () => import('./controllers/estadisticasController.js'), 'estadisticasController', (path) => router.navigate(path)),
      '/ayuda': lazyPage('/ayuda', () => import('./controllers/ayudaController.js'), 'ayudaController'),
      '/crear-ticket': lazyPage('/crear-ticket', () => import('./controllers/crearTicketController.js'), 'crearTicketController', (path) => router.navigate(path)),
      '/tickets': lazyPage('/tickets', () => import('./controllers/ticketsController.js'), 'ticketsController', (path) => router.navigate(path)),
    },
  })
  router.render()
}

window.addEventListener('ninehalo:cart-changed', () => {
  const count=getCartCount()
  document.querySelectorAll('[data-cart-count]').forEach(badge=>{badge.textContent=String(count);badge.hidden=!count;badge.setAttribute('aria-label',`${count} productos en el carrito`)})
})

