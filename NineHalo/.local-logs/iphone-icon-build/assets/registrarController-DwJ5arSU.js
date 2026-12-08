import{c as e,l as t,s as n}from"./index-COCEVr6-.js";/* empty css                  */import{t as r}from"./ubicacionController-CLEncqml.js";function i(){return`
    <main class="container auth-screen registro-screen">
      <a class="button-icon login-back" href="/login" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="auth-heading registro-heading">
        <h1 class="auth-title">Crear Cuenta</h1>
        <p class="auth-description">Completa los campos para crear tu cuenta. En el primer inicio de sesión configurarás Google Authenticator.</p>
      </header>
      <section class="card auth-card registro-card" aria-label="Formulario de registro">
        <div class="card-body auth-card__body">
          <div class="alert" data-register-feedback role="status" aria-live="polite" tabindex="-1" hidden></div>
          <form class="registro-form" data-register-form novalidate>
            <div class="mb-3 auth-fields">
              <label class="form-label" for="id">Identificación</label>
              <input type="text" class="form-control" id="id" name="id" placeholder="Identificación"
                inputmode="numeric" pattern="[0-9]{9}" autocomplete="off" maxlength="9" required aria-describedby="id-error">
              <div class="invalid-feedback" id="id-error"></div>

              <label class="form-label" for="nombre">Nombre</label>
              <input class="form-control" type="text" id="nombre" name="nombre" placeholder="Nombre"
                maxlength="100" autocomplete="given-name" required aria-describedby="nombre-error">
              <div class="invalid-feedback" id="nombre-error"></div>

              <label class="form-label" for="apellidos">Apellidos</label>
              <input class="form-control" type="text" id="apellidos" name="apellidos" placeholder="Apellidos"
                maxlength="100" autocomplete="family-name" required aria-describedby="apellidos-error">
              <div class="invalid-feedback" id="apellidos-error"></div>

              <label class="form-label" for="telefono">Teléfono</label>
              <input class="form-control" type="text" inputmode="numeric" pattern="[0-9]+" id="telefono" name="telefono"
                placeholder="Teléfono" maxlength="20" autocomplete="tel" required aria-describedby="telefono-error">
              <div class="invalid-feedback" id="telefono-error"></div>

              <label class="form-label" for="correo">Correo electrónico</label>
              <input class="form-control" type="email" id="correo" name="correo" placeholder="Correo electrónico"
                maxlength="150" autocomplete="email" required aria-describedby="correo-error">
              <div class="invalid-feedback" id="correo-error"></div>

              <label class="form-label" for="password">Contraseña</label>
              <input class="form-control" type="password" id="password" name="password" placeholder="Contraseña"
                minlength="8" maxlength="16" autocomplete="new-password" required aria-describedby="password-error">
              <div class="invalid-feedback" id="password-error"></div>
            </div>
            <fieldset class="registro-ubicacion">
              <legend>Ubicación</legend>
              <p class="text-muted">Selecciona tu país para continuar con las siguientes opciones.</p>
              ${[[`id_pais`,`País`],[`id_provincia`,`Provincia`],[`id_canton`,`Cantón`],[`id_distrito`,`Distrito`]].map(([e,t],n)=>`
                <div class="ubicacion-field mb-3" data-location-field="${e}" ${n?`hidden`:``}>
                  <label class="form-label" for="${e}">${t}</label>
                  <select class="form-select" id="${e}" name="${e}" required disabled aria-describedby="${e}-error">
                    <option value="">Selecciona una opción</option>
                  </select>
                  <div class="invalid-feedback" id="${e}-error"></div>
                </div>
              `).join(``)}
              <p class="small" data-location-status role="status" aria-live="polite"></p>
              <button class="btn btn-outline-primary btn-sm mb-3" type="button" data-location-retry hidden>Reintentar carga</button>
            </fieldset>
            <aside class="informacion" aria-labelledby="registro-requisitos-title">
              <h2 id="registro-requisitos-title">Requisitos de contraseña</h2>
              <ul>
                <li>Mínimo 8 caracteres</li>
                <li>Máximo 16 caracteres</li>
                <li>Al menos 1 número y una letra mayúscula</li>
              </ul>
            </aside>
            <button class="auth-submit" type="submit" data-register-submit>Registrarse</button>
          </form>
        </div>
      </section>
    </main>
  `}var a={id:`id`,identificacion:`id`,cedula:`id`,nombre:`nombre`,apellidos:`apellidos`,apellido:`apellidos`,telefono:`telefono`,correo:`correo`,email:`correo`,password:`password`,contrasena:`password`,id_pais:`id_pais`,id_provincia:`id_provincia`,id_canton:`id_canton`,id_distrito:`id_distrito`};function o(e){let t=e?.errors;return!t||typeof t!=`object`?{}:Object.entries(t).reduce((e,[t,n])=>{let r=a[t.toLowerCase()],i=Array.isArray(n)?n[0]:n;return r&&typeof i==`string`&&(e[r]=i),e},{})}function s(e,{status:t,fieldErrors:n={},code:r}={}){let i=Error(e);return i.status=t,i.fieldErrors=n,i.code=r,i}async function c({id:t,nombre:r,apellidos:i,telefono:a,correo:c,password:l,id_pais:u,id_provincia:d,id_canton:f,id_distrito:p}){try{let e=await n.post(`/api/registro`,{id:t,nombre:r,apellidos:i,telefono:a,correo:c,password:l,id_pais:u,id_provincia:d,id_canton:f,id_distrito:p});if(e.status!==201||e.data?.success!==!0)throw s(`El servidor devolvió una respuesta inesperada. Inténtalo nuevamente.`,{status:e.status,code:`UNEXPECTED_RESPONSE`});let o=e.data.data;if(!o||!Number.isSafeInteger(o.id_usuario)||o.id_usuario<=0||typeof o.correo_verificado!=`boolean`)throw s(`La respuesta del registro está incompleta.`,{code:`UNEXPECTED_RESPONSE`});return o}catch(t){if(t.code===`UNEXPECTED_RESPONSE`)throw t;if(!e.isAxiosError(t))throw s(`No fue posible completar el registro. Inténtalo nuevamente.`,{code:`UNEXPECTED_RESPONSE`});let n=t.response?.status,r=t.response?.data,i=o(r),a=typeof r?.message==`string`?r.message:``;throw t.response?n===409?s(a||`La identificación o el correo electrónico ya están registrados.`,{status:n,fieldErrors:i,code:`DUPLICATE_ACCOUNT`}):n===400?s(a||`Revisa los datos ingresados e inténtalo nuevamente.`,{status:n,fieldErrors:i,code:`INVALID_DATA`}):n>=500?s(`Ocurrió un problema al registrar la cuenta. Inténtalo nuevamente más tarde.`,{status:n,code:`SERVER_ERROR`}):s(`No fue posible completar el registro. Inténtalo nuevamente.`,{status:n,fieldErrors:i,code:`UNEXPECTED_RESPONSE`}):s(`No fue posible comunicarse con el servidor. Verifica tu conexión e inténtalo nuevamente.`,{code:`CONNECTION_ERROR`})}}var l=/^\p{L}[\p{L}\p{M}]*(?: +\p{L}[\p{L}\p{M}]*)*$/u,u=/^\d+$/,d=/^[^\s@]+@[^\s@]+\.[^\s@]+$/,f={id:`La identificación debe contener exactamente 9 dígitos.`,nombre:`Ingresa un nombre válido usando solo letras y espacios (máximo 100 caracteres).`,apellidos:`Ingresa apellidos válidos usando solo letras y espacios (máximo 100 caracteres).`,telefono:`El teléfono es obligatorio y solo puede contener números (máximo 20 dígitos).`,correo:`Ingresa un correo electrónico válido (máximo 150 caracteres).`,password:`La contraseña debe tener de 8 a 16 caracteres, al menos un número y una mayúscula.`,id_pais:`Selecciona un país.`,id_provincia:`Selecciona una provincia, comarca o departamento.`,id_canton:`Selecciona un cantón, distrito o municipio.`,id_distrito:`Selecciona un distrito, corregimiento o comunidad.`};function p(e){let t={id:e.elements.id.value,nombre:e.elements.nombre.value.trim(),apellidos:e.elements.apellidos.value.trim(),telefono:e.elements.telefono.value,correo:e.elements.correo.value.trim(),password:e.elements.password.value},n={id:t.id.length===9&&u.test(t.id),nombre:t.nombre.length>0&&t.nombre.length<=100&&l.test(t.nombre),apellidos:t.apellidos.length>0&&t.apellidos.length<=100&&l.test(t.apellidos),telefono:t.telefono.length>0&&t.telefono.length<=20&&u.test(t.telefono),correo:t.correo.length<=150&&d.test(t.correo),password:t.password.length>=8&&t.password.length<=16&&/\d/.test(t.password)&&/[A-Z]/.test(t.password)};for(let r of[`id_pais`,`id_provincia`,`id_canton`,`id_distrito`])t[r]=Number(e.elements[r].value),n[r]=!e.elements[r].disabled&&Number.isSafeInteger(t[r])&&t[r]>0;return{values:t,valid:n}}function m(e,t,n){let r=e.elements[t],i=e.querySelector(`#${t}-error`);r.classList.toggle(`is-invalid`,!!n),r.classList.toggle(`is-valid`,!n),i.textContent=n||``}function h(e,n){return{render(){e.innerHTML=t(i());let a=e.querySelector(`[data-register-form]`),o=e.querySelector(`[data-register-feedback]`),s=e.querySelector(`[data-register-submit]`),l=[`id`,`nombre`,`apellidos`,`telefono`,`correo`,`password`,`id_pais`,`id_provincia`,`id_canton`,`id_distrito`];r(a);let u=!1;for(let e of[`id`,`telefono`])a.elements[e].addEventListener(`input`,e=>{e.target.value=e.target.value.replace(/\D/g,``).slice(0,e.target.maxLength)});a.addEventListener(`input`,e=>{l.includes(e.target.name)&&(e.target.classList.remove(`is-valid`,`is-invalid`),a.querySelector(`#${e.target.name}-error`).textContent=``)}),a.addEventListener(`submit`,async e=>{if(e.preventDefault(),u||s.disabled)return;o.hidden=!0;let{values:t,valid:r}=p(a),i=!0;for(let e of l)m(a,e,r[e]?``:f[e]),i=r[e]&&i;if(i){s.disabled=!0,s.innerHTML=`<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Registrando...`;try{if(await c(t),!a.isConnected)return;u=!0,a.reset(),a.hidden=!0,n(`/login`,{cuentaCreada:!0})}catch(e){let t=e.fieldErrors||{};for(let[e,n]of Object.entries(t))l.includes(e)&&m(a,e,n);o.className=`alert alert-danger`,o.textContent=e.message||`No fue posible completar el registro.`,o.hidden=!1}finally{u||(s.disabled=!1,s.textContent=`Registrarse`)}}})}}}export{h as registrarController};