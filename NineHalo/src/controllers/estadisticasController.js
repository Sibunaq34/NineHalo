import { clearSession, getSessionUserId, hasValidSession } from '../services/sessionService.js'
import { obtenerEstadisticas } from '../services/estadisticasService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { gameKey, renderEstadisticasError, renderEstadisticasLoading, renderEstadisticasView } from '../views/pages/soporte/estadisticasView.js'
import { renderEstadisticasResults } from '../views/pages/soporte/estadisticasView.js'
import { renderCarritoState } from '../views/pages/compras/carritoView.js'

export function estadisticasController(rootElement) {
  let generation = 0
  let filters = { game: '', platform: '' }
  return { render: load }

  function renderGuest() {
    rootElement.innerHTML = renderMainLayout(renderCarritoState(
      'Inicia sesión para ver tus estadísticas',
      'Debes iniciar sesión para consultar las estadísticas de tus juegos.',
      { login: true, heading: 'Estadísticas', description: 'Consulta la actividad de tus juegos.', icon: 'bi-file-bar-graph' },
    ))
  }

  async function load() {
    const id = getSessionUserId()
    if (!hasValidSession() || !id) { renderGuest(); return }
    const current = ++generation
    rootElement.innerHTML = renderMainLayout(renderEstadisticasLoading())
    const loadingScreen = rootElement.querySelector('.estadisticas-screen')
    try {
      const rows = await obtenerEstadisticas(id)
      if (current !== generation || !loadingScreen.isConnected) return
      rootElement.innerHTML = renderMainLayout(renderEstadisticasView(rows))
      const screen = rootElement.querySelector('[data-statistics-screen]')
      const game = screen.querySelector('[data-statistics-game]')
      const platform = screen.querySelector('[data-statistics-platform]')
      if (game && platform) {
        game.value = filters.game; platform.value = filters.platform
        if (game.selectedIndex < 0) game.value = ''
        if (platform.selectedIndex < 0) platform.value = ''
        const filter = () => {
          filters = { game: game.value, platform: platform.value }
          const selected = rows.filter(row => (!game.value || gameKey(row) === game.value) && (!platform.value || row.plataforma === platform.value))
          screen.querySelector('[data-statistics-results]').innerHTML = renderEstadisticasResults(selected)
        }
        game.addEventListener('change', filter); platform.addEventListener('change', filter); filter()
      }
      screen.querySelector('[data-statistics-refresh]').addEventListener('click', load)
    } catch (error) {
      if (current !== generation || !loadingScreen.isConnected) return
      if (error.status === 401) {
        clearSession()
        renderGuest()
        return
      }
      rootElement.innerHTML = renderMainLayout(renderEstadisticasError(error.message || 'No fue posible consultar las estadísticas.'))
      rootElement.querySelector('[data-statistics-retry]').addEventListener('click', load)
    }
  }
}
