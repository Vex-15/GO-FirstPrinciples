import '../styles.css'
import * as shared from './shared.js'
import { RESOURCES, KIND_LABEL, TRACK_LABEL } from '../data/resources.js'

shared.initNav()
shared.initProgressBar()
shared.initReveal()
shared.initCounters()

const grid = document.getElementById('res-grid')
const filters = document.getElementById('res-filters')
const search = document.getElementById('res-search')
const count = document.getElementById('res-count')

const kinds = ['all', ...Object.keys(KIND_LABEL).filter((k) => RESOURCES.some((r) => r.kind === k))]
const tracks = ['all', ...Object.keys(TRACK_LABEL).filter((t) => RESOURCES.some((r) => r.track === t))]

let state = { kind: 'all', track: 'all', q: '' }

function chips(list, key, labelFn) {
  return list
    .map(
      (v) =>
        `<button data-${key}="${v}" class="${state[key] === v ? 'on' : ''}">${v === 'all' ? 'all' : labelFn(v)}</button>`,
    )
    .join('')
}

function render() {
  const items = RESOURCES.filter((r) => {
    if (state.kind !== 'all' && r.kind !== state.kind) return false
    if (state.track !== 'all' && r.track !== state.track) return false
    if (state.q) {
      const hay = `${r.title} ${r.note} ${r.kind} ${r.track}`.toLowerCase()
      if (!hay.includes(state.q.toLowerCase())) return false
    }
    return true
  })

  grid.innerHTML = items
    .map(
      (r) => `
    <a class="res" href="${r.url}" target="_blank" rel="noopener">
      <div class="top">
        <span class="kind">${KIND_LABEL[r.kind] || r.kind}</span>
        <span class="lvl" aria-label="depth ${r.lvl}/3">${[1, 2, 3].map((i) => `<i class="${i <= r.lvl ? 'on' : ''}"></i>`).join('')}</span>
      </div>
      <h4>${r.title}</h4>
      <p>${r.note}</p>
      <div class="foot"><span style="color:var(--cyan)">${TRACK_LABEL[r.track] || r.track}</span><span>·</span><span>${new URL(r.url).host.replace('www.', '')}</span></div>
    </a>`,
    )
    .join('')

  if (count) count.textContent = `${items.length} of ${RESOURCES.length} sources`
}

filters.innerHTML = `
  <div style="width:100%;font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-bottom:2px">format</div>
  ${chips(kinds, 'kind', (k) => KIND_LABEL[k])}
  <div style="width:100%;font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin:10px 0 2px">track</div>
  ${chips(tracks, 'track', (t) => TRACK_LABEL[t])}
`

filters.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.kind) state.kind = b.dataset.kind
  if (b.dataset.track) state.track = b.dataset.track
  filters.querySelectorAll('button').forEach((x) => x.classList.remove('on'))
  filters.querySelectorAll(`[data-${b.dataset.kind ? 'kind' : 'track'}="${b.dataset.kind || b.dataset.track}"]`).forEach((x) => x.classList.add('on'))
  // keep the other dimension's selection highlighted
  filters.querySelectorAll(`[data-kind="${state.kind}"]`).forEach((x) => x.classList.add('on'))
  filters.querySelectorAll(`[data-track="${state.track}"]`).forEach((x) => x.classList.add('on'))
  render()
})

search?.addEventListener('input', (e) => {
  state.q = e.target.value.trim()
  render()
})

render()
