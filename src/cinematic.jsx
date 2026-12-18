import React, { useLayoutEffect, useRef } from 'react'
import { animate, stagger, createAnimatable, svg } from 'animejs'
import './cinematic.css'

const preference = () => matchMedia('(prefers-reduced-motion: reduce)')

// Restore inline styles immediately if the visitor changes motion preferences.
function useAnimation(setup, deps) {
  useLayoutEffect(() => {
    const media = preference()
    let cleanup
    function refresh() {
      cleanup?.()
      cleanup = !media.matches ? setup() : undefined
    }
    refresh()
    media.addEventListener('change', refresh)
    return () => {
      media.removeEventListener('change', refresh)
      cleanup?.()
    }
  }, deps)
}

export function KineticTitle() {
  const ref = useRef()
  useAnimation(() => {
    const letters = ref.current.querySelectorAll('i')
    const intro = animate(letters, {
      y: ['112%', '0%'], rotate: [9, 0], opacity: [0, 1],
      delay: stagger(43, { start: 80 }), duration: 610, ease: 'outExpo',
    })
    const lines = [...ref.current.children].map(el =>
      createAnimatable(el, { x: 420, y: 420, ease: 'outCubic' }))
    const hero = ref.current.closest('.hero')
    function move(e) {
      if (e.pointerType !== 'mouse') return
      const rect = hero.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width - 0.5
      const y = (e.clientY - rect.top) / rect.height - 0.5
      lines[0].x(x * 26).y(y * 13)
      lines[1].x(-x * 18).y(-y * 10)
    }
    const reset = () => lines.forEach(line => line.x(0).y(0))
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', reset)
    return () => {
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', reset)
      intro.revert()
      lines.forEach(line => line.revert())
    }
  }, [])
  return <span className="kinetic" ref={ref} aria-hidden="true">
    {['Visual', 'Syndicate'].map(word => (
      <span key={word}>{[...word].map((letter, i) => <i key={i}>{letter}</i>)}</span>
    ))}
  </span>
}

export function FocusFrame() {
  const ref = useRef()
  useAnimation(() => {
    const el = ref.current
    const ink = animate(svg.createDrawable(el.querySelectorAll('path')), {
      draw: ['0 0', '0 1'], delay: stagger(85, { start: 220 }),
      duration: 800, ease: 'outQuart',
    })
    const focus = animate(el, {
      scale: [1.12, 0.95, 1], opacity: [0, 1], duration: 1350, ease: 'outCubic',
    })
    return () => { ink.revert(); focus.revert() }
  }, [])
  return <svg className="focus-frame" aria-hidden="true" ref={ref} viewBox="0 0 500 500" preserveAspectRatio="none">
    <path d="M4 52V4H52"/><path d="M448 4H496V52"/>
    <path d="M496 448V496H448"/><path d="M52 496H4V448"/>
    <path d="M224 4h52M250 4v12M224 496h52M250 496v-12"/>
    <path d="M4 224v52M4 250h12M496 224v52M496 250h-12"/>
  </svg>
}

export function useNavigation(navRef, open, route, processActive) {
  useAnimation(() => {
    const nav = navRef.current
    const logo = nav.closest('header').querySelector('.brand')
    const reveal = animate(logo, {
      clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'], duration: 820, ease: 'outQuart',
    })
    return () => reveal.revert()
  }, [])
  useAnimation(() => {
    const nav = navRef.current
    const links = nav.querySelectorAll('a')
    if (open) {
      const menu = animate(links, {
        x: [-22, 0], opacity: [0, 1], duration: 310, delay: stagger(42), ease: 'outQuart',
      })
      return () => menu.revert()
    }
    const bar = nav.querySelector('.nav-marker')
    const marker = createAnimatable(bar, { x: 340, width: 340, ease: 'outQuart' })
    const place = el => {
      const target = el?.closest('a') || nav.querySelector('[aria-current]')
      if (!target) return marker.width(0)
      const r = target.getBoundingClientRect()
      marker.x(r.left - nav.getBoundingClientRect().left).width(r.width)
    }
    const point = e => place(e.target)
    const reset = () => place(null)
    const resize = new ResizeObserver(reset)
    resize.observe(nav)
    nav.addEventListener('pointerover', point)
    nav.addEventListener('focusin', point)
    nav.addEventListener('pointerleave', reset)
    nav.addEventListener('focusout', reset)
    return () => {
      resize.disconnect()
      nav.removeEventListener('pointerover', point)
      nav.removeEventListener('focusin', point)
      nav.removeEventListener('pointerleave', reset)
      nav.removeEventListener('focusout', reset)
      marker.revert()
    }
  }, [open, route, processActive])
}

export function useMagnets(url) {
  useAnimation(() => {
    const buttons = new Map()
    function move(e) {
      if (e.pointerType !== 'mouse') return
      const button = e.target.closest('header .talk, main .actions .btn, .rates .btn, main .more')
      if (!button) return
      if (!buttons.has(button)) {
        const magnet = createAnimatable(button, { x: 260, y: 260, ease: 'outQuad' })
        const reset = () => magnet.x(0).y(0)
        button.addEventListener('pointerleave', reset)
        buttons.set(button, { magnet, reset })
      }
      const rect = button.getBoundingClientRect()
      buttons.get(button).magnet.x(((e.clientX - rect.left) / rect.width - 0.5) * 16)
        .y(((e.clientY - rect.top) / rect.height - 0.5) * 10)
    }
    document.addEventListener('pointermove', move)
    return () => {
      document.removeEventListener('pointermove', move)
      for (const [button, { magnet, reset }] of buttons) {
        button.removeEventListener('pointerleave', reset)
        magnet.revert()
      }
    }
  }, [url])
}

export function expandProject(dialog, origin) {
  if (!origin || preference().matches) return
  const source = origin.getBoundingClientRect()
  const dest = dialog.getBoundingClientRect()
  const panel = animate(dialog, {
    x: [source.left - dest.left + (source.width - dest.width) / 2, 0],
    y: [source.top - dest.top + (source.height - dest.height) / 2, 0],
    scaleX: [source.width / dest.width, 1],
    scaleY: [source.height / dest.height, 1],
    duration: 520, ease: 'outQuart',
  })
  const details = animate(dialog.querySelectorAll('.details > *'), {
    y: [18, 0], opacity: [0, 1], delay: stagger(42, { start: 160 }),
    duration: 340, ease: 'outCubic',
  })
  const media = preference()
  const clear = () => {
    media.removeEventListener('change', clear)
    panel.revert()
    details.revert()
  }
  media.addEventListener('change', clear)
  return clear
}

// Scrub a paused Anime.js animation without intercepting scroll or touch events.
export function scrub(element, state, properties, progress, render) {
  const media = preference()
  const sequence = animate(state, {
    ...properties, duration: 1000, ease: 'linear', autoplay: false,
  })
  let frame
  const sync = () => {
    frame = null
    const fraction = media.matches ? 0 : Math.max(0, Math.min(1, progress(element.getBoundingClientRect())))
    sequence.seek(fraction * 1000)
    render()
  }
  const request = () => { if (frame == null) frame = requestAnimationFrame(sync) }
  const observer = new ResizeObserver(request)
  observer.observe(element)
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request)
  media.addEventListener('change', request)
  request()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll', request)
    window.removeEventListener('resize', request)
    media.removeEventListener('change', request)
    sequence.cancel()
  }
}
