import { escapeHtml } from '../../utils/licenseUtils.js'

export function renderBackLink(href, label = 'Volver') {
  return `<a class="button-icon login-back" href="${escapeHtml(href)}" data-link aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>`
}
