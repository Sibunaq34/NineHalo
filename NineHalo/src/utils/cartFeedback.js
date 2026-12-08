import { addToCart } from '../services/carritoService.js'
import { hasValidSession } from '../services/sessionService.js'
import { prefersReducedMotion } from '../services/accessibilityService.js'

export function addLicenseWithFeedback(root, id, button) {
  const feedback = root.querySelector('[data-cart-feedback]')
  try {
    addToCart(id)
  } catch (error) {
    show(error.message, hasValidSession() ? '/carrito' : '/login', hasValidSession() ? 'Ver carrito' : 'Iniciar sesión', true)
    return
  }
  animateCart(root, button)
  show('Licencia agregada al carrito.', '/carrito', 'Ver carrito', false)
  function show(message, href, label, warning) {
    if (!feedback) return
    feedback.hidden=false; feedback.className=`alert alert-${warning?'warning':'success'} mt-3`
    feedback.replaceChildren(document.createTextNode(message+' '))
    const link=document.createElement('a'); link.href=href; link.dataset.link=''; link.className='alert-link'; link.textContent=label
    feedback.append(link); feedback.focus({preventScroll:true}); feedback.scrollIntoView({behavior:prefersReducedMotion()?'instant':'smooth',block:'nearest'})
  }
}

function animateCart(root, button) {
  const icon = root.querySelector('.bottom-navbar__cart-icon')
  if (!icon?.animate || !button || prefersReducedMotion()) return

  const start = button.getBoundingClientRect()
  const end = icon.getBoundingClientRect()
  const x = end.left + end.width / 2 - start.left - start.width / 2
  const y = end.top + end.height / 2 - start.top - start.height / 2
  const item = document.createElement('span')
  item.className = 'cart-add-animation'
  item.textContent = '+1'
  item.setAttribute('aria-hidden', 'true')
  item.style.left = `${start.left + start.width / 2}px`
  item.style.top = `${start.top + start.height / 2}px`
  root.append(item)
  const flight = item.animate([
    { transform: 'translate(-50%, -50%) scale(.8)', opacity: 1 },
    { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.45)`, opacity: .4 },
  ], { duration: 420, easing: 'ease-in-out' })
  flight.finished.then(() => {
    item.remove()
    if (icon.isConnected) icon.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
      { duration: 220, easing: 'ease-out' },
    )
  }, () => item.remove())
}
