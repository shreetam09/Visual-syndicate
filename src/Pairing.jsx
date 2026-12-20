import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, CircleCheck, CirclePlus } from 'lucide-react'
import { pairingDetails, selectPair } from './lensCompatibility'
import { Stage, Thumb } from './GearStage'
import SpecsLink from './SpecsLink'

function Choice({ name, value, choices, camera, onChoose }) {
  return (
    <label className="pair-choice">
      <Thumb key={value.model.id} model={value.model} />
      <span>
        <small>{name}</small>
        <strong>{value.row.title}</strong>
      </span>
      <ChevronDown size={19} />
      <select aria-label={name} value={value.row.id}
        onChange={event => onChoose(event.target.value)}>
        {choices.map(({ row, model }) => {
          const adapter = camera && pairingDetails(camera.model, model).adapter
          return (
            <option key={row.id} value={row.id}>
              {row.title}{adapter ? ' · ' + adapter + ' adapter' : ''}
            </option>
          )
        })}
      </select>
    </label>
  )
}

export default function Pairing({ kits, start }) {
  const [selection, setSelection] = useState(start)
  const display = useRef(null)
  const pair = selectPair(kits, selection.camera, selection.lens)
  const { camera, lens, mount, adapter, note } = pair

  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('category', 'pairing')
    url.searchParams.set('model', camera.row.id)
    url.searchParams.set('lens', lens.row.id)
    history.replaceState(history.state, '', url)
  }, [camera.row.id, lens.row.id])

  function choose(cameraId, lensId) {
    const next = selectPair(kits, cameraId, lensId)
    setSelection({ camera: next.camera.row.id, lens: next.lens.row.id })
    const stage = display.current.querySelector('.gear-stage')
    if (stage.getBoundingClientRect().top < 65) {
      stage.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  return (
    <section ref={display} className="pairing" aria-label="Camera and lens pairing">
      <div className="gear-panels">
        <Stage key={JSON.stringify([camera.row.id, lens.row.id])}
          model={camera.model} pair={pair} />
        <div className="pair-panel">
          <h2>Lens <em>pairing</em></h2>
          <div className="pair-selectors">
            <Choice name="Camera body" choices={kits} value={camera}
              onChoose={id => choose(id, lens.row.id)} />
            <Choice name="Lens" choices={camera.lenses} value={lens} camera={camera}
              onChoose={id => choose(camera.row.id, id)} />
          </div>
          <div className="pair-details" aria-live="polite" aria-atomic="true">
            <div className="pair-mount">
              {adapter ? <CirclePlus size={17} /> : <CircleCheck size={17} />}
              {mount} · {adapter ? adapter + ' adapter required' : 'Direct mount'}
            </div>
            {note && <p className="pair-note">{note}</p>}
            <p>{lens.row.text}</p>
          </div>
          <div className="pair-links">
            <SpecsLink device={camera.row} model={camera.model}>Camera specs</SpecsLink>
            <SpecsLink device={lens.row} model={lens.model}>Lens specs</SpecsLink>
          </div>
        </div>
      </div>
      <div className="pair-options">
        <h3>Lenses for {camera.row.title} <span>{camera.lenses.length}</span></h3>
        <div className="gear-picker" role="group" aria-label="Available lenses">
          {camera.lenses.map(({ row, model }) => (
            <button key={row.id} aria-label={row.title}
              aria-pressed={lens.row.id === row.id}
              onClick={() => choose(camera.row.id, row.id)}>
              <Thumb model={model} />
              <span>
                <small>{model.brand}</small>
                <b>{model.label}{model.optic?.series ? ' ' + model.optic.series : ''}</b>
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="model-note">
        Drag or use the arrow keys to rotate. Home resets the view.
        Pairings illustrate mount fit. Check the specifications for camera modes and lens support.
      </p>
    </section>
  )
}
