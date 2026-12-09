import '../../../assets/css/soporteView.css'

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const states = { ABIERTA: 'Abierta', EN_PROCESO: 'En proceso', RESUELTA: 'Resuelta', CERRADA: 'Cerrada' }
export function formatTicketDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Fecha no disponible' : new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
export function renderTicketsLoading() {
  return `<div class="chat-placeholder" role="status"><span class="spinner-border text-primary" aria-hidden="true"></span><p>Cargando conversaciones...</p></div>`
}
export function renderTicketsError(message) {
  return `<div class="chat-placeholder" role="alert"><i class="bi bi-wifi-off" aria-hidden="true"></i><p>${escapeHtml(message)}</p><button class="btn btn-outline-primary" type="button" data-ticket-retry>Intentar de nuevo</button></div>`
}
export function renderTicketsView(rows = [], selected = null, hasSearch = false) {
  if (!rows.length) return `<div class="chat-placeholder"><i class="bi bi-chat-left-text" aria-hidden="true"></i><h2>${hasSearch ? 'Sin coincidencias' : 'Aún no tienes conversaciones'}</h2><p>${hasSearch ? 'Prueba con otro asunto o número de ticket.' : 'Crea un ticket para conversar con el equipo de soporte.'}</p></div>`
  return rows.map(ticket => `<button class="chat-ticket ${String(ticket.id_conversacion) === String(selected) ? 'is-selected' : ''}" type="button" data-conversation="${escapeHtml(ticket.id_conversacion)}" aria-pressed="${String(ticket.id_conversacion) === String(selected)}">
    <span class="chat-ticket__top"><span class="chat-ticket__id">#${escapeHtml(ticket.id_conversacion)}</span><span class="chat-state chat-state--${escapeHtml(Object.hasOwn(states, ticket.estado) ? ticket.estado.toLowerCase() : 'unknown')}">${escapeHtml(states[ticket.estado] || ticket.estado)}</span></span>
    <strong>${escapeHtml(ticket.asunto || 'Solicitud de soporte')}</strong><span class="chat-ticket__date">${escapeHtml(formatTicketDate(ticket.fecha_creacion))}</span><span class="chat-ticket__open">Ver conversación <i class="bi bi-arrow-right" aria-hidden="true"></i></span>
  </button>`).join('')
}
export function renderChatHeader(ticket) {
  return `<button class="btn btn-light chat-mobile-back" type="button" data-chat-back aria-label="Volver a las conversaciones"><i class="bi bi-arrow-left" aria-hidden="true"></i></button><div class="chat-header__title"><span>Ticket #${escapeHtml(ticket.id_conversacion)}</span><h2>${escapeHtml(ticket.asunto)}</h2><span class="chat-state chat-state--${escapeHtml(Object.hasOwn(states, ticket.estado) ? ticket.estado.toLowerCase() : 'unknown')}">${escapeHtml(states[ticket.estado] || ticket.estado)}</span></div><button class="btn btn-outline-primary chat-refresh" type="button" data-chat-refresh aria-label="Actualizar conversación"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i></button>`
}
export function renderChatMessages(messages, userId, ticket) {
  if (!messages.length) return `<div class="chat-placeholder"><i class="bi bi-chat-dots" aria-hidden="true"></i><p>Esta conversación aún no tiene mensajes.</p></div>`
  return messages.map(message => {
    const mine = String(message.id_remitente) === String(userId)
    const sender = mine ? 'Tú' : String(ticket.id_usuario) === String(userId) ? 'Equipo de soporte' : 'Cliente'
    return `<article class="chat-message ${mine ? 'chat-message--mine' : ''}" aria-label="Mensaje de ${sender}"><span class="chat-message__author">${sender}</span><p>${escapeHtml(message.contenido)}</p><time class="chat-message__time">${escapeHtml(formatTicketDate(message.fecha_envio))}${message.fecha_edicion ? ' · Editado' : ''}</time></article>`
  }).join('')
}
export function renderMisTicketsView() {
  return `<main class="container soporte-screen soporte-chats-screen py-4 py-md-5" data-tickets-screen>
      <a class="button-icon login-back" href="/ayuda" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
    <header class="soporte-heading"><div class="soporte-heading__icon" aria-hidden="true"><i class="bi bi-chat-square-text"></i></div><div><h1>Mis tickets</h1><p>Conversa con nuestro equipo y da seguimiento a tus solicitudes.</p></div><a class="btn btn-primary btn-primary-action chat-new" href="/crear-ticket" data-link><i class="bi bi-plus-lg" aria-hidden="true"></i> Crear ticket</a></header>
    <div class="mb-3" data-support-push>
      <button class="btn btn-outline-primary" type="button" data-support-push-toggle disabled>Activar notificaciones</button>
      <p class="small mt-2 mb-0" role="status" data-support-push-status>Comprobando disponibilidad de notificaciones…</p>
    </div>
    <div class="chat-workspace" data-chat-workspace>
      <aside class="chat-sidebar" aria-label="Conversaciones de soporte"><div class="chat-sidebar__heading"><h2>Conversaciones <span data-chat-count></span></h2><button class="btn btn-sm btn-light" type="button" data-chat-list-refresh aria-label="Actualizar lista"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i></button></div><label for="chat-search" class="visually-hidden">Buscar ticket por asunto o número</label><div class="chat-search"><i class="bi bi-search" aria-hidden="true"></i><input class="form-control" id="chat-search" type="search" placeholder="Buscar conversación" data-chat-search></div><div class="chat-list" data-chat-list>${renderTicketsLoading()}</div></aside>
      <section class="chat-panel" aria-label="Conversación seleccionada" data-chat-panel>
        <div class="chat-placeholder chat-welcome" data-chat-welcome><span class="chat-welcome__icon"><i class="bi bi-chat-dots" aria-hidden="true"></i></span><h2>Tu soporte, en una conversación</h2><p>Selecciona un ticket para leer los mensajes y continuar la conversación.</p></div>
        <div class="chat-thread" data-chat-thread hidden><header class="chat-header" data-chat-header></header><div class="chat-connection" role="status" data-chat-connection>Las respuestas se actualizan automáticamente.</div><div class="chat-history" data-chat-history tabindex="0" aria-label="Historial de mensajes"><div class="chat-older"><button class="btn btn-sm btn-outline-secondary" type="button" data-chat-older hidden>Cargar mensajes anteriores</button></div><div class="chat-messages" role="log" aria-live="polite" aria-relevant="additions" data-chat-messages></div></div><form class="chat-composer" data-chat-form><p class="chat-composer__notice" data-chat-notice></p><label for="chat-message" class="visually-hidden">Escribe tu mensaje</label><textarea class="form-control" id="chat-message" name="mensaje" rows="2" maxlength="10000" placeholder="Escribe tu mensaje..." required data-chat-input></textarea><div class="chat-composer__footer"><small>Enter para enviar · Shift + Enter para una nueva línea</small><button class="btn btn-primary btn-primary-action" type="submit" data-chat-send><i class="bi bi-send" aria-hidden="true"></i> Enviar</button></div><div class="chat-feedback" role="status" aria-live="polite" data-chat-feedback></div></form></div>
      </section>
    </div>
  </main>`
}
