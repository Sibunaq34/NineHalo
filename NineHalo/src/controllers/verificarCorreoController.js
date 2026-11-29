import { renderMainLayout } from '../views/layouts/mainLayout.js'
import { renderVerificarCorreo } from '../views/pages/verificacion/VerificarCorreoView.js'
import { limpiarVerificacionRegistro, obtenerVerificacionRegistro, verificarCodigoRegistro } from '../services/verificacionCorreoService.js'

export function verificarCorreoController(rootElement, navigate) {
    return {
        render() {
            rootElement.innerHTML = renderMainLayout(renderVerificarCorreo())
            const form = rootElement.querySelector('[data-verification-form]')
            const feedback = rootElement.querySelector('[data-verification-feedback]')
            const expiry = rootElement.querySelector('[data-verification-expiry]')
            const submit = rootElement.querySelector('[data-verification-submit]')
            const input = form.elements.codigo
            const challenge = obtenerVerificacionRegistro()

            function mensaje(text, tipo = 'danger') {
                feedback.className = `alert alert-${tipo}`
                feedback.textContent = text
                feedback.hidden = false
            }

            if (!challenge) {
                form.hidden = true
                expiry.textContent = ''
                mensaje('No hay una verificación de registro pendiente en esta pestaña. El reenvío de códigos todavía no está disponible.', 'warning')
                return
            }

            const remaining = Math.max(0, Math.ceil((challenge.expira_en - Date.now()) / 1000))
            if (!remaining) {
                form.hidden = true
                expiry.textContent = 'El tiempo de verificación ha expirado.'
                mensaje('El código ha vencido. El reenvío de códigos todavía no está disponible.', 'warning')
                return
            }
            expiry.textContent = `Tiempo restante aproximado: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`

            input.addEventListener('input', () => {
                input.value = input.value.replace(/\D/g, '').slice(0, 6)
            })
            form.addEventListener('submit', async (event) => {
                event.preventDefault()
                if (submit.disabled) return
                const codigo = input.value.trim()
                if (!/^\d{6}$/.test(codigo)) {
                    mensaje('Ingresa exactamente los 6 dígitos del código.')
                    return
                }
                if (Date.now() >= challenge.expira_en) {
                    form.hidden = true
                    mensaje('El código ha expirado. El reenvío todavía no está disponible.', 'warning')
                    return
                }
                submit.disabled = true
                feedback.hidden = true
                try {
                    await verificarCodigoRegistro(challenge.id_verificacion, codigo)
                    limpiarVerificacionRegistro()
                    form.hidden = true
                    expiry.textContent = ''
                    mensaje('Correo verificado correctamente. Ya puedes iniciar sesión.', 'success')
                } catch (error) {
                    mensaje(error.message || 'No se pudo verificar el código.')
                } finally {
                    submit.disabled = false
                }
            })
        },
    }
}
