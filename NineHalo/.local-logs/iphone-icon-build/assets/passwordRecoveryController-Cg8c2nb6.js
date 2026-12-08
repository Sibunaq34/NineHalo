import{l as e,s as t}from"./index-COCEVr6-.js";import{t as n}from"./backLink-CRfbOUem.js";/* empty css                  */import{t as r}from"./loginChallengeService-fdWsPzia.js";function i(){return`<main class="container auth-screen login-screen">${n(`/login`,`Volver al inicio de sesión`)}
    <header class="auth-heading"><h1 class="auth-title">Recuperar contraseña</h1><p>Elige cómo verificar tu identidad.</p></header>
    <section class="card auth-card"><div class="card-body auth-card__body">
      <form data-recovery-form>
        <label for="recovery-email">Correo de tu cuenta</label>
        <input class="form-control mb-3" id="recovery-email" name="correo" type="email" autocomplete="email" maxlength="150" required>
        <fieldset><legend class="fs-6">Método de recuperación</legend>
          <label class="d-block mb-2"><input type="radio" name="metodo" value="authenticator" checked> Google Authenticator</label>
          <label class="d-block mb-3"><input type="radio" name="metodo" value="questions"> Preguntas de verificación</label>
        </fieldset>
        <div data-authenticator-fields>
          <p class="small">Usa la app que vinculaste previamente a tu cuenta.</p>
          <label for="recovery-code">Código de seis dígitos</label>
          <input class="form-control mb-3" id="recovery-code" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
        </div>
        <fieldset data-question-fields hidden disabled>
          <legend class="fs-6">Responde correctamente ambas preguntas</legend>
          <label for="recovery-id">¿Cuál es tu identificación?</label>
          <input class="form-control mb-3" id="recovery-id" name="identificacion" maxlength="100" autocomplete="off" required>
          <label for="recovery-phone">¿Cuál es tu teléfono registrado?</label>
          <input class="form-control mb-3" id="recovery-phone" name="telefono" type="tel" inputmode="numeric" maxlength="100" autocomplete="off" required>
        </fieldset>
        <p data-recovery-feedback role="status" aria-live="polite"></p>
        <button class="btn btn-primary w-100" type="submit">Verificar y continuar</button>
      </form>
    </div></section></main>`}function a(e){return`<main class="container auth-screen login-screen">${n(`/login`,`Volver al inicio de sesión`)}<header class="auth-heading"><h1 class="auth-title">Cambiar contraseña</h1></header>
    <section class="card auth-card"><div class="card-body auth-card__body">
    ${e?`<p>Identidad verificada. Crea una contraseña nueva en los próximos diez minutos.</p>
      <form data-reset-form>
        <label for="reset-password">Nueva contraseña</label>
        <input class="form-control mb-3" id="reset-password" name="password_nueva" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
        <label for="reset-confirmation">Confirmar contraseña</label>
        <input class="form-control mb-3" id="reset-confirmation" name="confirmacion" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
        <p class="small">Al menos 8 caracteres. Debe ser diferente a la anterior.</p>
        <p data-reset-feedback role="status" aria-live="polite"></p>
        <button class="btn btn-primary w-100" type="submit">Guardar contraseña</button>
      </form>`:`<p>Primero verifica tu identidad para cambiar la contraseña. Si recargaste la página, inicia la recuperación nuevamente.</p><a class="btn btn-primary w-100" href="/recuperar-contrasena" data-link>Verificar mi identidad</a>`}
    </div></section></main>`}async function o(e,n){try{let{data:r}=await t.post(`/api/login/recuperacion/${e}`,n);if(r?.success!==!0)throw Error(r?.message||`No se pudo completar la recuperación.`);return r.data}catch(e){throw Error(e.response?.data?.message||e.message||`No se pudo conectar con NineHalo.`)}}var s=e=>o(`preguntas`,e),c=e=>o(`autenticador`,e),l=e=>o(`restablecer`,e),u=null;function d(t,n){return{render(){u=null,t.innerHTML=e(i());let r=t.querySelector(`[data-recovery-form]`),a=r.querySelector(`[data-authenticator-fields]`),o=r.querySelector(`[data-question-fields]`),l=r.elements.codigo,d=r.querySelector(`[data-recovery-feedback]`),f=r.querySelector(`button[type="submit"]`),p=!1;r.addEventListener(`change`,()=>{let e=r.elements.metodo.value===`authenticator`;a.hidden=!e,l.disabled=!e,l.required=e,o.hidden=e,o.disabled=e,d.textContent=``}),r.addEventListener(`submit`,async e=>{if(e.preventDefault(),p)return;p=!0,f.disabled=!0,d.textContent=`Verificando tu identidad...`;let t=Object.fromEntries(new FormData(r));try{let e=t.metodo===`questions`?await s(t):await c(t);if(!r.isConnected)return;if(!e?.token)throw Error(`No se recibió la autorización para continuar.`);u={token:e.token,expiresAt:Date.now()+Number(e.expires_in)*1e3},n(`/restablecer-contrasena`)}catch(e){r.isConnected&&(d.textContent=e.message)}finally{p=!1,f.disabled=!1}})}}}function f(t){return{render(){u?.expiresAt<=Date.now()&&(u=null),t.innerHTML=e(a(!!u));let n=t.querySelector(`[data-reset-form]`);if(!n)return;let i=u,o=n.querySelector(`[data-reset-feedback]`),s=n.querySelector(`button[type="submit"]`),c=!1;n.addEventListener(`submit`,async e=>{if(e.preventDefault(),c)return;let t=Object.fromEntries(new FormData(n));if(t.password_nueva!==t.confirmacion)o.textContent=`Las contraseñas no coinciden.`;else if(new TextEncoder().encode(t.password_nueva).length>72)o.textContent=`La contraseña supera el máximo de 72 bytes. Usa menos caracteres.`;else if(!i||i.expiresAt<=Date.now())u=null,o.textContent=`La autorización expiró. Inicia la recuperación nuevamente.`;else{c=!0,s.disabled=!0,o.textContent=`Guardando contraseña...`;try{if(await l({...t,token:i.token}),u=null,r(),!n.isConnected)return;n.reset();for(let e of n.querySelectorAll(`input`))e.disabled=!0;o.textContent=`Contraseña restablecida. Ya puedes volver a iniciar sesión.`,s.hidden=!0}catch(e){n.isConnected&&(o.textContent=e.message),s.disabled=!1}finally{c=!1}}})}}}export{d as passwordRecoveryController,f as recoveredPasswordController};