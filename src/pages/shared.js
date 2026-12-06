// Shared UI behaviour: nav, progress, reveal, code copy, tabs, lesson tracking.
const STORE = 'gfp.progress.v1';

export function readProgress() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORE) || '[]'));
  } catch {
    return new Set();
  }
}

export function writeProgress(set) {
  try {
    localStorage.setItem(STORE, JSON.stringify([...set]));
  } catch {
    /* private mode: progress is best-effort */
  }
}

export function toggleLesson(id) {
  const set = readProgress();
  if (set.has(id)) set.delete(id);
  else set.add(id);
  writeProgress(set);
  return set.has(id);
}

export function initNav() {
  const here = location.pathname.replace(/\/$/, '').split('/').pop() || 'index';
  document.querySelectorAll('nav.links a').forEach((a) => {
    const target = a.getAttribute('href') || '';
    if (target.includes(here) && !(here === 'index' && !target.includes('index'))) a.classList.add('on');
    if (here.startsWith('index') && target.endsWith('index.html')) a.classList.add('on');
  });
}

export function initProgressBar() {
  const bar = document.querySelector('.progress');
  if (!bar) return;
  const update = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

export function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((e) => e.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
  );
  els.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i % 6, 5) * 45}ms`;
    io.observe(el);
  });

  // Safety net: the observer only fires on intersection changes, so a fast jump
  // (End key, anchor, programmatic scroll) can skip past a block and leave it at
  // opacity 0. Sweep anything at or above the fold on every scroll frame.
  let queued = false
  const sweep = () => {
    queued = false
    els.forEach((el) => {
      if (el.classList.contains('in')) return
      const r = el.getBoundingClientRect()
      if (r.top < innerHeight * 1.02) el.classList.add('in')
    })
  }
  const onScroll = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(sweep)
  }
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
  sweep()
}

export function initCopy() {
  document.querySelectorAll('.code header .copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.closest('.code')?.querySelector('pre')?.innerText || '';
      try {
        await navigator.clipboard.writeText(code);
        const old = btn.textContent;
        btn.textContent = 'copied';
        setTimeout(() => (btn.textContent = old), 1400);
      } catch {
        btn.textContent = 'ctrl+c';
      }
    });
  });
}

export function initTabs() {
  document.querySelectorAll('[data-tabs]').forEach((group) => {
    const btns = group.querySelectorAll(':scope > .tabs button');
    const panels = group.querySelectorAll(':scope > .tabpanel');
    btns.forEach((b, i) => {
      b.addEventListener('click', () => {
        btns.forEach((x) => x.classList.remove('on'));
        panels.forEach((p) => p.classList.remove('on'));
        b.classList.add('on');
        panels[i]?.classList.add('on');
      });
    });
  });
}

export function initChecks(onChange) {
  let set = readProgress();
  document.querySelectorAll('.check[data-lesson]').forEach((el) => {
    const id = el.dataset.lesson;
    if (set.has(id)) el.classList.add('done');
    el.setAttribute('role', 'checkbox');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-checked', set.has(id) ? 'true' : 'false');
    el.setAttribute('aria-label', `Mark ${id} complete`);
    const flip = () => {
      const done = toggleLesson(id);
      el.classList.toggle('done', done);
      el.setAttribute('aria-checked', done ? 'true' : 'false');
      set = readProgress();
      onChange?.(set);
    };
    el.addEventListener('click', flip);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flip();
      }
    });
  });
  return set;
}

export function initCounters() {
  const els = document.querySelectorAll('[data-count]');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const target = Number(el.dataset.count);
      const dur = 900;
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.4 });
  els.forEach((el) => io.observe(el));
}
