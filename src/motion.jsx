import React, { useEffect, useLayoutEffect, useRef } from 'react'
import { animate, createTimeline, stagger } from 'animejs'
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

// Keep motion on the public pages and leave native scrolling in control.
export function useMotion(url) {
  useLayoutEffect(() => {
    const main = document.querySelector('main')
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches || !main || main.querySelector('.admin')) return

    const running = new Set()
    const play = (targets, options) => {
      if (!targets.length) return
      const animation = animate(targets, {
        ...options,
        onComplete: (instance) => {
          running.delete(instance)
          instance.revert()
        },
      })
      running.add(animation)
    }
    const heading = main.querySelectorAll(
      '.intro > *, .page > div:first-child > div:first-child > *, .gear-head > div:first-child > *, .contact h1',
    )
    play(heading, {
      opacity: [0, 1], y: [18, 0], duration: 460,
      delay: stagger(55), ease: 'outQuart',
    })
    play(main.querySelectorAll('.art img'), {
      opacity: [0, 1], scale: [0.94, 1], rotate: [-2, 0],
      duration: 720, ease: 'outExpo',
    })

    // The individual translate property leaves the pointer tilt transform intact.
    const belowFold = new IntersectionObserver((entries) => {
      const visible = []
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        belowFold.unobserve(target)
        if (!target.matches(':focus-within')) visible.push(target)
      }
      if (visible.length && !media.matches) {
        play(visible, {
          opacity: [0, 1], '--rise': ['20px', '0px'],
          delay: stagger([0, Math.min(144, (visible.length - 1) * 48)]),
          duration: 440, ease: 'outCubic',
        })
      }
    }, { rootMargin: '0px 0px 48px' })
    const cleanups = []
    const prepare = () => {
      main.querySelectorAll(
        '.studio,.faq,.section .heading,.role,.rates article,.equipment article,.project,.member-grid article,.production-title',
      ).forEach((el) => {
        if (el.getBoundingClientRect().top >= innerHeight) {
          el.classList.add('reveal')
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
    const stop = () => {
      observer.disconnect()
      belowFold.disconnect()
      for (const animation of running) animation.revert()
      running.clear()
      cleanups.splice(0).forEach((fn) => fn())
      media.removeEventListener('change', stop)
    }
    media.addEventListener('change', stop)
    return stop
  }, [url])
}

// Swap at full coverage. A second click supersedes an unfinished navigation.
let cancelWipe
export function shutter(update) {
  cancelWipe?.()
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  if (media.matches || document.querySelector('dialog[open]')) return update()

  const curtain = document.createElement('div')
  curtain.setAttribute('aria-hidden', 'true')
  curtain.className = 'shutter'
  const count = Math.min(18, Math.max(7, Math.round(innerWidth / 82)))
  const blades = Array.from({ length: count }, () =>
    curtain.appendChild(document.createElement('i')),
  )
  const star = curtain.appendChild(document.createElement('span'))
  document.body.appendChild(curtain)

  let swapped = false
  const swap = () => {
    if (swapped) return
    swapped = true
    flushSync(update)
  }
  const finish = () => {
    media.removeEventListener('change', skip)
    window.removeEventListener('popstate', back)
    curtain.remove()
    cancelWipe = null
  }
  const back = () => {
    if (!swapped) cancelWipe?.()
  }
  const skip = () => {
    cancelWipe?.()
    swap()
  }
  const timeline = createTimeline({ autoplay: false, onComplete: finish })
  const sweep = stagger(80 / (count - 1))
  timeline
    .add(blades, { y: ['-102%', '0%'], delay: sweep, duration: 155, ease: 'inOutQuad' }, 0)
    .add(star, { x: ['-14vw', '105vw'], rotate: [0, 150], duration: 490, ease: 'inOutQuad' }, 0)
    .call(swap, 240)
    .add(blades, { y: '102%', delay: sweep, duration: 185, ease: 'inOutCubic' }, 250)
  cancelWipe = () => {
    timeline.cancel()
    finish()
  }
  media.addEventListener('change', skip)
  window.addEventListener('popstate', back)
  timeline.play()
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
