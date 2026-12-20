// A small software rasterizer for Three.js meshes. It uses the same geometry on
// phones, desktop browsers and machines where WebGL is disabled.
import { Matrix4, Euler } from 'three'
export function createView(canvas, objects, { fit = false } = {}) {
  const ctx = canvas.getContext('2d', { alpha: true })
  let width, height, bitmap, depth
  const matrix = new Matrix4(),
    composed = new Matrix4(),
    euler = new Euler()
  const meshes = objects.map(({ geometry, paint, slide, pose }) => {
    const { position, normal, uv } = geometry.attributes
    const index =
      geometry.index?.array ||
      Uint32Array.from({ length: position.count }, (_, i) => i)
    return {
      p: position.array,
      n: normal.array,
      uv: uv.array,
      index,
      paint,
      slide,
      pose,
      out: new Float32Array(position.count * 6),
    }
  })
  return function draw(w, h, yaw, pitch, spread, unit) {
    if (w !== width || h !== height) {
      canvas.width = width = w
      canvas.height = height = h
      bitmap = ctx.createImageData(w, h)
      depth = new Float32Array(w * h)
    } else bitmap.data.fill(0)
    depth.fill(-10000)
    const data = bitmap.data
    matrix.makeRotationFromEuler(euler.set(pitch, yaw, 0, 'XYZ'))
    let m = matrix.elements
    let previousPose
    for (const mesh of meshes) {
      const { p, n, paint, slide, pose, out } = mesh
      // Contiguous pieces of a moving assembly share one rigid transform.
      if (pose !== previousPose) {
        m = pose ? composed.multiplyMatrices(matrix, pose(spread)).elements : matrix.elements
        previousPose = pose
      }
      const [r, g, b, gloss = 1] = paint
      const offset = slide * spread
      // A softbox reflection shifts across the coating as the optic turns.
      if (paint.reflective) {
        mesh.glintX = .38 + .21 * m[8]
        mesh.glintY = .68 + .25 * m[9]
      }
      for (let a = 0, k = 0; a < p.length; a += 3, k += 6) {
        const x = p[a],
          y = p[a + 1],
          z = p[a + 2] + offset
        const zz = m[2] * x + m[6] * y + m[10] * z + m[14]
        const s = (unit * 470) / (470 - zz)
        out[k] = w * 0.5 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * s
        out[k + 1] = h * 0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * s
        out[k + 2] = 470 / (470 - zz)
        const nx = m[0] * n[a] + m[4] * n[a + 1] + m[8] * n[a + 2]
        const ny = m[1] * n[a] + m[5] * n[a + 1] + m[9] * n[a + 2]
        const nz = m[2] * n[a] + m[6] * n[a + 1] + m[10] * n[a + 2]
        const light =
          0.27 +
          0.67 * Math.max(0, -0.44 * nx + 0.74 * ny + 0.48 * nz) +
          0.29 * Math.max(0, 0.91 * nx + 0.35 * ny + 0.16 * nz) +
          0.14 * nz
        const key = Math.max(0, -0.44 * nx + 0.42 * ny + 0.794 * nz)
        const fill = Math.max(0, 0.84 * nx + 0.16 * ny + 0.516 * nz)
        const rim = Math.max(0, -0.96 * nx + 0.2 * ny + 0.194 * nz)
        const soft = Math.max(0, 0.1 * nx + 0.91 * ny + 0.39 * nz)
        const shine =
          gloss *
          (62 * key ** 24 + 79 * key ** 150 + 62 * soft ** 30 + 90 * rim ** 36)
        const edge = gloss * 96 * fill ** 44
        out[k + 3] = r * light + shine + edge
        out[k + 4] = g * light + shine * 1.02 + edge * 0.79
        out[k + 5] = b * light + shine * 1.08 + edge * 0.46
      }
    }
    if (fit) frameAssembly(meshes, w, h, unit)
    for (const { out, index, paint, uv, glintX, glintY } of meshes) {
      const [, , , , grain = 0, map] = paint
      for (let j = 0; j < index.length; j += 3) {
        const a = index[j] * 6,
          b0 = index[j + 1] * 6,
          c = index[j + 2] * 6
        const x = out[a],
          y = out[a + 1],
          dx = out[b0] - x,
          dy = out[b0 + 1] - y,
          ex = out[c] - x,
          ey = out[c + 1] - y
        const det = dx * ey - ex * dy
        if (det >= -0.001) continue
        const minX = Math.max(0, Math.ceil(x + Math.min(0, dx, ex))),
          maxX = Math.min(w - 1, Math.floor(x + Math.max(0, dx, ex)))
        const minY = Math.max(0, Math.ceil(y + Math.min(0, dy, ey))),
          maxY = Math.min(h - 1, Math.floor(y + Math.max(0, dy, ey)))
        const du = ey / det,
          dv = -dy / det
        for (let py = minY; py <= maxY; py++) {
          let u = ((minX - x) * ey - (py - y) * ex) / det,
            v = ((py - y) * dx - (minX - x) * dy) / det
          for (
            let px = minX, t = py * w + minX;
            px <= maxX;
            px++, t++, u += du, v += dv
          ) {
            const f = 1 - u - v
            if (f < -0.00002 || u < -0.00002 || v < -0.00002) continue
            const z = out[a + 2] * f + out[b0 + 2] * u + out[c + 2] * v
            if (depth[t] >= z) continue
            const d = t * 4
            if (map) {
              const uf =
                (uv[a / 3] * f * out[a + 2] +
                  uv[b0 / 3] * u * out[b0 + 2] +
                  uv[c / 3] * v * out[c + 2]) /
                z
              const vf =
                (uv[a / 3 + 1] * f * out[a + 2] +
                  uv[b0 / 3 + 1] * u * out[b0 + 2] +
                  uv[c / 3 + 1] * v * out[c + 2]) /
                z
              const id =
                (Math.min(
                  map.height - 1,
                  Math.max(0, Math.floor((1 - vf) * map.height)),
                ) *
                  map.width +
                  Math.min(
                    map.width - 1,
                    Math.max(0, Math.floor(uf * map.width)),
                  )) *
                4
              const ink = map.data
              if (ink[id + 3] < 90) continue
              data[d] = ink[id]
              data[d + 1] = ink[id + 1]
              data[d + 2] = ink[id + 2]
              if (paint.reflective) {
                const dx = (uf - glintX) * 6
                const dy = (vf - glintY) * 9
                const intensity = Math.max(0, 1 - dx * dx - dy * dy) ** 2
                data[d] += 54 * intensity
                data[d + 1] += 81 * intensity
                data[d + 2] += 96 * intensity
              }
            } else {
              const q = grain
                ? (((Math.imul(t, 1597334677) ^ (t >>> 5)) * 0.00000000023) %
                    1) *
                  grain
                : 0
              data[d] = out[a + 3] * f + out[b0 + 3] * u + out[c + 3] * v + q
              data[d + 1] =
                out[a + 4] * f + out[b0 + 4] * u + out[c + 4] * v + q
              data[d + 2] =
                out[a + 5] * f + out[b0 + 5] * u + out[c + 5] * v + q
            }
            data[d + 3] = 255
            depth[t] = z
          }
        }
      }
    }
    ctx.putImageData(bitmap, 0, 0)
  }
}

// Fit the projected silhouette, including long zooms, handles and the extra
// travel of a detached lens. Depth and lighting stay in camera space.
function frameAssembly(meshes, width, height, zoom) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (const { out } of meshes) {
    for (let i = 0; i < out.length; i += 6) {
      left = Math.min(left, out[i])
      right = Math.max(right, out[i])
      top = Math.min(top, out[i + 1])
      bottom = Math.max(bottom, out[i + 1])
    }
  }
  const scale = zoom * Math.min(width * .84 / (right - left), height * .85 / (bottom - top))
  const x = (width - (left + right) * scale) / 2
  const y = (height - (top + bottom) * scale) / 2
  for (const { out } of meshes) {
    for (let i = 0; i < out.length; i += 6) {
      out[i] = x + out[i] * scale
      out[i + 1] = y + out[i + 1] * scale
    }
  }
}
