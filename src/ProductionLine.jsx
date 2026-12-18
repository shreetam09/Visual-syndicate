import { scrub } from './cinematic'
import React, { memo, useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  FileText,
  Clapperboard,
  SlidersHorizontal,
  PackageCheck,
} from 'lucide-react'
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
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const paint = (name) => 'url(#vs-' + name + ')'
const floor = 'matrix(1 .5 -1 .5 0 0)'
const front = 'matrix(1 .5 0 1 0 0)'
const side = 'matrix(1 -.5 0 1 0 0)'
const palettes = {
  casing: ['#151518', '#3d3c3c', '#0a0a0c', '#161619', '#040405', '#252424'],
  bevel: [
    '#69696a',
    '#222124',
    '#585659',
    '#cecbc2',
    '#403f40',
    '#272627',
    '#8c8780',
  ],
  panel: ['#353437', '#242327', '#131215'],
  steel: [
    '#222124',
    '#979596',
    '#f7f4ef',
    '#605f62',
    '#242428',
    '#777477',
    '#dfdcd7',
  ],
  strip: [
    '#b15d00',
    '#ffe498',
    '#ffb524',
    '#fff9d2',
    '#ee9313',
    '#a34700',
    '#ffd34a',
  ],
  gold: ['#c67300', '#ffe265', '#ffc025', '#e79500'],
  darkGold: ['#814100', '#c27700', '#f9bd1b', '#a25500'],
  lens: ['#070609', '#242328', '#030303', '#3e3c3d', '#09090b'],
  glass: ['#65310b', '#ffb019', '#fff3a5', '#fb8500', '#6b3102'],
  glare: ['#fff6da00', '#fff6da11', '#fff6da00', '#fff6da22', '#fff6da00'],
}
function Materials() {
  return (
    <defs>
      {Object.entries(palettes).map(([key, stops]) => (
        <linearGradient
          id={'vs-' + key}
          key={key}
          x2="100%"
          y2={['panel', 'lens', 'glare'].includes(key) ? '100%' : '0%'}
        >
          {stops.map((color, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      {Object.entries({
        light: ['#ffb509', '#ff8c0000'],
        shade: ['#000', '#0000'],
        optic: [
          '#090b10',
          '#17161e',
          '#35271d',
          '#0c0b13',
          '#171722',
          '#040408',
        ],
      }).map(([key, stops]) => (
        <radialGradient key={key} id={'vs-' + key}>
          {stops.map((color, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />
          ))}
        </radialGradient>
      ))}
      <pattern
        width="20"
        height="20"
        patternUnits="userSpaceOnUse"
        id="vs-grid"
      >
        <path d="M0 20V0H20" fill="none" stroke="#fff" strokeOpacity=".14" />
      </pattern>
      <pattern width="5" height="5" patternUnits="userSpaceOnUse" id="vs-ribs">
        <path d="M0 0V5" stroke="#111" strokeWidth="3" />
      </pattern>
      <pattern
        width="14"
        height="76"
        patternUnits="userSpaceOnUse"
        id="vs-belt"
      >
        <rect width="14" height="76" fill="#080708" />
        <rect width="12" height="76" fill={paint('panel')} />
        <path d="M1 0V76" stroke="#555254" />
      </pattern>
    </defs>
  )
}

// Each local object uses the same isometric floor and two upright face projections.
function Slab({ r = 92, h = 40, top = 'panel', body = 'casing', band = true }) {
  const w = 2 * r
  const corner = Math.min(17, r * 0.22)
  const edge = 2 * r - corner * (2 - Math.SQRT2)
  const face = (y, fill, stroke = 'none') => (
    <rect
      x={-r}
      y={-r}
      width={w}
      height={w}
      rx={corner}
      transform={'translate(0 ' + y + ') ' + floor}
      fill={paint(fill)}
      stroke={stroke}
    />
  )
  return (
    <>
      {face(0, body)}
      <rect x={-edge} y={-h} width={2 * edge} height={h} fill={paint(body)} />
      {band && (
        <>
          {face(-h + 12, 'strip')}
          <rect
            x={-edge}
            y={-h + 6}
            width={2 * edge}
            height="6"
            fill={paint('strip')}
          />
          {face(-h + 8, 'casing')}
          {face(-h + 6, 'strip')}
          {face(-h + 5, 'casing')}
        </>
      )}
      {face(-h + 2, 'bevel')}
      {face(-h, top, '#080808')}
    </>
  )
}
function Belt() {
  return (
    <g transform={floor}>
      <rect x="70" y="-41" width="365" height="82" fill="#000" />
      <svg x="74" y="-37" width="354" height="74" overflow="hidden">
        <rect data-belt="" width="392" height="76" fill={paint('belt')} />
      </svg>
      {[-41, 37].map((y) => (
        <rect
          key={y}
          x="72"
          y={y}
          width="360"
          height="4"
          fill={paint('steel')}
        />
      ))}
      <rect x="72" y="-41" width="360" height="82" fill={paint('glare')} />
    </g>
  )
}
function Dock({ finish = false }) {
  return (
    <>
      <Slab />
      <g transform="translate(0 -40)">
        <g transform={floor}>
          <rect
            x="-85"
            y="-85"
            width="170"
            height="170"
            rx="14"
            fill="#1d1d20"
            stroke="#060608"
            strokeWidth="2"
          />
          <rect
            x="-81"
            y="-81"
            width="162"
            height="162"
            rx="12"
            fill={paint('grid')}
          />
          {[-70, 70].flatMap((x) =>
            [-70, 70].map((y) => (
              <path
                key={x + '-' + y}
                d="M-5 0H5M0 -5V5"
                transform={'translate(' + x + ' ' + y + ')'}
                stroke="#f8ecd6"
                strokeWidth="1.6"
              />
            )),
          )}
          {finish ? (
            repeat(3, (i) => (
              <rect
                key={i}
                data-ring=""
                x={-43 - 8 * i}
                y={-43 - 8 * i}
                width={86 + 16 * i}
                height={86 + 16 * i}
                fill="none"
                rx="10"
                stroke="#ffbc31"
                strokeWidth="2"
              />
            ))
          ) : (
            <rect
              x="-34"
              y="-60"
              width="68"
              height="120"
              rx="6"
              stroke="#474448"
              fill="#09090a"
            />
          )}
          <rect
            x="-84"
            y="-84"
            width="168"
            height="168"
            fill={paint('glare')}
            rx="14"
          />
        </g>
        <ellipse
          cx="0"
          cy="0"
          rx="152"
          ry="75"
          fill={paint('light')}
          opacity=".15"
        />
      </g>
      <g transform={'translate(-155 2) ' + front}>
        <text fill="#f0e8d9" fontWeight="800" fontSize="10" letterSpacing="2">
          {finish ? 'DELIVERY' : 'PRE-PRODUCTION'}
        </text>
      </g>
      <g transform={'translate(64 38) ' + side}>
        <rect width="64" height="7" rx="3" fill="#020205" stroke="#565253" />
        <path d="M6 3H58" stroke="#ffbf28" strokeWidth="2" />
      </g>
    </>
  )
}
function Monitor() {
  return (
    <g transform="translate(92 -104)">
      <g transform={front}>
        <rect
          x="-99"
          y="-86"
          width="204"
          height="113"
          rx="11"
          fill={paint('bevel')}
        />
        <rect
          x="-104"
          y="-81"
          width="204"
          height="113"
          rx="11"
          fill="#080809"
          stroke="#424146"
          strokeWidth="2"
        />
        <rect x="-98" y="-75" width="192" height="101" rx="8" fill="#100f12" />
        <text
          x="-86"
          y="-51"
          fill="#fff7e4"
          fontWeight="800"
          letterSpacing="2"
          fontSize="11"
        >
          VISUAL SYNDICATE
        </text>
        <circle cx="80" cy="-55" r="3" fill="#faba20" />
        <path d="M-86 -40H82" stroke="#514d46" />
        {[FileText, Clapperboard, SlidersHorizontal, PackageCheck].map(
          (Icon, i) => (
            <g
              key={i}
              data-icon=""
              transform={'translate(' + (i * 44 - 85) + ' -28)'}
            >
              <rect
                width="35"
                height="35"
                rx="6"
                fill="#1c1b1d"
                stroke="currentColor"
              />
              <Icon x="7" y="7" size="21" strokeWidth="1.5" />
            </g>
          ),
        )}
        <rect
          x="-98"
          y="-75"
          width="192"
          height="101"
          rx="8"
          fill={paint('glare')}
        />
      </g>
    </g>
  )
}
function Optics() {
  return (
    <g transform={'translate(-102 -34) ' + front}>
      {repeat(10, (i) => (
        <circle
          key={i}
          cx={-i * 4}
          cy={i * 4}
          r={i < 3 ? 58 : 53}
          fill={i === 3 ? paint('strip') : paint('lens')}
          stroke={i === 9 ? '#b2ada1' : '#060609'}
        />
      ))}
      <g transform="translate(-36 36)">
        <circle r="48" fill="#0d0d0e" stroke="#49484c" />
        <circle
          r="39"
          fill={paint('optic')}
          stroke="#646366"
          strokeWidth="1.8"
        />
        <circle r="34" fill="none" stroke="#ffffff22" />
        <g data-lens="">
          {repeat(8, (i) => (
            <path
              key={i}
              d="M-11 -10Q1 -25 26 -15Q9 -20 -11 -10"
              transform={'rotate(' + 45 * i + ')'}
              fill="#b68d51"
              opacity=".6"
            />
          ))}
        </g>
        <circle r="14" fill="#04040a" stroke="#2c2936" />
        <path
          d="M-30 0Q-27 -26 0 -30Q-19 -20 -30 0"
          fill="#fff4d5"
          opacity=".7"
        />
        <circle cx="-10" cy="-14" r="5" fill="#fbe9ff" opacity=".33" />
        <circle cx="17" cy="19" r="3" fill="#fabc30" opacity=".55" />
        <text
          x="0"
          y="45"
          fill="#f8ead1"
          fontSize="6"
          letterSpacing="1"
          textAnchor="middle"
        >
          VS • 35MM
        </text>
      </g>
    </g>
  )
}
function Processor() {
  return (
    <>
      <ellipse rx="370" ry="233" cy="-40" fill={paint('light')} opacity=".24" />
      <Slab r={107} h={158} body="glass" band={false} />
      {[-1, 1].map((sign) => (
        <g
          key={sign}
          transform={'translate(0 86) scale(' + sign + ' 1) ' + side}
        >
          {repeat(8, (i) => (
            <g key={i} transform={'translate(' + (i * 22 + 7) + ' -142)'}>
              <rect
                width="20"
                height="132"
                rx="3"
                fill={paint('glass')}
                stroke="#392316"
                strokeWidth=".8"
              />
              {repeat(5, (j) => (
                <path
                  key={j}
                  d={'M0 ' + (j * 22 + 22) + 'h20'}
                  stroke="#5d2c06"
                  opacity=".68"
                />
              ))}
            </g>
          ))}
          <rect
            x="1"
            y="-145"
            width="191"
            height="134"
            rx="10"
            fill={paint('glare')}
            stroke="#fff2d5"
          />
          <rect
            y="-9"
            width="192"
            height="25"
            rx="3"
            fill={paint('casing')}
            stroke="#181514"
          />
          <rect y="-172" width="192" height="28" rx="4" fill={paint('steel')} />
          <rect x="0" y="-159" width="8" height="157" fill={paint('steel')} />
        </g>
      ))}
      <g transform={'translate(102 51) ' + side}>
        <path
          d="M-51 -36V-122Q-51 -136 -37 -136H37Q51 -136 51 -122V-36Z"
          fill={paint('steel')}
        />
        <path
          d="M-42 -40V-118Q-42 -127 -33 -127H33Q42 -127 42 -118V-40Z"
          fill="#1e1007"
          stroke="#ffba25"
          strokeWidth="3"
        />
        <rect
          x="-40"
          y="-124"
          width="80"
          height="84"
          fill={paint('light')}
          opacity=".5"
        />
        <text
          x="-85"
          y="-5"
          fontWeight="900"
          fontSize="13"
          letterSpacing="2"
          fill="#ffefce"
        >
          VS
        </text>
      </g>
      <Optics />
      <g transform="translate(0 -158)">
        <Slab r={99} h={13} band={false} />
        <g transform={'translate(0 -13) ' + floor}>
          <rect
            x="-91"
            y="-91"
            width="182"
            height="182"
            rx="13"
            fill={paint('grid')}
          />
          <rect
            x="-91"
            y="-91"
            width="182"
            height="182"
            rx="13"
            fill={paint('glare')}
            stroke="#656267"
          />
          <text x="-78" y="-66" fill="#fff1d4" fontSize="11" letterSpacing="2">
            VS / STUDIO
          </text>
          {[44, 57, 70].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="-72"
              r="4"
              fill="none"
              stroke="#ffbc30"
              strokeWidth="2"
            />
          ))}
          <text
            data-state=""
            x="0"
            y="-10"
            fontSize="24"
            fontWeight="800"
            textAnchor="middle"
            fill="#fff6e0"
          >
            Recording
          </text>
          <rect
            x="-69"
            y="9"
            width="138"
            height="14"
            rx="7"
            stroke="#fff"
            strokeWidth="1.6"
            fill="#161617"
          />
          <rect data-meter="" x="-65" y="13" height="6" rx="3" fill="#ffbd22" />
          {repeat(30, (i) => (
            <path
              key={i}
              stroke="#f3c264"
              strokeWidth="2.5"
              d={
                'M' +
                (i * 4.5 - 65) +
                ' 58v-' +
                (4 + 16 * Math.sin(i * 3.5) ** 2)
              }
            />
          ))}
          <path data-playhead="" d="M0 35V65" stroke="#fff" strokeWidth="2" />
        </g>
      </g>
    </>
  )
}
function Cartridge({ final = false }) {
  const size = final ? 29 : 24
  const Icon = final ? Play : Clapperboard
  const height = final ? 54 : 16
  return (
    <>
      <Slab
        r={size}
        h={height}
        body={final ? 'darkGold' : 'casing'}
        top={final ? 'gold' : 'panel'}
      />
      <g transform={'translate(0 -' + height + ') ' + floor}>
        <rect
          x={-size + 3}
          y={-size + 3}
          width={size * 2 - 6}
          height={size * 2 - 6}
          rx="5"
          stroke={final ? '#fff2af' : '#77716b'}
          fill="none"
        />
        <Icon
          x="-14"
          y="-14"
          color={final ? '#271703' : '#ffbd23'}
          fill={final ? '#271703' : 'none'}
          size="28"
          strokeWidth="1.8"
        />
      </g>
      {final && (
        <>
          <g transform={'translate(-45 -17) ' + front}>
            <text
              fontSize="19"
              fontWeight="1000"
              letterSpacing="-1"
              fill="#1c1103"
            >
              VS
            </text>
          </g>
          <rect
            transform={'translate(9 6) ' + side}
            width="38"
            height="13"
            fill={paint('ribs')}
          />
        </>
      )}
    </>
  )
}
const Scene = memo(function Scene() {
  return (
    <svg
      viewBox="0 0 720 520"
      className="production-scene"
      aria-hidden="true"
      overflow="hidden"
    >
      <Materials />
      <defs>
        {/* The cartridge is visible only through the right-hand exit of the camera. */}
        <clipPath id="vs-exit">
          <path d="M560 196L644 154H1200V700H560Z" />
        </clipPath>
      </defs>
      <g data-camera="">
        <rect
          x="-1900"
          y="-900"
          width="3800"
          height="1800"
          fill={paint('grid')}
          opacity=".19"
          transform={floor + ' scale(3)'}
        />
        {[0, 500, 1000].map((x) => (
          <ellipse
            key={x}
            cx={x + 20}
            cy={x * 0.5 + 20}
            rx="300"
            ry="140"
            fill={paint('shade')}
          />
        ))}
        <g transform="translate(0 -40)">
          <Belt />
        </g>
        <Monitor />
        <Dock />
        <g data-input="">
          <Cartridge />
        </g>
        <g transform="translate(500 250)">
          <Processor />
          <g transform="translate(28 -26)">
            <Belt />
          </g>
        </g>
        <g transform="translate(1000 500)">
          <Dock finish />
        </g>
        <g clipPath="url(#vs-exit)">
          <g data-output="">
            <ellipse rx="73" ry="37" fill={paint('shade')} />
            <g data-box="">
              <Cartridge final />
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
})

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
