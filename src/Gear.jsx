import React, { useState, useRef } from 'react'
import { Link2 } from 'lucide-react'
import SpecsLink from './SpecsLink'
import { modelFor } from './gearData'
import { Stage, Thumb } from './GearStage'
import Pairing from './Pairing'

export default function Gear({ pair, ...props }) {
  return pair ? <Pairing pair={pair} {...props} /> : <Collection {...props} />
}

function Collection({ items, kits, onPair, onPick }) {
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
  const canPair = kits.some(kit => kit.row.id === active.id ||
    kit.lenses.some(lens => lens.row.id === active.id))
  return (
    <section ref={display} className="gear-display" aria-label="Interactive equipment collection">
      <div className="gear-panels">
        <Stage key={model.id} model={model} title={active.title} />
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
          {canPair && (
            <button className="pair-from-item" onClick={() => onPair(active)}>
              <Link2 size={18} /> Pair with a {active.type === 'Camera' ? 'lens' : 'camera'}
            </button>
          )}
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
                onPick(row.id)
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
                <Thumb key={m.id} model={m} />
              )}
              <span>
                <small>{m.brand}</small>
                <b>{row.title === m.title ? m.label : row.title}</b>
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
