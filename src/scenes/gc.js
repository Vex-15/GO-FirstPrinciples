import * as THREE from 'three'
import { prefersReducedMotion } from './util.js'

/* 3D model of Go's concurrent tri-color mark-sweep collector.
   Objects live on a heap lattice. Roots → grey → black marks live objects,
   white objects are swept, then the mutator allocates again.
   The labels are conceptual: pause times are illustrative, not measurements. */

const NX = 7
const NY = 4
const NZ = 5
const GAP = 1.15

const WHITE = 0xd6d2c6
const GREY = 0xd9c9a3
const BLACK = 0xa9baff
const DEAD = 0xc98b6b
const FREE = 0x0e1524

export function mountGC(canvas, ui) {
  const wrap = canvas.parentElement
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x070b12, 0.03)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200)
  camera.position.set(9, 8.5, 14)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

  scene.add(new THREE.AmbientLight(0xa3adc4, 1.15))
  const l1 = new THREE.PointLight(0xa9baff, 110, 60)
  l1.position.set(-8, 10, 8)
  scene.add(l1)
  const l2 = new THREE.PointLight(0xd9c9a3, 70, 50)
  l2.position.set(9, 4, 6)
  scene.add(l2)

  const grid = new THREE.GridHelper(34, 34, 0x122c3c, 0x0b1a24)
  grid.position.y = -4.4
  grid.material.transparent = true
  grid.material.opacity = 0.35
  scene.add(grid)

  // roots (globals + goroutine stacks) at the left
  const rootGroup = new THREE.Group()
  rootGroup.position.set(-8.6, 0.6, 0)
  scene.add(rootGroup)
  const roots = []
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0x121a2b, emissive: 0x8195ec, emissiveIntensity: 1.1, metalness: 0.5, roughness: 0.4 }),
    )
    m.position.set(0, 1.8 - i * 1.9, 0)
    rootGroup.add(m)
    roots.push(m)
  }
  const rootLabel = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (() => {
        const c = document.createElement('canvas')
        c.width = 320
        c.height = 80
        const ctx = c.getContext('2d')
        ctx.font = '600 34px "JetBrains Mono", monospace'
        ctx.fillStyle = '#8195ec'
        ctx.textAlign = 'center'
        ctx.fillText('roots', 160, 46)
        return new THREE.CanvasTexture(c)
      })(),
      transparent: true,
      depthWrite: false,
    }),
  )
  rootLabel.scale.set(2.2, 0.55, 1)
  rootLabel.position.set(-8.6, 4.2, 0)
  scene.add(rootLabel)

  // heap lattice
  const objects = []
  const objGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62)
  const edgeLineGeo = new THREE.BufferGeometry()

  function slotPos(i) {
    const x = i % NX
    const y = Math.floor(i / NX) % NY
    const z = Math.floor(i / (NX * NY))
    return new THREE.Vector3(
      (x - (NX - 1) / 2) * GAP + 1.4,
      (y - (NY - 1) / 2) * GAP,
      (z - (NZ - 1) / 2) * GAP,
    )
  }

  const totalSlots = NX * NY * NZ
  for (let i = 0; i < totalSlots; i++) {
    const mesh = new THREE.Mesh(
      objGeo,
      new THREE.MeshStandardMaterial({ color: FREE, emissive: 0x000000, metalness: 0.35, roughness: 0.65 }),
    )
    mesh.position.copy(slotPos(i))
    mesh.scale.setScalar(0.001)
    scene.add(mesh)
    objects.push({ mesh, state: 'free', i, children: [], marked: false })
  }

  // pointer graph: each live object points at 1-3 later slots
  const edges = []
  function buildGraph(fill = 0.72) {
    edges.length = 0
    objects.forEach((o) => {
      o.children = []
      o.state = Math.random() < fill ? 'white' : 'free'
      const n = 1 + Math.floor(Math.random() * 3)
      for (let k = 0; k < n; k++) {
        const j = Math.min(totalSlots - 1, o.i + 1 + Math.floor(Math.random() * 14))
        if (j !== o.i) {
          o.children.push(j)
          edges.push([o.i, j])
        }
      }
    })
    // roots point at a few early objects
    for (let r = 0; r < 3; r++) {
      const t = Math.floor(Math.random() * 12)
      edges.push([-1 - r, t])
    }
    paintObjects()
    rebuildEdges()
  }

  let edgeMesh = null
  function rebuildEdges() {
    if (edgeMesh) {
      scene.remove(edgeMesh)
      edgeMesh.material.dispose()
    }
    const pts = []
    const posOf = (idx) => (idx < 0 ? roots[-idx - 1].getWorldPosition(new THREE.Vector3()) : slotPos(idx))
    edges.forEach(([a, b]) => {
      const pa = posOf(a)
      const pb = posOf(b)
      pts.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z)
    })
    edgeLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    edgeMesh = new THREE.LineSegments(
      edgeLineGeo,
      new THREE.LineBasicMaterial({ color: 0x46536f, transparent: true, opacity: 0.28 }),
    )
    scene.add(edgeMesh)
  }

  function paintObjects() {
    objects.forEach((o) => {
      const mat = o.mesh.material
      if (o.state === 'white') {
        mat.color.setHex(WHITE)
        mat.emissive.setHex(0x1a2438)
        mat.emissiveIntensity = 0.35
        mat.opacity = 1
        mat.transparent = false
        o.mesh.scale.setScalar(0.92)
      } else if (o.state === 'grey') {
        mat.color.setHex(GREY)
        mat.emissive.setHex(GREY)
        mat.emissiveIntensity = 1.5
        o.mesh.scale.setScalar(1.06)
      } else if (o.state === 'black') {
        mat.color.setHex(BLACK)
        mat.emissive.setHex(BLACK)
        mat.emissiveIntensity = 1.1
        o.mesh.scale.setScalar(1)
      } else if (o.state === 'dead') {
        mat.color.setHex(DEAD)
        mat.emissive.setHex(DEAD)
        mat.emissiveIntensity = 1.3
        o.mesh.scale.setScalar(0.9)
      } else {
        mat.color.setHex(FREE)
        mat.emissive.setHex(0x000000)
        mat.emissiveIntensity = 0
        o.mesh.scale.setScalar(0.42)
      }
    })
  }

  // ---------- cycle engine ----------
  let phase = 'idle' // idle | mark | sweep | alloc
  let cycle = 0
  let greyQueue = []
  let markedCount = 0
  let liveCount = 0
  let stepTimer = 0
  let rate = 6 // objects allocated per mutator burst
  let running = true
  let showEdges = true
  const stats = { pause: '~40µs', cycles: 0, marked: 0, swept: 0 }

  function startMark() {
    phase = 'mark'
    cycle++
    stats.cycles = cycle
    markedCount = 0
    greyQueue = []
    // at the start of a cycle every allocated object is white again
    objects.forEach((o) => {
      o.marked = false
      if (o.state !== 'free') o.state = 'white'
    })
    // roots: mark the first three live objects
    const live = objects.filter((o) => o.state === 'white').slice(0, 3)
    live.forEach((o) => {
      o.state = 'grey'
      greyQueue.push(o)
    })
    paintObjects()
    ui.log('gc', `cycle ${cycle} · mark start (roots = ${live.length}, concurrent)`, 'warn')
    ui.metrics()
  }

  function markStep() {
    if (!greyQueue.length) {
      phase = 'sweep'
      stepTimer = 0
      ui.log('gc', `mark done · ${markedCount} objects live · write barrier off`, '')
      return
    }
    // drain a few greys per step so the wave is visible without being slow
    for (let n = 0; n < 3 && greyQueue.length; n++) {
      const o = greyQueue.shift()
      o.state = 'black'
      o.marked = true
      markedCount++
      o.children.forEach((j) => {
        const c = objects[j]
        if (c.state === 'white') {
          c.state = 'grey'
          greyQueue.push(c)
        }
      })
    }
    stats.marked = markedCount
    paintObjects()
    ui.metrics()
  }

  function sweepStep() {
    const victims = objects.filter((o) => o.state === 'white')
    victims.slice(0, 9).forEach((o) => {
      o.state = 'dead'
    })
    paintObjects()
    if (!victims.length) {
      // reset survivors for the next cycle
      objects.forEach((o) => {
        if (o.state === 'black' || o.state === 'grey') o.state = 'white'
        if (o.state === 'dead') o.state = 'free'
      })
      paintObjects()
      liveCount = objects.filter((o) => o.state === 'white').length
      phase = 'alloc'
      stepTimer = 0
      ui.log('gc', `sweep complete · ${liveCount} live objects · heap returned to allocator`, '')
      ui.metrics()
    }
  }

  function allocate(n) {
    let made = 0
    for (const o of objects) {
      if (made >= n) break
      if (o.state === 'free') {
        o.state = phase === 'mark' ? 'black' : 'white' // write barrier: new objects are black
        made++
      }
    }
    if (phase === 'mark' && made) {
      ui.log('wb', `write barrier: ${made} new objects marked black`, 'warn')
    }
    paintObjects()
    liveCount = objects.filter((o) => o.state !== 'free' && o.state !== 'dead').length
    ui.metrics()
  }

  function tick(dt) {
    if (!running) return
    stepTimer += dt
    if (phase === 'idle' || phase === 'alloc') {
      if (stepTimer > 700) {
        stepTimer = 0
        allocate(rate)
        const live = objects.filter((o) => o.state !== 'free' && o.state !== 'dead').length
        if (live > totalSlots * 0.66) startMark()
      }
      return
    }
    if (phase === 'mark') {
      if (stepTimer >= 60) {
        stepTimer = 0
        markStep()
      }
      // mutator keeps allocating during concurrent mark
      if (Math.random() < 0.12) allocate(2)
      return
    }
    if (phase === 'sweep') {
      if (stepTimer >= 60) {
        stepTimer = 0
        sweepStep()
      }
    }
  }

  ui.onToggle = () => {
    running = !running
    return running
  }
  ui.onForce = () => {
    startMark()
  }
  ui.onAlloc = () => {
    allocate(6)
    ui.log('mut', 'mutator: 6 allocations', '')
  }
  ui.setRate = (v) => {
    rate = v
  }
  ui.setEdges = (on) => {
    showEdges = on
    if (edgeMesh) edgeMesh.visible = on
  }
  ui.onReset = () => {
    cycle = 0
    buildGraph()
    phase = 'idle'
    stepTimer = 0
    running = true
    ui.log('sys', 'heap reset', '')
    ui.metrics()
  }
  ui.snapshot = () => ({
    phase,
    cycle,
    live: objects.filter((o) => o.state === 'black' || o.state === 'grey' || o.state === 'white').length,
    heap: totalSlots,
    marked: markedCount,
    grey: greyQueue.length,
    edges: edges.length,
    running,
  })

  buildGraph()
  // start a collection shortly after mount so the first cycle is visible
  setTimeout(() => {
    if (running && (phase === 'idle' || phase === 'alloc')) startMark()
  }, 1200)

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

  // The collector advances on a timer, not on animation frames: a throttled or
  // occluded tab still models the cycle, and rendering catches up when visible.
  const sim = setInterval(() => tick(60), 60)

  const frame = () => {
    raf = requestAnimationFrame(frame)
    const t = clock.getElapsedTime()

    objects.forEach((o) => {
      const target = o.state === 'free' ? 0.42 : o.state === 'dead' ? 0.9 : 1
      const s = o.mesh.scale.x + (target - o.mesh.scale.x) * 0.15
      o.mesh.scale.setScalar(s)
      if (!reduced) {
        o.mesh.rotation.y = t * 0.1 + o.i * 0.05
        o.mesh.rotation.x = Math.sin(t * 0.2 + o.i) * 0.06
      }
    })

    roots.forEach((r, i) => {
      r.rotation.y = t * (0.5 + i * 0.2)
      r.rotation.x = t * 0.3
      r.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.06)
    })

    if (edgeMesh) edgeMesh.visible = showEdges

    if (!reduced) {
      camera.position.x = 9 + Math.sin(t * 0.13) * 2.2
      camera.position.z = 14 + Math.cos(t * 0.13) * 1.4
      camera.position.y = 8.5 + Math.sin(t * 0.19) * 0.8
    }
    camera.lookAt(0, 0, 0)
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
