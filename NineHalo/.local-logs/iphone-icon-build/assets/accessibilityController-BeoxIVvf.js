import{i as e,l as t,n}from"./index-COCEVr6-.js";import{t as r}from"./backLink-CRfbOUem.js";/* empty css                   */function i(i){return{render(){i.innerHTML=t(`
      <section class="container perfil-screen py-4" aria-labelledby="accessibility-title">
        ${r(`/perfil`,`Volver al perfil`)}
        <header class="perfil-heading mt-3">
          <span class="perfil-avatar" aria-hidden="true"><i class="bi bi-universal-access"></i></span>
          <div class="perfil-heading__text">
            <h1 id="accessibility-title">Accesibilidad</h1>
            <p class="mb-0">Personaliza cómo se muestra NineHalo en este dispositivo.</p>
          </div>
        </header>
        <form class="card perfil-card" data-accessibility-form>
          <div class="card-body">
            <label for="accessibility-text-size" class="form-label fw-semibold">Tamaño del texto</label>
            <select id="accessibility-text-size" class="form-select mb-4" name="textSize">
              <option value="normal">Normal</option>
              <option value="large">Grande</option>
              <option value="extra-large">Muy grande</option>
            </select>
            <div class="form-check form-switch mb-3">
              <input type="checkbox" class="form-check-input" id="accessibility-motion" name="reduceMotion" aria-describedby="accessibility-motion-help">
              <label class="form-check-label fw-semibold" for="accessibility-motion">Reducir movimiento</label>
              <p id="accessibility-motion-help" class="small text-muted mb-0">Desactiva el pulso de arranque, las animaciones del carrito y el desplazamiento suave.</p>
            </div>
            <div class="form-check form-switch mb-3">
              <input type="checkbox" class="form-check-input" id="accessibility-focus" name="visibleFocus" aria-describedby="accessibility-focus-help">
              <label class="form-check-label fw-semibold" for="accessibility-focus">Resaltar el foco del teclado</label>
              <p id="accessibility-focus-help" class="small text-muted mb-0">Distingue el control seleccionado cuando navegas con Tab.</p>
            </div>
            <button class="btn btn-outline-primary" type="reset">Restablecer ajustes</button>
            <p class="small mt-2 mb-0" role="status" data-accessibility-status></p>
          </div>
        </form>
      </section>
    `);let a=i.querySelector(`[data-accessibility-form]`),o=a.querySelector(`[data-accessibility-status]`);function s(){let{textSize:e,reduceMotion:t,visibleFocus:r}=n();a.elements.textSize.value=e,a.elements.reduceMotion.checked=t,a.elements.visibleFocus.checked=r}function c(e,t){o.textContent=e?t:`Cambio aplicado. Este navegador no pudo guardarlo.`}s(),a.addEventListener(`change`,()=>{c(e({textSize:a.elements.textSize.value,reduceMotion:a.elements.reduceMotion.checked,visibleFocus:a.elements.visibleFocus.checked}),`Ajustes guardados.`)}),a.addEventListener(`reset`,t=>{t.preventDefault();let n=e();s(),c(n,`Ajustes restablecidos.`)})}}}export{i as accessibilityController};