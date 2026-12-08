import{a as e,d as t,l as n,t as r,u as i}from"./index-COCEVr6-.js";function a({status:e=`loading`,licenses:n=[],licenciaActual:r=null,error:a=``}={}){let o;if(e===`loading`)o=`
      <div class="alert alert-info text-center" role="status" aria-live="polite">
        <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
        Cargando licencias...
      </div>
    `;else if(e===`error`)o=`
      <div class="alert alert-danger text-center" role="alert">
        <p>${i(a)}</p>
        <button type="button" class="btn btn-outline-danger" data-license-retry>
          Reintentar
        </button>
      </div>
    `;else if(n.length===0)o=r?`
        <div class="alert alert-success text-center" role="status">
          <i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i>
          Ya cuentas con la última versión de la licencia:
          <strong>${i(r.nombre)}</strong>.
        </div>
      `:`
        <p class="alert alert-info text-center" role="status">
          No hay licencias disponibles en este momento.
        </p>
      `;else{let e=n.map(e=>`
      <div class="col-md-4">
        <article class="card h-100 shadow-sm">
          <div class="card-body text-center d-flex flex-column">
            <h2 class="card-title">
              ${i(e.nombre)}
            </h2>

            <h3 class="my-3">
              ${t(e.precio)}
            </h3>

            <p class="fw-semibold">Incluye:</p>

            ${e.detalles.length?`
                <ul class="text-start">
                  ${e.detalles.map(e=>`
                    <li>${i(e)}</li>
                  `).join(``)}
                </ul>
              `:`
                <p class="text-muted">
                  No hay detalles disponibles para este plan.
                </p>
              `}

            <button
              type="button"
              class="btn btn-primary btn-comprar mt-auto"
              data-license-id="${e.id_licencia}">
              Agregar al carrito
            </button>
          </div>
        </article>
      </div>
    `).join(``);o=`
      ${r?`
          <div class="alert alert-info text-center mb-4" role="status">
            Tu licencia actual es:
            <strong>${i(r.nombre)}</strong>.
            Puedes actualizar a una licencia superior.
          </div>
        `:``}

      <div class="row justify-content-center g-4">
        ${e}
      </div>
    `}return`
    <main class="container py-4">
      <div class="text-center mb-5">
        <h1>Licencias NineHalo</h1>
        <p class="text-muted">
          ${r?`Consulta las opciones disponibles para actualizar tu licencia.`:`Selecciona la licencia que deseas adquirir.`}
        </p>
      </div>

      <div data-cart-feedback tabindex="-1" role="status" aria-live="polite" hidden></div>${o}
    </main>
  `}function o(t){let i=0;return{render(){o({status:`loading`}),s()}};function o(e){window.location.pathname===`/licencia`&&(t.innerHTML=n(a(e)),t.querySelectorAll(`[data-license-id]`).forEach(e=>e.addEventListener(`click`,()=>r(t,Number(e.dataset.licenseId),e))),t.querySelector(`[data-license-retry]`)?.addEventListener(`click`,()=>{o({status:`loading`}),s()}))}async function s(){let t=++i;try{let n=await e();t===i&&o({status:`loaded`,licenses:n})}catch(e){t===i&&o({status:`error`,error:e.message})}}}export{o as licenciaController};