import React, { useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

const reduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
export function transition(update) {
  if (reduced() || !document.startViewTransition) return update()
  document.startViewTransition(() => flushSync(update))
}

// A faceted four-point star, projected from a pair of ridged faces with a gold rim.
export function Star() {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current,
      ctx = el.getContext('2d')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const ring = [
      [0, -1],
      [0.131, -0.19],
      [0.79, 0],
      [0.131, 0.19],
      [0, 1],
      [-0.131, 0.19],
      [-0.79, 0],
      [-0.131, -0.19],
    ]
    const vertices = [
      ...ring.map(([x, y]) => [x, y, 0.035]),
      ...ring.map(([x, y]) => [x, y, -0.035]),
      [0, 0, 0.24],
      [0, 0, -0.24],
    ]
    const faces = []
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      faces.push([i, j, 16], [8 + j, 8 + i, 17], [j, i, i + 8, j + 8])
    }
    let frame,
      visible = true
    function draw(t) {
      const a = motion.matches ? 0 : t * 0.00072
      const turn =
        Math.sin(a) * 0.58 + (Math.PI * (1 - Math.cos(a * 0.5)) ** 4) / 16
      const tilt = 0.1 + 0.19 * Math.sin(a * 0.7)
      const roll = 0.08 * Math.sin(a * 0.75)
      const points = vertices.map(([x, y, z]) => {
        const X = x * Math.cos(turn) + z * Math.sin(turn)
        const Z = z * Math.cos(turn) - x * Math.sin(turn)
        const Y = y * Math.cos(tilt) - Z * Math.sin(tilt)
        return [
          X * Math.cos(roll) - Y * Math.sin(roll),
          X * Math.sin(roll) + Y * Math.cos(roll),
          Z * Math.cos(tilt) + y * Math.sin(tilt),
        ]
      })
      const depth = (f) => f.reduce((s, i) => s + points[i][2], 0) / f.length
      ctx.clearRect(0, 0, 320, 320)
      for (const face of faces.sort((p, q) => depth(p) - depth(q))) {
        const [u, v, w] = face.map((i) => points[i])
        const [x, y, z] = v.map((n, i) => n - u[i]),
          [b, c, d] = w.map((n, i) => n - u[i])
        const nx = y * d - z * c,
          ny = z * b - x * d,
          nz = x * c - y * b
        if (nz <= 0) continue
        const light =
          (-0.53 * nx - 0.44 * ny + 0.72 * nz) / Math.hypot(nx, ny, nz)
        ctx.fillStyle = ctx.strokeStyle =
          'hsl(' +
          (37 + light * 7) +
          ' 96% ' +
          (37 + light * 29 + Math.pow(Math.max(0, light), 14) * 23) +
          '%)'
        ctx.beginPath()
        for (const i of face) {
          const [px, py, pz] = points[i],
            k = 149 / (1 - pz * 0.21)
          ctx.lineTo(160 + px * k, 160 + py * k)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
      if (!motion.matches && visible) frame = requestAnimationFrame(draw)
    }
    const run = () => {
      cancelAnimationFrame(frame)
      if (visible) draw(performance.now())
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      run()
    })
    observer.observe(el)
    motion.addEventListener('change', run)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', run)
    }
  }, [])
  return (
    <canvas
      width="320"
      height="320"
      className="star"
      aria-hidden="true"
      ref={ref}
    />
  )
}

// Coalesce pointer events into a single frame. No device motion permissions needed.
export function useMotion(url) {
  useEffect(() => {
    const main = document.querySelector('main')
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches) return
    const belowFold = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.remove('waiting')
            belowFold.unobserve(entry.target)
          }
      },
      { rootMargin: '0px 0px 30px' },
    )
    const cleanups = []
    const prepare = () => {
      main
        .querySelectorAll(
          '.studio,.invite,.faq,.section,.role,.rates article,.equipment article,.project',
        )
        .forEach((el) => {
          el.classList.remove('waiting')
          if (el.getBoundingClientRect().top > innerHeight) {
            el.classList.add('reveal', 'waiting')
            belowFold.observe(el)
          }
        })
      main
        .querySelectorAll('.hero,.project,.rates article,.profile>img')
        .forEach((el) => {
          const large = el.matches('.hero')
          const target = large ? el.querySelector('.art') : el
          let raf
          const move = (e) => {
            if (media.matches || e.pointerType !== 'mouse') return
            cancelAnimationFrame(raf)
            raf = requestAnimationFrame(() => {
              const rect = el.getBoundingClientRect()
              const dx = (e.clientX - rect.left) / rect.width - 0.5
              const dy = (e.clientY - rect.top) / rect.height - 0.5
              target.style.setProperty('--ry', dx * (large ? 10 : 12) + 'deg')
              target.style.setProperty('--rx', dy * (large ? -8 : -10) + 'deg')
              target.style.setProperty(
                '--float',
                large ? dx * 13 + 'px' : '0px',
              )
            })
          }
          const reset = () => {
            cancelAnimationFrame(raf)
            for (const s of ['--rx', '--ry', '--float'])
              target.style.removeProperty(s)
          }
          el.addEventListener('pointermove', move)
          el.addEventListener('pointerleave', reset)
          cleanups.push(() => {
            reset()
            el.removeEventListener('pointermove', move)
            el.removeEventListener('pointerleave', reset)
          })
        })
    }
    prepare()
    const gallery = main.querySelector('.gallery,.equipment')
    const observer = new MutationObserver(() => {
      belowFold.disconnect()
      cleanups.splice(0).forEach((fn) => fn())
      prepare()
    })
    if (gallery) observer.observe(gallery, { childList: true })
    return () => {
      observer.disconnect()
      belowFold.disconnect()
      cleanups.forEach((fn) => fn())
    }
  }, [url])
}

// A travelling shutter covers the route swap. Filters retain the shorter crossfade.
let wipe
export function shutter(update) {
  if (reduced() || document.querySelector('dialog[open]')) return update()
  wipe?.()
  const curtain = document.createElement('div')
  curtain.setAttribute('aria-hidden', 'true')
  curtain.className = 'shutter'
  const count = Math.min(72, Math.max(25, Math.round(innerWidth / 19)))
  for (let i = 0; i < count; i++) {
    const blade = document.createElement('i')
    blade.style.animationDelay = (i / count) * 220 + 'ms'
    curtain.appendChild(blade)
  }
  const star = document.createElement('span')
  curtain.appendChild(star)
  document.body.appendChild(curtain)
  const swap = setTimeout(() => flushSync(update), 350)
  const end = setTimeout(() => {
    curtain.remove()
    wipe = null
  }, 760)
  wipe = () => {
    clearTimeout(swap)
    clearTimeout(end)
    curtain.remove()
  }
}
export function WaveInvite({ Link }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('playing')
          watch.disconnect()
        }
      },
      { threshold: 0.22 },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return (
    <div className="wave-invite" ref={ref}>
      <Link href="/contact">
        <div className="wave-bars" aria-hidden="true">
          {Array.from({ length: 68 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  18 +
                  50 * Math.abs(Math.cos(i * 0.236)) +
                  25 * Math.sin(i * 3.81) ** 2 +
                  '%',
                animationDelay: i * 8 + 'ms',
              }}
            />
          ))}
        </div>
        <span>Start a project</span>
      </Link>
    </div>
  )
}
