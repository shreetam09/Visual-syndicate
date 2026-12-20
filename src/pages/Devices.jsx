import React, { useEffect, useState } from 'react'
import { Camera, Aperture, Mic, Sun, Video, Link2 } from 'lucide-react'
import { deviceUrl, pairingInventory, readPair, selectPair } from '../lensCompatibility'
import '../pairing.css'
import SpecsLink from '../SpecsLink'
import { modelFor } from '../gearData'
import { useCatalog, Eyebrow, Filters, Invite } from '../Page'

const Gear = React.lazy(() => import('../Gear'))

export default function Devices() {
  const { devices } = useCatalog()
  const pairs = pairingInventory(devices)
  const [request, setRequest] = useState(() => readPair(new URLSearchParams(location.search), devices))
  const pair = request && selectPair(pairs, request.camera, request.lens)
  const pairing = !!pair
  const cameraId = pair?.camera.row.id, lensId = pair?.lens.row.id
  function openPair(row) {
    if (pairing) return
    setRequest(row?.type === 'Lenses' ? { lens: row.id } : { camera: row?.id })
    if (row) document.querySelector('.gear-head')?.scrollIntoView({ block: 'start' })
  }
  const [selection, set] = useState(() => {
    const category = new URLSearchParams(location.search).get('category')
    return devices.find(row => row.type.toLowerCase() === category)?.type || 'All'
  })
  const filter = pairing ? null : devices.some(row => row.type === selection) ? selection : 'All'
  useEffect(() => {
    if (!request) return
    const href = deviceUrl(location.href, filter, cameraId, lensId)
    if (href !== location.href) history.replaceState(history.state, '', href)
    // Keep the last resolved pair through temporary gaps in the catalogue.
    if (cameraId && (cameraId !== request.camera || lensId !== request.lens)) {
      setRequest({ camera: cameraId, lens: lensId })
    }
  }, [request, filter, cameraId, lensId])
  const [selectedKit, setKit] = useState('All')
  const kits = ['Sony', 'Nikon', 'Canon'].filter(system =>
    devices.some(row => row.type === 'Lenses' && modelFor(row)?.system === system),
  )
  const kit = kits.includes(selectedKit) ? selectedKit : 'All'
  const icons = {
    Camera,
    Lenses: Aperture,
    Motion: Video,
    Lighting: Sun,
    Sound: Mic,
  }
  const filtered = pairing ? [] : devices.filter(row => {
    if (filter === 'All') return true
    if (row.type !== filter) return false
    return filter !== 'Lenses' || kit === 'All' || modelFor(row)?.system === kit
  })
  const items = filtered.filter(modelFor),
    other = filtered.filter((d) => !modelFor(d))
  return (
    <>
      <section className="wrap gear-page">
        <div className="gear-head">
          <div>
            <Eyebrow>Behind the camera</Eyebrow>
            <h1>
              Devices <em>& gear</em>
            </h1>
          </div>
          <Filters
            value={filter}
            onChange={value => {
              history.replaceState(history.state, '', deviceUrl(location.href, value))
              setRequest(null)
              set(value)
              setKit('All')
            }}
            items={devices.map((d) => d.type)}
          >
            {pairs.length > 0 && (
              <button className="pair-launch" aria-pressed={pairing}
                onClick={() => openPair()}>
                <Link2 size={17} /> Pair lenses
              </button>
            )}
          </Filters>
        </div>
        {filter === 'Lenses' && kits.length > 0 && (
          <div className="lens-kits" role="group" aria-label="Filter lenses by camera kit">
            <span>Camera kit</span>
            <Filters value={kit} onChange={setKit} items={kits} />
          </div>
        )}
        {(pairing || items.length > 0) && (
          <React.Suspense
            fallback={
              <p className="load-gear" role="status">
                Loading 3D models…
              </p>
            }
          >
            <Gear key={filter + kit} items={items} kits={pairs}
              pair={pair} onChoose={setRequest} onPair={openPair} />
          </React.Suspense>
        )}
        {!devices.length && <p>Contact us to plan your kit.</p>}
        {other.length > 0 && (
          <div className="other-gear">
            {items.length > 0 && (
              <h2>
                More <em>equipment</em>
              </h2>
            )}
            <div className="equipment">
              {other.map(device => {
                const { id, type, title, text, image, sample } = device
                const Icon = Object.hasOwn(icons, type) ? icons[type] : Camera
                return (
                  <article key={id}>
                    {image ? (
                      <img className="gear-photo" src={image} alt={title} />
                    ) : (
                      <Icon size={34} />
                    )}
                    <div>
                      <small>
                        {type}
                        {sample ? ' · Sample' : ''}
                      </small>
                      <h3>{title}</h3>
                      <p>{text}</p>
                      <SpecsLink device={device} />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </section>
      <Invite />
    </>
  )
}
