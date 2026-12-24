import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { black, charcoal, metal, rubber, seam, silver, steel, gold, red, pi, tau, lettering, texture } from './primitives'
import { separate } from './parts'

const enamel = [51, 53, 57, .57, 5]
const alloy = [83, 84, 87, .78, 3]
const signal = [110, 233, 135, .25]

function screen() {
  return texture(260, 186, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, '#253342')
    gradient.addColorStop(1, '#080b10')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#7df9a7'
    ctx.fillRect(199, 15, 37, 15)
    ctx.fillRect(238, 20, 4, 5)
    ctx.fillStyle = '#e6eff8'
    ctx.font = 'bold 22px Arial'
    ctx.fillText('PF', 16, 32)
    ctx.font = 'bold 32px Arial'
    ctx.fillText('Pan Follow', 34, 92)
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i ? '#384450' : '#2278ce'
      ctx.fillRect(12 + i * 81, 120, 74, 52)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 21px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(['PF', 'PTF', 'FPV'][i], 49 + i * 81, 154)
    }
  })
}

function tripod(mesh) {
  const { cylinder, box, add } = mesh
  separate(mesh, 0, -30)
  cylinder(0, -69, 0, 2.4, 6, silver, 'y')
  cylinder(0, -74, 0, 8.2, 6, metal, 'y', 9)
  cylinder(0, -77, 0, 9, 2, rubber, 'y')
  for (let i = 0; i < 3; i++) {
    const a = .52 + i * tau / 3
    const x = Math.sin(a), z = Math.cos(a)
    separate(mesh, x * 10, -35, z * 10)
    const leg = new RoundedBoxGeometry(10, 6, 45, 1, 1.7)
    const p = leg.attributes.position
    for (let j = 0; j < p.count; j++) {
      const scale = .82 - .32 * p.getZ(j) / 45
      p.setX(j, p.getX(j) * scale)
      p.setY(j, p.getY(j) * scale)
    }
    leg.rotateX(.32).rotateY(a)
    add(leg, x * 26, -85, z * 26, metal)
    box(x * 46.5, -92.3, z * 46.5, 6.6, 4.2, 7, rubber, 1.2, 0, a)
    box(x * 6, -78, z * 6, 11, 7, 8, charcoal, 1.8, 0, a)
    for (const s of [-1, 1]) {
      const pin = new RoundedBoxGeometry(1, 3.5, 3.5, 1, .5)
      pin.rotateY(a)
      add(pin, x * 6 + s * z * 5.5, -78, z * 6 - s * x * 5.5, steel)
    }
  }
}

function batteryGrip(mesh) {
  const { box, cylinder, face } = mesh
  separate(mesh, 0, -16)
  box(0, -44, 0, 17.7, 54, 15.9, charcoal, 5.6)
  box(0, -46, 0, 17.9, 42, 16.2, rubber, 5)
  for (let i = 0; i < 11; i++) {
    for (const s of [-1, 1]) box(8.96 * s, -30 - i * 3.1, .4, .54, 1, 7, charcoal, .25, -.22)
  }
  box(0, -20, 0, 19, 8, 17.4, metal, 2.6)
  box(0, -16, 0, 13, 4, 12, steel, 1)
  for (let j = -2; j <= 2; j++) box(2 * j, -14, 0, 1, .5, 5, gold, .25)
  box(0, -69.5, 0, 17.6, 3, 15.9, black, 1.45)
  face(0, -38, 8.2, 10.3, 3.5, lettering('dji', 'bold italic 90px Arial', '#a4a6a6'))
  cylinder(0, -59, 8.1, 2.3, .7, metal)
  cylinder(0, -59, 8.6, 1.65, .35, charcoal)
  for (let j = 0; j < 4; j++) box(-3 + j * 2, -64, 8, 1.1, .58, .55, signal, .2)
  box(0, -64, -8, 6, 2.2, 1, black, .5)
  box(0, -64, -8.55, 4.8, 1, .3, steel, .14)
  cylinder(0, -71, 0, 3, 1, steel, 'y')
}

function controls(mesh) {
  const { box, cylinder, face, edge } = mesh
  separate(mesh)
  box(0, -2, 0, 22, 30, 19, charcoal, 4)
  box(0, -14, 0, 20.5, 4, 18.5, black, 1.8)
  box(0, -13.9, 9.5, 11, 2, 1.5, metal, .7)
  box(0, 4.4, 8.4, 21, 15.5, 6, metal, 2.2)
  box(0, 4.4, 10.6, 20, 14.8, 2.3, seam, 1)
  face(0, 4.4, 11.8, 18.1, 12.8, screen())
  cylinder(-5.1, -8.2, 9.5, 3.7, 1.2, seam)
  cylinder(-5.1, -8.2, 10.8, 1.7, 2.8, steel)
  cylinder(-5.1, -8.2, 12.2, 2.9, 1.7, rubber)
  edge(-5.1, -8.2, 13.1, 2.2, .3, metal)
  cylinder(3, -8.5, 9.9, 2.6, 1.6, black)
  cylinder(3, -8.5, 10.8, 1.82, .6, red)
  cylinder(7.3, -5.5, 10, 1.8, 1.2, metal)
  face(7.3, -5.5, 10.65, 2.2, 2, lettering('M'))
  for (const s of [-1, 1]) {
    box(s * 11, 3.4, .5, 2, 14, 9, metal, .85)
    for (const d of [-1, 1]) {
      box(s * 12, 3.4, .5 + d * 3.2, .8, 13, 1.45, steel, .35)
      cylinder(s * 12.1, 3.4 + d * 3.5, .5, 1.2, .6, black, 'x')
    }
    box(s * 11, -7, .4, 1, 6.6, 3.7, black, .45)
    box(s * 11.7, -6, .4, 1.2, 3, 2.8, alloy, .57)
  }
  // Front trigger and focus wheel sit opposite the joystick.
  box(0, -7, -10, 8, 9, 5, rubber, 1.7, .18)
  cylinder(0, 5, -10, 4.6, 11, black, 'x')
  for (let i = 0; i < 15; i++) {
    const a = i * tau / 15
    box(0, 5 + 4.6 * Math.cos(a), -10 + 4.6 * Math.sin(a), 10, .64, .85, metal, .3, a)
  }
}

function panAndRoll(mesh) {
  const { cylinder, box, edge, face } = mesh
  separate(mesh, -9, 12, 4)
  cylinder(0, 13, 0, 10.6, 3, black, 'y')
  cylinder(0, 17, 0, 11.6, 7, enamel, 'y')
  cylinder(0, 20, 0, 11.7, 1.3, red, 'y')
  cylinder(0, 22, 0, 11.6, 3, charcoal, 'y')
  cylinder(0, 23.7, 0, 9, 1, steel, 'y')
  cylinder(0, 11.3, 0, 7, 1, steel, 'y')
  cylinder(0, 10.8, 0, 4, 1, black, 'y')
  box(-11.5, 17, 0, 3, 3, 6, black, 1)
  box(-13, 17, 1, .8, 2.1, 2, red, .35)
  face(0, 17, 11.7, 10, 2.7, lettering('RS 4'))
  // Inclined support from the pan axis to the rear roll motor.
  const pitch = -Math.atan2(23, 31)
  box(0, 33.5, 15.5, 13.8, 8.5, 43, metal, 1.8, pitch)
  box(0, 36.2, 13.5, 7.6, 2.6, 33, black, 1.1, pitch)
  for (const s of [-1, 1]) {
    box(s * 6.9, 33.5, 15.5, .6, 2.2, 27, black, .25, pitch)
    box(s * 7.25, 33.5, 15.5, .3, 1.25, 18, red, .14, pitch)
  }
  cylinder(0, 47, 31, 11.2, 12.5, enamel)
  cylinder(0, 47, 27, 11.35, 1.5, red)
  cylinder(0, 47, 37, 10.6, 2, black)
  cylinder(0, 47, 38, 9.4, 1, charcoal)
  edge(0, 47, 38.4, 9.4, .38, steel)
  face(0, 47, 38.6, 15.7, 3.7, lettering('RONIN', 'bold italic 90px Arial'))
  for (const s of [-1, 1]) {
    cylinder(s * 6.5, 47 + s * 5.1, 38.5, .64, .4, steel)
    box(s * 11, 47, 31.5, 2.6, 6, 4, black, .9)
  }
}

function tiltArm(mesh) {
  const { cylinder, face, box } = mesh
  separate(mesh, -32, 25, 0)
  cylinder(0, 47, 24, 9.6, 3, black)
  cylinder(0, 47, 25.6, 7, .75, steel)
  cylinder(0, 47, 26, 4.6, .55, charcoal)
  cylinder(0, 47, 26.4, 2.5, 1, alloy)
  box(-13.5, 47, 20.4, 43, 11, 6.5, metal, 1.8)
  box(-16, 47, 23.7, 29, 6, 1.1, charcoal, .5)
  for (let i = 0; i < 11; i++) box(-11 - i * 1.8, 49, 24.3, .31, i % 5 ? 1.4 : 2.75, .23, silver)
  box(-29, 52.5, 20, 6.8, 2.9, 5, black, 1)
  const pitch = Math.atan2(18, 26)
  box(-32, 56, 7, 8, 12, 36, enamel, 1.75, pitch)
  box(-36.2, 56, 7, .65, 7.8, 31, charcoal, .3, pitch)
  face(-36.6, 55.4, 8, 18, 4, lettering('RONIN', 'bold italic 90px Arial'), 0, -pi / 2, -pitch)
  cylinder(-32, 65, -6, 11.2, 13, metal, 'x')
  cylinder(-29, 65, -6, 11.35, 1.5, red, 'x')
  cylinder(-38.8, 65, -6, 10, 1.4, black, 'x')
  cylinder(-39.6, 65, -6, 8.6, .8, charcoal, 'x')
  face(-40.1, 65, -6, 10, 4.7, lettering('dji', 'bold italic 90px Arial'), 0, -pi / 2)
  box(-33.5, 75.4, -6, 5, 3.2, 6.6, rubber, .8)
  box(-33.5, 77, -6, 3, .5, 3, red, .22)
  for (let i = -1; i <= 1; i++) {
    box(-33, 61 + i * 4, -16.6, 5.8, 2.5, 2, black, .85)
    box(-33, 61 + i * 4, -17.6, 4.4, 1.25, .6, steel, .3)
  }
}

function cameraMount(mesh) {
  const { cylinder, box } = mesh
  separate(mesh, 17, 30, -5)
  cylinder(-24.5, 65, -6, 9.2, 3.4, black, 'x')
  cylinder(-26.3, 65, -6, 7.5, .8, steel, 'x')
  cylinder(-26.7, 65, -6, 5.4, .6, charcoal, 'x')
  cylinder(-27.1, 65, -6, 2.3, 1.4, alloy, 'x')
  box(-21, 55, -6, 5, 37, 12.3, metal, 1.8)
  cylinder(-18.5, 65, -6, 4.5, 1.4, black, 'x')
  cylinder(-17.7, 65, -6, 3.2, .75, alloy, 'x')
  box(-17.2, 65, -6, .45, 1, 5, seam, .2, .5)
  box(-18.4, 48, -6, 1, 10, 4, black, .4)
  box(-17.8, 51, -6, .6, 3.1, 3.6, red, .29)
  box(-21, 56, .3, 3.3, 29, 1, seam, .4)
  for (let i = 0; i < 15; i++)
    box(-21, 42 + i * 2, .9, i % 5 ? 1.7 : 3, .38, .22, silver)
  box(-22, 49, 1, 8, 4.4, 3.6, black, 1)
  box(-3, 37.8, -6, 41, 5, 13.3, enamel, 1.5)
  for (const x of [-14, 14]) cylinder(x, 40.45, -6, 1.4, .5, steel, 'y')
  box(0, 40, -6, 20, 5, 21, black, 1.7)
  cylinder(10.5, 40, -6, 3.4, 3.6, metal, 'x')
  box(13, 40, -2, 2, 3.4, 10, charcoal, .75)
  box(13.9, 40, 1, .7, 1.6, 3.6, red, .31)
  separate(mesh, 34, 49, -8)
  box(0, 43.5, -10, 17.5, 3, 41, metal, .9)
  box(0, 45.5, -6, 15.4, 2, 29, alloy, .8)
  box(0, 46.8, -6, 14.8, 1.8, 25, charcoal, .65)
  for (const side of [-1, 1]) {
    box(side * 5, 47.8, -6, 3.5, 1, 21, rubber, .45)
    for (let i = 0; i < 12; i++)
      box(side * 8.8, 44.2, -24 + i * 2.7, .3, i % 4 ? .85 : 1.6, .38, silver)
  }
  box(0, 47.7, -6, 3.8, .5, 17.7, seam, .24)
  cylinder(0, 49.5, -6, 1.5, 4.4, silver, 'y')
  cylinder(0, 42, -6, 2.8, 1.6, steel, 'y')
  box(0, 46.1, -29, 15.8, 4.4, 3.7, black, .85)
}

export function buildGimbal(mesh) {
  tripod(mesh)
  batteryGrip(mesh)
  controls(mesh)
  panAndRoll(mesh)
  tiltArm(mesh)
  cameraMount(mesh)
}
