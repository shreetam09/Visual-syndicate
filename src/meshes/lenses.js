import { CylinderGeometry, RingGeometry, PlaneGeometry } from 'three'
import {
  pi, tau, black, charcoal, metal, rubber, seam, silver, steel, gold, red,
  texture, lettering,
} from './primitives'

function glass(color) {
  const paint = texture(420, 420, (ctx, w) => {
    const grad = ctx.createRadialGradient(210, 210, 0, 210, 210, 210)
    ;[
      '#020307',
      '#151125',
      '#060610',
      '#0e252a',
      '#233738',
      '#0c131e',
      '#07101c',
      '#282632',
      '#524536',
      '#131718',
      '#030405',
    ].forEach((c, i) => grad.addColorStop(i / 10, c))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, w)
    const glow = (x, y, r, t) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, t)
      g.addColorStop(1, '#0000')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, w)
    }
    glow(105, 92, 192, color)
    glow(326, 300, 132, '#a750c499')
    glow(149, 143, 32, '#cfffee92')
    // Overlapping iris leaves sit below the front element reflections.
    ctx.save()
    ctx.translate(210, 210)
    const leaf = ctx.createLinearGradient(50, 0, 96, 38)
    leaf.addColorStop(0, '#0b101af0')
    leaf.addColorStop(1, '#48587546')
    for (let i = 0; i < 9; i++) {
      ctx.rotate(tau / 9)
      ctx.beginPath()
      ctx.moveTo(53, -20)
      ctx.quadraticCurveTo(71, -6, 98, 59)
      ctx.arc(0, 0, 114, .54, 1.24)
      ctx.quadraticCurveTo(60, 57, 53, 19)
      ctx.closePath()
      ctx.fillStyle = leaf
      ctx.fill()
      ctx.strokeStyle = '#0205117a'
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
    ctx.restore()
    ctx.fillStyle = '#040508'
    ctx.beginPath()
    ctx.arc(210, 210, 56, 0, tau)
    ctx.fill()
    glow(204, 208, 60, '#3d5fa055')
    ctx.translate(210, 210)
    ctx.rotate(-0.63)
    for (const [i, r, t] of [
      [0, 177, 0.34],
      [1, 137, 0.24],
      [2, 124, 0.15],
    ]) {
      ctx.strokeStyle = 'rgba(201,255,250,' + t + ')'
      ctx.lineWidth = 13 - i * 4
      ctx.beginPath()
      ctx.arc(0, 0, r, -2.03, -1.27)
      ctx.stroke()
    }
    ctx.fillStyle = '#fffbd0cc'
    ctx.fillRect(-26, -87, 12, 10)
    ctx.fillRect(-9, -87, 12, 10)
    ctx.fillStyle = '#ffffff95'
    ctx.fillRect(-4, -45, 9, 8)
    ctx.strokeStyle = '#fcd3a089'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, 165, 0.94, 1.96)
    ctx.stroke()
  })
  paint.reflective = true
  return paint
}

function rimLettering(words) {
  return texture(700, 700, (ctx) => {
    ctx.translate(350, 350)
    ctx.fillStyle = '#e7e6df'
    ctx.textAlign = 'center'
    ctx.font = '600 24px Arial'
    for (const line of words) {
      ctx.save()
      ctx.rotate((-0.048 * (line.length - 1)) / 2)
      for (const ch of line) {
        ctx.fillText(ch, 0, -302)
        ctx.rotate(0.048)
      }
      ctx.restore()
      ctx.rotate(pi)
    }
  })
}

export function buildLens(mesh, model, design) {
  const { add, box, cylinder, disk, edge, face } = mesh
  const tam = model === 't1770',
    nik = model === 'n50'
  const length = design?.length ?? (nik ? 86.5 : tam ? 119.3 : 111.5),
    R = design?.radius ?? (nik ? 37.25 : tam ? 37.3 : 37.75)
  const start = -length / 2
  mesh.rearPlane = start
  function body(from, to, r, mat, back = r) {
    cylinder(
      0,
      0,
      start + (from + to) * 0.5,
      r,
      to - from,
      mat,
      'z',
      back,
      96,
    )
  }
  function bevel(z, r, thick, m) {
    edge(0, 0, start + z, r, thick, m)
  }
  function ribbed(from, to, r, num) {
    body(from, to, r - 0.2, black)
    for (let i = 0; i < num; i++) {
      const a = (i * tau) / num
      box(
        Math.cos(a) * r,
        Math.sin(a) * r,
        start + (from + to) / 2,
        0.76,
        1.2,
        to - from - 0.3,
        rubber,
        0,
        0,
        0,
        a,
      )
    }
    bevel(from, r - 0.2, 0.45, charcoal)
    bevel(to, r - 0.2, 0.45, charcoal)
  }
  function barrelText(z, r, w, h, str, angle = -2.14, color) {
    const arc = w / r
    const g = new CylinderGeometry(r, r, h, 44, 1, true, angle - arc / 2, arc)
    // CylinderGeometry runs from back to front along the optical axis.
    g.rotateX(pi / 2)
    add(g, 0, 0, start + z, lettering(str, undefined, color))
  }
  function flange(r) {
    edge(0, 0, start - .35, r - .7, .46, steel)
    edge(0, 0, start - .45, r * .55 + .7, .46, metal)
    for (let i = 0; i < 3; i++) {
      const a = tau * i / 3
      add(new RingGeometry(r - 2, r + .6, 26, 1, a - .57, 1.14),
        0, 0, start - .62, silver, 0, pi)
      disk((r - 1) * Math.cos(a), (r - 1) * Math.sin(a), start - .8, .72, seam, true)
    }
  }
  // Four moving layers share the original turntable's optical axis.
  if (design) {
    const { brand, zoom, series, focal, aperture } = design
    const tele = model === 's70200gm'
    const gm = series === 'GM'
    const canon = brand === 'Canon'
    const nikkor = brand === 'NIKKOR'
    const ivory = [205, 201, 187, 0.55, 3]
    const shell = tele ? ivory : canon ? [38, 37, 36, .45, 7] : charcoal
    const accent = model === 'c2470' ? red
      : brand === 'Tamron' ? [187, 154, 109, 1]
      : model === 'n18140' || model === 'c85' ? gold : steel
    const neck = Math.min(R - 3, nikkor ? 31 : 28)
    const end = length - Math.min(12, length * .16)
    const band = zoom ? length * .46 : Math.max(17, length * .34)
    const grip = zoom ? length * .65 : Math.min(end - 9, band + 17)
    mesh.slide = -31
    body(0, 4, neck, silver)
    flange(neck)
    bevel(3, neck, .45, steel)
    disk(0, 0, start - .2, neck - 1, black, true)
    disk(0, 0, start - .4, neck * .55, glass('#6994c8de'), true)
    for (let i = -5; i <= 5; i++) {
      const a = i * .115
      box((neck - 5) * Math.sin(a), (neck - 5) * Math.cos(a), start - .5,
        1.35, 3.3, .4, gold, 0, 0, -a)
    }
    body(4, 9, neck + 2, metal, neck)
    bevel(7, neck + 1, .8, brand === 'Sony' ? [205, 76, 20, .85] : steel)
    mesh.slide = -11
    const shoulder = Math.min(band - 3, length * .19 + 6)
    body(9, shoulder, R - 2, shell, neck + 2)
    body(shoulder, band, R - 2, shell)
    if (zoom) {
      ribbed(shoulder, band - 1, R - 1.7, tele ? 120 : 105)
    } else if (band - shoulder > 6) {
      ribbed(shoulder, band - 1, R - 1.6, 90)
    }
    body(band, grip, R - 1, shell, R - 1.8)
    bevel(band, R - 1.6, .5, seam)
    const mid = (band + grip) / 2
    const name = brand === 'NIKKOR' ? brand : brand.toUpperCase()
    if (tele) {
      // Tripod collar and foot on the long white zoom.
      body(16, 36, R + 1, ivory, R - 4)
      bevel(34, R + .6, .8, steel)
      box(0, -R - 4, start + 27, 17, 21, 19, ivory, 2)
      box(0, -R - 16, start + 35, 27, 6, 46, ivory, 2)
      box(0, -R - 19, start + 35, 24, 1, 39, black)
      cylinder(-R - 3, 0, start + 28, 6, 8, metal, 'x')
      body(band + 3, band + 16, R - .2, black)
    }
    const shellRadius = z => R - 1.8 + .8 * (z - band) / (grip - band)
    const brandZ = tele ? band + 9 : mid - (zoom ? 3 : 0)
    barrelText(brandZ, tele ? R : shellRadius(brandZ) + .3,
      Math.min(33, R * .84), Math.min(5.4, (grip - band) * .64), name, -pi)
    if (zoom) {
      const scale = tele ? '70   100   135   200' : model === 'n18140'
        ? '18   35   70   140' : '24   35   50   70'
      barrelText(grip - 3.7, shellRadius(grip - 3.7) + .22, R * 1.52, 3.6, scale, -pi, tele ? '#292828' : undefined)
    }
    if (length > 65) {
      cylinder(-R + .5, 0, start + mid, 4.7, 3, metal, 'x')
      cylinder(-R - 1, 0, start + mid, 3.7, 1.4, black, 'x')
      if (gm) {
        // Wrap the badge around the tapered barrel, clear of the hold button
        // and the black collar on the long zoom. Its local right points forward.
        const badgeZ = tele ? band + 23 : mid
        const badge = new PlaneGeometry(11, 11, 2, 10)
        const pos = badge.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const z = badgeZ + pos.getX(i)
          const r = shellRadius(z) + .18
          const a = pi - .41 - pos.getY(i) / r
          pos.setXYZ(i, r * Math.cos(a), r * Math.sin(a), z)
        }
        badge.computeVertexNormals()
        add(badge, 0, 0, start, texture(128, 128, ctx => {
          ctx.beginPath()
          ctx.roundRect(3, 3, 122, 122, 16)
          ctx.fillStyle = '#e94c19'
          ctx.fill()
          ctx.lineWidth = 5
          ctx.strokeStyle = '#932b12'
          ctx.stroke()
          ctx.font = '900 112px Arial'
          ctx.textAlign = 'center'
          ctx.fillStyle = '#fff'
          ctx.fillText('G', 64, 64 + ctx.measureText('G').actualBoundingBoxAscent / 2)
        }))
      }
      for (let i = 0; i < (tele ? 3 : 1); i++) {
        const a = (9 + 6 * i) / R
        const x = -Math.cos(a), y = -Math.sin(a)
        const r = shellRadius(mid) + .7
        box(x * r, y * r, start + mid, 2, 4.5, 10, black, .6, 0, 0, a)
        box(x * (r + 1), y * (r + 1), start + mid - 2, 2, 3, 4, steel, .4, 0, 0, a)
      }
    }
    mesh.slide = 12
    const focusEnd = end - (tele ? 18 : 2)
    ribbed(grip, focusEnd, R - .6, tele ? 140 : 115)
    body(focusEnd, end, R, shell)
    bevel(end - 1, R, .85, accent)
    if (tele) {
      cylinder(-R, 0, start + end - 10, 5, 4, black, 'x')
      bevel(end - 15, R, .6, black)
    }
    mesh.slide = 34
    body(end, length - 1, R - .15, black)
    bevel(length - 2, R - .3, .65, model === 'c2470' ? red : metal)
    body(length - 1, length, R - .6, seam)
    const radius = design.glass
    for (let i = 0; i < 3; i++) bevel(length + .1, radius + .6 + i * 1.1, .4, i ? charcoal : steel)
    const words = [name + (series ? '   ' + series : ''), focal + 'mm   F' + aperture]
    face(0, 0, start + length + .55, 2 * R, 2 * R, rimLettering(words))
    disk(0, 0, start + length + .7, radius,
      glass(canon ? '#9082e8cc' : nikkor ? '#5fa5dbcc' : gm ? '#75b497dc' : '#888bd1cf'))
    return
  }
  mesh.slide = -34
  body(0, 5, nik ? 30.8 : 26.3, silver)
  flange(nik ? 30.8 : 26.3)
  disk(0, 0, start - 0.25, 23, black, true)
  disk(0, 0, start - 0.35, 15, glass('#5974a3ca'), true)
  for (let i = -6; i < 6; i++) {
    const a = i * 0.11
    box(
      20 * Math.sin(a),
      20 * Math.cos(a),
      start - 0.32,
      1.3,
      3,
      0.32,
      gold,
      0,
      0,
      0,
      -a,
    )
  }
  body(5, 9, nik ? 35 : 30, metal)
  bevel(7, nik ? 35 : 30, 0.58, nik ? black : silver)
  mesh.slide = -13
  if (nik) {
    body(9, 18, 36, charcoal, 35)
    ribbed(18, 28, 36, 131)
    body(28, 45, 36.8, charcoal)
    barrelText(36.6, 37.02, 35, 5, 'NIKKOR   50/1.4')
    mesh.slide = 12
    ribbed(45, 72, 36.9, 168)
    body(72, 76, R, metal)
  } else if (tam) {
    body(9, 22, 35.5, charcoal, 30)
    bevel(12, 31.6, 0.9, [177, 154, 123, 1])
    ribbed(22, 36, 35.8, 140)
    body(36, 64, 36.7, charcoal)
    barrelText(45, 37, 33, 5.1, 'TAMRON')
    barrelText(57, 37, 68, 4.2, '17   24   35   50   70')
    bevel(62, 36.5, 0.6, seam)
    mesh.slide = 12
    ribbed(64, 104, 37, 156)
    body(104, 108, R, black)
  } else {
    body(9, 17, 34, charcoal, 30)
    body(17, 31, 35.5, black)
    barrelText(26, 35.75, 73, 4, 'A    16   11   8   5.6   4   2   1.4')
    ribbed(17, 21, 35.6, 124)
    body(31, 59, R, charcoal)
    barrelText(45, 38, 30, 5.8, 'SIGMA')
    barrelText(53, 38, 36, 3.1, '35mm F1.4 DG DN')
    cylinder(-38, 0, start + 50, 4.4, 2.3, black, 'x')
    box(-37, 0, start + 37, 3, 11, 6, metal, 1)
    box(-39, 1, start + 37, 2, 5, 5, black, 0.5)
    mesh.slide = 12
    bevel(59, R - 0.3, 0.6, steel)
    ribbed(60, 96, 37.25, 174)
    body(96, 100, R, metal)
  }
  mesh.slide = 35
  const end = nik ? 76 : tam ? 108 : 100
  body(end, length - 0.4, R - 0.35, black)
  bevel(end + 1, R - 0.4, 0.55, steel)
  bevel(length - 0.64, R - 0.78, 0.8, metal)
  body(length - 1, length, R - 1, seam)
  const radius = nik ? 23 : tam ? 24.7 : 26
  for (let i = 0; i < 4; i++)
    bevel(
      length + 0.1,
      radius + 0.9 + i * 1.15,
      0.46,
      i === 0 ? steel : charcoal,
    )
  const writing = nik
    ? ['NIKKOR  Z  50mm  1:1.4', 'NIKON    Ø62']
    : tam
      ? ['TAMRON   17–70mm   F/2.8', 'Di III-A   VC   RXD   Ø67']
      : ['SIGMA   35mm   1:1.4   DG DN', 'ART    Ø67']
  face(0, 0, start + length + 0.56, 2 * R, 2 * R, rimLettering(writing))
  disk(
    0,
    0,
    start + length + 0.72,
    radius,
    glass(tam ? '#649abdca' : nik ? '#65a4c9c2' : '#759b80d6'),
  )
}
