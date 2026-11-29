import { renderLicencias } from '../views/pages/compras/licenciasView.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { getLicencias } from '../services/licenciaService.js'
import { addLicenseWithFeedback } from '../utils/cartFeedback.js'
export function licenciaController(rootElement) {
  let requestId=0
  return {render(){paint({status:'loading'});load()}}
  function paint(state){
    if(window.location.pathname!=='/licencia')return
    rootElement.innerHTML=renderMainLayout(renderLicencias(state))
    rootElement.querySelectorAll('[data-license-id]').forEach(button=>button.addEventListener('click',()=>addLicenseWithFeedback(rootElement,Number(button.dataset.licenseId))))
    rootElement.querySelector('[data-license-retry]')?.addEventListener('click',()=>{paint({status:'loading'});load()})
  }
  async function load(){const request=++requestId;try{const licenses=await getLicencias();if(request===requestId)paint({status:'loaded',licenses})}catch(error){if(request===requestId)paint({status:'error',error:error.message})}}
}
