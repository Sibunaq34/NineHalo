import { getHomeData } from '../models/homeModel.js'
import { renderHomeView } from '../views/pages/homeView.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { getLicencias } from '../services/licenciaService.js'
import { addLicenseWithFeedback } from '../utils/cartFeedback.js'
export function createHomeController(rootElement) {
  let requestId=0
  return {render(){ const data=getHomeData(); paint(data,{status:'loading'}); return load(data) }}
  function paint(data,state){
    if(window.location.pathname!=='/') return
    rootElement.innerHTML=renderMainLayout(renderHomeView(data,state))
    rootElement.querySelectorAll('[data-purchase-action]').forEach(button=>button.addEventListener('click',()=>addLicenseWithFeedback(rootElement,Number(button.dataset.licenseId),button)))
    rootElement.querySelector('[data-license-retry]')?.addEventListener('click',()=>{paint(data,{status:'loading'});load(data)})
  }
  async function load(data){
    const request=++requestId
    const catalog = rootElement.querySelector('#licencias-catalogo')
    try { const licenses=await getLicencias(); if(request===requestId && catalog?.isConnected)paint(data,{status:'loaded',licenses}) }
    catch(error){if(request===requestId && catalog?.isConnected)paint(data,{status:'error',error:error.message})}
  }
}
