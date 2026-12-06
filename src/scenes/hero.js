import * as THREE from 'three'
import { prefersReducedMotion } from './util.js'

// Hero: a core runtime lattice with goroutines in orbit.
export function mountHero(canvas) {
  const wrap = canvas.parentElement
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x070b12, 0.035)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  camera.position.set(0, 1.4, 9)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

  scene.add(new THREE.AmbientLight(0x8d94a7, 1.1))
  const key = new THREE.PointLight(0xa9baff, 60, 40)
  key.position.set(5, 6, 6)
  scene.add(key)
  const key2 = new THREE.PointLight(0x8195ec, 40, 40)
  key2.position.set(-6, -3, 4)
  scene.add(key2)
  const key3 = new THREE.PointLight(0xd9c9a3, 26, 30)
  key3.position.set(0, -6, -4)
  scene.add(key3)

  const root = new THREE.Group()
  scene.add(root)

  // core
  const coreGeo = new THREE.IcosahedronGeometry(1.75, 1)
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshBasicMaterial({ color: 0xa9baff, wireframe: true, transparent: true, opacity: 0.32 }),
  )
  root.add(core)

  const coreSolid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 2),
    new THREE.MeshStandardMaterial({
      color: 0x101a2c, emissive: 0x2b3a68, emissiveIntensity: 0.9,
      metalness: 0.6, roughness: 0.35, flatShading: true,
    }),
  )
  root.add(coreSolid)

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.9, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xa9baff, transparent: true, opacity: 0.05, side: THREE.BackSide }),
  )
  root.add(halo)

  // rings
  const rings = []
  const ringSpecs = [
    { r: 2.7, color: 0xa9baff, tilt: [1.2, 0.2, 0] },
    { r: 3.3, color: 0x8195ec, tilt: [0.4, 0.9, 0.3] },
    { r: 4.0, color: 0xd9c9a3, tilt: [1.7, 0.4, 0.7] },
  ]
  ringSpecs.forEach((s) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(s.r, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.5 }),
    )
    ring.rotation.set(...s.tilt)
    root.add(ring)
    rings.push(ring)
  })

  // goroutines: fibonacci sphere distribution, each with its own orbit
  const N = 84
  const gs = []
  const geo = new THREE.IcosahedronGeometry(0.075, 0)
  const palette = [0xa9baff, 0xd6d2c6, 0x8195ec, 0xd9c9a3]
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2
    const rad = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = i * 2.399963
    const base = new THREE.Vector3(Math.cos(theta) * rad, y, Math.sin(theta) * rad)
    const mat = new THREE.MeshStandardMaterial({
      color: palette[i % palette.length],
      emissive: palette[i % palette.length],
      emissiveIntensity: 1.5,
      metalness: 0.2,
      roughness: 0.4,
    })
    const m = new THREE.Mesh(geo, mat)
    const dist = 2.4 + Math.random() * 1.9
    m.position.copy(base.clone().multiplyScalar(dist))
    m.userData = {
      base, dist,
      speed: 0.12 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      bob: 0.12 + Math.random() * 0.3,
    }
    root.add(m)
    gs.push(m)
  }

  // particle dust
  const dustCount = 420
  const dustPos = new Float32Array(dustCount * 3)
  for (let i = 0; i < dustCount; i++) {
    const r = 5 + Math.random() * 8
    const th = Math.random() * Math.PI * 2
    const ph = Math.acos(2 * Math.random() - 1)
    dustPos[i * 3] = r * Math.sin(ph) * Math.cos(th)
    dustPos[i * 3 + 1] = r * Math.cos(ph) * 0.6
    dustPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th)
  }
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x8ea2d6, size: 0.035, transparent: true, opacity: 0.55 }),
  )
  scene.add(dust)

  // pointer parallax
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  const onMove = (e) => {
    const r = wrap.getBoundingClientRect()
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
  }
  wrap.addEventListener('pointermove', onMove)
  wrap.addEventListener('pointerleave', () => {
    pointer.tx = 0
    pointer.ty = 0
  })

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

  const tick = () => {
    raf = requestAnimationFrame(tick)
    const t = clock.getElapsedTime()
    const d = reduced ? 0 : 1

    pointer.x += (pointer.tx - pointer.x) * 0.045
    pointer.y += (pointer.ty - pointer.y) * 0.045

    root.rotation.y = t * 0.07 * d + pointer.x * 0.35
    root.rotation.x = Math.sin(t * 0.14) * 0.06 * d + pointer.y * 0.22

    core.rotation.y = -t * 0.16 * d
    core.rotation.x = t * 0.09 * d
    coreSolid.rotation.y = t * 0.22 * d
    coreSolid.rotation.z = t * 0.11 * d
    halo.scale.setScalar(1 + Math.sin(t * 1.4) * 0.035 * d)

    rings.forEach((r, i) => {
      r.rotation.z += (0.0016 + i * 0.0007) * d
      r.rotation.y += 0.0009 * d
    })

    gs.forEach((m, i) => {
      const u = m.userData
      const ang = t * u.speed * d + u.phase
      const r2 = u.dist + Math.sin(t * 0.7 + u.phase) * 0.16 * d
      m.position.set(
        u.base.x * r2 * Math.cos(ang * 0.3) - u.base.z * r2 * Math.sin(ang * 0.3),
        u.base.y * r2 + Math.sin(t * u.bob * 2 + i) * 0.1 * d,
        u.base.x * r2 * Math.sin(ang * 0.3) + u.base.z * r2 * Math.cos(ang * 0.3),
      )
      m.rotation.x = ang
      m.rotation.y = ang * 0.7
      const s = 1 + Math.sin(t * 2 + i) * 0.14 * d
      m.scale.setScalar(s)
    })

    dust.rotation.y = t * 0.02 * d
    dust.rotation.x = Math.sin(t * 0.05) * 0.05

    camera.position.x += (pointer.x * 0.9 - camera.position.x) * 0.03
    camera.position.y += (1.4 - pointer.y * 0.6 - camera.position.y) * 0.03
    camera.lookAt(0, 0, 0)

    renderer.render(scene, camera)
  }
  tick()

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    wrap.removeEventListener('pointermove', onMove)
    renderer.dispose()
  }
}
