import { CylinderGeometry } from 'three'
import { black, charcoal, metal, rubber, seam, silver, steel, white, pi, tau, lettering, texture } from './primitives'
import { separate, display } from './parts'

const orange = [241, 111, 32, .55]
const blue = [21, 132, 197, .58]
const emitter = [255, 208, 76, .15]
const units = {
  'hiffin-hf-250pro': { brand: 'HIFFIN', label: 'HF-250PRO', length: 75, radius: 27, rim: 32, accent: orange },
  'hiffin-hf-350pro': { brand: 'HIFFIN', label: 'HF-350PRO', length: 91, radius: 32, rim: 48, accent: orange, handle: true },
  'digitek-dcl-150w': { brand: 'DIGITEK', label: 'DCL-150W', length: 66, radius: 25, rim: 42, accent: blue },
  'digitek-dcl-300w': { brand: 'DIGITEK', label: 'DCL-300W', length: 88, radius: 30, rim: 51, accent: blue, handle: true },
  'godox-lc30bi': { brand: 'godox', label: 'LC30Bi', length: 58, radius: 24, rim: 30, accent: orange, compact: true },
}

function reflector(mesh, z, base, rim, depth) {
  // Open the dish at both ends. Reverse the inner wall for the renderer's
  // back-face culling, leaving the COB emitter visible through the throat.
  const { add, edge } = mesh
  const shell = new CylinderGeometry(rim, base, depth, 72, 1, true)
  const lining = new CylinderGeometry(rim - 1, base - 1, depth, 72, 1, true)
  for (let i = 0; i < lining.index.count; i += 3) {
    const indices = lining.index.array
    const a = indices[i]
    indices[i] = indices[i + 1]
    indices[i + 1] = a
  }
  lining.computeVertexNormals()
  add(shell, 0, 0, z + depth / 2, metal, pi / 2)
  add(lining, 0, 0, z + depth / 2, [198, 194, 184, 1.25, 33], pi / 2)
  edge(0, 0, z, base - .5, 1.15, charcoal)
  edge(0, 0, z + depth, rim - .5, 1.22, steel)
  edge(0, 0, z + depth, rim - 1, .65, silver)
  for (const t of [.12, .2, .86]) edge(0, 0, z + t * depth, base + t * (rim - base), .58, black)
}

function bracket(mesh, r, compact) {
  const { box, cylinder } = mesh
  const y = compact ? -r - 1 : -r - 22
  separate(mesh, 0, -24)
  if (!compact) {
    for (const s of [-1, 1]) {
      const pivot = -10
      box(s * (r + 4), (y + pivot) / 2, 0, 4.5, pivot - y, 13, charcoal, 1.45)
      cylinder(s * (r + 1), pivot, 0, 8.7, 12, metal, 'x')
      cylinder(s * (r + 8), pivot, 0, 7, 6.5, rubber, 'x')
      cylinder(s * (r + 11.5), pivot, 0, 4.5, 1, steel, 'x')
      box(s * (r + 12), pivot - 6, -4, 4, 21, 5, black, 1.5, .62)
    }
    box(0, y, 0, r * 2 + 12, 5, 13, charcoal, 1.8)
  }
  cylinder(0, y - 1, 0, 9, 7, metal, 'y')
  cylinder(0, y - 11, 0, 6, 19, black, 'y')
  cylinder(0, y - 19, 0, 7.2, 4, steel, 'y')
  cylinder(-8, y - 11, 0, 1.8, 10, silver, 'x')
  box(-13, y - 11, 0, 4, 12, 5, charcoal, 1)
}

export function buildStudioLight(mesh, id) {
  const { brand, label, length, radius: r, rim, accent, compact, handle } = units[id]
  const { box, cylinder, face, disk, edge, ring } = mesh
  const front = length / 2, rear = -front
  const flat = brand === 'HIFFIN'
  const base = r * .8
  if (flat) {
    box(0, 0, 0, 2 * r, 2 * r, length, charcoal, 8)
    for (let i = -5; i <= 5; i++)
      box(i * 3.3, r, 0, 1.7, .5, length - 23, seam)
  } else {
    cylinder(0, 0, 0, r, length, charcoal)
    for (let i = 0; i < 42; i++) {
      const a = i * tau / 42
      if (Math.abs(Math.sin(a)) < .31) continue
      box(r * Math.cos(a), r * Math.sin(a), 0, 1.9, 1.45, length - 12, metal, .4, 0, 0, a)
    }
  }
  for (const s of [-1, 1]) {
    const angle = s * pi / 2
    const x = s * r
    const h = flat ? 12 : compact ? 5 : 8
    if (flat) {
      for (let i = -6; i <= 6; i++)
        box(x, -11, i * 3.8, 1, 12, 2, seam, .45, .22)
    }
    box(x - s * 1.8, h, 0, 5.4, 14, length - 16, metal, .75)
    face(x + s, h + 2.4, 0, 26, 6, lettering(brand), 0, angle)
    face(x + s, h - 4, 0, 20, 3.2, lettering(label), 0, angle)
    for (const z of [-1, 1]) cylinder(x + s, h, z * (front - 12), 1, .5, steel, 'x')
  }
  if (handle) {
    for (const z of [-23, 23]) box(0, r + 6, z, 8, 16, 6, metal, 1, -.18 * Math.sign(z))
    box(0, r + 14, 0, 11, 7, 53, rubber, 3)
  }

  // Rear controls and fan grille
  separate(mesh, 0, 0, -16)
  cylinder(0, 0, rear - 1, r, 4, metal)
  cylinder(0, 0, rear - 3, r - 2, 2, black)
  face(0, 8, rear - 4.1, 25, 12, display('CCT   76%', '5600K'), 0, pi)
  for (const s of [-1, 1]) {
    cylinder(s * 13, -8, rear - 6, 5.8, 5, steel)
    cylinder(s * 13, -8, rear - 9, 5.4, 3, rubber)
    box(s * 13, -5, rear - 10.6, 1, 3.1, .4, white)
  }
  for (let i = -2; i <= 2; i++) box(0, i * 2 - 8, rear - 4.4, 11, .95, .8, steel)
  box(0, -18, rear - 4.5, 11, 4, 1.1, seam, .5)

  separate(mesh, 0, 0, 10)
  cylinder(0, 0, front, r + .4, 7, metal)
  cylinder(0, 0, front + 3, r + .6, 2.1, accent)
  cylinder(0, 0, front + 6, r - 1, 5, black, 'z', r)
  edge(0, 0, front + 8, base, 1.6, steel)
  ring(0, 0, front + 8.55, 10, base - 2, silver)
  disk(0, 0, front + 8.65, 11, white)
  disk(0, 0, front + 8.75, 9, emitter)
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6
    cylinder(.6 * r * Math.cos(a), .6 * r * Math.sin(a), front + 8.6, 1, 1, charcoal)
  }
  separate(mesh, 0, 0, 42)
  reflector(mesh, front + 9, base, rim, id === 'hiffin-hf-250pro' ? 12 : compact ? 19 : 32)
  bracket(mesh, r, compact)
}

function lightStrip(warm) {
  return texture(80, 512, (ctx, w, h) => {
    const colours = warm
      ? ['#ffd445', '#ff8340', '#ff5178', '#d137fb', '#7144fc']
      : ['#21febb', '#45e8ff', '#4185ff', '#904cfa', '#ff538c']
    const glow = ctx.createLinearGradient(0, 0, 0, h)
    colours.forEach((colour, i) => glow.addColorStop(i / 4, colour))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
    const highlight = ctx.createLinearGradient(0, 0, w, 0)
    highlight.addColorStop(0, '#ffffff12')
    highlight.addColorStop(.45, '#ffffff90')
    highlight.addColorStop(1, '#ffffff14')
    ctx.fillStyle = highlight
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff24'
    for (let i = 0; i < h; i += 6) ctx.fillRect(0, i, w, 1)
  })
}

export function buildWand(mesh, id) {
  const digitek = id === 'digitek-dsl-25w'
  const { box, cylinder, face } = mesh
  const w = digitek ? 23 : 17, length = digitek ? 100 : 119
  const accent = digitek ? blue : orange
  const y = length / 2 - 27
  box(0, y, 0, w, length, 11, charcoal, 3.4)
  for (let x = -6; x <= 6; x += 2) box(x, y, -5.6, 1, length - 10, 1, metal, .45)
  for (const end of [-1, 1]) box(0, y + end * length / 2, 0, w + 1, 6, 13, rubber, 1.7)
  for (let i = 0; i < 18; i++)
    box(0, y + (i - 8.5) * (length - 10) / 18, 5.6, w - 5, 2, .55, emitter)
  separate(mesh, 0, 0, 16)
  box(0, y, 6, w - 2, length - 7, 2.6, white, 1.2)
  face(0, y, 7.37, w - 2.6, length - 8, lightStrip(digitek))
  for (const s of [-1, 1]) {
    separate(mesh, s * 16, s * -7, 2)
    cylinder(s * w / 2, y, 5, 1.5, length - 6, steel, 'y')
    const flap = w * .64
    box(s * (w / 2 + flap * .35), y, 5 + flap * .35, flap, length - 8, 1.25, metal, .5, 0, -s * pi / 4)
    for (let i = -1; i <= 1; i++)
      cylinder(s * w / 2, y + i * length * .37, 5, 2, 6, black, 'y')
  }
  separate(mesh, -12, -26)
  cylinder(0, -55, 0, 8, 50, rubber, 'y', 7)
  cylinder(0, -31, 0, 8.5, 5, accent, 'y')
  cylinder(0, -80, 0, 7.6, 5, metal, 'y')
  box(0, -46, 6, 12, 23, 5, black, 1.6)
  face(0, -41, 8.6, 10, 6, display('HSI', '85%'))
  for (const s of [-1, 0, 1]) cylinder(s * 3.6, -49, 8.8, 1.35, 1, s ? steel : accent)
  face(0, -54, 8.6, 10, 2.4, lettering(digitek ? 'DIGITEK' : 'HIFFIN'))
  for (let i = 0; i < 7; i++) cylinder(0, -61 - i * 2.5, 0, 7.82 - i * .05, .9, charcoal, 'y')
  for (const { geometry } of mesh.objects) geometry.rotateZ(digitek ? -.55 : -.46)
}
