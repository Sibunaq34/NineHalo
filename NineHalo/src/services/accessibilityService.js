const storageKey = 'ninehalo.accessibility'
const defaults = Object.freeze({ textSize: 'normal', reduceMotion: false, visibleFocus: false })

function normalize(settings) {
  return {
    textSize: ['normal', 'large', 'extra-large'].includes(settings?.textSize) ? settings.textSize : defaults.textSize,
    reduceMotion: settings?.reduceMotion === true,
    visibleFocus: settings?.visibleFocus === true,
  }
}

let settings = defaults
try {
  settings = normalize(JSON.parse(localStorage.getItem(storageKey)))
} catch {
  // The defaults also work when storage is unavailable.
}

export function getAccessibilitySettings() {
  return { ...settings }
}

export function applyAccessibilitySettings() {
  const root = document.documentElement
  root.dataset.textSize = settings.textSize
  root.toggleAttribute('data-reduce-motion', settings.reduceMotion)
  root.toggleAttribute('data-visible-focus', settings.visibleFocus)
}

export function saveAccessibilitySettings(values = defaults) {
  settings = normalize(values)
  applyAccessibilitySettings()
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}

export function prefersReducedMotion() {
  return settings.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
