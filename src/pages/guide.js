import '../styles.css'
import * as shared from './shared.js'
import { PHASES, TOTAL_LESSONS } from '../data/curriculum.js'
import { BY_ID, KIND_LABEL } from '../data/resources.js'
import { mountGC } from '../scenes/gc.js'
import { logLine } from '../scenes/util.js'

shared.initNav()
shared.initProgressBar()

const root = document.getElementById('guide-root')
const sidebar = document.getElementById('guide-nav')

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const GO_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|--[^\n]*)|(`[^`]*`|"(?:\\.|[^"\\])*")|\b(func|type|struct|interface|map|chan|go|defer|select|case|switch|range|for|if|else|return|var|const|package|import|nil|true|false|string|int|int64|bool|byte|any|make|new|len|cap|append|error|context|sql|FROM|FROM|select|insert|update|where|values|create|table|on|conflict|do|nothing|require|from|as|run|copy|entrypoint|user|expose|workdir)\b|(\b\d+(?:\.\d+)?\b)/g

function highlight(code) {
  return esc(code).replace(GO_RE, (m0, comment, str, kw, num) => {
    if (comment) return `<span class="c">${comment}</span>`
    if (str) return `<span class="s">${str}</span>`
    if (kw) return `<span class="k">${kw}</span>`
    if (num) return `<span class="n">${num}</span>`
    return m0
  })
}

function codeBlock(code) {
  if (!code) return ''
  return `
  <div class="code">
    <header><i></i><i></i><i></i><span class="fname">${esc(code.file)}</span><button class="copy" type="button">copy</button></header>
    <pre>${highlight(code.body)}</pre>
  </div>`
}

function readList(ids) {
  return `<div class="readlist">${ids
    .map((id, i) => {
      const r = BY_ID[id]
      if (!r) return ''
      return `<a href="${r.url}" target="_blank" rel="noopener">
        <span class="n">${String(i + 1).padStart(2, '0')}</span>
        <span>${esc(r.title)}<br><span class="small" style="color:var(--muted)">${esc(r.note)}</span></span>
        <span class="kind">${KIND_LABEL[r.kind] || r.kind}</span>
      </a>`
    })
    .join('')}</div>`
}

function lessonHTML(lesson, phase, idx) {
  const id = `${phase.id}/${lesson.id}`
  return `
  <div class="lesson reveal" id="lesson-${phase.id}-${lesson.id}">
    <div class="lesson-head">
      <div>
        <span class="kicker">lesson ${phase.num}.${idx} · ${lesson.minutes} min</span>
        <h3>${esc(lesson.title)}</h3>
      </div>
      <span class="check" data-lesson="${id}" title="mark complete"></span>
    </div>
    <ul class="tight">${lesson.ideas.map((i) => `<li>${i}</li>`).join('')}</ul>
    ${codeBlock(lesson.code)}
    <div class="kicker" style="margin-top:18px;display:block">required reading, in order</div>
    ${readList(lesson.read)}
    <div class="exercise">
      <span class="k">do this</span>
      <p>${lesson.exercise}</p>
    </div>
    ${
      lesson.checkpoint?.length
        ? `<div style="margin-top:16px">
            <div class="kicker" style="display:block;margin-bottom:6px">you are done when you can answer</div>
            <ul class="tight" style="margin:0">
              ${lesson.checkpoint.map((c) => `<li>${c}</li>`).join('')}
            </ul>
          </div>`
        : ''
    }
  </div>`
}

function gcLabHTML() {
  return `
  <div class="viz reveal" id="gc-lab" style="margin:26px 0 10px">
    <div class="viz-canvas" style="min-height:460px"><canvas id="gc-canvas"></canvas>
      <div class="scene-tag" style="position:absolute;top:14px;left:16px">tri-color mark-sweep · live model</div>
    </div>
    <div class="viz-panel">
      <h4>Heap controls</h4>
      <div class="viz-btns">
        <button data-gc="toggle" class="on">pause</button>
        <button data-gc="force">force gc</button>
        <button data-gc="alloc">allocate</button>
        <button data-gc="reset">reset</button>
      </div>
      <div class="meter">
        <span>phase</span><span data-g="phase">idle</span>
        <div class="bar"><i data-g-bar="live" style="width:0%"></i></div>
        <span>live objects</span><span data-g="live">0</span>
        <span>cycle</span><span data-g="cycle">0</span>
        <span>grey queue</span><span data-g="grey">0</span>
      </div>
      <div class="legend">
        <div><i style="background:#b9d3e2"></i> white — unmarked, candidate for sweep</div>
        <div><i style="background:#ffc95c"></i> grey — discovered, children not scanned</div>
        <div><i style="background:#22d3ee"></i> black — live and scanned</div>
        <div><i style="background:#fb7185"></i> swept — reclaimed</div>
      </div>
      <div class="viz-log" id="gc-log"></div>
    </div>
  </div>
  <div class="viz-cap"><span>illustrative model of the algorithm · pause times are not measurements</span><span>Go 1.25+ · Green Tea span marking changes the locality, not the invariant</span></div>`
}

let phaseNav = ''
let chapters = ''

PHASES.forEach((p) => {
  phaseNav += `<a href="#phase-${p.id}" data-nav="${p.id}"><b>${p.num}</b> ${p.title}</a>`

  chapters += `
  <article class="chapter" id="phase-${p.id}" data-chapter="${p.id}">
    <div class="chapter-head">
      <span class="eyebrow ${p.accent}">phase ${p.num} · ${p.weeks}</span>
      <h2>${esc(p.title)}</h2>
    </div>
    <p class="lede" style="max-width:70ch">${p.premise}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">
      <span class="chip cyan">${p.lessons.length} lessons</span>
      <span class="small" style="align-self:center">build · ${esc(p.build)}</span>
    </div>
    ${p.lessons.map((l, i) => lessonHTML(l, p, i + 1)).join('')}
    ${p.id === 'runtime' ? gcLabHTML() : ''}
  </article>`
})

root.innerHTML = chapters
sidebar.innerHTML = `<div class="lbl">the path</div>${phaseNav}`

shared.initCopy()
shared.initReveal()
const set = shared.initChecks(() => {})
const countEl = document.getElementById('guide-progress')
if (countEl) countEl.textContent = `${set.size}/${TOTAL_LESSONS}`

// deep link: content is rendered after load, so resolve the hash manually
if (location.hash) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  const jump = () => {
    const target = document.querySelector(location.hash)
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  setTimeout(jump, 80)
}

// scroll spy for the sidebar
const links = [...sidebar.querySelectorAll('a')]
const chaptersEls = [...document.querySelectorAll('[data-chapter]')]
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return
      links.forEach((l) => l.classList.toggle('on', l.dataset.nav === en.target.dataset.chapter))
    })
  },
  { rootMargin: '-15% 0px -70% 0px' },
)
chaptersEls.forEach((c) => spy.observe(c))

// ---------------- GC lab ----------------
let gc = null
const gEls = {
  phase: document.querySelector('[data-g="phase"]'),
  live: document.querySelector('[data-g="live"]'),
  cycle: document.querySelector('[data-g="cycle"]'),
  grey: document.querySelector('[data-g="grey"]'),
  bar: document.querySelector('[data-g-bar="live"]'),
}
const gcUi = {
  log: (label, text, kind) => logLine(document.getElementById('gc-log'), label, text, kind),
  metrics: () => {
    if (!gcUi.snapshot) return
    const s = gcUi.snapshot()
    if (gEls.phase) gEls.phase.textContent = s.phase
    if (gEls.live) gEls.live.textContent = s.live
    if (gEls.cycle) gEls.cycle.textContent = s.cycle
    if (gEls.grey) gEls.grey.textContent = s.grey
    if (gEls.bar) gEls.bar.style.width = `${(s.live / s.heap) * 100}%`
  },
}
const gcCanvas = document.getElementById('gc-canvas')
if (gcCanvas) {
  gc = mountGC(gcCanvas, gcUi)
  gcUi.log('gc', 'heap initialised · mutator running', '')
  gcUi.metrics()
}

document.querySelectorAll('[data-gc]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.gc
    if (k === 'toggle') {
      const on = gcUi.onToggle?.()
      btn.textContent = on ? 'pause' : 'resume'
      btn.classList.toggle('on', on)
    }
    if (k === 'force') gcUi.onForce?.()
    if (k === 'alloc') gcUi.onAlloc?.()
    if (k === 'reset') gcUi.onReset?.()
  })
})
