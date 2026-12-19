import { scrub } from './cinematic'
import React, { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  FileText,
  Clapperboard,
  SlidersHorizontal,
  PackageCheck,
} from 'lucide-react'
import Scene from './ProductionScene'
import './production.css'

const steps = [
  [0, 'Brief', 'We agree on the story, mood and shot list.', FileText],
  [
    4.6,
    'Shoot',
    'Our crew captures the scenes and sound on set.',
    Clapperboard,
  ],
  [
    9,
    'Edit',
    'We cut the footage, grade the colour and refine the mix with your feedback.',
    SlidersHorizontal,
  ],
  [
    13.5,
    'Deliver',
    'You get the final film and exports sized for your platforms.',
    PackageCheck,
  ],
]
const duration = 19

const ramp = (t, start, end) =>
  Math.max(0, Math.min(1, (t - start) / (end - start)))
const ease = (...args) => {
  const p = ramp(...args)
  return p * p * (3 - 2 * p)
}
function player(el) {
  const attr = (name, field = 'transform') => {
    const item = el.querySelector('[data-' + name + ']')
    return (value) => item.setAttribute(field, value)
  }
  const pan = attr('camera'),
    incoming = attr('input'),
    outgoing = attr('output'),
    lift = attr('box')
  const progress = attr('meter', 'width'),
    lens = attr('lens'),
    head = attr('playhead')
  const label = el.querySelector('[data-state]')
  const belts = el.querySelectorAll('[data-belt]'),
    rings = el.querySelectorAll('[data-ring]'),
    icons = el.querySelectorAll('[data-icon]')
  const tracks = el.querySelectorAll('.production-fill')
  const travel = (x, z = 40) => 'translate(' + x + ' ' + (x * 0.5 - z) + ')'
  let last = -1
  return (t) => {
    const index = steps.findLastIndex(([start]) => start <= t)
    const a = ease(t, 3.2, 6.2),
      b = ease(t, 12.3, 15.7)
    const x = 32 + 472 * a + 496 * b
    const y = x * 0.5 - 80 - 6 * a + 34 * b
    const zoom = 1.37 - 0.18 * a + 0.1 * ease(t, 8, 10) + 0.21 * b
    pan(
      'translate(360 260) scale(' + zoom + ') translate(' + -x + ' ' + -y + ')',
    )
    incoming(travel(480 * ease(t, 2.4, 6.3), 40 + 32 * (1 - ease(t, 0, 1.4))))
    const exit = ease(t, 12, 16.4)
    outgoing(travel(494 + 506 * exit))
    lift('translate(0 ' + -22 * Math.sin(Math.PI * ease(t, 17, 18.9)) + ')')
    const movement = 480 * ease(t, 2.4, 6.3) + 506 * exit
    belts.forEach((node) => node.setAttribute('x', (movement % 14) - 14))
    rings.forEach((item, i) =>
      item.setAttribute('opacity', ease(t, 16 + i * 0.38, 16.5 + i * 0.38)),
    )
    const fraction = ramp(t, steps[index][0], steps[index + 1]?.[0] ?? duration)
    const cut = t < 9 ? ramp(t, 5.8, 8.85) : ramp(t, 9, 12.3)
    progress(130 * cut)
    head('translate(' + (cut * 130 - 65) + ' 0)')
    lens('rotate(' + cut * 180 + ')')
    if (index !== last) {
      label.textContent = index < 2 ? 'Recording' : 'Editing'
      icons.forEach((node, i) =>
        node.setAttribute('color', i <= index ? '#ffc231' : '#999594'),
      )
      last = index
    }
    tracks.forEach(
      (node, i) =>
        (node.style.transform =
          'scaleX(' + (i < index ? 1 : i === index ? fraction : 0) + ')'),
    )
    return index
  }
}

export default function ProductionLine() {
  const section = useRef(null),
    time = useRef(0)
  const [follow, setFollow] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [stage, setStage] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [inView, setInView] = useState(false)
  const [finished, setFinished] = useState(false)
  const draw = useRef(null)
  useEffect(() => {
    draw.current = player(section.current)
    draw.current(time.current)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => {
      if (media.matches) {
        setFollow(false)
        setPlaying(false)
      }
    }
    media.addEventListener('change', stop)
    const watch = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= 0.35),
      { threshold: 0.35 },
    )
    watch.observe(section.current.querySelector('.production-frame'))
    return () => {
      watch.disconnect()
      media.removeEventListener('change', stop)
    }
  }, [])
  useEffect(() => {
    if (!inView || !playing) return
    let id, previous
    function frame(now) {
      time.current = Math.min(
        duration,
        time.current + Math.min(0.1, (now - (previous ?? now)) / 1000),
      )
      previous = now
      setStage(draw.current(time.current))
      if (time.current >= duration) {
        setPlaying(false)
        setFinished(true)
      } else id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [inView, playing])
  useEffect(() => {
    if (!follow) return
    const track = section.current.parentElement
    const playhead = { seconds: 0 }
    return scrub(track, playhead, { seconds: duration }, rect => {
      const extra = rect.height - section.current.offsetHeight
      return extra > 0
        ? (92 - rect.top) / extra
        : (innerHeight * 0.66 - rect.top) / (rect.height + innerHeight * 0.15)
    }, () => {
      time.current = playhead.seconds
      setStage(draw.current(time.current))
      setFinished(time.current >= duration)
    })
  }, [follow])
  function seek(t) {
    time.current = t
    setFinished(false)
    setStage(draw.current(t))
  }
  const Control = finished ? RotateCcw : playing ? Pause : Play
  return (
    <div className="process-track">
    <section
      className="wrap production"
      id="process"
      ref={section}
      aria-labelledby="production-title"
    >
      <div className="production-title">
        <p className="eyebrow">Our process</p>
        <h2 id="production-title">
          From brief <br />
          to <em>final cut</em>
        </h2>
      </div>
      <div className="production-frame">
        <Scene />
        <button className="scroll-mode" aria-pressed={follow}
          onClick={() => { setPlaying(false); setFollow(!follow) }}>
          {follow ? 'Scroll to explore' : 'Follow scroll'}
        </button>
        <button
          className="production-toggle"
          aria-label={
            (finished ? 'Replay' : playing ? 'Pause' : 'Play') +
            ' production animation'
          }
          onClick={() => {
            setFollow(false)
            if (finished) seek(0)
            setPlaying(!playing)
          }}
        >
          <Control size={19} fill={finished ? 'none' : 'currentColor'} />
        </button>
      </div>
      <div
        className="production-steps"
        role="group"
        aria-label="View a production stage"
      >
        {steps.map(([, name, copy, Icon], i) => (
          <button
            key={name}
            aria-pressed={i === stage}
            onClick={() => {
              setFollow(false)
              setPlaying(false)
              seek([1.8, 7, 10.6, 17.9][i])
            }}
          >
            <Icon size={22} />
            <span>{name}</span>
            <span className="production-copy">{copy}</span>
            <span className="production-fill" />
          </button>
        ))}
      </div>
    </section>
    </div>
  )
}
