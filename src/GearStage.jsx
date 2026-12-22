import { animate, eases } from 'animejs'
import { scrub } from './cinematic'
import { reducedMotion } from './motion'
import React, { useState, useEffect, useRef } from 'react'
import {
  RotateCcw,
  Unplug,
  Link2,
  Repeat2,
  Layers,
  ChevronLeft,
  ChevronRight,
  Rotate3d,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { createAssembly } from './meshes/assembly'
import { construct } from './gearMeshes'
import { createView } from './turntable'

function createRenderer(el, model, micOnly = false) {
  const { id, body } = model
  const mesh = construct(id, body, model.optic, micOnly)
  const draw = createView(el, mesh, { fit: !!model.view })
  if (model.view) {
    const [yaw, pitch] = model.view
    return (width, height, angle = 0, tilt = 0, spread = 0, zoom = 1) =>
      draw(width, height, yaw + angle + .3 * spread, pitch + tilt, spread, zoom)
  }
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
export function Thumb({ model }) {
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
export function Stage({ model, title, pair }) {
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
    const render = pair ? createAssembly(el, pair) : createRenderer(el, model, micOnly)
    // Seek Anime.js on the viewer's frame clock so a slow device still shows
    // the locking motion. Reversing mid-flight continues from the same pose.
    const mount = { separation: 0 }
    const track = pair && animate(mount, {
      separation: 1, ease: 'inOutSine', duration: 1100, autoplay: false,
    })
    let position = track && !reducedMotion.matches ? track.duration : 0
    let replay = false
    let yaw = reducedMotion.matches || pair ? 0 : -0.34,
      pitch = 0,
      spread = view === 'Case' ? -1 : 0,
      from = spread,
      elapsed = 0,
      baseScale = 1,
      scale = 1,
      goal = spread,
      goalScale = 1
    let wasReduced = reducedMotion.matches,
      auto = false,
      enter = !reducedMotion.matches && !pair,
      drag = null,
      visible = true,
      frame,
      last = 0
    const orbit = { turn: 0, tilt: 0, dolly: 0 }
    let manual = !!pair
    const release = !pair && scrub(el, orbit, { turn: 2.65, tilt: -0.32, dolly: 0.1 },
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
      // Check the preference before advancing a running spin. An explicit
      // press of Spin while already in reduced motion remains user controlled.
      const reduce = reducedMotion.matches
      if (reduce && !wasReduced && auto) stop()
      wasReduced = reduce
      const ease = reduce ? 1 : 1 - Math.exp(-dt / 108)
      if (enter) {
        yaw = reduce ? 0 : yaw * (1 - ease * .67)
        if (Math.abs(yaw) < 0.003) {
          yaw = 0
          enter = false
        }
      }
      if (auto) yaw += 0.00046 * dt
      if (track) {
        if (reduce) {
          replay = false
          position = goal * track.duration
        } else if (goal || replay) {
          position = Math.min(track.duration, position + dt)
          if (position === track.duration) replay = false
        } else {
          position = Math.max(0, position - dt)
        }
        track.seek(position)
        spread = mount.separation
      } else if (reduce) {
        // Restart any later easing from the settled pose, even after a mid-flight toggle.
        spread = goal
        from = goal
        elapsed = 0
      } else if (kit || model.view) {
        // Ease the components apart as a unit, including a reversal mid-motion.
        const duration = Math.max(1, 620 * Math.abs(goal - from))
        elapsed += dt
        spread = from + (goal - from) * eases.inOutSine(Math.min(elapsed / duration, 1))
      } else {
        spread += (goal - spread) * ease
      }
      if (!track && Math.abs(goal - spread) < .004) spread = goal
      scale += (goalScale - scale) * ease
      const changing =
        enter ||
        auto ||
        (track ? replay || position !== goal * track.duration : Math.abs(goal - spread) > 0.004) ||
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
      replay = false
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
      replay() {
        reset()
        replay = true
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
    function onMotionChange(event) {
      if (event.matches && auto) stop()
      schedule()
    }
    reducedMotion.addEventListener('change', onMotionChange)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      track?.cancel()
      if (!manual) release()
      sizing.disconnect()
      observer.disconnect()
      reducedMotion.removeEventListener('change', onMotionChange)
    }
  }, [model.id, micOnly, pair?.lens.model.id])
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
  const subject = pair ? pair.lens.row.title + (expanded ? ' detached' : ' mounted') :
    kit ? kitLabel : micOnly ? 'transmitter' : ''
  const expandLabel = kit ? (expanded ? 'Dock kit' : 'Expanded view') :
    (expanded ? 'Reassemble' : 'Exploded view')
  return (
    <div className={'gear-stage' + (hasKit ? ' mic-stage' : pair ? ' pair-stage' : model.view ? ' equipment-stage' : '')}>
      <div className="gear-halo" aria-hidden="true" />
      {pair ? (
        <button className="pair-replay" onClick={() => act('replay')}>
          <Repeat2 size={18} /> Replay mount
        </button>
      ) : hasKit ? (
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
          [title, subject, '3D illustration. Drag or use arrow keys to rotate. Home resets.']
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
          {pair ? (
            expanded ? <><Link2 /> Mount lens</> : <><Unplug /> Detach lens</>
          ) : <><Layers /> {expandLabel}</>}
        </button>
      </div>
    </div>
  )
}
