function e(){return`<fieldset class="registro-ubicacion mt-3">
    <legend>Ubicación</legend>
    <p class="text-muted">Selecciona el país y continúa hasta completar tu ubicación.</p>
    ${[[`id_pais`,`País`],[`id_provincia`,`Provincia`],[`id_canton`,`Cantón`],[`id_distrito`,`Distrito`]].map(([e,t],n)=>`
      <div class="ubicacion-field mb-3" data-location-field="${e}" ${n?`hidden`:``}>
        <label class="form-label" for="${e}">${t}</label>
        <select class="form-select" id="${e}" name="${e}" disabled aria-describedby="${e}-error"><option value="">Selecciona una opción</option></select>
        <div class="invalid-feedback" id="${e}-error"></div>
      </div>`).join(``)}
    <p class="small" data-location-status role="status" aria-live="polite"></p>
    <button class="btn btn-outline-primary btn-sm mb-3" type="button" data-location-retry hidden>Reintentar carga</button>
  </fieldset>`}export{e as t};