import { hasValidSession, clearSession, getSessionUserId } from '../services/sessionService.js'
import { authenticatorStatus, beginAuthenticator, confirmAuthenticator, disableAuthenticator } from '../services/authenticatorService.js'
import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderAuthenticator, renderAuthenticatorSetup } from '../views/pages/verificacion/authenticatorView.js'
export function authenticatorController(root,navigate){
  let screen,status,setup=null,busy=false
  const account=getSessionUserId()
  const alive=()=>screen?.isConnected&&hasValidSession()&&getSessionUserId()===account
  function feedback(message,error=false){if(!screen?.isConnected)return;const element=screen.querySelector('[data-authenticator-feedback]');element.textContent=message;element.className=message?`alert alert-${error?'warning':'success'}`:''}
  function failure(error){if(!screen?.isConnected)return;if(error.status===401){clearSession();navigate('/login');return}feedback(error.message||'No fue posible completar la operación.',true)}
  async function render(message=''){
    setup=null
    if(!hasValidSession()||getSessionUserId()!==account){navigate('/login');return}
    root.innerHTML=renderMainLayout(renderAuthenticator());screen=root.querySelector('[data-authenticator-screen]')
    const marker=screen
    try{status=await authenticatorStatus();if(!marker.isConnected||!alive())return;root.innerHTML=renderMainLayout(renderAuthenticator(status));screen=root.querySelector('[data-authenticator-screen]');screen.addEventListener('submit',submit);feedback(message)}
    catch(error){if(!marker.isConnected)return;screen.querySelector('[data-authenticator-content]').innerHTML='<h2>No se pudo consultar la configuración</h2><button type="button" class="btn btn-outline-primary" data-authenticator-retry>Intentar de nuevo</button>';screen.querySelector('[data-authenticator-retry]').addEventListener('click',()=>render());failure(error)}
  }
  async function submit(event){
    const form=event.target.closest('form');if(!form)return;event.preventDefault()
    if(busy||!form.reportValidity())return
    if(!alive()){navigate('/login');return}
    busy=true;const button=form.querySelector('[type="submit"]');button.disabled=true;feedback('')
    try{
      if(form.matches('[data-authenticator-begin]')){
        const password=form.elements.password.value
        const result=await beginAuthenticator(password)
        form.reset()
        if(!alive())return
        setup=result;screen.querySelector('[data-authenticator-content]').innerHTML=renderAuthenticatorSetup(result)
      }else if(form.matches('[data-authenticator-confirm]')){
        if(!setup)throw new Error('Comienza nuevamente la vinculación.')
        await confirmAuthenticator(setup.id_vinculacion,form.elements.codigo.value.trim())
        if(alive())await render('Google Authenticator activado. Para iniciar sesión con la app, espera al siguiente código nuevo.')
      }else if(form.matches('[data-authenticator-disable]')){
        await disableAuthenticator(status.id_vinculacion,form.elements.password.value,form.elements.codigo.value.trim())
        form.reset();if(alive())await render('Google Authenticator desactivado. Vuelve a vincular una app antes de tu próximo inicio de sesión.')
      }
    }catch(error){failure(error)}finally{busy=false;if(button.isConnected)button.disabled=false}
  }
  return{render}
}
