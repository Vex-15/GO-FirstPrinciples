import * as THREE from 'three'
import { prefersReducedMotion } from './util.js'

/* 3D model of the Go scheduler.
   P = scheduling context, M = OS thread, G = goroutine.
   Front platform = global run queue. Back platform = syscall/netpoller.
   Each P has a local FIFO run queue (max 256 in the real runtime) and runs one G. */

const P_X = [-6.3, -2.1, 2.1, 6.3]
const COLORS = { queued: 0xd6d2c6, running: 0xd6d2c6, blocked: 0xd9c9a3, done: 0xa9baff }

function makeLabel(text, color = '#8d94a7', w = 2.4) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 80
  const ctx = canvas.getContext('2d')
  ctx.font = '600 38px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 160, 42)
  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 4
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))
  sprite.scale.set(w, w * 0.25, 1)
  return sprite
}

export function mountScheduler(canvas, ui) {
  const wrap = canvas.parentElement
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x070b12, 0.017)

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200)
  camera.position.set(0, 10.4, 15.4)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

  scene.add(new THREE.AmbientLight(0x9aa3ba, 1.25))
  const l1 = new THREE.PointLight(0xa9baff, 130, 70)
  l1.position.set(-9, 13, 11)
  scene.add(l1)
  const l2 = new THREE.PointLight(0x8195ec, 80, 60)
  l2.position.set(10, 8, 6)
  scene.add(l2)
  const l3 = new THREE.PointLight(0xd9c9a3, 55, 45)
  l3.position.set(0, -5, 13)
  scene.add(l3)

  const grid = new THREE.GridHelper(52, 52, 0x1a2440, 0x0c1e2b)
  grid.position.y = -1.7
  grid.material.transparent = true
  grid.material.opacity = 0.4
  scene.add(grid)

  const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6b92, transparent: true, opacity: 0.9 })
  const pMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, metalness: 0.5, roughness: 0.6, emissive: 0x0c1526, emissiveIntensity: 0.9 })
  const platGeo = new THREE.BoxGeometry(3.5, 0.3, 3.5)
  const mRingGeo = new THREE.TorusGeometry(0.62, 0.055, 8, 48)
  const gGeo = new THREE.SphereGeometry(0.19, 14, 12)

  const ps = []
  for (let i = 0; i < 4; i++) {
    const group = new THREE.Group()
    group.position.set(P_X[i], 0, -1.1)
    scene.add(group)

    group.add(new THREE.Mesh(platGeo, pMat))
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(platGeo), edgeMat))

    const label = makeLabel(`P${i}`, '#cfd8ff', 1.5)
    label.position.set(-1.22, 0.35, 1.3)
    group.add(label)

    const mRing = new THREE.Mesh(
      mRingGeo,
      new THREE.MeshStandardMaterial({ color: 0x141c2d, emissive: 0xa9baff, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.35 }),
    )
    mRing.rotation.x = Math.PI / 2
    mRing.position.y = 2.55
    group.add(mRing)

    const slotGeo = new THREE.BoxGeometry(0.42, 0.03, 0.42)
    const slotMat = new THREE.MeshBasicMaterial({ color: 0x33405c, transparent: true, opacity: 0.55 })
    for (let s = 0; s < 8; s++) {
      const slot = new THREE.Mesh(slotGeo, slotMat)
      slot.position.set(-1.32 + (s % 4) * 0.88, 0.17, s < 4 ? -0.15 : 0.75)
      group.add(slot)
    }

    ps.push({ group, mRing, queue: [], running: null, idx: i, visible: i < 3 })
  }

  const makePlatform = (x, z, w, d, text, color) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    scene.add(g)
    const geo = new THREE.BoxGeometry(w, 0.26, d)
    g.add(new THREE.Mesh(geo, pMat))
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat))
    const lab = makeLabel(text, color, Math.min(w, 3.2))
    lab.position.set(0, 0.32, d / 2 - 0.35)
    g.add(lab)
    return g
  }
  makePlatform(0, 5.6, 4.2, 2.2, 'global runq', '#8195ec')
  makePlatform(0, -6.8, 4.8, 2.2, 'syscall / netpoller', '#d9c9a3')

  let gomaxprocs = 3
  let paused = false
  let running = true
  let completed = 0
  let spawned = 0
  let stealCount = 0
  let gid = 0
  const G = []
  const blocked = []
  const extraMs = []

  ps.forEach((p, i) => (p.group.visible = i < gomaxprocs))

  function placeAll() {
    let gi = 0
    G.forEach((g) => {
      if (g.state === 'global') {
        const col = gi % 6
        const row = Math.floor(gi / 6)
        g.home.set(-2.1 + col * 0.84, 0.55 + row * 0.3, 5.6 + row * 0.12)
        gi++
      }
    })
    ps.forEach((p) => {
      p.queue.forEach((g, i) => {
        const col = i % 4
        const row = Math.floor(i / 4)
        g.home.set(P_X[p.idx] - 1.32 + col * 0.88, 0.58 + row * 0.3, -1.25 + (row > 0 ? 0.92 : 0.05))
      })
    })
  }

  function spawn(state = 'global') {
    if (G.length > 150) return null
    const mat = new THREE.MeshStandardMaterial({ color: COLORS.queued, emissive: COLORS.queued, emissiveIntensity: 1.1, metalness: 0.3, roughness: 0.4 })
    const mesh = new THREE.Mesh(gGeo, mat)
    mesh.position.set(0, 0.6, 5.6)
    scene.add(mesh)
    const g = { mesh, state, id: ++gid, home: new THREE.Vector3(0, 0.6, 5.6), blockedAt: 0, slot: 0, dead: false }
    G.push(g)
    spawned++
    return g
  }

  function colorFor(g, hex) {
    g.mesh.material.color.setHex(hex)
    g.mesh.material.emissive.setHex(hex)
  }

  function retire(g) {
    g.state = 'done'
    g.dead = true
    colorFor(g, COLORS.done)
    completed++
    setTimeout(() => {
      scene.remove(g.mesh)
      g.mesh.material.dispose()
      const i = G.indexOf(g)
      if (i >= 0) G.splice(i, 1)
      ui.metrics()
    }, 400)
  }

  function detailBlock(g, p) {
    g.state = 'blocked'
    g.blockedAt = performance.now()
    g.slot = blocked.length
    colorFor(g, COLORS.blocked)
    blocked.push(g)
    p.running = null
    spawnExtraM()
    ui.log('m', `M detached with G${g.id} → syscall · spare M takes P${p.idx}`, 'warn')
  }

  function spawnExtraM() {
    const ring = new THREE.Mesh(
      mRingGeo,
      new THREE.MeshStandardMaterial({ color: 0x141c2d, emissive: 0xd9c9a3, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.9 }),
    )
    ring.position.set((Math.random() - 0.5) * 9, 5.5 + Math.random() * 2.5, -2 + Math.random() * 4)
    ring.rotation.x = Math.PI / 2
    scene.add(ring)
    extraMs.push({ mesh: ring, born: performance.now() })
  }

  function finish(p) {
    const g = p.running
    p.running = null
    retire(g)
    ui.log('g', `G${g.id} returned on P${p.idx}`, '')
  }

  function assign(p) {
    let g = p.queue.shift()
    if (g) {
      g.state = 'running'
    } else {
      g = G.find((x) => x.state === 'global')
      if (!g) return
      g.state = 'running'
    }
    g.p = p
    g.life = performance.now()
    colorFor(g, COLORS.running)
    p.running = g
    ui.log('p', `P${p.idx} runs G${g.id} on M${p.idx}`, '')
  }

  function steal() {
    for (const p of ps) {
      if (!p.visible || p.queue.length > 0 || p.running) continue
      const donor = ps.find((q) => q !== p && q.visible && q.queue.length > 2)
      if (!donor) continue
      const g = donor.queue.pop()
      p.queue.push(g)
      stealCount++
      ui.log('p', `P${p.idx} stole G${g.id} from P${donor.idx} (work stealing)`, '')
      return
    }
  }

  function tick() {
    if (!running) return

    // pull work into local run queues so the queue depth is visible
    ps.forEach((p) => {
      if (!p.visible) return
      for (let k = 0; k < 2 && p.queue.length < 5; k++) {
        const g = G.find((x) => x.state === 'global')
        if (!g) break
        g.state = 'local'
        p.queue.push(g)
      }
    })

    ps.forEach((p) => {
      if (!p.visible) return
      if (p.running && performance.now() - p.running.life > 1500) {
        if (Math.random() < 0.22) detailBlock(p.running, p)
        else finish(p)
      }
      if (!p.running && p.queue.length === 0) {
        const g = G.find((x) => x.state === 'global')
        if (g) {
          g.state = 'local'
          p.queue.push(g)
        }
      }
      if (!p.running) assign(p)
    })

    steal()

    for (let i = blocked.length - 1; i >= 0; i--) {
      const g = blocked[i]
      if (performance.now() - g.blockedAt > 2500) {
        blocked.splice(i, 1)
        blocked.forEach((b, j) => (b.slot = j))
        g.state = 'global'
        colorFor(g, COLORS.queued)
        ui.log('g', `G${g.id} ready again — netpoller returned it`, '')
      }
    }

    if (G.length < 80 && Math.random() < 0.9) {
      const n = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) spawn('global')
    }

    placeAll()
    ui.metrics()
  }

  // ---------- external controls ----------
  ui.onSpawn = (n = 10) => {
    for (let i = 0; i < n; i++) spawn('global')
    placeAll()
    ui.log('go', `spawned ${n} goroutines → global runq`, '')
    ui.metrics()
  }
  ui.onBurst = () => {
    for (let i = 0; i < 30; i++) spawn('global')
    placeAll()
    ui.log('go', 'burst: 30 goroutines queued', 'warn')
    ui.metrics()
  }
  ui.onBlock = () => {
    const p = ps.find((x) => x.visible && x.running)
    if (!p) return
    detailBlock(p.running, p)
    ui.metrics()
  }
  ui.onPause = () => {
    running = !running
    return running
  }
  ui.onReset = () => {
    G.forEach((g) => scene.remove(g.mesh))
    G.length = 0
    blocked.length = 0
    extraMs.forEach((m) => scene.remove(m.mesh))
    extraMs.length = 0
    ps.forEach((p) => {
      p.queue.length = 0
      p.running = null
    })
    completed = spawned = stealCount = 0
    for (let i = 0; i < 14; i++) spawn('global')
    placeAll()
    ui.log('sys', 'reset · fresh binary', '')
    ui.metrics()
  }
  ui.setProcs = (n) => {
    gomaxprocs = n
    ps.forEach((p, i) => {
      p.visible = i < n
      p.group.visible = p.visible
      if (!p.visible) {
        if (p.running) {
          p.running.state = 'global'
          colorFor(p.running, COLORS.queued)
          p.running = null
        }
        p.queue.forEach((g) => (g.state = 'global'))
        p.queue.length = 0
      }
    })
    placeAll()
    ui.log('sys', `GOMAXPROCS=${n} · ${n} goroutine${n > 1 ? 's' : ''} can execute simultaneously`, 'warn')
    ui.metrics()
  }
  ui.snapshot = () => ({
    gomaxprocs,
    total: G.length,
    runnable: G.filter((g) => g.state === 'global' || g.state === 'local').length,
    running: ps.filter((p) => p.running).length,
    blocked: blocked.length,
    ms: 3 + extraMs.length,
    completed,
    spawned,
    steals: stealCount,
    paused: !running,
  })

  for (let i = 0; i < 22; i++) spawn('global')
  placeAll()

  // ---------- render ----------
  const resize = () => {
    const w = wrap.clientWidth
    const h = wrap.clientHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(wrap)
  resize()

  const reduced = prefersReducedMotion()
  const clock = new THREE.Clock()
  let raf = 0
  // scheduling decisions run on a timer so they survive a throttled tab
  const sim = setInterval(tick, 780)

  const frame = () => {
    raf = requestAnimationFrame(frame)
    const t = clock.getElapsedTime()

    G.forEach((g) => {
      let target = g.home
      if (g.state === 'running' && g.p) {
        const cx = P_X[g.p.idx]
        const a = t * 2.6 + g.id
        target = new THREE.Vector3(cx + Math.cos(a) * 0.62, 2.55, -0.8 + Math.sin(a) * 0.62)
      } else if (g.state === 'blocked') {
        target = new THREE.Vector3(-1.7 + (g.slot % 5) * 0.85, 0.6, -6.8 + Math.floor(g.slot / 5) * 0.35)
      }
      g.mesh.position.lerp(target, 0.16)
      const targetScale = g.dead ? 0.01 : 1
      const s = g.mesh.scale.x + (targetScale - g.mesh.scale.x) * 0.22
      g.mesh.scale.setScalar(s)
    })

    ps.forEach((p) => {
      p.mRing.rotation.z += (reduced ? 0 : 0.01) + (p.running ? 0.15 : 0)
      p.mRing.material.emissive.setHex(p.running ? 0xd6d2c6 : 0xa9baff)
      const want = p.running ? 1.3 : 0.35
      p.mRing.material.emissiveIntensity += (want - p.mRing.material.emissiveIntensity) * 0.1
    })

    for (let i = extraMs.length - 1; i >= 0; i--) {
      const m = extraMs[i]
      if (performance.now() - m.born > 4200) {
        scene.remove(m.mesh)
        m.mesh.material.dispose()
        extraMs.splice(i, 1)
        continue
      }
      m.mesh.rotation.z += 0.012
      m.mesh.scale.setScalar(0.85 + Math.sin(t * 3 + i) * 0.05)
    }

    if (!reduced) {
      camera.position.x = Math.sin(t * 0.1) * 1.4
      camera.position.y = 10.4 + Math.sin(t * 0.16) * 0.35
    }
    camera.lookAt(0, 0.2, 0.8)
    renderer.render(scene, camera)
  }
  frame()

  return () => {
    cancelAnimationFrame(raf)
    clearInterval(sim)
    ro.disconnect()
    renderer.dispose()
  }
}
