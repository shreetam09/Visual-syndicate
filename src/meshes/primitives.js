import {
  BoxGeometry,
  CylinderGeometry,
  CircleGeometry,
  RingGeometry,
  PlaneGeometry,
  TorusGeometry,
  Matrix4,
  Euler,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const pi = Math.PI,
  tau = pi * 2

export const black = [15, 15, 16, 0.2],
  charcoal = [32, 33, 36, 0.46, 4],
  metal = [46, 47, 49, 0.8, 5],
  rubber = [34, 34, 32, 0.2, 19],
  seam = [6, 6, 6, 0.14],
  silver = [172, 172, 170, 1.75],
  steel = [79, 82, 85, 1.2],
  gold = [204, 154, 66, 1],
  red = [218, 36, 29, 0.36],
  white = [236, 234, 226, 0.25]

export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  return [0, 0, 0, 0, 0, ctx.getImageData(0, 0, w, h)]
}

export function lettering(str, style = 'bold 90px Arial', color = '#eeeae1') {
  return texture(512, 120, (ctx, w) => {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = style
    ctx.scale(w / (ctx.measureText(str).width + 8), 1.13)
    ctx.fillText(str, (ctx.measureText(str).width + 8) * 0.5, 55)
  })
}

// Each part keeps the slide distance and pose active when it was added.
export function createMesh() {
  const mesh = {
    objects: [], slide: 0, pose: undefined,
    add, box, cylinder, disk, ring, edge, face,
  }

  function add(g, x, y, z, m, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz)
      g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz)))
    g.translate(x, y, z)
    const { objects, slide, pose } = mesh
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

  return mesh
}
