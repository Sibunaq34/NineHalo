import { consultarPaises, consultarProvincias, consultarCantones, consultarDistritos } from '../services/ubicacionService.js'

/** Consultas dependientes: descarta respuestas de una selección anterior. */
export function conectarUbicacion(form, initial = {}) {
  const fields = ['id_pais', 'id_provincia', 'id_canton', 'id_distrito']
  const selects = fields.map(name => form.elements[name])
  const groups = fields.map(name => form.querySelector(`[data-location-field="${name}"]`))
  const status = form.querySelector('[data-location-status]')
  const retry = form.querySelector('[data-location-retry]')
  const requests = []
  const loading = []
  const loaders = [consultarPaises, consultarProvincias, consultarCantones, consultarDistritos]
  let countries = []
  let failedLoad = null

  function clearFrom(start) {
    for (let index = start; index < fields.length; index++) {
      requests[index]?.abort()
      loading[index] = false
      selects[index].replaceChildren(new Option('Selecciona una opción', ''))
      selects[index].disabled = true
      selects[index].classList.remove('is-valid', 'is-invalid')
      form.querySelector(`#${fields[index]}-error`).textContent = ''
      groups[index].hidden = index !== 0
    }
    status.textContent = ''
    retry.hidden = true
    failedLoad = null
  }

  function updateLabels() {
    const country = countries.find(row => row.id === Number(selects[0].value))
    const labels = country?.etiquetas ?? { provincia: 'Provincia', canton: 'Cantón', distrito: 'Distrito' }
    for (const [key, text] of Object.entries(labels)) form.querySelector(`label[for="id_${key}"]`).textContent = text
  }

  async function load(index, parentId, restore = false) {
    clearFrom(index)
    groups[index].hidden = false
    const controller = new AbortController()
    requests[index] = controller
    loading[index] = true
    selects[index].replaceChildren(new Option('Cargando opciones…', ''))
    selects[index].setAttribute('aria-busy', 'true')
    status.textContent = 'Cargando ubicaciones…'
    try {
      const rows = index === 0
        ? await loaders[index](controller.signal)
        : await loaders[index](parentId, controller.signal)
      if (controller.signal.aborted || !form.isConnected) return
      if (index === 0) countries = rows
      selects[index].replaceChildren(new Option('Selecciona una opción', ''),
        ...rows.map(row => new Option(row.descripcion, String(row.id))))
      selects[index].disabled = rows.length === 0
      status.textContent = rows.length ? '' : 'No hay ubicaciones disponibles para esta selección.'
      if (!rows.length) {
        failedLoad = () => load(index, parentId, restore)
        retry.hidden = false
      }
      if (restore && rows.some(row => row.id === Number(initial[fields[index]]))) {
        selects[index].value = String(initial[fields[index]])
        if (index === 0) updateLabels()
        if (index < 3) await load(index + 1, Number(selects[index].value), true)
      }
    } catch (error) {
      if (controller.signal.aborted || !form.isConnected) return
      selects[index].replaceChildren(new Option('Opciones no disponibles', ''))
      status.textContent = 'No pudimos cargar las ubicaciones. Inténtalo de nuevo.'
      failedLoad = () => load(index, parentId, restore)
      retry.hidden = false
    } finally {
      if (requests[index] === controller) {
        selects[index].removeAttribute('aria-busy')
        loading[index] = false
      }
    }
  }

  selects.forEach((select, index) => {
    select.addEventListener('change', () => {
      if (index === 0) {
        updateLabels()
      }
      if (index < 3) {
        clearFrom(index + 1)
        if (select.value) void load(index + 1, Number(select.value))
      }
    })
  })
  retry.addEventListener('click', () => failedLoad?.())
  const ready = load(0, undefined, true)
  return { ready, isLoading: () => loading.some(Boolean) }
}
