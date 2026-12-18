import { eases } from 'animejs'
import { scrub } from './cinematic'
import React, { useState, useEffect, useRef } from 'react'
import {
  RotateCcw,
  Layers,
  ChevronLeft,
  ChevronRight,
  Rotate3d,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import SpecsLink from './SpecsLink'
import { modelFor } from './gearData'
import { construct } from './gearMeshes'
import { createView } from './turntable'

function createRenderer(el, model, micOnly = false) {
  const { id, body } = model
  const mesh = construct(id, body, model.optic, micOnly)
  const draw = createView(el, mesh)
  if (id === 'dji-mic-mini-2' && !micOnly) {
    return (width, height, angle = 0, tilt = 0, spread = 0, zoom = 1) => {
      const lift = Math.max(0, spread)
      const closed = Math.max(0, -spread)
      // Fit the kit independently in each direction, including room for zoom.
      const widthNeeded = 147 + 30 * lift - 4 * closed
      const heightNeeded = 132 + 59 * lift - 22 * closed
      const unit = Math.min(width / widthNeeded, height / heightNeeded)
      draw(width, height, angle + .34 - .16 * lift, tilt + .36 - .13 * lift,
        spread, unit * zoom)
    }
  }
  const lens = model.type === 'Lenses'
  const size = model.optic?.size ?? body?.size ?? { 'dji-mic-mini-2': 164, zve10: 158, z50ii: 187, n50: 154, t1770: 186, s35: 177 }[id]
  return function (width, height, angle = 0, tilt = 0, spread = 0, zoom = 1) {
    draw(
      width,
      height,
      (lens ? 0.82 : 0.42) + angle + (lens ? 0.46 : 0.64) * spread,
      (lens ? 0.34 : 0.235) + tilt,
      spread,
      (Math.min(width, height * 1.36) / size) * zoom / (1 + spread * .43),
    )
  }
}

const thumbnails = new Map()
function Thumb({ model }) {
  const container = useRef(null)
  const [url, set] = useState(thumbnails.get(model.id))
  useEffect(() => {
    if (url) return
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watch.disconnect()
      if (!thumbnails.has(model.id)) {
        const canvas = document.createElement('canvas')
        createRenderer(canvas, model)(212, 168)
        thumbnails.set(model.id, canvas.toDataURL('image/png'))
      }
      set(thumbnails.get(model.id))
    }, { rootMargin: '120px' })
    watch.observe(container.current)
    return () => watch.disconnect()
  }, [model, url])
  return <span ref={container} className="gear-thumb">{url && <img src={url} alt="" />}</span>
}
function Stage({ model }) {
  const hasKit = model.id === 'dji-mic-mini-2'
  const [view, setView] = useState('Kit')
  const micOnly = view === 'Mic'
  const kit = hasKit && !micOnly
  const canvas = useRef(),
    controls = useRef()
  const [expanded, setExpand] = useState(false),
    [spin, setSpin] = useState(false),
    [zoom, setZoom] = useState(false)
  useEffect(() => {
    const el = canvas.current
    const render = createRenderer(el, model, micOnly)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let yaw = reduce.matches ? 0 : -0.34,
      pitch = 0,
      spread = view === 'Case' ? -1 : 0,
      from = spread,
      elapsed = 0,
      baseScale = 1,
      scale = 1,
      goal = spread,
      goalScale = 1
    let auto = false,
      enter = !reduce.matches,
      drag = null,
      visible = true,
      frame,
      last = 0
    const orbit = { turn: 0, tilt: 0, dolly: 0 }
    let manual = false
    const release = scrub(el, orbit, { turn: 2.65, tilt: -0.32, dolly: 0.1 },
      // Keep the front three-quarter pose while the full viewer is in sight.
      rect => (80 - rect.top) / (80 + rect.height * 0.85),
      () => { if (!manual) schedule() },
    )
    function takeControl() {
      if (manual) return
      yaw += orbit.turn
      pitch += orbit.tilt
      // Manual zoom starts and returns to the framing reached by scrolling.
      baseScale = 1 + orbit.dolly
      scale = goalScale = baseScale
      manual = true
      release()
    }
    function draw(t) {
      const dt = last ? Math.min(64, t - last) : 16
      last = t
      const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / 108)
      if (enter) {
        yaw += -yaw * ease * 0.67
        if (Math.abs(yaw) < 0.003) {
          yaw = 0
          enter = false
        }
      }
      if (auto) yaw += 0.00046 * dt
      if (kit && !reduce.matches) {
        // Allow time to clear the lid before raising the contents.
        const duration = Math.max(1, 620 * Math.abs(goal - from))
        elapsed += dt
        spread = from + (goal - from) * eases.inOutSine(Math.min(elapsed / duration, 1))
      } else {
        spread += (goal - spread) * ease
      }
      if (Math.abs(goal - spread) < .004) spread = goal
      scale += (goalScale - scale) * ease
      const changing =
        enter ||
        auto ||
        Math.abs(goal - spread) > 0.004 ||
        Math.abs(goalScale - scale) > 0.004
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      const dpr = Math.min(
        changing || drag ? 1 : 2.4,
        (changing || drag ? 620 : 1480) / Math.max(w, h),
      )
      render(
        Math.round(w * dpr),
        Math.round(h * dpr),
        yaw + (manual ? 0 : orbit.turn),
        pitch + (manual ? 0 : orbit.tilt),
        spread,
        scale + (manual ? 0 : orbit.dolly),
      )
      if (visible && changing) frame = requestAnimationFrame(draw)
    }
    function schedule() {
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(draw)
    }
    const stop = () => {
      takeControl()
      auto = false
      enter = false
      setSpin(false)
    }
    function moveTo(next) {
      from = spread
      elapsed = 0
      goal = next
      setExpand(goal === 1)
      schedule()
    }
    const clamp = (v) => Math.max(-1.35, Math.min(0.99, v))
    function reset(next = micOnly ? 'Mic' : 'Kit') {
      stop()
      yaw = pitch = 0
      baseScale = goalScale = 1
      if (hasKit) setView(next)
      setZoom(false)
      moveTo(next === 'Case' ? -1 : 0)
    }
    controls.current = {
      begin(e) {
        if (!e.isPrimary || e.button !== 0) return
        stop()
        el.setPointerCapture(e.pointerId)
        drag = [e.clientX, e.clientY, yaw, pitch]
      },
      move(e) {
        if (!drag || !el.hasPointerCapture(e.pointerId)) return
        yaw = drag[2] + ((e.clientX - drag[0]) * 5.2) / el.clientWidth
        pitch = clamp(drag[3] + ((e.clientY - drag[1]) * 3) / el.clientHeight)
        schedule()
      },
      end() {
        drag = null
        schedule()
      },
      step(x, y = 0) {
        stop()
        yaw += x
        pitch = clamp(pitch + y)
        schedule()
      },
      spin() {
        takeControl()
        enter = false
        auto = !auto
        setSpin(auto)
        schedule()
      },
      expand() {
        takeControl()
        if (kit) setView('Kit')
        moveTo(goal === 1 ? 0 : 1)
      },
      zoom() {
        takeControl()
        goalScale = goalScale === baseScale ? 1.17 : baseScale
        setZoom(goalScale > baseScale)
        schedule()
      },
      reset,
    }
    const sizing = new ResizeObserver(schedule)
    sizing.observe(el)
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      schedule()
    })
    observer.observe(el)
    reduce.addEventListener('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      if (!manual) release()
      sizing.disconnect()
      observer.disconnect()
      reduce.removeEventListener('change', schedule)
    }
  }, [model.id, micOnly])
  const act = (method, ...args) => controls.current?.[method](...args)
  function keydown(e) {
    const keys = {
      ArrowLeft: [-0.28],
      ArrowRight: [0.28],
      ArrowUp: [0, -0.21],
      ArrowDown: [0, 0.21],
    }
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault()
      act('step', ...keys[e.key])
    }
    if (e.key === 'Home') act('reset')
  }
  const kitLabel = expanded ? 'expanded kit' : view === 'Case' ? 'closed case' : 'open charging kit'
  const subject = kit ? kitLabel : micOnly ? 'transmitter' : ''
  const expandLabel = kit ? (expanded ? 'Dock kit' : 'Expanded view') :
    (expanded ? 'Reassemble' : 'Exploded view')
  return (
    <div className={hasKit ? 'gear-stage mic-stage' : 'gear-stage'}>
      <div className="gear-halo" aria-hidden="true" />
      {hasKit ? (
        <div className="kit-views" role="group" aria-label="DJI Mic Mini 2 views">
          {['Case', 'Kit', 'Mic'].map(name => (
            <button key={name} aria-pressed={name === view}
              onClick={() => act('reset', name)}>{name}</button>
          ))}
        </div>
      ) : (
        <div className="viewer-tag">
          <Rotate3d size={18} />
          Interactive 3D
        </div>
      )}
      <div className="stage-tools">
        <button
          aria-label={zoom ? 'Zoom out' : 'Zoom in'}
          title={zoom ? 'Zoom out' : 'Zoom in'}
          onClick={() => act('zoom')}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
        <button
          aria-label="Reset view"
          title="Reset view"
          onClick={() => act('reset')}
        >
          <RotateCcw />
        </button>
      </div>
      <canvas
        tabIndex={0}
        aria-label={
          [model.title, subject, '3D illustration. Drag or use arrow keys to rotate. Home resets.']
            .filter(Boolean).join(' ')
        }
        ref={canvas}
        onPointerDown={(e) => act('begin', e)}
        onPointerMove={(e) => act('move', e)}
        onLostPointerCapture={() => act('end')}
        onKeyDown={keydown}
      />
      <div className="view-controls">
        <button aria-label="Rotate left" onClick={() => act('step', -0.42)}>
          <ChevronLeft />
        </button>
        <button
          className="turn"
          aria-label={spin ? 'Pause rotation' : 'Start rotation'}
          aria-pressed={spin}
          onClick={() => act('spin')}
        >
          {spin ? <Pause /> : <Play />}
          <span>{spin ? 'Pause' : 'Spin'}</span>
        </button>
        <button aria-label="Rotate right" onClick={() => act('step', 0.42)}>
          <ChevronRight />
        </button>
        <button
          className="explode"
          aria-pressed={expanded}
          onClick={() => act('expand')}
        >
          <Layers />
          {expandLabel}
        </button>
      </div>
    </div>
  )
}

export default function Gear({ items }) {
  const [selected, pick] = useState(() => new URLSearchParams(location.search).get('model'))
  const display = useRef(null)
  const order = ['Sony', 'Nikon', 'Canon']
  const ordered = [...items].sort((a, b) => {
    if (a.type !== b.type) return a.type.localeCompare(b.type)
    if (a.type !== 'Lenses') return 0
    const left = modelFor(a), right = modelFor(b)
    return order.indexOf(left.system) - order.indexOf(right.system) ||
      parseInt(left.label, 10) - parseInt(right.label, 10)
  })
  const active = ordered.find((x) => x.id === selected) || ordered[0]
  const model = modelFor(active)
  return (
    <section ref={display} className="gear-display" aria-label="Interactive equipment collection">
      <div className="gear-panels">
        <Stage key={model.id} model={model} />
        <div className="gear-info" key={'info-' + active.id} aria-live="polite">
          <div className="gear-category">{model.family}</div>
          <h2>{active.title}</h2>
          <p>{active.text}</p>
          <dl>
            {model.specs.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <SpecsLink device={active} model={model} />
        </div>
      </div>
      <div className="gear-picker" role="group" aria-label="Select a 3D model">
        {ordered.map((row) => {
          const m = modelFor(row)
          return (
            <button
              key={row.id}
              aria-label={row.title}
              aria-pressed={active.id === row.id}
              onClick={(e) => {
                pick(row.id)
                const button = e.currentTarget,
                  strip = button.parentElement
                const stage = display.current.querySelector('.gear-stage')
                const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant' : 'smooth'
                if (stage.getBoundingClientRect().top < 100) {
                  stage.scrollIntoView({ behavior, block: 'start' })
                }
                if (strip.scrollWidth > strip.clientWidth)
                  strip.scrollTo({
                    left:
                      button.offsetLeft -
                      strip.offsetLeft -
                      (strip.clientWidth - button.clientWidth) / 2,
                    behavior,
                  })
              }}
            >
              {row.image ? (
                <span className="gear-thumb">
                  <img src={row.image} alt="" />
                </span>
              ) : (
                <Thumb model={m} />
              )}
              <span>
                <small>{m.brand}</small>
                <b>{m.label}</b>
              </span>
            </button>
          )
        })}
      </div>
      <p className="model-note">
        Drag to rotate or use the arrow keys. The 3D views illustrate the
        exterior and show simplified layers.
      </p>
    </section>
  )
}
