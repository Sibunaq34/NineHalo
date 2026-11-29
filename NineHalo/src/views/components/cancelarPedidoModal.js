import { Modal } from 'bootstrap'

export function confirmarCancelacionPedido(trigger) {
  return new Promise(resolve => {
    const element = document.createElement('div')
    element.className = 'modal fade checkout-cancel-dialog'
    element.tabIndex = -1
    element.setAttribute('aria-labelledby', 'cancel-order-title')
    element.setAttribute('aria-describedby', 'cancel-order-description')
    element.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-header"><h2 class="modal-title fs-5" id="cancel-order-title">¿Cancelar el pedido?</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
      <div class="modal-body"><p id="cancel-order-description" class="mb-0">Las licencias permanecerán en tu carrito y se liberará el cupón reservado.</p></div>
      <div class="modal-footer"><button type="button" class="btn btn-primary btn-primary-action" data-bs-dismiss="modal" data-keep-order>Seguir con mi compra</button><button type="button" class="btn btn-outline-danger" data-confirm-cancel>Sí, cancelar pedido</button></div>
    </div></div>`
    document.body.append(element)
    const modal = new Modal(element)
    let confirmed = false
    const dismiss = () => { confirmed = false; modal.hide() }
    element.querySelector('[data-confirm-cancel]').addEventListener('click', () => { confirmed = true; modal.hide() })
    element.addEventListener('shown.bs.modal', () => element.querySelector('[data-keep-order]').focus(), { once: true })
    window.addEventListener('popstate', dismiss)
    element.addEventListener('hidden.bs.modal', () => {
      window.removeEventListener('popstate', dismiss)
      modal.dispose()
      element.remove()
      if (trigger?.isConnected) trigger.focus()
      resolve(confirmed)
    }, { once: true })
    modal.show()
  })
}
