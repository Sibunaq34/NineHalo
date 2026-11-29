import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderSeleccionarMetodoView } from '../views/pages/login/seleccionarMetodoView.js'
import { getLoginChallenge, saveEmailChallenge, saveAuthenticatorChallenge } from '../services/loginChallengeService.js'
import { enviarCodigoLogin } from '../services/loginService.js'
import { loginAuthenticatorStatus } from '../services/authenticatorService.js'
export function seleccionarMetodoController(rootElement,navigate){
  return{async render(){
    const challenge=getLoginChallenge();if(!challenge?.pre_auth_token){navigate('/login');return}
    rootElement.innerHTML=renderMainLayout(renderSeleccionarMetodoView())
    const screen=rootElement.querySelector('[data-method-screen]'),email=screen.querySelector('[data-email-method]'),auth=screen.querySelector('[data-authenticator-method]'),feedback=screen.querySelector('[data-method-feedback]')
    let enabled=false,busy=false
    email.addEventListener('click',async()=>{
      if(busy)return
      const current=getLoginChallenge();if(!current?.pre_auth_token){navigate('/login');return}
      busy=true;email.disabled=true;auth.disabled=true;feedback.textContent='Enviando código al correo...'
      try{const result=await enviarCodigoLogin(current.pre_auth_token);if(!screen.isConnected||getLoginChallenge()?.pre_auth_token!==current.pre_auth_token)return;saveEmailChallenge(result);navigate('/login/verificar')}
      catch(error){if(screen.isConnected){feedback.textContent=error.response?.data?.message||error.message||'No se pudo enviar el código.';busy=false;email.disabled=false;auth.disabled=!enabled}}
    })
    auth.addEventListener('click',()=>{if(!enabled||busy)return;try{saveAuthenticatorChallenge();navigate('/login/verificar')}catch(error){feedback.textContent=error.message}})
    try{const status=await loginAuthenticatorStatus(challenge.pre_auth_token);if(!screen.isConnected)return;enabled=status?.habilitado===true;auth.disabled=busy||!enabled;screen.querySelector('[data-authenticator-hint]').textContent=enabled?'Usa el código de seis dígitos de tu app. No necesitas recibir un correo.':'Puedes vincular la app desde Perfil → Google Authenticator después de iniciar sesión por correo.'}
    catch(error){if(screen.isConnected)screen.querySelector('[data-authenticator-hint]').textContent=error.status===401?'Tu autorización temporal expiró. Inicia sesión nuevamente.':'No se pudo consultar la app. Puedes continuar con el código por correo.'}
  }}
}
