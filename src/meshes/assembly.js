import { CylinderGeometry, Matrix4 } from 'three'
import { buildCamera } from './cameras'
import { buildLens } from './lenses'
import { createMesh, black, metal, silver, red, steel, gold, charcoal, lettering } from './primitives'
import { createView } from '../turntable'

function addAdapter(mesh, { x, y, z }, name) {
  const depth = name === 'FTZ' ? 30.5 : 24
  const { add, edge, ring, box, face } = mesh
  // Hollow sleeve so the camera sensor is still visible with the lens off.
  add(new CylinderGeometry(33, 33, depth, 72, 1, true), x, y, z + depth / 2, charcoal, Math.PI / 2)
  const inside = new CylinderGeometry(24, 24, depth, 72, 1, true)
  inside.scale(-1, 1, 1)
  add(inside, x, y, z + depth / 2, black, Math.PI / 2)
  for (const offset of [1, depth - 1]) {
    edge(x, y, z + offset, 33, 1, silver)
    edge(x, y, z + offset + 1, 33, .7, steel)
  }
  for (const offset of [4, 6, depth - 4]) edge(x, y, z + offset, 33, .65, metal)
  ring(x, y, z + depth, 24, 33, silver)
  ring(x, y, z + depth + .1, 24, 27, black)
  for (let i = -5; i <= 5; i++) {
    const a = i * .105
    box(x + 25.5 * Math.sin(a), y + 25.5 * Math.cos(a), z + depth + .25,
      1.3, 2.4, .3, gold, 0, 0, 0, -a)
  }
  box(x, y + 33, z + depth - 4, 2, 1, 4, red, .4)
  face(x - 33.1, y, z + depth / 2, depth - 8, 4, lettering(name), 0, -Math.PI / 2)
  return depth
}

export function createAssembly(el, { camera, lens, adapter }) {
  const body = createMesh(), barrel = createMesh()
  buildCamera(body, camera.model.id, camera.model.body)
  buildLens(barrel, lens.model.id, lens.model.optic)
  const { x, y, z } = body.mount
  const extension = adapter ? addAdapter(body, body.mount, adapter) : 0
  const seat = z + extension
  const bodyPose = new Matrix4(), lensPose = new Matrix4()
  // Unlock by twisting first, then pull straight out along the optical axis.
  // Both components stay rigid, independent of their individual exploded views.
  const travel = p => Math.max(0, (p - .24) / .76) * 88
  const center = p => (seat - barrel.rearPlane * 2 + travel(p) -
    (camera.model.body?.style === 'rig' ? 72 : 28)) / 2
  const bodyAt = p => bodyPose.makeTranslation(0, 0, -center(p))
  const lensAt = p => lensPose.makeRotationZ(Math.min(1, p / .24) * .81)
    .setPosition(x, y, seat - barrel.rearPlane + travel(p) - center(p))
  for (const part of body.objects) Object.assign(part, { slide: 0, pose: bodyAt })
  for (const part of barrel.objects) Object.assign(part, { slide: 0, pose: lensAt })
  const draw = createView(el, [...body.objects, ...barrel.objects], { fit: true })
  return (width, height, angle, tilt, separation, zoom) => {
    const yaw = .79 + travel(separation) / 230 + angle
    draw(width, height, yaw, .24 + tilt, separation, zoom)
  }
}
