import { Collapse } from 'bootstrap'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderAyudaView } from '../views/pages/soporte/ayudaView.js'

export function ayudaController(rootElement) {
  return {
    render() {
      rootElement.innerHTML = renderMainLayout(renderAyudaView())
      rootElement.querySelectorAll('#help-faq .accordion-collapse').forEach((panel) => {
        new Collapse(panel, { toggle: false })
      })
    },
  }
}
