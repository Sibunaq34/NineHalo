import{o as e,r as t}from"./authenticatorService-6AQp9wvl.js";import{D as n,l as r,o as i}from"./index-COCEVr6-.js";/* empty css                  */import{n as a,t as o}from"./loginChallengeService-fdWsPzia.js";function s(e){return`
    <main class="container auth-screen login-screen">
      <header class="auth-heading login-heading">
        <h1 class="auth-title">${e?`Vincula Google Authenticator`:`Código de Google Authenticator`}</h1>
        <p class="auth-description">${e?`Abre Google Authenticator, toca + y escanea el código QR. Si usas el mismo dispositivo, ingresa la clave de configuración.`:`Abre Google Authenticator e ingresa el código actual de seis dígitos.`}</p>
      </header>
      <section class="card auth-card login-card"><div class="card-body auth-card__body">
        ${e?`
          <div data-enrollment class="text-center mb-3" hidden>
            <img class="img-fluid" width="200" height="200" alt="Código QR de Google Authenticator">
            <p class="mt-2 mb-1">Clave de configuración</p>
            <code class="text-break"></code>
          </div>
          <button data-qr-retry type="button" class="btn btn-outline-primary w-100 mb-2" hidden>Volver a cargar el QR</button>
        `:``}
        <p data-expiration role="status" class="small text-muted"></p>
        <p data-feedback role="alert"></p>
        <form data-login-code-form novalidate ${e?`hidden`:``}>
          <label for="codigo-login" class="form-label">Código de seis dígitos</label>
          <input id="codigo-login" class="form-control mb-3" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
          <button type="submit" class="btn btn-primary w-100">${e?`Confirmar vinculación`:`Verificar código`}</button>
        </form>
        <a class="btn btn-link w-100 mt-2" href="/login" data-link>Volver al inicio de sesión</a>
      </div></section>
    </main>`}function c(c,l){return{render(){let u=a();if(!u){c.innerHTML=r(s(!1)),c.querySelector(`[data-login-code-form]`).hidden=!0,c.querySelector(`[data-feedback]`).textContent=`La autorización temporal expiró. Vuelve a iniciar sesión.`;return}let d=!u.authenticator_enabled,f=u.pre_auth_token;c.innerHTML=r(s(d));let p=c.querySelector(`[data-login-code-form]`),m=c.querySelector(`[data-feedback]`),h=c.querySelector(`[data-expiration]`),g=c.querySelector(`[data-qr-retry]`),_=c.querySelector(`[data-enrollment]`),v=p.querySelector(`button[type="submit"]`),y,b=()=>p.isConnected&&a()?.pre_auth_token===f;function x(){o(),m.textContent=`La autorización temporal expiró. Vuelve a iniciar sesión.`,h.textContent=``,p.hidden=!0,g&&(g.hidden=!0),_&&(_.hidden=!0,_.querySelector(`img`).removeAttribute(`src`),_.querySelector(`code`).textContent=``)}function S(){let e=Math.ceil((u.expires_at-Date.now())/1e3);return e<=0?(x(),!1):(h.textContent=`Autorización: ${Math.floor(e/60)}:${String(e%60).padStart(2,`0`)}`,!0)}async function C(){g.hidden=!0,m.textContent=`Cargando el código QR…`;try{let e=await t(f);if(!b())return;if(!e?.id_vinculacion||!e.qr_png||!e.secreto)throw Error(`El servidor devolvió un QR incompleto.`);let n=_.querySelector(`img`);if(n.src=`data:image/png;base64,${e.qr_png}`,await n.decode(),!b())return;y=e.id_vinculacion,_.querySelector(`code`).textContent=e.secreto,_.hidden=!1,p.hidden=!1,m.textContent=``}catch(e){if(!b())return;if(e.status===401){x();return}m.textContent=`No se pudo cargar el QR. ${e.message}`,g.hidden=e.status===409}}S();let w=setInterval(()=>{p.isConnected&&S()||clearInterval(w)},1e3);d&&(g.addEventListener(`click`,C),C()),p.addEventListener(`submit`,async t=>{if(t.preventDefault(),v.disabled||!b())return;let r=p.elements.codigo.value.trim();if(!/^[0-9]{6}$/.test(r))m.textContent=`Ingresa exactamente seis dígitos.`;else{v.disabled=!0,m.textContent=``;try{let t=await e(f,r,y);if(!b())return;n(t.access_token),o(),clearInterval(w);let a=sessionStorage.getItem(`ninehalo.compraPendiente`)===`true`;sessionStorage.removeItem(`ninehalo.compraPendiente`),l(a&&i()?`/compra`:`/`)}catch(e){if(!b())return;if(e.status===401){x();return}m.textContent=e.message,v.disabled=e.status===409||e.status===403}}})}}}export{c as verificarLoginController};