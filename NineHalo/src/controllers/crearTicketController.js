import { getSessionUserId, hasValidSession } from '../services/sessionService.js'
import { crearTicket } from '../services/ticketService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderCrearTicketView } from '../views/pages/soporte/crearTicketView.js'
import { renderCarritoState } from '../views/pages/compras/carritoView.js'

export function crearTicketController(rootElement) {
  return {
    render() {
      const idUsuario = getSessionUserId()
      if (!hasValidSession() || !idUsuario) {
        rootElement.innerHTML = renderMainLayout(renderCarritoState(
          'Inicia sesión para crear un ticket',
          'Debes iniciar sesión para enviar una consulta al equipo de soporte.',
          {
            login: true,
            heading: 'Crear ticket',
            description: 'Contacta al equipo de soporte.',
            icon: 'bi-ticket-perforated',
            backHref: '/ayuda',
            backLabel: 'Volver a Ayuda',
          },
        ))
        return
      }

      const refundDraft = window.history.state?.refund
      const refund = refundDraft?.actor === idUsuario &&
        /^\d+$/.test(refundDraft?.purchaseId) && /^NH-[A-F0-9]{32}$/.test(refundDraft?.invoice)
        ? refundDraft : null

      rootElement.innerHTML = renderMainLayout(renderCrearTicketView({ fromRefund: Boolean(refund) }))
      const form = rootElement.querySelector('[data-ticket-form]')
      const feedback = rootElement.querySelector('[data-ticket-feedback]')
      const submitButton = rootElement.querySelector('[data-ticket-submit]')
      const historyLink = rootElement.querySelector('[data-ticket-history]')
      const fields = [...form.querySelectorAll('[required]')]
      const invoiceKey='ninehalo.claim-invoice.'+idUsuario
      const invoiceNumber=sessionStorage.getItem(invoiceKey)
      sessionStorage.removeItem(invoiceKey)
      if (refund) {
        form.elements.titulo.value = `Reembolso - ${refund.invoice}`
        form.elements.titulo.readOnly = true
        form.elements.detalle.value = `Solicito un reembolso para la licencia de la factura ${refund.invoice}.`
      } else if(invoiceNumber && /^NH-[A-F0-9]{32}$/.test(invoiceNumber)){
        form.elements.titulo.value='Consulta sobre factura '+invoiceNumber
        form.elements.detalle.value='Factura: '+invoiceNumber+'\n\nDescribe aquí el motivo de tu consulta o reclamo.'
      }

      form.addEventListener('input', (event) => {
        event.target.classList.remove('is-invalid', 'is-valid')
      })

      form.addEventListener('submit', async (event) => {
        event.preventDefault()
        feedback.hidden = true
        historyLink.hidden = true

        let valid = true
        for (const field of fields) {
          const fieldIsValid = Boolean(field.value.trim())
          field.classList.toggle('is-invalid', !fieldIsValid)
          field.classList.toggle('is-valid', fieldIsValid)
          valid = fieldIsValid && valid
        }
        if (!valid || submitButton.disabled) return

        submitButton.disabled = true
        submitButton.textContent = 'Enviando...'
        try {
          const result = await crearTicket(idUsuario, {
            titulo: form.elements.titulo.value.trim(),
            detalle: form.elements.detalle.value.trim(),
            idCompra: refund?.purchaseId,
          })
          feedback.className = 'alert alert-success'
          const ticketId = result.data?.id_soporte ??
            result.data?.ticket?.id_soporte ??
            result.id_soporte
          const successMessage = typeof result.message === 'string' && result.message
            ? result.message
            : 'El ticket se creó correctamente.'
          feedback.textContent = `${successMessage}${ticketId !== undefined ? ` Identificador: ${ticketId}.` : ''}`
          feedback.hidden = false
          form.reset()
          if (refund) {
            const { refund: _draft, ...state } = window.history.state ?? {}
            if (form.isConnected) window.history.replaceState(state, '')
            fields.forEach(field => { field.disabled = true })
          }
          fields.forEach((field) => field.classList.remove('is-invalid', 'is-valid'))
          historyLink.hidden = false
        } catch (error) {
          feedback.className = `alert ${error.status === 403 || error.code === 'LICENSE_REQUIRED' ? 'alert-warning' : 'alert-danger'}`
          feedback.textContent = error.message || 'No fue posible enviar el ticket.'
          feedback.hidden = false
        } finally {
          submitButton.disabled = fields[0].disabled
          submitButton.textContent = 'Enviar ticket'
        }
      })
    },
  }
}
