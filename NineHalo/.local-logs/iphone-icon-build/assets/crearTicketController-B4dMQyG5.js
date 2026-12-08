import{E as e,T as t,c as n,l as r,s as i}from"./index-COCEVr6-.js";/* empty css                    */import{r as a}from"./carritoView-Bzi5GSRz.js";function o(e){let t=Number(e);if(!Number.isInteger(t)||t<=0)throw TypeError(`El id del usuario es inválido.`);return t}function s(e,t){if(!n.isAxiosError(e))return e;let r=e.response?.status,i=e.response?.data?.message,a=typeof i==`string`?i:``;return e.status=r,e.message=e.response?r===400?a||`Los datos enviados no son válidos.`:r===401?`Tu sesión expiró. Inicia sesión nuevamente.`:r===403?a||`No tienes permiso para acceder a esta conversación.`:r>=500?t:a||t:`No fue posible comunicarse con el servidor. Inténtalo nuevamente.`,e}async function c(e,{titulo:t,detalle:n}){let r=o(e);try{let e=await i.post(`/api/tickets`,{id_usuario:r,titulo:t,detalle:n}),a=e.data;if(e.status!==201||a?.success!==!0){let e=Error(a?.message||`No se pudo crear el ticket.`);throw e.code=`TICKET_CREATION_UNCONFIRMED`,e}return a}catch(e){throw s(e,`Ocurrió un problema al crear el ticket. Inténtalo nuevamente.`)}}function l(){return`
    <main class="container soporte-screen py-4 py-md-5">
       <a class="button-icon login-back" href="/ayuda" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="soporte-heading">
        <div class="soporte-heading__icon" aria-hidden="true"><i class="bi bi-chat-square-text"></i></div>
        <div>
          <h1>Crear ticket de soporte</h1>
          <p>Describe tu problema para que el equipo pueda revisar tu solicitud.</p>
        </div>
      </header>

      <form class="card soporte-form" data-ticket-form novalidate>
        <div class="card-body">
          <div class="alert alert-info" role="status" aria-live="polite" data-ticket-feedback hidden></div>
          <div class="mb-3">
            <label class="form-label" for="ticket-title">Título</label>
            <input class="form-control" id="ticket-title" name="titulo" maxlength="180" required
              aria-describedby="ticket-title-error">
            <div class="invalid-feedback" id="ticket-title-error">Ingresa el título del ticket.</div>
          </div>
          <div class="mb-4">
            <label class="form-label" for="ticket-detail">Descripción del problema</label>
            <textarea class="form-control" id="ticket-detail" name="detalle" maxlength="10000" rows="7"
              required aria-describedby="ticket-detail-error"></textarea>
            <div class="invalid-feedback" id="ticket-detail-error">Describe el problema.</div>
          </div>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <button class="btn btn-primary btn-primary-action" type="submit" data-ticket-submit>Enviar ticket</button>
            <a class="btn btn-outline-secondary btn-cancelar" href="/ayuda" data-link>Cancelar</a>
          </div>
          <a class="btn btn-link mt-3" href="/tickets" data-link data-ticket-history hidden>Abrir mis conversaciones</a>
        </div>
      </form>
    </main>
  `}function u(n){return{render(){let i=t();if(!e()||!i){n.innerHTML=r(a(`Inicia sesión para crear un ticket`,`Debes iniciar sesión para enviar una consulta al equipo de soporte.`,{login:!0,heading:`Crear ticket`,description:`Contacta al equipo de soporte.`,icon:`bi-ticket-perforated`,backHref:`/ayuda`,backLabel:`Volver a Ayuda`}));return}n.innerHTML=r(l());let o=n.querySelector(`[data-ticket-form]`),s=n.querySelector(`[data-ticket-feedback]`),u=n.querySelector(`[data-ticket-submit]`),d=n.querySelector(`[data-ticket-history]`),f=[...o.querySelectorAll(`[required]`)],p=`ninehalo.claim-invoice.`+i,m=sessionStorage.getItem(p);sessionStorage.removeItem(p),m&&/^NH-[A-F0-9]{32}$/.test(m)&&(o.elements.titulo.value=`Consulta sobre factura `+m,o.elements.detalle.value=`Factura: `+m+`

Describe aquí el motivo de tu consulta o reclamo.`),o.addEventListener(`input`,e=>{e.target.classList.remove(`is-invalid`,`is-valid`)}),o.addEventListener(`submit`,async e=>{e.preventDefault(),s.hidden=!0,d.hidden=!0;let t=!0;for(let e of f){let n=!!e.value.trim();e.classList.toggle(`is-invalid`,!n),e.classList.toggle(`is-valid`,n),t=n&&t}if(t&&!u.disabled){u.disabled=!0,u.textContent=`Enviando...`;try{let e=await c(i,{titulo:o.elements.titulo.value.trim(),detalle:o.elements.detalle.value.trim()});s.className=`alert alert-success`;let t=e.data?.id_soporte??e.data?.ticket?.id_soporte??e.id_soporte,n=typeof e.message==`string`&&e.message?e.message:`El ticket se creó correctamente.`;s.textContent=`${n}${t===void 0?``:` Identificador: ${t}.`}`,s.hidden=!1,o.reset(),f.forEach(e=>e.classList.remove(`is-invalid`,`is-valid`)),d.hidden=!1}catch(e){s.className=`alert ${e.status===403||e.code===`LICENSE_REQUIRED`?`alert-warning`:`alert-danger`}`,s.textContent=e.message||`No fue posible enviar el ticket.`,s.hidden=!1}finally{u.disabled=!1,u.textContent=`Enviar ticket`}}})}}}export{u as crearTicketController};