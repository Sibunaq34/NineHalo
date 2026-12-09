import { getSessionUserId, hasValidSession } from '../services/sessionService.js'
import { obtenerConversaciones, obtenerMensajes, enviarMensaje } from '../services/chatService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { supportsPush, getPushConfiguration, enableSupportPush, disableSupportPush } from '../services/supportPushService.js'
import { renderMisTicketsView, renderTicketsError, renderTicketsView, renderChatHeader, renderChatMessages } from '../views/pages/soporte/ticketsView.js'

export function ticketsController(rootElement, navigate) {
  let screen, userId, observer, timer, listAbort, messagesAbort
  let conversations = [], selected = null, messages = [], page = 1, hasOlder = false
  let selectionVersion = 0, fetching = false, loadingOlder = false, refreshingList = false
  const drafts = new Map(), sending = new Set()
  const find = selector => screen.querySelector(selector)
  const alive = () => screen?.isConnected && hasValidSession()
  const selectedTicket = () => conversations.find(item => String(item.id_conversacion) === selected)
  const same = version => alive() && version === selectionVersion
  const feedback = (message = '', error = false) => {
    find('[data-chat-feedback]').textContent = message
    find('[data-chat-feedback]').classList.toggle('text-danger', error)
  }
  function handleError(error, target) {
    if (error.code === 'ERR_CANCELED' || !screen?.isConnected) return
    if (error.status === 401) { dispose(); navigate('/login'); return }
    target(error.message || 'No fue posible conectar con soporte.')
  }
  function dispose() {
    clearInterval(timer); observer?.disconnect(); listAbort?.abort(); messagesAbort?.abort(); selectionVersion++
  }
  function renderList() {
    const query = find('[data-chat-search]').value.trim().toLocaleLowerCase('es')
    const filtered = conversations.filter(item => `${item.asunto} ${item.id_conversacion}`.toLocaleLowerCase('es').includes(query))
    find('[data-chat-list]').innerHTML = renderTicketsView(filtered, selected, Boolean(query))
    find('[data-chat-count]').textContent = conversations.length ? `(${conversations.length})` : ''
  }
  function updateComposer() {
    const ticket = selectedTicket()
    const writable = ticket && ['ABIERTA', 'EN_PROCESO'].includes(ticket.estado)
    const busy = sending.has(selected)
    const input = find('[data-chat-input]')
    input.disabled = !writable || busy
    find('[data-chat-send]').disabled = !writable || busy || !input.value.trim()
    find('[data-chat-send]').textContent = busy ? 'Enviando...' : 'Enviar'
    find('[data-chat-notice]').textContent = !writable ? 'Esta conversación está finalizada. Puedes crear un nuevo ticket si necesitas más ayuda.' : ''
  }
  async function loadList({ quiet = false } = {}) {
    if (!alive() || refreshingList) return
    refreshingList = true
    const refresh = find('[data-chat-list-refresh]')
    refresh.disabled = true
    listAbort = new AbortController()
    try {
      conversations = await obtenerConversaciones(listAbort.signal)
      if (!alive()) return
      renderList()
      if (selected && !selectedTicket()) {
        messagesAbort?.abort(); selected = null; selectionVersion++
        find('[data-chat-thread]').hidden = true; find('[data-chat-welcome]').hidden = false
        find('[data-chat-workspace]').classList.remove('is-chat-open')
      } else if (selected) {
        find('[data-chat-header]').innerHTML = renderChatHeader(selectedTicket())
        updateComposer()
      }
    } catch (error) {
      handleError(error, message => {
        if (!quiet) find('[data-chat-list]').innerHTML = renderTicketsError(message)
        else find('[data-chat-connection]').textContent = 'No se pudo actualizar el estado de la conversación. Intenta actualizar de nuevo.'
      })
    } finally { refreshingList = false; refresh.disabled = false }
  }
  function paintMessages({ bottom = false, older = false } = {}) {
    const history = find('[data-chat-history]')
    const oldHeight = history.scrollHeight, oldTop = history.scrollTop
    const nearBottom = oldHeight - oldTop - history.clientHeight < 100
    find('[data-chat-messages]').innerHTML = renderChatMessages(messages, userId, selectedTicket())
    find('[data-chat-older]').hidden = !hasOlder
    if (older) history.scrollTop = oldTop + history.scrollHeight - oldHeight
    else if (bottom || nearBottom) history.scrollTop = history.scrollHeight
  }
  function mergeMessages(rows) {
    const combined = new Map(messages.map(message => [String(message.id_mensaje), message]))
    for (const message of rows) combined.set(String(message.id_mensaje), message)
    messages = [...combined.values()].sort((a,b) => {
      const date = new Date(a.fecha_envio).getTime() - new Date(b.fecha_envio).getTime()
      if (date) return date
      const first = BigInt(a.id_mensaje), second = BigInt(b.id_mensaje)
      return first < second ? -1 : first > second ? 1 : 0
    })
  }
  async function loadMessages({ initial = false, older = false, bottom = false } = {}) {
    if (!alive() || !selected || fetching || loadingOlder) return
    const version = selectionVersion, id = selected
    const requestedPage = older ? page + 1 : 1
    if (older) loadingOlder = true
    else fetching = true
    messagesAbort = new AbortController()
    const olderButton = find('[data-chat-older]')
    olderButton.disabled = true
    find('[data-chat-refresh]').disabled = true
    if (initial) {
      find('[data-chat-messages]').innerHTML = '<p class="chat-loading" role="status">Cargando mensajes...</p>'
      find('[data-chat-input]').disabled = true; find('[data-chat-send]').disabled = true
    }
    try {
      const result = await obtenerMensajes(id, requestedPage, messagesAbort.signal)
      if (!same(version)) return
      const previous = JSON.stringify(messages)
      mergeMessages(result)
      if (older || initial) { page = requestedPage; hasOlder = result.length === 50 }
      if (initial || older || bottom || previous !== JSON.stringify(messages)) paintMessages({ bottom: initial || bottom, older })
      find('[data-chat-connection]').textContent = 'Las respuestas se actualizan automáticamente.'
      if (initial) feedback()
      updateComposer()
    } catch (error) {
      if (!same(version)) return
      handleError(error, message => {
        if (initial) {
          find('[data-chat-messages]').innerHTML = '<p class="chat-loading">No se pudieron cargar los mensajes. Usa el botón de actualizar para intentar de nuevo.</p>'
          updateComposer()
        }
        feedback(message, true)
      })
    } finally {
      if (version === selectionVersion) {
        fetching = false; loadingOlder = false
        if (screen?.isConnected) {
          olderButton.disabled = false
          find('[data-chat-refresh]').disabled = false
        }
      }
    }
  }
  async function selectConversation(id) {
    if (!conversations.some(item => String(item.id_conversacion) === id)) return
    if (selected) drafts.set(selected, find('[data-chat-input]').value)
    messagesAbort?.abort(); selectionVersion++; fetching = false; loadingOlder = false
    selected = id; messages = []; page = 1; hasOlder = false
    renderList()
    find('[data-chat-welcome]').hidden = true; find('[data-chat-thread]').hidden = false
    find('[data-chat-workspace]').classList.add('is-chat-open')
    find('[data-chat-header]').innerHTML = renderChatHeader(selectedTicket())
    find('[data-chat-input]').value = drafts.get(id) || ''
    find('[data-chat-older]').hidden = true
    feedback(); updateComposer()
    await loadMessages({ initial: true })
  }
  async function send(event) {
    event.preventDefault()
    const ticket = selectedTicket(), id = selected
    if (!ticket || sending.has(id) || !['ABIERTA','EN_PROCESO'].includes(ticket.estado)) return
    const input = find('[data-chat-input]'), content = input.value.trim()
    if (!content || content.length > 10000) { feedback('Escribe un mensaje de hasta 10000 caracteres.', true); return }
    sending.add(id); drafts.set(id, input.value); updateComposer(); feedback()
    try {
      await enviarMensaje(id, content)
      drafts.delete(id)
      if (!alive() || selected !== id) return
      input.value = ''
      feedback('Mensaje enviado.')
      // Replace a pending read with a fresh read so a slow poll cannot hide the sent message.
      messagesAbort?.abort(); selectionVersion++; fetching = false; loadingOlder = false
      await loadMessages({ bottom: true })
    } catch (error) {
      if (selected === id) handleError(error, message => feedback(`${message} Tu mensaje sigue en el campo; comprueba el chat antes de reenviarlo.`, true))
    } finally {
      sending.delete(id)
      if (alive() && selected === id) { updateComposer(); if (!input.disabled) input.focus() }
    }
  }
  async function bindPush() {
    const toggle = find('[data-support-push-toggle]')
    const status = find('[data-support-push-status]')
    if (!supportsPush()) {
      status.textContent = 'Los avisos no están disponibles en este navegador. En iPhone o iPad, abre NineHalo desde la pantalla de inicio.'
      return
    }
    let configuration
    try { configuration = await getPushConfiguration() } catch (error) {
      status.textContent = error.response?.status === 404
        ? 'La API de soporte publicada aún no ofrece notificaciones.'
        : error.isAxiosError ? 'No se pudo consultar la configuración de notificaciones.' : error.message
      return
    }
    if (!alive() || getSessionUserId() !== userId) return
    if (!configuration) {
      status.textContent = 'Las notificaciones están desactivadas en el servidor de soporte.'
      return
    }
    if (Notification.permission === 'denied') {
      status.textContent = 'Permite las notificaciones de NineHalo en los ajustes del dispositivo o del navegador y vuelve a abrir Mis tickets.'
      return
    }
    let enabled = configuration.active
    const paint = () => { toggle.textContent = enabled ? 'Desactivar notificaciones' : 'Activar notificaciones' }
    paint()
    toggle.disabled = false
    status.textContent = ''
    toggle.addEventListener('click', async () => {
      toggle.disabled = true
      status.textContent = ''
      try {
        if (enabled) await disableSupportPush()
        else await enableSupportPush(configuration)
        enabled = !enabled
        paint()
        status.textContent = enabled ? 'Recibirás avisos de soporte en este dispositivo.' : 'Notificaciones desactivadas.'
      } catch (error) {
        status.textContent = error.response?.data?.message || error.message || 'No se pudo cambiar la configuración.'
      } finally { toggle.disabled = false }
    })
  }
  return {
    render() {
      userId = getSessionUserId()
      if (!hasValidSession() || !userId) { navigate('/login'); return }
      dispose()
      rootElement.innerHTML = renderMainLayout(renderMisTicketsView())
      screen = rootElement.querySelector('[data-tickets-screen]')
      bindPush()
      observer = new MutationObserver(() => { if (!screen.isConnected) dispose() })
      observer.observe(rootElement, { childList: true })
      screen.addEventListener('click', event => {
        const conversation = event.target.closest('[data-conversation]')
        if (conversation) { selectConversation(conversation.dataset.conversation); return }
        if (event.target.closest('[data-ticket-retry], [data-chat-list-refresh]')) loadList()
        if (event.target.closest('[data-chat-refresh]')) { loadList({ quiet: true }); loadMessages({ initial: messages.length === 0 }) }
        if (event.target.closest('[data-chat-older]')) loadMessages({ older: true })
        if (event.target.closest('[data-chat-back]')) find('[data-chat-workspace]').classList.remove('is-chat-open')
      })
      find('[data-chat-search]').addEventListener('input', renderList)
      find('[data-chat-form]').addEventListener('submit', send)
      find('[data-chat-input]').addEventListener('input', () => { drafts.set(selected, find('[data-chat-input]').value); updateComposer() })
      find('[data-chat-input]').addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
          event.preventDefault()
          if (!find('[data-chat-send]').disabled) find('[data-chat-form]').requestSubmit()
        }
      })
      loadList()
      timer = setInterval(() => {
        if (!hasValidSession() && screen?.isConnected) { dispose(); navigate('/login'); return }
        if (!alive() || document.hidden || (selected && sending.has(selected))) return
        loadList({ quiet: true }); loadMessages()
      }, 10000)
    },
  }
}
