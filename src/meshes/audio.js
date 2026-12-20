import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { black, charcoal, metal, rubber, seam, silver, steel, gold, red, pi, lettering } from './primitives'
import { separate, display } from './parts'

const blue = [34, 170, 252, .6]
const live = [84, 230, 141, .6]

function windscreen(mesh, x) {
  // Vary the radius of the tufted cover without changing shape on each render.
  const fur = new SphereGeometry(1, 48, 30)
  const points = fur.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i), v = points.getY(i), w = points.getZ(i)
    const size = 1 + .135 * Math.sin(153 * u + 72 * v + 87 * w)
    points.setXYZ(i, 17 * u * size, 12 * v * size, 13 * w * size)
  }
  fur.computeVertexNormals()
  mesh.add(fur, x, 31, 0, [97, 100, 106, .32, 36])
}

function clip(mesh, x, y, z) {
  mesh.box(x, y + 11, z, 14, 8, 7, black, 1)
  mesh.cylinder(x, y + 11, z, 2.1, 18, steel, 'x', 2.1, 20)
  mesh.box(x, y, z - 4, 16, 30, 3, charcoal, 1, -.07)
  for (let i = -2; i <= 2; i++) mesh.box(x + i * 2.6, y + 10, z - 6, 1, 6, 1, metal)
}

function digitek(mesh, side) {
  const { box, cylinder, face } = mesh
  const x = side * 48, y = side ? 0 : -6, z = side ? 0 : 8
  const w = side ? 36 : 45
  separate(mesh, side * 18, 0, z)
  box(x, y, z, w, 44, 16, charcoal, 5)
  box(x, y, z + 5, w - 1, 43, 7, seam, 3)
  box(x, y, z + 6, w - 1.4, 42.5, 6, [27, 29, 32, .8, 3], 2.9)
  face(x, y - 5, z + 9.1, 25, 5, lettering('DIGITEK', 'italic bold 90px Arial'))
  face(x, y - 12, z + 9.1, 11, 2.6, lettering(side ? 'TX' : 'RX'))
  for (const n of [1, -1]) {
    box(x + n * 6, y + 12, z + 9.1, 5, 1.4, .55, n > 0 ? live : blue, .24)
    box(x - w / 2, y + n * 6, z, 1.8, 8, 4, rubber, .85)
  }
  cylinder(x + w / 2, y + 7, z, 3.3, 1.4, metal, 'x')
  cylinder(x + w / 2 + .7, y + 7, z, 1.9, .4, seam, 'x')
  if (side) {
    cylinder(x, 22, 0, 5, 4, steel, 'y')
    separate(mesh, side * 18, 19, 0)
    windscreen(mesh, x)
  } else {
    for (const n of [1, -1]) {
      cylinder(x + n * 9, 16, z, 3.8, 2, steel, 'y')
      cylinder(x + n * 9, 17, z, 2.3, .5, seam, 'y')
    }
  }
  separate(mesh, side * 18, -9, z - 23)
  clip(mesh, x, y, z - 10)
}

function comica(mesh, side) {
  const { box, cylinder, face } = mesh
  const x = side * 52, z = side ? 0 : 9
  const name = side ? 'WM300-TX' : 'WM300-RX'
  separate(mesh, side * 21, 0, z)
  box(x, 0, z, 44, 68, 21, metal, 3)
  box(x, 0, z + 6, 43.6, 67.6, 10, black, 2.2)
  separate(mesh, side * 21, -3, z + 13)
  box(x, 0, z + 8, 43.4, 67, 7, charcoal, 2)
  face(x, 27, z + 11.6, 23, 5, lettering('COMICA'))
  box(x, 12, z + 11.6, 37, 21, 1.5, seam, .7)
  face(x, 12, z + 12.4, 34, 17, display(side ? 'GROUP ' + (side < 0 ? 'A' : 'B') : 'A       /       B',
    side ? side < 0 ? 'CH 41' : 'CH 11' : '41   11'))
  for (let i = -1; i <= 1; i++) {
    cylinder(x + i * 12, -7, z + 11.6, 4, 2, i ? rubber : steel)
    face(x + i * 12, -7, z + 12.7, 4, 2.7, lettering(['−', 'SET', '+'][i + 1]))
  }
  face(x, -23, z + 11.65, 25, 3.9, lettering(name))
  box(x, -16, z + 11.7, 42, 3, 1, steel, .5)
  cylinder(x, -16, z + 12, 1.4, 1, live)
  for (const n of [-1, 1]) cylinder(x + 17 * n, -29, z + 11.6, 1.25, .5, steel)
  separate(mesh, side * 21, 0, z)
  for (let i = -1; i <= 1; i++) box(x - 22, i * 10, z - 1, 1.4, 7.8, 6, rubber, .65)
  for (const n of [-1, 1]) {
    cylinder(x + 5 * n, 34, z + 3, 3.4, 2, silver, 'y')
    cylinder(x + 5 * n, 35, z + 3, 2.1, .5, seam, 'y')
    if (!side || n === side) {
      const a = x + n * 16
      cylinder(a, 35, z - 1, 3.9, 4, gold, 'y')
      separate(mesh, side * 21, 14, z)
      cylinder(a, 40, z - 1, 3, 7, rubber, 'y', 4)
      cylinder(a, 60, z - 1, 1.45, 34, charcoal, 'y', 2.25, 18)
      cylinder(a, 77, z - 1, 1.65, 3, rubber, 'y')
      separate(mesh, side * 21, 0, z)
    }
  }
  separate(mesh, side * 21, -15, z - 22)
  clip(mesh, x, 4, z - 12)
}

export function buildWireless(mesh, id) {
  const unit = id === 'comica-cvm-wm300' ? comica : digitek
  for (const side of [-1, 1, 0]) unit(mesh, side)
}

export function buildVideoMic(mesh) {
  const { add, cylinder, box, disk, face, edge } = mesh
  const y = 14
  cylinder(0, y, 0, 11, 122, [39, 40, 44, .56, 10])
  cylinder(0, y, -50, 11.15, 16, charcoal)
  face(-11.12, y, -25, 21, 6, lettering('RØDE'), 0, -pi / 2)
  face(11.12, y, -25, 21, 6, lettering('RØDE'), 0, pi / 2)
  for (const side of [-1, 1]) {
    box(side * 11, y, -51, 1, 4, 9, steel, .45)
    box(side * 11.5, y, -51, .5, 3, 8, seam, .22)
  }
  for (let i = 0; i < 4; i++) {
    const a = i * pi / 2
    for (let j = 0; j < 11; j++) {
      const z = 6 + j * 4.9
      box(10.96 * Math.cos(a), y + 10.96 * Math.sin(a), z, .45, 6, 2.5, seam, .2, 0, 0, a)
    }
  }
  for (const z of [-59, -45, 1, 59]) edge(0, y, z, 11, .44, z === 1 ? steel : black)
  cylinder(0, y, -61, 5, 3, black)
  disk(0, y, -62.6, 3.2, gold, true)
  disk(0, y, -62.7, 2, seam, true)
  separate(mesh, 0, 0, 20)
  cylinder(0, y, 62, 11.1, 3, charcoal)
  disk(0, y, 63.55, 9.2, rubber)
  for (let i = -4; i <= 4; i++)
    box(0, y + i * 1.9, 63.7, Math.sqrt(81 - (i * 1.9) ** 2) * 2, .85, .4, black)

  separate(mesh, 0, -16)
  for (const z of [-39, -8]) {
    edge(0, y, z, 11.6, 1.8, red)
    for (const sign of [-1, 1]) {
      const arc = [[11, -3], [16, 2], [18, -6], [13, -16], [4, -23]]
      const curve = new CatmullRomCurve3(arc.map(([x, h]) => new Vector3(sign * x, y + h, z)))
      add(new TubeGeometry(curve, 16, 1.7, 7, false), 0, 0, 0, red)
    }
  }
  box(0, -10, -24, 15, 4, 48, red, 1.5)
  separate(mesh, 0, -32)
  box(0, -14, -24, 17, 5, 56, charcoal, 1)
  cylinder(0, -18, -24, 8, 6, metal, 'y')
  cylinder(0, -23, -24, 12.5, 5, rubber, 'y')
  for (let i = 0; i < 32; i++) {
    const a = i * pi / 16
    cylinder(12.5 * Math.cos(a), -23, -24 + 12.5 * Math.sin(a), .54, 4, metal, 'y', .54, 6)
  }
  box(0, -26, -24, 14, 5, 16, charcoal)
  box(0, -29, -24, 19, 2, 19, black, .7)
}
