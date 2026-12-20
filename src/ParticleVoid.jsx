// Particle Tunnel — adapted from the supplied Originkit component.
import React, { useEffect, useRef } from 'react'
import { animate } from 'animejs'

const white = ['#ffffff']
const depth = 600
const perspective = 200
const tau = 2 * Math.PI

export default function ParticleVoid({
  x = 50, y = 50, radius = 10, density = 30, gap = 40, particleSize = 4,
  colors = white, direction = 'inside', speed = 2, className, style,
}) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const palette = colors.length ? colors : white
    const spokes = Math.max(1, Math.round(density))
    const rays = Array.from({ length: spokes }, (_, i) => {
      const angle = i * tau / spokes
      return [Math.cos(angle), Math.sin(angle)]
    })
    const rings = Math.max(1, Math.round(depth / Math.max(10, gap)))
    const spacing = depth / rings
    const inner = Math.max(0, radius)
    const outer = inner * (perspective + depth) / perspective
    let w = 0, h = 0, visible = false
    const flow = { offset: 0 }

    function draw() {
      if (!w || !h) return
      const cx = w * x / 100, cy = h * y / 100
      const dot = particleSize * Math.min(1, Math.max(0.55, w / 240))
      const shift = Math.floor(flow.offset / spacing)
      const remainder = flow.offset - shift * spacing
      ctx.clearRect(0, 0, w, h)

      // All points on a ring share a depth. Draw far to near without sorting
      // individual particles, keeping each ring's color as it wraps.
      for (let k = rings - 1; k >= 0; k--) {
        const z = k * spacing + remainder
        const t = z / depth
        const scale = perspective / (perspective + z)
        const r = (outer + (1 - t) * w / 2) * scale
        const px = w / 2 + (cx - w / 2) * t
        const py = h / 2 + (cy - h / 2) * t
        const size = Math.max(0.4, dot * scale)
        const ring = (k - shift + rings) % rings
        ctx.globalAlpha = 1 - t * 0.9
        for (let i = 0; i < spokes; i++) {
          const dx = px + rays[i][0] * r, dy = py + rays[i][1] * r
          if (dx < -size || dx > w + size || dy < -size || dy > h + size) continue
          ctx.fillStyle = palette[(i + ring) % palette.length]
          ctx.beginPath()
          ctx.arc(dx, dy, size, 0, tau)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.arc(cx, cy, inner, 0, tau)
      ctx.fill()
    }

    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const animation = speed > 0 && animate(flow, {
      offset: direction === 'outside' ? -depth : depth,
      duration: depth * 1000 / (30 * speed),
      autoplay: false, loop: true, ease: 'linear', onUpdate: draw,
    })
    function sync() {
      if (!animation) return
      if (visible && !motion.matches && !document.hidden) animation.resume()
      else animation.pause()
    }
    const resize = new ResizeObserver(([entry]) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      w = entry.contentRect.width
      h = entry.contentRect.height
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    })
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize.observe(canvas)
    viewport.observe(canvas)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      resize.disconnect()
      viewport.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      if (animation) animation.cancel()
    }
  }, [x, y, radius, density, gap, particleSize, colors, direction, speed])

  return <canvas ref={ref} className={className} style={style} aria-hidden="true" />
}
