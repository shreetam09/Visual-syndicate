import { black, charcoal, metal, rubber, seam, silver, steel, gold, red, white, pi, texture, lettering } from './primitives'
import { separate, display } from './parts'

const infrared = [104, 13, 22, 1.45]
const orange = [248, 117, 38, .65]

function fresnel(round) {
  // The ridges are printed on the light window, not a flat image of the flash.
  return texture(384, 384, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .6)
    glow.addColorStop(0, '#ffffee')
    glow.addColorStop(.57, '#ecece4')
    glow.addColorStop(1, '#a2a3a1')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#73767760'
    ctx.lineWidth = 2.8
    for (let r = 6; r < w; r += round ? 13 : 18) {
      ctx.beginPath()
      if (round) ctx.arc(w / 2, h / 2, r, 0, 2 * pi)
      else {
        ctx.moveTo(0, r)
        ctx.lineTo(w, r)
      }
      ctx.stroke()
    }
    if (!round) {
      ctx.fillStyle = '#62676850'
      for (let i = 0; i < w; i += 32) ctx.fillRect(i, 0, 1.6, h)
    }
  })
}

function windowPanel(mesh, y, z, w, h) {
  const { box, face } = mesh
  box(0, y, z, w, h, 3, black, 1.4)
  box(0, y, z + 1, w - 4, h - 4, 2, silver, .8)
  face(0, y, z + 2.06, w - 5, h - 5, fresnel(false))
}

function shoe(mesh, y) {
  const { box, cylinder } = mesh
  cylinder(0, y - 2, 0, 13, 7, charcoal, 'y', 18)
  cylinder(0, y - 7, 0, 15, 5, rubber, 'y')
  for (let i = 0; i < 36; i++) {
    const a = i * pi / 18
    cylinder(15 * Math.cos(a), y - 7, 15 * Math.sin(a), .55, 4, metal, 'y', .55, 6)
  }
  box(0, y - 11, 0, 16, 5, 18, black, 1.2)
  box(0, y - 14, 0, 21, 2, 20, silver, .7)
  box(0, y - 15, 0, 15, 1.5, 18, black)
  for (const x of [-4, 0, 4]) cylinder(x, y - 16, 1, 1.2, 2, gold, 'y')
}

export function buildSpeedlight(mesh, id) {
  const { cylinder, box, disk, face, edge } = mesh
  const compact = id === 'godox-tt350ii', round = id === 'godox-v100'
  const label = round ? 'V100' : compact ? 'TT350II' : 'TT520II'
  const w = compact ? 39 : 47, h = compact ? 54 : 70
  const y = 5 - h / 2
  box(0, y, 0, w, h, 36, charcoal, 7)
  box(0, y, -7, w + .15, h - 2, 14, black, 5)
  box(0, y, -10, w, h - 3, 14, charcoal, 5)
  box(0, y + 4, 18, w - 13, compact ? 11 : 17, 3, seam, 1.4)
  box(0, y + 4, 19, w - 16, compact ? 9 : 14, 3, infrared, 1.4)
  for (let i = -4; i <= 4; i++) box(i * 2.3, y + 4, 20.52, .42, compact ? 7 : 11, .2, [146, 29, 31])
  face(0, y - 12, 18.1, 23, 6.1, lettering('godox'))
  face(0, y - 20, 18.1, round ? 10 : 17, 3.7, lettering(label))
  if (compact || round) {
    box(0, y + 16, 18.1, 12, 5, 1, black, .45)
    box(0, y + 16, 18.8, 8, 3, 1, white, .45)
  }
  for (let i = 0; i < 6; i++) box(-w / 2, y + i * 3 - 9, 1, .75, 1.4, 13, black, .35)
  box(w / 2, y - 1, 1, 1.5, h - 20, 17, rubber, .65)
  if (round || compact) {
    face(0, y + 9, -18.1, w - 10, compact ? 15 : 23, display('TTL      35mm', '+ 0.3', '#e6b964'), 0, pi)
    cylinder(0, y - 12, -18, 8, 2.5, steel)
    cylinder(0, y - 12, -19, 5, 2, black)
    face(0, y - 12, -20.1, 6, 2.6, lettering('SET'), 0, pi)
    for (const s of [-1, 1]) cylinder(s * 13, y - 12, -18, 2.9, 2, s === 1 ? red : metal)
  } else {
    face(0, y + 17, -18.1, 24, 5, lettering('POWER'), 0, pi)
    for (let i = 0; i < 8; i++) cylinder(i * 4 - 14, y + 8, -18.3, 1.2, 1, i < 5 ? red : black)
    for (let i = -1; i <= 1; i++) {
      cylinder(i * 12, y - 9, -18.3, 4.8, 2, rubber)
      face(i * 12, y - 9, -19.4, 5, 3, lettering(['+', 'M', '−'][i + 1]), 0, pi)
    }
  }
  separate(mesh, 0, -14)
  shoe(mesh, 5 - h)
  separate(mesh, 0, 10)
  cylinder(0, 6, 0, w * .43, 10, metal, 'y')
  cylinder(0, 10, 0, w * .42, 2.5, seam, 'y')
  box(0, 19, 0, w - 2, 17, 30, charcoal, 4)
  const head = compact ? 31 : 38
  cylinder(0, head, 0, compact ? 15 : 19, w, charcoal, 'x')
  for (const s of [-1, 1]) {
    cylinder(s * w / 2, head, 0, 11, 2, seam, 'x')
    cylinder(s * (w / 2 + 1), head, 0, 9.7, 2, metal, 'x')
    cylinder(s * (w / 2 + 2), head, 0, 7, 1.5, rubber, 'x')
  }
  separate(mesh, 0, 22, 12)
  if (round) {
    cylinder(0, head, 30, 28, 42, metal, 'z', 21)
    cylinder(0, head, 40, 28, 17, charcoal)
    for (let i = 0; i < 4; i++) edge(0, head, 34 + i * 3, 28, .6, rubber)
    cylinder(0, head, 50, 28, 3, black)
    disk(0, head, 51.6, 22, silver)
    separate(mesh, 0, 22, 32)
    cylinder(0, head, 52, 28.5, 4, metal)
    disk(0, head, 54.05, 24, fresnel(true))
    edge(0, head, 54, 24, .9, black)
    edge(0, head, 54, 27, .65, steel)
  } else {
    const width = compact ? 44 : 55, height = compact ? 27 : 34, z = compact ? 35 : 52
    box(0, head, z / 2, width, height, z, charcoal, 5)
    for (let i = 0; i < 3; i++)
      box(0, head, z - 7 - 3 * i, width + .6, height + .5, 1.5, black, .73)
    box(0, head, z - 1, width - 6, height - 7, 3, silver, 1)
    face(-width / 2 - .1, head, z / 2, 15, 4, lettering('godox'), 0, -pi / 2)
    separate(mesh, 0, 22, 32)
    windowPanel(mesh, head, z + 1, width - 3, height - 3)
  }
}

export function buildPocketFlash(mesh) {
  const { box, cylinder, face } = mesh
  box(0, 0, -9, 50, 40, 115, charcoal, 5)
  box(0, 0, -57, 50.4, 40.4, 19, metal, 4)
  box(0, 0, -66, 45, 35, 4, black, 1.9)
  face(5, 5, -68.1, 29, 15, display('M   CH 01', '1/16'), 0, pi)
  cylinder(-13, -6, -69, 6.6, 3, steel)
  cylinder(-13, -6, -70, 4, 2, rubber)
  for (let i = 0; i < 4; i++) cylinder(16 - i * 6, -9, -68, 2.4, 2.3, i ? charcoal : red)
  for (let i = -4; i <= 4; i++) box(i * 3.6, 20, 31, 1.85, .5, 20, seam)
  for (const s of [-1, 1]) {
    face(s * 25.1, 6, -4, 34, 8, lettering('godox'), 0, s * pi / 2)
    face(s * 25.1, -5, -4, 23, 6, lettering('AD200', 'bold 90px Arial', '#ff964d'), 0, s * pi / 2)
    cylinder(s * 25, 0, 30, 6, 1.5, metal, 'x')
    cylinder(s * 26, 0, 30, 3.1, 1, silver, 'x')
    cylinder(s * 26.6, 0, 30, 2, .5, seam, 'x')
  }
  separate(mesh, 0, 25)
  box(0, 17, -13, 38, 10, 62, black, 2)
  box(0, 21, -13, 35, 3, 58, rubber, 1.35)
  face(0, 22.6, -13, 21, 5, lettering('WB29'), -pi / 2)
  separate(mesh, 0, 0, 19)
  box(0, 0, 49, 50.3, 40.4, 4, black, 1.75)
  box(0, 0, 59, 51, 41, 18, metal, 3)
  box(0, 0, 66, 51, 41, 3, orange, 1.35)
  box(0, 0, 68, 49, 38, 3, silver, 1)
  separate(mesh, 0, 0, 35)
  windowPanel(mesh, 0, 70, 51, 40)
}
