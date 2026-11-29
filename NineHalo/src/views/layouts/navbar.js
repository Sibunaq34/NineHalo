import { getCartCount } from '../../services/carritoService.js'
export function renderMainNavBar(content) {
    const count=getCartCount()
    return `
    <nav class="navbar bottom-navbar" aria-label="Navegación principal">
        <div class="bottom-navbar__items">
            <a class="bottom-navbar__item" href="/" ${window.location.pathname === '/' ? 'aria-current="page"' : ''} data-link><i class="bi bi-house-door" aria-hidden="true"></i><span>Inicio</span></a>
            <a class="bottom-navbar__item bottom-navbar__cart" href="/carrito" ${(window.location.pathname === '/carrito' || window.location.pathname === '/compra' || window.location.pathname.startsWith('/compra/')) ? 'aria-current="page"' : ''} data-link><span class="bottom-navbar__cart-icon"><i class="bi bi-cart3" aria-hidden="true"></i><span class="cart-badge" data-cart-count ${count ? '' : 'hidden'} aria-label="${count} productos en el carrito">${count}</span></span><span>Carrito</span></a>
            <a class="bottom-navbar__item" href="/estadisticas" ${window.location.pathname === '/estadisticas' ? 'aria-current="page"' : ''} data-link><i class="bi bi-file-bar-graph" aria-hidden="true"></i><span>Estadísticas</span></a>
            <a class="bottom-navbar__item" href="/perfil" ${(window.location.pathname.startsWith('/perfil') || ['/facturas','/factura'].includes(window.location.pathname)) ? 'aria-current="page"' : ''} data-link><i class="bi bi-person" aria-hidden="true"></i><span>Perfil</span></a>
            <a class="bottom-navbar__item" href="/ayuda" ${['/ayuda', '/crear-ticket', '/tickets'].includes(window.location.pathname) ? 'aria-current="page"' : ''} data-link><i class="bi bi-patch-question" aria-hidden="true"></i><span>Ayuda</span></a>
        </div>
    </nav>
    
    `
}


