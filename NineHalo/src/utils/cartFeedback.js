import { addToCart } from '../services/carritoService.js'
import { hasValidSession } from '../services/sessionService.js'

export function addLicenseWithFeedback(root, id) {
  const feedback = root.querySelector('[data-cart-feedback]')
  try {
    addToCart(id)
    show('Licencia agregada al carrito.', '/carrito', 'Ver carrito', false)
  } catch (error) {
    show(error.message, hasValidSession() ? '/carrito' : '/login', hasValidSession() ? 'Ver carrito' : 'Iniciar sesión', true)
  }
  function show(message, href, label, warning) {
    if (!feedback) return
    feedback.hidden=false; feedback.className=`alert alert-${warning?'warning':'success'} mt-3`
    feedback.replaceChildren(document.createTextNode(message+' '))
    const link=document.createElement('a'); link.href=href; link.dataset.link=''; link.className='alert-link'; link.textContent=label
    feedback.append(link); feedback.focus({preventScroll:true}); feedback.scrollIntoView({behavior:'smooth',block:'nearest'})
  }
}
