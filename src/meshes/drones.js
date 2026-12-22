import { ExtrudeGeometry, Quaternion, Shape, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { black, charcoal, metal, rubber, seam, silver, steel, pi, lettering, texture } from './primitives'
import { separate } from './parts'

const airGrey = [131, 136, 139, .52, 4]
const miniGrey = [201, 200, 191, .36, 4]
const orange = [240, 107, 44, .43]
const green = [74, 224, 128, .6]

function strut(mesh, start, end, w, h, paint) {
  const a = new Vector3(...start), b = new Vector3(...end)
  const delta = b.clone().sub(a)
  const centre = a.lerp(b, .5)
  const part = new RoundedBoxGeometry(w, h, delta.length() + 1, 1, Math.min(w, h) * .28)
  part.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), delta.normalize()))
  mesh.add(part, centre.x, centre.y, centre.z, paint)
}

function propeller(mesh, x, y, z, turn, hand, size) {
  const { cylinder, add } = mesh
  const blade = new Shape()
  blade.moveTo(1, -1.3)
  blade.bezierCurveTo(8, -3, 15, -5.3, 30, -1.5)
  blade.lineTo(32, 2.7)
  blade.bezierCurveTo(18, 1.2, 11, 4.6, 1, 1.3)
  blade.closePath()
  for (const half of [0, pi]) {
    const angle = turn + half
    const g = new ExtrudeGeometry(blade, { depth: .65, bevelEnabled: false, curveSegments: 9 })
    g.translate(0, 0, -.33)
    g.scale(size, 1, 1)
    g.rotateX(-pi / 2 + hand * .12)
    g.rotateY(angle)
    add(g, x, y, z, charcoal)
    const tip = new Shape()
    tip.moveTo(29.5, -1.6)
    tip.lineTo(30, -1.5)
    tip.lineTo(32, 2.7)
    tip.lineTo(30, 2.5)
    tip.closePath()
    const end = new ExtrudeGeometry(tip, { depth: .86, bevelEnabled: false })
    end.translate(0, 0, -.43)
    end.scale(size, 1, 1)
    end.rotateX(-pi / 2 + hand * .12)
    end.rotateY(angle)
    add(end, x, y, z, orange)
  }
  cylinder(x, y, z, 3.8, 2.2, metal, 'y', 4, 24)
  cylinder(x, y + 1.3, z, 2.6, .7, black, 'y', 2.8, 24)
  cylinder(x, y + 1.77, z, 1, .35, silver, 'y', 1, 12)
}

function arm(mesh, side, front, mini, paint) {
  const { cylinder, box, face } = mesh
  const sign = front ? 1 : -1
  const x = (front ? 61 : 51) * side, y = front ? 1 : 7, z = front ? 39 : -38
  const root = 16 * side, joint = front ? 19 : -15
  const dx = 15 * side, dz = sign * 9
  separate(mesh, dx, 0, dz)
  cylinder(root, 0, joint, 6, 10, steel, 'y', 6, 24)
  cylinder(root, 1, joint, 5.7, 9.2, paint, 'y', 5.7, 24)
  cylinder(root, 5.7, joint, 2.1, .45, metal, 'y', 2.1, 16)
  strut(mesh, [root, 0, joint], [x, y, z], 9, 7, paint)
  if (front) {
    // The symbols face out on opposite sides of the sloping arms.
    const angle = -side * Math.atan((z - joint) / Math.abs(x - root))
    const name = side === 1 ? mini ? 'MINI 3' : 'AIR 3' : 'DJI'
    face((root + x) / 2 + Math.sin(angle) * 4.6, y / 2, (z + joint) / 2 + Math.cos(angle) * 4.6,
      side === 1 ? 17 : 9, 3.3, lettering(name, 'bold 90px Arial', '#30363b'), 0, angle)
    strut(mesh, [x, y, z], [x - side * 3, -22, z + 4], 5.6, 5.5, paint)
    box(x - side * 3, -22, z + 4, 5.6, 2.2, 8, rubber, .9)
  }
  cylinder(x, y, z, 7, 9, paint, 'y', 6, 30)
  cylinder(x, y - 4.4, z, 5.6, 1.2, metal, 'y', 5.4, 28)
  box(x + side * 6.45, y, z, .75, 1.85, 5, front ? orange : green, .3)
  separate(mesh, dx, 8, dz)
  cylinder(x, y + 5, z, 6, 3, black, 'y', 6, 28)
  cylinder(x, y + 7, z, 5.6, 2.8, steel, 'y', 5.6, 28)
  cylinder(x, y + 9, z, 4.5, 1.5, metal, 'y', 5.3, 28)
  for (let i = 0; i < 6; i++) {
    const a = i * pi / 3
    cylinder(x + 3.65 * Math.sin(a), y + 9.8, z + 3.65 * Math.cos(a), .6, .3, seam, 'y', .6, 8)
  }
  separate(mesh, dx, 23, dz)
  propeller(mesh, x, y + 10.5, z, front ? -side * .34 : side * -.66, side * sign, mini ? 1 : 1.13)
}

function optics(mesh, mini) {
  const { cylinder, disk, ring, box, face } = mesh
  separate(mesh, 0, -7, 10)
  cylinder(0, -3, 26, 8, 6, steel, 'y')
  cylinder(0, -6, 26, 7, 2, black, 'y')
  for (const s of [-1, 1]) {
    strut(mesh, [s * 5, -5, 26], [s * 10.5, -12, 33], 3, 4, metal)
    cylinder(s * 10.5, -11, 33, 5.5, 4, steel, 'x')
    cylinder(s * 12.7, -11, 33, 4.5, .8, black, 'x')
  }
  separate(mesh, 0, -16, 27)
  box(0, -11, 34, 18, mini ? 15 : 21, 15, metal, 3.4)
  box(0, -11, 40, 17, mini ? 14 : 20, 5, black, 2.4)
  if (mini) face(0, -16.7, 42.6, 7.4, 1.3, lettering('E24 F1.7'))
  const glass = texture(96, 96, (ctx, w) => {
    const g = ctx.createRadialGradient(39, 39, 3, 48, 48, 49)
    for (const [i, col] of [[0, '#4296ae'], [.3, '#172d3d'], [.6, '#060b12'], [.84, '#36545b'], [1, '#131720']])
      g.addColorStop(i, col)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
  })
  glass.reflective = true
  separate(mesh, 0, -16, 36)
  for (const y of mini ? [-10.5] : [-6.7, -15.3]) {
    const r = mini ? 5.2 : 4
    cylinder(0, y, 43, r, 2, steel)
    disk(0, y, 44.1, r * .93, glass)
    ring(0, y, 44.15, r * .79, r * .92, black)
  }
}

export function buildDrone(mesh, id) {
  const mini = id === 'dji-mini-3'
  const paint = mini ? miniGrey : airGrey
  const { cylinder, disk, box, face } = mesh
  // Belly, vents, rear feet and downward sensors
  box(0, -.7, -3, 34, 16, 65, mini ? silver : steel, 7)
  box(0, -7, -6, 26, 10, 43, paint, 4.6)
  for (const s of [-1, 1]) {
    cylinder(s * 5, -12, 2, 3.8, 1, steel, 'y')
    cylinder(s * 5, -12.6, 2, 3, .6, black, 'y')
    strut(mesh, [s * 9, -6, -22], [s * 10, -21, -24], 4.8, 5, paint)
    box(s * 10, -22, -24, 4.7, 2.1, 6, rubber, .9)
    for (let i = 0; i < 6; i++) box(s * 16.9, 0, -7 + i * 2.8, .45, 5, 1.1, charcoal, .2, .26)
  }
  separate(mesh, 0, 12)
  box(0, 7, 3, 37, 13, 58, paint, 6)
  box(0, 10, 20, 35, 6, 24, paint, 3, .12)
  face(0, 13.6, 1, 12, 6.5, lettering('dji', 'italic bold 90px Arial', '#383e43'), -pi / 2)
  for (const s of [-1, 1]) {
    const x = s * 12.3
    if (mini) {
      box(x, 5, 31.2, 7.4, 4, 1.3, steel, .6, 0, s * .16, s * -.18)
      for (const d of [-1, 1]) box(x, 5 + d * .75, 31.95, 5.6, .7, .5, seam)
    } else {
      cylinder(x, 6, 31, 5.4, 4.6, charcoal)
      disk(x, 6, 33.4, 4, black)
      disk(x, 6, 33.5, 2.5, [24, 44, 53, 1])
      disk(x - .85, 7, 33.65, .58, silver)
      cylinder(x, 7.8, -25, 4.3, 3, charcoal)
      disk(x, 7.8, -26.6, 3.5, black, true)
    }
  }
  separate(mesh, 0, 8, -28)
  box(0, 6, -23, 30, 17, 30, paint, 5)
  cylinder(0, 14.5, -18, 4.1, .52, steel, 'y')
  cylinder(0, 14.9, -18, 3.45, .46, paint, 'y')
  for (let i = 0; i < 4; i++) box(i * 3 - 4.5, 14.55, -25, 2, .45, .8, green)
  box(0, 5, -38.1, 9, 2.9, .75, black, .35)
  for (const side of [-1, 1]) {
    arm(mesh, side, true, mini, paint)
    arm(mesh, side, false, mini, paint)
  }
  optics(mesh, mini)
}
