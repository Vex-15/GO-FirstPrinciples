import '../styles.css'
import * as shared from './shared.js'
import { mountHero } from '../scenes/hero.js'
import { mountScheduler } from '../scenes/scheduler.js'
import { logLine } from '../scenes/util.js'
import { PHASES, TOTAL_LESSONS } from '../data/curriculum.js'
import { RESOURCES } from '../data/resources.js'

shared.initNav()
shared.initProgressBar()

// ---------------- data-driven counts and phase list ----------------
document.querySelectorAll('[data-count-sources]').forEach((el) => {
  el.dataset.count = RESOURCES.length
})
document.querySelectorAll('[data-count-lessons]').forEach((el) => {
  el.dataset.count = TOTAL_LESSONS
  el.textContent = TOTAL_LESSONS
})
const sourcesEl = document.getElementById('stat-sources')
if (sourcesEl) sourcesEl.textContent = RESOURCES.length

const phasesRoot = document.getElementById('phases-root')
if (phasesRoot) {
  phasesRoot.innerHTML = PHASES.map(
    (p) => `
    <a class="phase" href="guide.html#phase-${p.id}">
      <div class="num"><b>${p.num}</b><span>${p.weeks}</span></div>
      <div>
        <h3>${p.title}</h3>
        <p>${p.tagline}</p>
      </div>
      <div class="side">
        <span class="chip ${p.accent}">${p.lessons.length} lessons</span>
        <span class="mono" style="color:var(--muted)">read →</span>
      </div>
    </a>`,
  ).join('')
}

shared.initReveal()
shared.initCounters()

const heroCanvas = document.getElementById('hero-canvas')
if (heroCanvas) mountHero(heroCanvas)

// ---------------- scheduler lab ----------------
let sched = null
const logEl = document.getElementById('sch-log')
const m = {
  running: document.querySelector('[data-m="running"]'),
  runnable: document.querySelector('[data-m="runnable"]'),
  blocked: document.querySelector('[data-m="blocked"]'),
  total: document.querySelector('[data-m="total"]'),
  ms: document.querySelector('[data-m="ms"]'),
  done: document.querySelector('[data-m="done"]'),
}

const ui = {
  log: (label, text, kind) => logLine(logEl, label, text, kind),
  metrics: () => {
    if (!ui.snapshot) return
    const s = ui.snapshot()
    if (m.running) m.running.textContent = s.running
    if (m.runnable) m.runnable.textContent = s.runnable
    if (m.blocked) m.blocked.textContent = s.blocked
    if (m.total) m.total.textContent = s.total
    if (m.ms) m.ms.textContent = s.ms
    if (m.done) m.done.textContent = s.completed
    document.querySelectorAll('[data-bar="runnable"]').forEach((el) => {
      el.style.width = `${Math.min(100, (s.runnable / 60) * 100)}%`
    })
    document.querySelectorAll('[data-bar="running"]').forEach((el) => {
      el.style.width = `${(s.running / Math.max(1, s.gomaxprocs)) * 100}%`
    })
    document.body.dataset.schedReady = '1'
  },
}

const canvas = document.getElementById('sch-canvas')
if (canvas) {
  sched = mountScheduler(canvas, ui)
  ui.log('sys', 'runtime started · GOMAXPROCS=3 · 14 goroutines queued', '')
  ui.metrics()
}

document.querySelectorAll('[data-act]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.act
    if (act === 'spawn') ui.onSpawn?.(10)
    if (act === 'burst') ui.onBurst?.()
    if (act === 'block') ui.onBlock?.()
    if (act === 'reset') ui.onReset?.()
    if (act === 'pause') {
      const running = ui.onPause?.()
      btn.textContent = running ? 'pause' : 'resume'
      btn.classList.toggle('on', !running)
    }
  })
})

document.querySelectorAll('[data-procs]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-procs]').forEach((b) => b.classList.remove('on'))
    btn.classList.add('on')
    ui.setProcs?.(Number(btn.dataset.procs))
  })
})
