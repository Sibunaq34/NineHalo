import '../../../assets/css/soporteView.css'

export function renderCrearTicketView({ fromRefund = false } = {}) {
  const backHref = fromRefund ? '/licencia' : '/ayuda'
  const backLabel = fromRefund ? 'Volver a Mis licencias' : 'Volver a Ayuda'
  return `
    <main class="container soporte-screen py-4 py-md-5">
       <a class="button-icon login-back" href="${backHref}" data-link aria-label="${backLabel}">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="soporte-heading">
        <div class="soporte-heading__icon" aria-hidden="true"><i class="bi bi-chat-square-text"></i></div>
        <div>
          <h1>${fromRefund ? 'Solicitar reembolso' : 'Crear ticket de soporte'}</h1>
          <p>${fromRefund ? 'Revisa el asunto y añade el motivo de tu solicitud antes de enviarla.' : 'Describe tu problema para que el equipo pueda revisar tu solicitud.'}</p>
        </div>
      </header>

      <form class="card soporte-form" data-ticket-form novalidate>
        <div class="card-body">
          <div class="alert alert-info" role="status" aria-live="polite" data-ticket-feedback hidden></div>
          <div class="mb-3">
            <label class="form-label" for="ticket-title">Asunto</label>
            <input class="form-control" id="ticket-title" name="titulo" maxlength="180" required
              aria-describedby="ticket-title-error">
            <div class="invalid-feedback" id="ticket-title-error">Ingresa el título del ticket.</div>
          </div>
          <div class="mb-4">
            <label class="form-label" for="ticket-detail">${fromRefund ? 'Motivo del reembolso' : 'Descripción del problema'}</label>
            <textarea class="form-control" id="ticket-detail" name="detalle" maxlength="10000" rows="7"
              required aria-describedby="ticket-detail-error"></textarea>
            <div class="invalid-feedback" id="ticket-detail-error">Describe el problema.</div>
          </div>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button class="btn btn-primary btn-primary-action" type="submit" data-ticket-submit>Enviar ticket</button>
            <a class="btn btn-outline-secondary btn-cancelar" href="${backHref}" data-link>${fromRefund ? 'Volver a Mis licencias' : 'Cancelar'}</a>
          </div>
          <a class="btn btn-link mt-3" href="/tickets" data-link data-ticket-history hidden>Abrir mis conversaciones</a>
        </div>
      </form>
    </main>
  `
}

