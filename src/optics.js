import * as T from 'three'

// Three independently machined barrels share one optical axis.
export function mount(canvas, open) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 30)
  const lens = new T.Group()
  scene.add(lens)
  const parts = Array.from({ length: 4 }, () => {
    const g = new T.Group()
    lens.add(g)
    return g
  })
  const material = (color, metalness = 0.45, roughness = 0.4) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    })
  const barrel = material(0x313137),
    dark = material(0x121215, 0.18),
    silver = material(0xb5b4af, 0.75, 0.29),
    gold = material(0xf3b41a, 0.42, 0.24),
    black = material(0x050506, 0)
  const detail = material(0xf9e8c1, 0.03)
  const add = (g, geom, mat, z) => {
    const mesh = new T.Mesh(geom, mat)
    mesh.position.z = z
    g.add(mesh)
    return mesh
  }
  const cylinder = (p, r, h, z, m) =>
    add(
      parts[p],
      new T.CylinderGeometry(r, r, h, 96).rotateX(Math.PI / 2),
      m,
      z,
    )
  const loop = (p, r, z, w, m) =>
    add(parts[p], new T.TorusGeometry(r, w, 8, 96), m, z)
  function marks(p, r, z, h, n, m, depth = 0.015, width = 0.03) {
    const inst = new T.InstancedMesh(new T.BoxGeometry(width, depth, h), m, n)
    const temp = new T.Object3D()
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n
      temp.position.set(Math.cos(a) * r, Math.sin(a) * r, z)
      temp.rotation.z = a - Math.PI / 2
      temp.updateMatrix()
      inst.setMatrixAt(i, temp.matrix)
    }
    parts[p].add(inst)
  }
  cylinder(0, 0.76, 0.23, -1.07, silver)
  cylinder(0, 0.83, 0.18, -0.91, dark)
  cylinder(0, 0.9, 0.42, -0.63, barrel)
  marks(0, 0.9, -0.64, 0.34, 100, dark, 0.05)
  loop(0, 0.86, -0.435, 0.025, gold)
  cylinder(1, 0.98, 0.64, -0.075, dark)
  cylinder(1, 1, 0.4, -0.12, barrel)
  marks(1, 1, -0.12, 0.375, 126, dark, 0.07)
  marks(1, 0.984, 0.16, 0.1, 50, detail, 0.012, 0.012)
  loop(1, 0.976, 0.23, 0.016, silver)
  cylinder(2, 1.028, 0.54, 0.56, barrel)
  loop(2, 1.03, 0.34, 0.022, gold)
  marks(2, 1.032, 0.58, 0.35, 140, dark, 0.045)
  loop(2, 1.025, 0.797, 0.025, silver)
  cylinder(3, 1.07, 0.21, 0.955, dark)
  loop(3, 1.055, 1.06, 0.02, barrel)
  cylinder(3, 1.016, 0.025, 1.075, black)
  for (let i = 0; i < 6; i++)
    loop(3, 0.795 - i * 0.025, 1.09 + i * 0.004, 0.012, barrel)
  loop(3, 0.642, 1.108, 0.012, gold)
  function texture(draw) {
    const c = document.createElement('canvas')
    c.width = c.height = 1024
    draw(c.getContext('2d'))
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshBasicMaterial({ map, transparent: true })
  }
  const label = texture((ctx) => {
    ctx.translate(512, 512)
    ctx.fillStyle = '#f6e9ce'
    ctx.font = 'bold 40px sans-serif'
    ctx.textAlign = 'center'
    const copy =
      'VISUAL SYNDICATE    •    CINEMA PRIME    •    50 mm    •    1:1.4    •    '
    for (const ch of copy) {
      ctx.fillText(ch, 0, -435)
      ctx.rotate((2 * Math.PI) / copy.length)
    }
  })
  add(parts[3], new T.PlaneGeometry(2.08, 2.08), label, 1.128)
  const glass = texture((ctx) => {
    const g = ctx.createRadialGradient(460, 460, 10, 512, 512, 515)
    ;[
      '#050507',
      '#16111a',
      '#041013',
      '#302039',
      '#061517',
      '#111013',
      '#4f3422',
      '#030407',
    ].forEach((c, i) => g.addColorStop(i / 7, c))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 1024)
    for (const [x, y, r, color] of [
      [315, 246, 330, '#cceaff99'],
      [844, 761, 195, '#ffa73388'],
      [558, 412, 58, '#fff9'],
    ]) {
      const shine = ctx.createRadialGradient(x, y, 0, x, y, r)
      shine.addColorStop(0, color)
      shine.addColorStop(1, '#0000')
      ctx.fillStyle = shine
      ctx.fillRect(0, 0, 1024, 1024)
    }
  })
  add(parts[3], new T.CircleGeometry(0.634, 96), glass, 1.145)
  scene.add(new T.HemisphereLight(0xfff6e2, 0x443d38, 1.9))
  for (const [x, y, z, color, intensity] of [
    [2, 6, 3, 0xfff1cd, 4],
    [-5, 2, 0, 0xffffff, 3],
    [2, -1, -5, 0xffb321, 5],
  ]) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
  }
  let visible = false,
    frame = 0,
    spread = 0,
    x = 0,
    y = 0,
    angle = 0,
    previous = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.position.z = Math.max(6.9, 6.7 / camera.aspect)
  }
  const resizer = new ResizeObserver(resize)
  resizer.observe(canvas)
  resize()
  function draw(t) {
    if (!visible) return
    const dt = Math.min(50, t - previous)
    previous = t
    if (!reduced.matches) angle += dt * 0.00048
    spread +=
      (Number(open.current) - spread) *
      (reduced.matches ? 1 : 1 - Math.exp(-dt / 165))
    lens.rotation.set(
      0.34 + 0.32 * spread + y,
      -0.59 - 0.28 * spread + Math.sin(angle) * 0.36 + x,
      -0.19 + 0.09 * Math.cos(angle),
    )
    lens.scale.setScalar(1 - 0.34 * spread)
    parts.forEach((g, i) => {
      g.position.z = (i - 1.5) * spread * 0.91
      g.rotation.z = spread * (i - 1) * 0.42
    })
    renderer.render(scene, camera)
    if (!reduced.matches) frame = requestAnimationFrame(draw)
  }
  const start = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    start()
  })
  observer.observe(canvas)
  const move = (e) => {
    if (reduced.matches || e.pointerType !== 'mouse') return
    const rect = canvas.getBoundingClientRect()
    x = ((e.clientX - rect.left - rect.width / 2) / rect.width) * 0.76
    y = ((e.clientY - rect.top - rect.height / 2) / rect.height) * 0.55
  }
  const reset = () => {
    x = y = 0
  }
  const root = canvas.parentElement
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', reset)
  root.addEventListener('click', start)
  reduced.addEventListener('change', start)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    resizer.disconnect()
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerleave', reset)
    root.removeEventListener('click', start)
    reduced.removeEventListener('change', start)
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
        if (o.isInstancedMesh) o.dispose()
      }
    })
    renderer.dispose()
  }
}
