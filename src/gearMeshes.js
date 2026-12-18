import {
  BoxGeometry,
  Shape,
  ExtrudeGeometry,
  CylinderGeometry,
  CircleGeometry,
  RingGeometry,
  PlaneGeometry,
  TorusGeometry,
  Matrix4,
  Euler,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const pi = Math.PI,
  tau = pi * 2
const black = [15, 15, 16, 0.2],
  charcoal = [32, 33, 36, 0.46, 4],
  metal = [46, 47, 49, 0.8, 5],
  rubber = [34, 34, 32, 0.2, 19],
  seam = [6, 6, 6, 0.14],
  silver = [172, 172, 170, 1.75],
  steel = [79, 82, 85, 1.2],
  gold = [204, 154, 66, 1],
  red = [218, 36, 29, 0.36],
  white = [236, 234, 226, 0.25]
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  return [0, 0, 0, 0, 0, ctx.getImageData(0, 0, w, h)]
}
function lettering(str, style = 'bold 90px Arial', color = '#eeeae1') {
  return texture(512, 120, (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = style
    ctx.scale(w / (ctx.measureText(str).width + 8), 1.13)
    ctx.fillText(str, (ctx.measureText(str).width + 8) * 0.5, 55)
  })
}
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
export function construct(id, body, design, micOnly = false) {
  const objects = []
  let slide = 0, pose
  function add(g, x, y, z, m, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz)
      g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz)))
    g.translate(x, y, z)
    objects.push({ geometry: g, paint: m, slide, pose })
  }
  function box(x, y, z, w, h, d, m, r = 0, rx = 0, ry = 0, rz = 0) {
    add(
      r
        ? new RoundedBoxGeometry(w, h, d, r >= 2 ? 3 : 1, r)
        : new BoxGeometry(w, h, d),
      x,
      y,
      z,
      m,
      rx,
      ry,
      rz,
    )
  }
  function cylinder(x, y, z, r, d, m, axis = 'z', r2 = r, segments = 72) {
    add(
      new CylinderGeometry(r, r2, d, segments),
      x,
      y,
      z,
      m,
      axis === 'z' ? pi / 2 : 0,
      0,
      axis === 'x' ? pi / 2 : 0,
    )
  }
  function disk(x, y, z, r, m, back = false) {
    add(new CircleGeometry(r, 72), x, y, z, m, 0, back ? pi : 0)
  }
  function ring(x, y, z, inner, outer, m) {
    add(new RingGeometry(inner, outer, 96), x, y, z, m)
  }
  function edge(x, y, z, r, t, m) {
    add(new TorusGeometry(r, t, 7, 80), x, y, z, m)
  }
  function face(x, y, z, w, h, paint, rx = 0, ry = 0, rz = 0) {
    add(new PlaneGeometry(w, h), x, y, z, paint, rx, ry, rz)
  }
  function dial(x, y, z, r, h, count = 36) {
    cylinder(x, y, z, r, h, black, 'y')
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      box(
        x + Math.sin(a) * r,
        y,
        z + Math.cos(a) * r,
        0.8,
        h * 0.94,
        0.64,
        metal,
        0,
        0,
        a,
      )
    }
    cylinder(x, y + h / 2, z, r - 0.4, 0.55, metal, 'y')
    cylinder(x, y + h / 2 + 0.3, z, r - 1.4, 0.32, charcoal, 'y')
  }
  function screw(x, y, z, r) {
    cylinder(x, y, z, r, 0.4, steel, 'z', r, 16)
    box(x, y, z + 0.26, r * 1.58, r * 0.29, 0.22, seam, 0, 0, 0, 0.3)
    box(x, y, z + 0.26, r * 0.29, r * 1.58, 0.22, seam, 0, 0, 0, 0.3)
  }
  function lensMount(x, y, z, r) {
    cylinder(x, y, z, r + 1.35, 4.5, charcoal)
    cylinder(x, y, z + 2.55, r + 0.7, 0.95, steel)
    edge(x, y, z + 3.1, r, 0.64, silver)
    ring(x, y, z + 3.19, r - 4.3, r, silver)
    disk(x, y, z + 3.2, r - 4.25, seam)
    edge(x, y, z + 3.38, r - 4.34, 0.38, black)
    edge(x, y, z + 3.22, r - 5.7, 0.28, metal)
    ring(x, y, z + 3.25, r - 1, r - .84, steel)
    for (let i = 0; i < 3; i++) {
      const angle = tau * i / 3 + .12
      add(new RingGeometry(r - 6, r - 4.4, 24, 1, angle, 1.22), x, y, z + 3.45, steel)
      add(new RingGeometry(r - 6, r - 5.6, 24, 1, angle, 1.22), x, y, z + 3.5, silver)
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3 + 0.23
      screw(
        x + (r - 2.1) * Math.cos(a),
        y + (r - 2.1) * Math.sin(a),
        z + 3.28,
        1.06,
      )
    }
    const large = body && !['sony-fx30', 'sony-zve10-ii', 'canon-r6-v'].includes(id)
    const sensor = large ? 35 : 23.5
    box(x, y, z + 3.4, sensor + 5, sensor * 2 / 3 + 5, 0.38, black, 0.6)
    box(x, y, z + 3.62, sensor + 1, sensor * 2 / 3 + 1, 0.24, steel, 0.22)
    face(
      x,
      y,
      z + 3.8,
      sensor,
      sensor * 2 / 3,
      texture(360, 240, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h)
        ;[
          '#e15eb6',
          '#635aa7',
          '#11798a',
          '#133345',
          '#12434e',
          '#bf6cbc',
        ].forEach((c, i) => g.addColorStop(i / 5, c))
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#d0e7fe15'
        for (let i = 0; i < w; i += 4) ctx.fillRect(i, 0, 1, h)
        for (let i = 0; i < h; i += 4) ctx.fillRect(0, i, w, 1)
        const sheen = ctx.createLinearGradient(0, 0, w, h)
        for (const [stop, color] of [[0, '#0000'], [.38, '#bdfbff44'],
          [.39, '#0000'], [.46, '#e6faff22'], [.49, '#0000'], [1, '#95baff44']])
          sheen.addColorStop(stop, color)
        ctx.fillStyle = sheen
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#121522'
        ctx.lineWidth = 9
        ctx.strokeRect(0, 0, w, h)
      }),
    )
    for (let i = -5; i < 6; i++) {
      const a = i * 0.103
      const R = r - 7.8
      cylinder(
        x + Math.sin(a) * R,
        y - Math.cos(a) * R,
        z + 3.6,
        0.51,
        0.5,
        gold,
        'z',
        0.45,
        10,
      )
    }
    cylinder(x - r * 0.69, y + r * 0.83, z + 2, 0.93, 1.4, white)
  }
  function rear(nikon) {
    const w = nikon ? 127 : 115
    slide = -13
    box(10, -5, -16.5, 79, 54, 5, black, 2)
    box(10, -5, -19, 75, 50, 1.2, charcoal, 1)
    face(
      10,
      -5,
      -19.7,
      70,
      44,
      texture(490, 308, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, '#313941')
        g.addColorStop(1, '#090b0c')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#e4dacd66'
        ctx.lineWidth = 1.2
        for (let i = 1; i < 3; i++) {
          ctx.strokeRect((i * w) / 3, 0, 0.2, h)
          ctx.strokeRect(0, (i * h) / 3, w, 0.2)
        }
        ctx.fillStyle = 'white'
        ctx.font = 'bold 19px Arial'
        ctx.fillText('M    4K    AF-C', 16, 29)
        ctx.fillText('1/125       F2.8       ISO 400', 17, 290)
        ctx.fillText('STBY', 396, 29)
        ctx.strokeStyle = '#feb500'
        ctx.lineWidth = 3
        ctx.strokeRect(210, 126, 70, 56)
      }),
      0,
      pi,
    )
    slide = 0
    const x = -w / 2 + 14
    cylinder(x, -6, -16, 10, 3, black)
    edge(x, -6, -17.4, 8.9, 0.7, steel)
    cylinder(x, -6, -17, 4.8, 3, metal)
    face(x, -6, -18.7, 6, 3, lettering('OK'), 0, pi)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        cylinder(x + 7 * i, 12 * j - 5 * j * j + 7 * j, -16, 3.7, 2.6, metal)
      }
    face(x - 7, 14, -17.4, 6, 2.8, lettering('MENU'), 0, pi)
    face(x + 7, 14, -17.4, 5.8, 2.7, lettering('DISP'), 0, pi)
    box(w / 2 - 6, -3, -16, 4, 42, 3.5, black, 1)
    if (nikon) {
      box(7, 32, -20, 33, 23, 13, rubber, 3)
      box(7, 32, -27, 25, 15, 2, black, 1.2)
      box(7, 32, -28, 17, 10, 1, [22, 36, 47, 1.8], 0.4)
    }
  }
  function camera(nikon) {
    const second = id === 'sony-zve10-ii'
    const w = body?.width ?? (nikon ? 127 : 115.2)
    const gx = nikon ? -47 : -43
    const base = nikon ? -6 : 0
    const h = body?.height ?? (nikon ? 73 : 58)
    const center = nikon ? 8 : 9
    box(0, base, -0.2, w, h, 30, charcoal, 4)
    box(0, base - h / 2 + 3, 0, w - 0.45, 6, 29, black, 1.6)
    box(0, base + h / 2 - 6, 0, w + 0.28, 12, 30.5, metal, 2.8)
    box(0, base + h / 2 - 11, 0.1, w - 0.3, 0.65, 30.5, seam)
    box(
      gx,
      base,
      nikon ? 12 : 6,
      nikon ? 33 : 29,
      h,
      body?.grip ?? (nikon ? 52 : 40),
      rubber,
      nikon ? 9 : 7.5,
    )
    box(
      gx,
      base + h / 2 - 7,
      nikon ? 12 : 6,
      nikon ? 33 : 29,
      15,
      nikon ? 51 : 40,
      charcoal,
      6,
    )
    box(
      gx,
      base - h / 2 + 3,
      nikon ? 12 : 6,
      nikon ? 30 : 25,
      5.5,
      nikon ? 45 : 35,
      black,
      2.4,
    )
    const top = base + h / 2
    cylinder(gx + 3, top, nikon ? 23 : 15, 8.4, 3, black, 'y')
    cylinder(gx + 3, top + 1.6, nikon ? 23 : 15, 6.8, 1.5, steel, 'y')
    cylinder(gx + 3, top + 2.7, nikon ? 23 : 15, 5.8, 1.05, metal, 'y')
    cylinder(gx + 15, top + 1, 5, 4.1, 2, black, 'y')
    cylinder(gx + 15, top + 2, 5, 3.1, 0.5, red, 'y')
    dial(gx, top, -6, 9, 5)
    for (let i of [-1, 1]) {
      const sx = i * (w / 2 - 0.4)
      box(sx, top - 9, -4, 5.2, 6.5, 11, steel, 1)
      box(sx, top - 9, -4, 5.5, 3, 5, seam, 0.6)
    }
    if (nikon) {
      box(7, 30, 1, 43, 19, 39, charcoal, 5)
      box(7, 39, 1, 36, 14, 37, metal, 4)
      box(7, 45, 1, 31, 7, 34, charcoal, 2.8)
      box(7, 36, 19.6, 34, 13, 3, black, 1.4)
      face(7, 36, 21.3, 25.5, 8.6, lettering('Nikon', 'italic 1000 96px Arial'))
      box(49, -6, 14, 25, 48, 4, rubber, 1.7)
      face(49, 20.6, 15.6, 17, 6, lettering('Z50II', 'italic bold 92px Arial'))
      box(gx + 3, 14, 37.2, 21, 2.8, 2.3, red, 1, 0, 0, 0.14)
      dial(44, 32, -1.5, 11.2, 6, 49)
      for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const a = (i * pi) / 4
        face(
          44 + 7 * Math.sin(a),
          35.6,
          -1.5 + 7 * Math.cos(a),
          3,
          3,
          lettering('MASPU123'[i]),
          -pi / 2,
          0,
          a,
        )
      }
      for (const yy of [-12, 2]) box(-28, yy, 17, 4, 8, 6, metal, 1.6)
      cylinder(44, -20, 17, 4, 4, black)
      cylinder(-22, 18, 16, 2.65, 2.5, [45, 40, 25, 1])
    } else {
      face(40, 23.4, 15.6, 23.5, 6.4, lettering('SONY', '900 94px Georgia'))
      face(43, 9, 15.2, 9, 9, lettering('α', 'bold 105px Arial'))
      face(43, -20, 15.25, 18, 3.5, lettering(body?.label ?? 'ZV-E10'))
      cylinder(39, -7, 15.6, 3.1, 2.7, black)
      cylinder(-18, 22, 16, 2, 1.8, [100, 55, 27, 1])
      if (second) {
        box(39, 30, 10, 20, 3, 8, metal, 1)
        cylinder(-25, 32, -6, 4, 2, red, 'y')
      }
      box(3, top, 0.5, 29, 1.2, 15, black, 0.5)
      for (let i = -8; i <= 8; i++)
        box(3 + 1.5 * i, top + .75, 0.5, 0.65, 0.4, 13, steel)
      for (const xx of [-15, -6]) cylinder(xx, top, -8, 3.5, 2.2, black, 'y')
    }
    const sx = nikon ? 7 : 36,
      ty = nikon ? 48 : top
    box(sx, ty, -2, 21, 2.1, 21, black, 0.8)
    for (let i of [-1, 1])
      box(sx + 9 * i, ty + 1.15, -2, 3, 1.4, 19, steel, 0.3)
    for (let i = -3; i < 4; i++)
      box(sx + i * 1.45, ty + 1.08, 5, 0.7, 0.38, 2.6, gold)
    slide = 17
    lensMount(center, nikon ? -5 : -1, 17, nikon ? 32.5 : 26.1)
    slide = 0
    for (let i = 0; i < 3; i++) box(w / 2, 6 - i * 11, 0, 1, 9, 19, black, 0.4)
    rear(nikon)
  }
  function mount(x, y, z, radius, accent) {
    slide = 12
    cylinder(x, y, z - 2, radius + 2, 5, black)
    edge(x, y, z, radius + 1.7, 0.85, accent)
    slide = 30
    lensMount(x, y, z + 2, radius)
    slide = 0
  }

  function shoe(x, y, z) {
    box(x, y, z, 22, 2, 20, black, 0.8)
    for (const side of [-1, 1]) box(x + side * 9, y + 1, z, 3, 2, 18, steel, 0.5)
    for (let i = -4; i <= 4; i++) box(x + i * 1.4, y + 1, z + 6, 0.7, 0.5, 2, gold)
  }

  function mirrorless({ style, width: w, height: h, grip, label }) {
    const canon = style === 'eos', nikon = style === 'nikon'
    const brand = canon ? 'Canon' : nikon ? 'Nikon' : 'SONY'
    const orange = [201, 82, 25, 0.68]
    const top = h / 2 - 7, gx = 18 - w / 2, shoulder = w / 2 - 16
    box(0, -7, 0, w, h, 30, charcoal, canon ? 10 : 5)
    box(0, -h / 2 - 4, 0, w - 4, 6, 29, black, 2)
    box(0, top - 7, 0, w - 1, 15, 31, metal, canon ? 7 : 3)
    box(gx, -7, grip / 2 - 14, 36, h, grip, rubber, 10)
    box(gx, top - 8, grip / 2 - 13, 35, 17, grip, charcoal, 7, -0.12)
    cylinder(gx, top, grip - 27, 8, 3, black, 'y')
    cylinder(gx, top + 2, grip - 27, 6, 2, steel, 'y')
    dial(gx, top + 1, -5, 10, 6)
    cylinder(gx + 14, top + 1, 6, 3, 2, red, 'y')
    box(shoulder, -12, 15, 27, h - 27, 4, rubber, 2)
    box(7, top + 1, 0, 45, 21, 41, charcoal, canon ? 9 : 4)
    box(7, top + 10, -1, 35, 14, 34, charcoal, canon ? 6 : 3)
    shoe(7, top + 17, -2)
    face(7, top + 3, 20.7, 27, 8, lettering(brand, canon ? 'bold 100px Georgia' : nikon ? 'italic bold 96px Arial' : 'bold 86px Georgia'))
    face(shoulder, top - 7, 15.8, 22, 6, lettering(label))
    for (const side of [-1, 1]) {
      box(side * w / 2, top - 10, -5, 5, 8, 9, steel, 1)
      box(side * w / 2, top - 10, -5, 6, 4, 4, black)
    }
    if (nikon) {
      box(gx, top - 17, grip - 14, 20, 3, 3, red, 1, 0, 0, .16)
      box(-26, top + 1, -2, 16, 2, 12, seam, 1)
      for (const y of [-14, 1]) box(-29, y, 16, 5, 9, 6, metal, 1)
    } else if (canon) {
      cylinder(46, -22, 18, 5, 4, black)
      face(shoulder, 9, 17.2, 18, 5, lettering('EOS'))
      if (id === 'canon-r6-v') dial(-26, top + 3, -6, 6, 4)
    } else {
      face(shoulder, 9, 17.2, 11, 10, lettering('α'))
      dial(-26, top + 2, -5, 7, id === 'sony-a7-iv' ? 8 : 5)
      if (id === 'sony-a7-iv') box(48, -6, -19, 5, 44, 6, metal, 1)
    }
    dial(shoulder, top + 2, -2, 11, nikon ? 8 : 6)
    for (let i = 0; i < 3; i++) box(w / 2, 7 - 12 * i, 0, 1, 10, 19, black, 0.4)
    mount(7, -7, 18, canon || nikon ? 32 : 29, style === 'alpha' ? orange : steel)
    rear(true)
  }

  function cinema({ width: w, height: h, label }) {
    const zr = id === 'nikon-zr'
    const casing = zr ? charcoal : [58, 61, 65, .52, 6]
    const top = h / 2, x = w / 2 - 14
    box(0, 0, 5, w, h, 40, casing, 5)
    box(-x, 0, 20, 30, h - 1, zr ? 60 : 68, rubber, 8)
    box(-x, top - 7, 23, 31, 14, zr ? 53 : 63, casing, 5)
    dial(-x, top, -2, 10, 6)
    cylinder(-x, top, 34, 8, 3, black, 'y')
    cylinder(-x, top + 2, 34, 6, 2, red, 'y')
    shoe(4, top, 2)
    for (let i = 0; i < 3; i++) {
      cylinder(x - i * 12, top, 10, 4, 1, steel, 'y')
      cylinder(x - i * 12, top + .5, 10, 2.8, 1, seam, 'y')
    }
    for (let i = 0; i < 11; i++) box(w / 2, 5 - 2.7 * i, 5, 1, 1.4, 28, seam)
    face(x - 2, top - 10, 25.2, 23, 7, lettering(zr ? 'Nikon' : 'SONY'))
    face(x - 2, 8, 25.2, 18, 8, lettering(label, 'bold 99px Arial', zr ? '#ffffff' : '#ffbb48'))
    cylinder(x, -14, 26, 6, 3, black)
    cylinder(x, -14, 28, 4, 2, zr ? red : metal)
    if (zr) box(-x, 19, 50, 18, 2, 2, red, .5)
    else for (const y of [-16, 1, 18]) screw(-31, y, 25.2, 2.7)
    mount(6, -1, 28, zr ? 33 : 29, zr ? steel : [226, 97, 36, .7])
    rear(false)
  }

  function fx6() {
    const casing = [52, 55, 60, .6, 5]
    box(0, -21, -6, 104, 93, 129, casing, 7)
    box(0, -61, -4, 100, 14, 128, black, 3)
    box(0, -20, 56, 98, 84, 15, charcoal, 4)
    face(0, 15, 64, 26, 6, lettering('SONY'))
    face(37, 7, 64, 17, 7, lettering('FX6'))
    mount(0, -22, 68, 32, [222, 97, 31, .7])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) box(side * 52, 9, -52 + 4 * i, 2, 22, 2, seam)
      cylinder(side * 53, -24, 19, 17, 7, steel, 'x')
      cylinder(side * 56, -24, 19, 14, 6, black, 'x')
      for (let i = 0; i < 6; i++) cylinder(side * 53, -46, -48 + 11 * i, 3, 3, metal, 'x')
    }
    box(-70, -24, 29, 31, 69, 49, rubber, 10, -.22)
    cylinder(-70, 10, 28, 7, 4, red, 'y')
    slide = -27
    box(0, -22, -77, 67, 70, 25, black, 4)
    box(0, -22, -90, 56, 58, 4, charcoal, 2)
    face(0, -20, -92.5, 35, 9, lettering('SONY'), 0, pi)
    slide = 0
    for (const z of [-40, 29]) box(0, 37, z, 25, 30, 19, charcoal, 3)
    box(0, 55, 0, 26, 17, 116, rubber, 5)
    for (let i = 0; i < 9; i++) box(0, 55, -26 + i * 5, 27, 18, 2, black, .7)
    box(0, 53, 54, 51, 32, 28, casing, 4)
    face(0, 52, 68.5, 26, 7, lettering('SONY'))
    cylinder(-28, 54, 54, 9, 45, charcoal)
    cylinder(-28, 54, 78, 10, 7, black)
    box(29, 51, -8, 40, 7, 8, steel, 2)
    box(54, 53, -8, 65, 40, 8, black, 3)
    box(54, 53, -12, 59, 33, 1, [28, 43, 49, 1.4])
    face(54, 53, -12.7, 21, 6, lettering('STBY'), 0, pi)
  }

  function optic(model) {
    const tam = model === 't1770',
      nik = model === 'n50'
    const length = design?.length ?? (nik ? 86.5 : tam ? 119.3 : 111.5),
      R = design?.radius ?? (nik ? 37.25 : tam ? 37.3 : 37.75)
    const start = -length / 2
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
      slide = -31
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
      slide = -11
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
      slide = 12
      const focusEnd = end - (tele ? 18 : 2)
      ribbed(grip, focusEnd, R - .6, tele ? 140 : 115)
      body(focusEnd, end, R, shell)
      bevel(end - 1, R, .85, accent)
      if (tele) {
        cylinder(-R, 0, start + end - 10, 5, 4, black, 'x')
        bevel(end - 15, R, .6, black)
      }
      slide = 34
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
    slide = -34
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
    slide = -13
    if (nik) {
      body(9, 18, 36, charcoal, 35)
      ribbed(18, 28, 36, 131)
      body(28, 45, 36.8, charcoal)
      barrelText(36.6, 37.02, 35, 5, 'NIKKOR   50/1.4')
      slide = 12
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
      slide = 12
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
      slide = 12
      bevel(59, R - 0.3, 0.6, steel)
      ribbed(60, 96, 37.25, 174)
      body(96, 100, R, metal)
    }
    slide = 35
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
  function microphone(docked = false) {
    // Transmitter, magnetic clip and removable faceplate.
    slide = docked ? 0 : -29
    cylinder(0, 0, -22, 30, 6, metal)
    edge(0, 0, -25, 27, .7, black)
    box(0, 0, -28, 32, 70, 7, charcoal, 3)
    cylinder(0, 19, -34, 5, 33, metal, 'x')
    box(0, -1, -39, 31, 69, 6, rubber, 3, -.09)
    for (let i = 0; i < 4; i++)
      box(0, 12 + 4 * i, -43.6 - .36 * i, 21, 1.5, 1, black, .45)
    face(0, -11, -41.4, 15, 5, lettering('DJI'), -.09, pi)

    slide = 0
    box(0, 0, -3, 86, 84, 34, charcoal, 11)
    box(0, 0, 9, 85, 83, 12, black, 6)
    box(0, 41, -2, 41, 4, 14, metal, 2)
    box(0, 43, -2, 37, 1, 11, seam, .5)
    for (let i = -7; i <= 7; i++)
      box(i * 2.35, 43.55, -2, .95, .65, 10, steel, .3)
    for (const side of [-1, 1]) {
      box(side * 42, 10, -3, 4, 16, 12, seam, 2)
      box(side * 44, 10, -3, 3, 13, 10, metal, 1.5)
      for (let i = -1; i <= 1; i++)
        box(side * 11 + i * 5, -42, -3, 3, .6, 5, gold, .3)
    }
    face(-45.6, 10, -3, 7, 8, texture(100, 100, ctx => {
      ctx.strokeStyle = '#eee'
      ctx.lineWidth = 9
      ctx.beginPath()
      ctx.arc(50, 54, 34, -.32 * pi, 1.32 * pi)
      ctx.moveTo(50, 9)
      ctx.lineTo(50, 50)
      ctx.stroke()
    }), 0, -pi / 2)
    cylinder(-43, -7, -3, 2.3, 1.4, black, 'x')
    cylinder(-43.8, -7, -3, 1.6, .4, [66, 245, 151, .9], 'x')

    slide = docked ? 0 : 24
    box(0, 0, 15, 84, 82, 11, metal, 5.5)
    box(0, 0, 17, 82, 80, 9, [26, 27, 29, .38, 9], 4.5)
    face(0, 0, 21.7, 41, 20, lettering('dji', 'italic 900 103px Arial', '#c2c3c2'))
  }
  // DJI's DMMC02 camera kit, in millimetres. The tray surface is y=0.
  // Progress runs from -1 (shut) through 0 (docked) to 1 (lifted out).
  function chargingKit() {
    const shell = [58, 60, 63, .5, 5]
    const liner = [41, 43, 46, .28, 6]
    const mark = [208, 215, 215, .28]
    const led = [92, 246, 174, .4]
    const badge = lettering('dji', 'italic 900 103px Arial', '#b8babd')
    const bay = 34.4
    const hinge = -20.6
    // Let the case drop slightly as the leading edge of the lid swings upward.
    const baseY = p => p < 0 ? 4 - 7 * p + 10 * Math.sin(pi * p) : 4 - 30 * p
    const root = new Matrix4()
    pose = p => root.makeTranslation(0, baseY(p), 0)

    // Draw the horizontal profiles in XY before tipping them into the XZ plane.
    function rounded(w, d, r, x = 0) {
      const l = x - w / 2, h = x + w / 2, t = d / 2
      const path = new Shape()
      path.moveTo(l + r, -t)
      path.lineTo(h - r, -t)
      path.absarc(h - r, -t + r, r, -pi / 2, 0)
      path.lineTo(h, t - r)
      path.absarc(h - r, t - r, r, 0, pi / 2)
      path.lineTo(l + r, t)
      path.absarc(l + r, t - r, r, pi / 2, pi)
      path.lineTo(l, -t + r)
      path.absarc(l + r, -t + r, r, pi, pi * 1.5)
      return path
    }
    function mould(profile, from, to, paint, holes = [], bevel = .32) {
      profile.holes.push(...holes)
      const shape = new ExtrudeGeometry(profile, {
        depth: to - from - bevel * 2, bevelSize: bevel, bevelThickness: bevel,
        bevelSegments: 3, curveSegments: 5,
      })
      add(shape, 0, from + bevel, 0, paint, -pi / 2)
    }
    const perimeter = () => rounded(105.5, 41.7, 9.4)
    const opening = () => rounded(102, 38.2, 8.1)
    const recesses = () => [
      rounded(31.6, 26, 5, -bay), rounded(32, 27, 4), rounded(31.6, 26, 5, bay),
    ]
    // Deep sockets, a separate tray lip and contacts that remain visible when empty.
    mould(rounded(98, 34.2, 6), -37, -29, shell, [], 4)
    mould(perimeter(), -32, -.1, shell, [opening()])
    mould(opening(), -32, -1, black, recesses())
    mould(rounded(101, 37, 7.5), -2, .1, liner, recesses())
    for (const side of [-1, 1]) {
      box(side * bay, -23, 0, 30, 20, 25, black, 2)
      for (let i = -1; i <= 1; i++)
        cylinder(side * bay + i * 2.5, -12.65, 2, .64, .8, gold, 'y', .64, 16)
      face(side * bay, .22, 15.5, 5, 1.75, lettering(side < 0 ? 'TX 1' : 'TX 2'), -pi / 2)
    }
    face(0, .22, 15.5, 3.4, 1.75, lettering('RX'), -pi / 2)
    box(0, -2, 20.85, 22, 4.4, 1.45, metal, .7)
    box(0, -1, 21.65, 17, 1.2, .4, seam, .2)
    face(0, -14, 21.24, 14, 6.4, badge)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 4.2
      disk(x, -25, 21.22, 1.02, seam)
      disk(x, -25, 21.28, .68, i === 3 ? steel : mark)
    }
    box(0, -23, -21.2, 11, 4.7, .7, steel, .34)
    box(0, -23, -21.6, 9.6, 3.5, .5, seam, .24)
    box(0, -23, -21.9, 6, .8, .18, metal)
    cylinder(0, 0, hinge, 1.5, 77, metal, 'x')
    for (const side of [-1, 1]) cylinder(side * 34, 0, hinge, 1.8, 10, steel, 'x')

    // Rotate the entire hollow lid about its rear hinge.
    const lid = new Matrix4()
    pose = p => {
      const a = -2.02 * (1 + Math.min(0, p)) - .26 * Math.max(0, p)
      return lid.makeRotationX(a).setPosition(0, baseY(p) + hinge * Math.sin(a),
        hinge * (1 - Math.cos(a)))
    }
    mould(perimeter(), .25, 20.35, shell, [opening()])
    mould(rounded(102.4, 38.6, 7.85), 18.4, 22.2, shell, [], 1.88)
    mould(opening(), .35, 18.5, liner, [rounded(99, 35, 7)])
    box(0, 18.4, 0, 98, .9, 34, rubber, .45)
    face(0, 17.9, 0, 15, 7, badge, pi / 2)
    face(0, 22.28, 0, 20, 9, badge, -pi / 2)
    for (const x of [-bay, bay]) {
      box(x, 17.87, 0, 24, .8, 19, black, .4)
      for (let i = -3; i <= 3; i++) box(x + i * 3, 17.4, 0, 1.2, .6, 14, charcoal, .3)
    }

    // Lift straight out of the sockets before spreading the three units apart.
    function lift(side) {
      const part = new Matrix4()
      return p => {
        const up = Math.max(0, p)
        const out = Math.max(0, 2 * up - 1)
        return part.makeRotationY(-side * .28 * out).setPosition(
          side * (bay + 18 * out), baseY(p) + (side ? 1.8 : -8.4) + (side ? 73 : 86) * up,
          (side ? 4 : 0) + 6 * out)
      }
    }
    for (const side of [-1, 1]) {
      pose = lift(side)
      const first = objects.length
      microphone(true)
      for (let i = first; i < objects.length; i++)
        objects[i].geometry.scale(.33, .33, .33)
    }

    // Camera receiver with a knurled gain wheel, link lights and audio jack.
    pose = lift(0)
    box(0, 0, 0, 29.6, 46.5, 18, charcoal, 4.2)
    box(0, 0, 7.6, 28, 45, 4, metal, 2)
    box(0, 0, 8.1, 27, 44, 3.5, black, 1.75)
    face(0, -10, 10, 12, 5.5, badge)
    for (const side of [-1, 1]) {
      disk(side * 5, 16, 10, 1.1, led)
      face(side * 5, 12.7, 10, 1.6, 2.2, lettering(side < 0 ? '1' : '2'))
    }
    cylinder(0, 4, 10, 7, 1.2, steel)
    cylinder(0, 4, 11.3, 6.6, 2.1, metal)
    for (let i = 0; i < 32; i++) {
      const a = i * tau / 32
      box(6.6 * Math.cos(a), 4 + 6.6 * Math.sin(a), 11.3, .45, .52, 2, black, 0, 0, 0, a)
    }
    disk(0, 4, 12.4, 5.8, charcoal)
    box(0, 8.1, 12.55, .7, 2.5, .3, mark)
    cylinder(-14.8, 12, 0, 3.6, 1, steel, 'x')
    cylinder(-15.35, 12, 0, 2.4, .2, seam, 'x')
    box(0, 0, -10, 19, 28, 3, rubber, 1.5)
  }
  if (id === 'dji-mic-mini-2') {
    if (micOnly) microphone()
    else chargingKit()
  } else if (body?.style === 'rig') fx6()
  else if (body?.style === 'cine') cinema(body)
  else if (body?.style === 'compact') camera(false)
  else if (body) mirrorless(body)
  else if (id === 'zve10' || id === 'z50ii') camera(id === 'z50ii')
  else optic(id)
  return objects
}
