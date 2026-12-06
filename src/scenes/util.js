export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// Append a line to a visualizer log panel (newest first, bounded).
export function logLine(container, label, text, kind = '') {
  if (!container) return
  const el = document.createElement('div')
  el.className = `ln ${kind}`.trim()
  el.innerHTML = `<b>${label}</b><span>${text}</span>`
  container.prepend(el)
  while (container.children.length > 26) container.lastElementChild.remove()
}
