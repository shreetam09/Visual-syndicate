import { RingGeometry } from 'three'
import {
  pi, tau, black, charcoal, metal, rubber, seam, silver, steel, gold, red, white,
  texture, lettering,
} from './primitives'

export function buildCamera(mesh, id, body) {
  const { add, box, cylinder, disk, ring, edge, face } = mesh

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
    // Use the front face of this exact mount as the lens seating plane.
    mesh.mount = { x, y, z: z + 3.8 }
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
    mesh.slide = -13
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
    mesh.slide = 0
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
    mesh.slide = 17
    lensMount(center, nikon ? -5 : -1, 17, nikon ? 32.5 : 26.1)
    mesh.slide = 0
    for (let i = 0; i < 3; i++) box(w / 2, 6 - i * 11, 0, 1, 9, 19, black, 0.4)
    rear(nikon)
  }
  function mount(x, y, z, radius, accent) {
    mesh.slide = 12
    cylinder(x, y, z - 2, radius + 2, 5, black)
    edge(x, y, z, radius + 1.7, 0.85, accent)
    mesh.slide = 30
    lensMount(x, y, z + 2, radius)
    mesh.slide = 0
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
    mesh.slide = -27
    box(0, -22, -77, 67, 70, 25, black, 4)
    box(0, -22, -90, 56, 58, 4, charcoal, 2)
    face(0, -20, -92.5, 35, 9, lettering('SONY'), 0, pi)
    mesh.slide = 0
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

  if (body?.style === 'rig') fx6()
  else if (body?.style === 'cine') cinema(body)
  else if (body?.style === 'compact') camera(false)
  else if (body) mirrorless(body)
  else camera(id === 'z50ii')
}
