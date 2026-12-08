import { escapeHtml } from '../../utils/licenseUtils.js'

export function renderLicenseDescription(description = '') {
  const items = description.split(/\.(?!\d)/).map(item => item.trim()).filter(Boolean)

  if (items.length === 0) {
    return '<p>No hay descripción disponible para este plan.</p>'
  }

  return `<ul class="text-start">${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
}
