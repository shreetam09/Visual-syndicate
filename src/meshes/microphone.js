import { Shape, ExtrudeGeometry, Matrix4 } from 'three'
import {
  pi, tau, black, charcoal, metal, rubber, seam, steel, gold, texture, lettering,
} from './primitives'

export function buildMicrophone(mesh, micOnly) {
  const { objects, add, box, cylinder, disk, edge, face } = mesh

  function microphone(docked = false) {
    // Transmitter, magnetic clip and removable faceplate.
    mesh.slide = docked ? 0 : -29
    cylinder(0, 0, -22, 30, 6, metal)
    edge(0, 0, -25, 27, .7, black)
    box(0, 0, -28, 32, 70, 7, charcoal, 3)
    cylinder(0, 19, -34, 5, 33, metal, 'x')
    box(0, -1, -39, 31, 69, 6, rubber, 3, -.09)
    for (let i = 0; i < 4; i++)
      box(0, 12 + 4 * i, -43.6 - .36 * i, 21, 1.5, 1, black, .45)
    face(0, -11, -41.4, 15, 5, lettering('DJI'), -.09, pi)

    mesh.slide = 0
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

    mesh.slide = docked ? 0 : 24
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
    mesh.pose = p => root.makeTranslation(0, baseY(p), 0)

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
    mesh.pose = p => {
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
      mesh.pose = lift(side)
      const first = objects.length
      microphone(true)
      for (let i = first; i < objects.length; i++)
        objects[i].geometry.scale(.33, .33, .33)
    }

    // Camera receiver with a knurled gain wheel, link lights and audio jack.
    mesh.pose = lift(0)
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

  if (micOnly) microphone()
  else chargingKit()
}
