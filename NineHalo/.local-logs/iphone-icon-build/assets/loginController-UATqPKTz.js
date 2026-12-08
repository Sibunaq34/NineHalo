/* empty css                  */import{c as e,l as t,s as n}from"./index-COCEVr6-.js";import{r,t as i}from"./loginChallengeService-fdWsPzia.js";function a(){return`
    <main class="container auth-screen login-screen">
      <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="auth-heading login-heading">
        <h1 class="auth-title">Iniciar Sesión</h1>
        <p class="auth-description">Ingrese su correo y contraseña</p>
      </header>
      <section class="card auth-card login-card" aria-label="Formulario de inicio de sesión">
        <div class="card-body auth-card__body">
          <form class="login-form" data-login-form>
            <div class="auth-fields">
              <input type="email" class="form-control" id="correo" autocomplete="username" maxlength="150" required placeholder="Correo electrónico *">
              <input type="password" class="form-control" id="contrasena" autocomplete="current-password" required placeholder="Contraseña *">
            </div>
            <button class="button-icon auth-submit" type="submit">Continuar</button>
            <p class="text-center"><a href="/recuperar-contrasena" data-link>Olvidé mi contraseña</a></p>
            <p class="login-register">¿No tienes cuenta? <a class="link-offset-2 link-underline link-underline-opacity-0" href="/registrar" data-link>Regístrate</a></p>
          </form>
        </div>
      </section>
    </main>
  `}function o(t){return e.isAxiosError(t)?t.response?Error(t.response.data?.message||`La operación falló (HTTP ${t.response.status}).`):Error(`No fue posible conectarse con Nine Halo.`):t}async function s({correo:e,password:t}){try{let r=(await n.post(`/api/login`,{correo:e,password:t})).data;if(!r?.success||!r?.data?.requires_2fa||!r?.data?.pre_auth_token||typeof r.data.authenticator_enabled!=`boolean`)throw Error(r?.message||`No se pudo iniciar sesión.`);return{pre_auth_token:r.data.pre_auth_token,expires_in:r.data.expires_in,authenticator_enabled:r.data.authenticator_enabled}}catch(e){throw o(e)}}function c(e,n){return{render(){e.innerHTML=t(a()),i();let o=e.querySelector(`[data-login-form]`),c=document.createElement(`p`);c.className=`perfil-feedback`,c.setAttribute(`role`,`status`),c.setAttribute(`aria-live`,`polite`),o.append(c),window.history.state?.cuentaCreada&&(window.history.replaceState({},``,window.location.href),c.className=`alert alert-success mt-3`,c.textContent=`Tu cuenta fue creada. Inicia sesión para vincular Google Authenticator.`);let l=o.querySelector(`button[type="submit"]`);o.addEventListener(`submit`,async e=>{e.preventDefault(),c.textContent=``,c.className=`perfil-feedback`,l.disabled=!0;try{let e=await s({correo:o.querySelector(`#correo`).value.trim(),password:o.querySelector(`#contrasena`).value});if(!o.isConnected)return;r(e),n(`/login/verificar`)}catch(e){c.textContent=e.message}finally{l.disabled=!1}})}}}export{c as loginController};