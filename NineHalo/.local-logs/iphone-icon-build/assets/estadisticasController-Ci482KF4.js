import{E as e,T as t,c as n,l as r,s as i,w as a}from"./index-COCEVr6-.js";import{r as o}from"./carritoView-Bzi5GSRz.js";async function s(e){let t=Number(e);if(!Number.isInteger(t)||t<=0){let e=TypeError(`El id del usuario es inválido.`);throw e.status=400,e}try{let e=await i.get(`/api/estadisticas/${t}`),n=e.data;if(!n?.success){let t=Error(n?.message||`No fue posible consultar las estadísticas.`);throw t.status=e.status,t.response={status:e.status,data:n},t}if(!Array.isArray(n.data))throw Error(`La respuesta de estadísticas no tiene el formato esperado.`);return n.data.map(e=>{let t=Number(e.jugadores_baneados);if(!Number.isFinite(t)||t<0||!Number.isInteger(t))throw Error(`Se recibió una cantidad de jugadores inválida.`);return{...e,plataforma:String(e.plataforma||`Sin plataforma`),jugadores_baneados:t}})}catch(e){if(n.isAxiosError(e)){if(!e.response)e.message=`No fue posible establecer la conexion.`;else{let t=e.response.status,n=e.response.data;e.status=t,t===403&&n?.requiereLicencia?(e.code=`LICENCIA_REQUERIDA`,e.message=n.message||`Necesitas una licencia activa para consultar las estadísticas.`):e.message=t===500?`No fue posible consultar las estadísticas. Inténtalo nuevamente.`:n?.message||`No fue posible consultar las estadísticas.`}}throw e}}var c=e=>String(e??``).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]),l=e=>new Intl.NumberFormat(`es-CR`).format(e),u=e=>String(e.id_juego??e.juego??``);function d(){return`
        <main class="container estadisticas-screen py-4 py-md-5">
            <section class="estadisticas-state card text-center" role="status">
                <div class="card-body py-5">
                    <span class="spinner-border text-primary" aria-hidden="true"></span>
                    <p>Cargando estadísticas...</p>
                </div>
            </section>
        </main>`}function f(e=[]){if(!e.length)return`<section class="estadisticas-empty" role="status"><i class="bi bi-bar-chart" aria-hidden="true"></i><h2>No hay resultados para estos filtros</h2><p>Prueba con otro juego o plataforma.</p></section>`;let t=new Map;for(let n of e){let e=String(n.id_compra_juego??`${n.id_compra??``}:${u(n)}`);t.has(e)||t.set(e,[]),t.get(e).push(n)}return`
    <div class="estadisticas-summary" aria-label="Resumen de los resultados">
      <article><span>Jugadores baneados</span><strong>${l(e.reduce((e,t)=>e+t.jugadores_baneados,0))}</strong><small>Total de los resultados visibles</small></article>
      <article><span>Juegos</span><strong>${l(new Set(e.map(u)).size)}</strong><small>Con estadísticas registradas</small></article>
      <article><span>Plataformas</span><strong>${l(new Set(e.map(e=>e.plataforma)).size)}</strong><small>En los resultados visibles</small></article>
    </div>
    <div class="estadisticas-games">${[...t.values()].map(e=>{let t=e[0],n=Math.max(1,...e.map(e=>e.jugadores_baneados));return`<section class="card estadisticas-card"><div class="card-body">
        <header class="estadisticas-game-heading"><div class="estadisticas-game-icon"><i class="bi bi-controller" aria-hidden="true"></i></div><div><h2>${c(t.juego||`Juego sin nombre`)}</h2><p>${c(t.licencia||`Licencia`)}${t.id_compra?` <span>· Compra #${c(t.id_compra)}</span>`:``}</p></div></header>
        <div class="estadisticas-list">${e.map(e=>`<article class="estadisticas-item"><div class="estadisticas-item__label"><span>${c(e.plataforma)}</span><strong>${l(e.jugadores_baneados)}</strong></div><div class="estadisticas-bar" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,e.jugadores_baneados/n*100))}%"></span></div><small>jugadores baneados</small></article>`).join(``)}</div>
      </div></section>`}).join(``)}</div>`}function p(e=[]){let t=[...new Map(e.map(e=>[u(e),e.juego||`Juego sin nombre`])).entries()],n=[...new Set(e.map(e=>e.plataforma))];return`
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
            ${e.length?`<div class="estadisticas-filters">
            <div>
              <label for="stats-game">Juego</label>
              <select class="form-select" id="stats-game" data-statistics-game>
                <option value="">Todos los juegos</option>
                ${t.map(([e,t])=>`<option value="${c(e)}">${c(t)}</option>`).join(``)}
              </select>
            </div>
            <div>
              <label for="stats-platform">Plataforma</label>
              <select class="form-select" id="stats-platform" data-statistics-platform>
                <option value="">Todas las plataformas</option>
                ${n.map(e=>`<option>${c(e)}</option>`).join(``)}
              </select>
            </div>
            </div>
            <div data-statistics-results aria-live="polite">
                ${f(e)}</div>`:`<section class="card estadisticas-state text-center">
                  <div class="card-body py-5">
                      <i class="bi bi-graph-up estadisticas-state__icon" aria-hidden="true"></i>
                      <h2>Aún no hay estadísticas</h2>
                      <p>Los resultados aparecerán cuando tus juegos tengan actividad registrada en una licencia activa.</p>
                      <a class="btn btn-primary btn-primary-action" href="/licencia" data-link>Ver mi licencia</a>
                  </div>
               </section>`}
        </main>`}function m(e){return`<main class="container estadisticas-screen py-4 py-md-5"><section class="estadisticas-state card text-center"><div class="card-body py-5"><i class="bi bi-exclamation-triangle estadisticas-state__icon" aria-hidden="true"></i><h1>No se pudieron cargar las estadísticas</h1><p>${c(e)}</p><button class="btn btn-outline-primary" type="button" data-statistics-retry>Intentar de nuevo</button></div></section></main>`}function h(n){let i=0,c={game:``,platform:``};return{render:h};function l(){n.innerHTML=r(o(`Inicia sesión para ver tus estadísticas`,`Debes iniciar sesión para consultar las estadísticas de tus juegos.`,{login:!0,heading:`Estadísticas`,description:`Consulta la actividad de tus juegos.`,icon:`bi-file-bar-graph`}))}async function h(){let o=t();if(!e()||!o){l();return}let g=++i;n.innerHTML=r(d());let _=n.querySelector(`.estadisticas-screen`);try{let e=await s(o);if(g!==i||!_.isConnected)return;n.innerHTML=r(p(e));let t=n.querySelector(`[data-statistics-screen]`),a=t.querySelector(`[data-statistics-game]`),l=t.querySelector(`[data-statistics-platform]`);if(a&&l){a.value=c.game,l.value=c.platform,a.selectedIndex<0&&(a.value=``),l.selectedIndex<0&&(l.value=``);let n=()=>{c={game:a.value,platform:l.value};let n=e.filter(e=>(!a.value||u(e)===a.value)&&(!l.value||e.plataforma===l.value));t.querySelector(`[data-statistics-results]`).innerHTML=f(n)};a.addEventListener(`change`,n),l.addEventListener(`change`,n),n()}t.querySelector(`[data-statistics-refresh]`).addEventListener(`click`,h)}catch(e){if(g!==i||!_.isConnected)return;if(e.status===401){a(),l();return}n.innerHTML=r(m(e.message||`No fue posible consultar las estadísticas.`)),n.querySelector(`[data-statistics-retry]`).addEventListener(`click`,h)}}}export{h as estadisticasController};