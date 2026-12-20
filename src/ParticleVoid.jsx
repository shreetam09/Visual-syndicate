// Particle Tunnel — adapted from the supplied Originkit component.
import React, { useEffect, useRef } from 'react'
import { animate } from 'animejs'
import { reducedMotion } from './motion'

const palette = ['#f5ba26', '#fff3da', '#f6ebd5']
const depth = 600
const perspective = 200
const inner = 10
const outer = inner * (perspective + depth) / perspective
const rings = 15
const spacing = depth / rings
const spokes = 30
const tau = 2 * Math.PI
const rays = Array.from({ length: spokes }, (_, i) => {
  const angle = i * tau / spokes
  return [Math.cos(angle), Math.sin(angle)]
})

export default function ParticleVoid() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0, h = 0, visible = false
    const flow = { offset: 0 }

    function draw() {
      if (!w || !h) return
      const cx = w / 2, cy = h / 2
      const dot = 4 * Math.min(1, Math.max(0.55, w / 240))
      const shift = Math.floor(flow.offset / spacing)
      const remainder = flow.offset - shift * spacing
      ctx.clearRect(0, 0, w, h)

      // All points on a ring share a depth. Draw far to near without sorting
      // individual particles, keeping each ring's color as it wraps.
      for (let k = rings - 1; k >= 0; k--) {
        const z = k * spacing + remainder
        const t = z / depth
        const scale = perspective / (perspective + z)
        const r = (outer + (1 - t) * cx) * scale
        const size = Math.max(0.4, dot * scale)
        const ring = (k - shift + rings) % rings
        ctx.globalAlpha = 1 - t * 0.9
        for (let i = 0; i < spokes; i++) {
          const dx = cx + rays[i][0] * r, dy = cy + rays[i][1] * r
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

    const animation = animate(flow, {
      offset: depth, duration: 10_000,
      autoplay: false, loop: true, ease: 'linear', onUpdate: draw,
    })
    function sync() {
      if (visible && !reducedMotion.matches && !document.hidden) animation.resume()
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
    reducedMotion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      resize.disconnect()
      viewport.disconnect()
      reducedMotion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      animation.cancel()
    }
  }, [])

  return <canvas ref={ref} className="contact-tunnel" aria-hidden="true" />
}
