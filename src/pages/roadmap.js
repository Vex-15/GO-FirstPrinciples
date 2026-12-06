import '../styles.css'
import * as shared from './shared.js'
import { PHASES, TOTAL_LESSONS, TOTAL_MINUTES } from '../data/curriculum.js'

shared.initNav()
shared.initProgressBar()

const root = document.getElementById('roadmap-root')

root.innerHTML = PHASES.map((p, i) => {
  const lessons = p.lessons.length
  return `
  <div class="tnode reveal" data-phase="${p.id}">
    <div class="bead">${p.num}</div>
    <div class="body">
      <div style="display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px">
        <h3 style="margin:0">${p.title}</h3>
        <span class="chip ${p.accent}">${p.weeks}</span>
        <span class="chip">${lessons} lessons</span>
      </div>
      <p>${p.tagline}</p>
      <div class="subskills">
        ${p.lessons.map((l) => `<span class="chip">${l.title}</span>`).join('')}
      </div>
      <div style="margin-top:16px;display:grid;gap:2px">
        ${p.lessons
          .map(
            (l) => `
          <div class="lesson-row">
            <span class="idx">${String(i).padStart(2, '0')}.${p.lessons.indexOf(l) + 1}</span>
            <span class="t">${l.title} <span class="mono" style="color:var(--muted)">· ${l.minutes}m</span></span>
            <span class="check" data-lesson="${p.id}/${l.id}"></span>
          </div>`,
          )
          .join('')}
      </div>
      <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn ghost" style="padding:8px 13px" href="guide.html#phase-${p.id}">read the phase <span class="arr">→</span></a>
        <span class="small">build: ${p.build}</span>
      </div>
    </div>
  </div>`
}).join('')

// headline stats
const stat = (sel, val) => {
  const el = document.querySelector(sel)
  if (el) el.textContent = val
}
stat('[data-stat="lessons"]', TOTAL_LESSONS)
stat('[data-stat="hours"]', Math.round(TOTAL_MINUTES / 60))
stat('[data-stat="phases"]', PHASES.length)

const bar = document.getElementById('roadmap-progress')
const label = document.getElementById('roadmap-progress-label')

function refresh(set) {
  const done = set.size
  const pct = Math.round((done / TOTAL_LESSONS) * 100)
  if (bar) bar.style.width = `${pct}%`
  if (label) label.textContent = `${done} / ${TOTAL_LESSONS} lessons complete · ${pct}%`
  document.querySelectorAll('.tnode').forEach((node) => {
    const id = node.dataset.phase
    const total = PHASES.find((p) => p.id === id)?.lessons.length || 0
    const n = PHASES.find((p) => p.id === id)?.lessons.filter((l) => set.has(`${id}/${l.id}`)).length || 0
    node.classList.toggle('on', total > 0 && n === total)
  })
}

const set = shared.initChecks(refresh)
refresh(set)
shared.initCopy()
shared.initReveal()
