import { getAccessibilitySettings, saveAccessibilitySettings } from '../services/accessibilityService.js'
import { renderBackLink } from '../views/components/backLink.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import '../assets/css/perfilView.css'

export function accessibilityController(rootElement) {
  return { render() {
    rootElement.innerHTML = renderMainLayout(`
      <section class="container perfil-screen py-4" aria-labelledby="accessibility-title">
        ${renderBackLink('/perfil', 'Volver al perfil')}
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
    `)
    const form = rootElement.querySelector('[data-accessibility-form]')
    const status = form.querySelector('[data-accessibility-status]')
    function loadSettings() {
      const { textSize, reduceMotion, visibleFocus } = getAccessibilitySettings()
      form.elements.textSize.value = textSize
      form.elements.reduceMotion.checked = reduceMotion
      form.elements.visibleFocus.checked = visibleFocus
    }
    function showResult(saved, message) {
      status.textContent = saved ? message : 'Cambio aplicado. Este navegador no pudo guardarlo.'
    }
    loadSettings()
    form.addEventListener('change', () => {
      showResult(saveAccessibilitySettings({
        textSize: form.elements.textSize.value,
        reduceMotion: form.elements.reduceMotion.checked,
        visibleFocus: form.elements.visibleFocus.checked,
      }), 'Ajustes guardados.')
    })
    form.addEventListener('reset', event => {
      event.preventDefault()
      const saved = saveAccessibilitySettings()
      loadSettings()
      showResult(saved, 'Ajustes restablecidos.')
    })
  } }
}
