import '../../../assets/css/estadisticasView.css'

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const number = value => new Intl.NumberFormat('es-CR').format(value)
export const gameKey = row => String(row.id_juego ?? row.juego ?? '')

export function renderEstadisticasLoading() {
  return `
        <main class="container estadisticas-screen py-4 py-md-5">
            <section class="estadisticas-state card text-center" role="status">
                <div class="card-body py-5">
                    <span class="spinner-border text-primary" aria-hidden="true"></span>
                    <p>Cargando estadísticas...</p>
                </div>
            </section>
        </main>`
}

export function renderEstadisticasResults(rows = []) {
  if (!rows.length) return `<section class="estadisticas-empty" role="status"><i class="bi bi-bar-chart" aria-hidden="true"></i><h2>No hay resultados para estos filtros</h2><p>Prueba con otro juego o plataforma.</p></section>`
  const groups = new Map()
  for (const row of rows) {
    const key = String(row.id_compra_juego ?? `${row.id_compra ?? ''}:${gameKey(row)}`)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  const total = rows.reduce((sum, row) => sum + row.jugadores_baneados, 0)
  return `
    <div class="estadisticas-summary" aria-label="Resumen de los resultados">
      <article><span>Jugadores baneados</span><strong>${number(total)}</strong><small>Total de los resultados visibles</small></article>
      <article><span>Juegos</span><strong>${number(new Set(rows.map(gameKey)).size)}</strong><small>Con estadísticas registradas</small></article>
      <article><span>Plataformas</span><strong>${number(new Set(rows.map(row => row.plataforma)).size)}</strong><small>En los resultados visibles</small></article>
    </div>
    <div class="estadisticas-games">${[...groups.values()].map(items => {
      const first = items[0]
      const max = Math.max(1, ...items.map(row => row.jugadores_baneados))
      return `<section class="card estadisticas-card"><div class="card-body">
        <header class="estadisticas-game-heading"><div class="estadisticas-game-icon"><i class="bi bi-controller" aria-hidden="true"></i></div><div><h2>${escapeHtml(first.juego || 'Juego sin nombre')}</h2><p>${escapeHtml(first.licencia || 'Licencia')}${first.id_compra ? ` <span>· Compra #${escapeHtml(first.id_compra)}</span>` : ''}</p></div></header>
        <div class="estadisticas-list">${items.map(row => `<article class="estadisticas-item"><div class="estadisticas-item__label"><span>${escapeHtml(row.plataforma)}</span><strong>${number(row.jugadores_baneados)}</strong></div><div class="estadisticas-bar" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, row.jugadores_baneados / max * 100))}%"></span></div><small>jugadores baneados</small></article>`).join('')}</div>
      </div></section>`
    }).join('')}</div>`
}

export function renderEstadisticasView(rows = []) {
  const games = [...new Map(rows.map(row => [gameKey(row), row.juego || 'Juego sin nombre'])).entries()]
  const platforms = [...new Set(rows.map(row => row.plataforma))]
  return `
        <main class="container estadisticas-screen py-4 py-md-5" data-statistics-screen>
            <a class="button-icon login-back" href="/login" data-link aria-label="Volver al inicio">
                <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="estadisticas-heading">
              <div class="estadisticas-heading__icon">
                  <i class="bi bi-bar-chart-line" aria-hidden="true"></i>
              </div>
              <div>
                  <h1>Estadísticas</h1>
                  <p>La actividad de tus juegos, por plataforma.</p>
              </div>
              <button class="btn btn-primary btn-primary-action estadisticas-refresh" type="button" data-statistics-refresh>
                      <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Actualizar
              </button>
            </header>
            <div data-statistics-feedback role="status" aria-live="polite">   
            </div>
            ${rows.length ? `<div class="estadisticas-filters">
            <div>
              <label for="stats-game">Juego</label>
              <select class="form-select" id="stats-game" data-statistics-game>
                <option value="">Todos los juegos</option>
                ${games.map(([id, name]) => `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="stats-platform">Plataforma</label>
              <select class="form-select" id="stats-platform" data-statistics-platform>
                <option value="">Todas las plataformas</option>
                ${platforms.map(platform => `<option>${escapeHtml(platform)}</option>`).join('')}
              </select>
            </div>
            </div>
            <div data-statistics-results aria-live="polite">
                ${renderEstadisticasResults(rows)}</div>` : 
              `<section class="card estadisticas-state text-center">
                  <div class="card-body py-5">
                      <i class="bi bi-graph-up estadisticas-state__icon" aria-hidden="true"></i>
                      <h2>Aún no hay estadísticas</h2>
                      <p>Los resultados aparecerán cuando tus juegos tengan actividad registrada en una licencia activa.</p>
                      <a class="btn btn-primary btn-primary-action" href="/licencia" data-link>Ver mi licencia</a>
                  </div>
               </section>`}
        </main>`
}
export function renderEstadisticasSinLicencia() {
  return `<main class="container estadisticas-screen py-4 py-md-5"><section class="estadisticas-state card text-center"><div class="card-body py-5"><h1>Licencia requerida</h1><p>Se requiere una licencia activa para consultar las estadísticas.</p><a class="btn btn-primary" href="/" data-link>Ver licencias</a></div></section></main>`
}
export function renderEstadisticasError(message) {
  return `<main class="container estadisticas-screen py-4 py-md-5"><section class="estadisticas-state card text-center"><div class="card-body py-5"><i class="bi bi-exclamation-triangle estadisticas-state__icon" aria-hidden="true"></i><h1>No se pudieron cargar las estadísticas</h1><p>${escapeHtml(message)}</p><button class="btn btn-outline-primary" type="button" data-statistics-retry>Intentar de nuevo</button></div></section></main>`
}
