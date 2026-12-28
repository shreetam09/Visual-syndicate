import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Camera, Aperture, Mic, Sun, Video, Link2, Drone } from 'lucide-react'
import { deviceUrl, lensSystems, pairingInventory, pairUrl, readCategory, readPair, selectPair } from '../lensCompatibility'
import { transition } from '../motion'
import '../pairing.css'
import SpecsLink from '../SpecsLink'
import { modelFor } from '../gearData'
import { catalogImage } from '../catalogFields.js'
import { useCatalog, Eyebrow, Filters, Invite } from '../Page'

const Gear = React.lazy(() => import('../Gear'))
const icons = { Camera, Lenses: Aperture, Motion: Video, Lighting: Sun, Sound: Mic, Drones: Drone }

export default function Devices({ replaceUrl }) {
  const { devices } = useCatalog()
  const latestDevices = useRef(devices)
  useLayoutEffect(() => { latestDevices.current = devices }, [devices])
  // Only the most recent filter action on this visit may replace history.
  // View transition callbacks can arrive out of order, even after navigation.
  const filterAction = useRef(0)
  useLayoutEffect(() => {
    const invalidate = () => { filterAction.current++ }
    window.addEventListener('popstate', invalidate)
    return () => {
      invalidate()
      window.removeEventListener('popstate', invalidate)
    }
  }, [])
  function changeCategory(update) {
    const action = ++filterAction.current
    transition(() => {
      if (action === filterAction.current) update()
    })
  }
  const pairs = useMemo(() => pairingInventory(devices), [devices])
  const [request, setRequest] = useState(() => readPair(new URLSearchParams(location.search)))
  const pair = request && selectPair(pairs, request.camera, request.lens)
  const pairing = !!pair
  const fallback = pair && (
    (request.camera && request.camera !== pair.camera.row.id) ||
    (request.lens && request.lens !== pair.lens.row.id)
  )

  // Only an explicit choice changes the saved request. A catalogue refresh
  // may change what we can display, never the visitor's shareable link.
  function choosePair({ camera, lens }) {
    filterAction.current++
    const next = selectPair(pairs, camera, lens)
    if (!next) return
    const cameraId = next.camera.row.id, lensId = next.lens.row.id
    replaceUrl(pairUrl(location.href, cameraId, lensId))
    setRequest({ camera: cameraId, lens: lensId })
  }
  function chooseModel(id) {
    filterAction.current++
    if (request) return // Browsing a temporary fallback keeps the saved pair.
    const url = new URL(location.href)
    url.searchParams.set('model', id)
    replaceUrl(deviceUrl(url.href, filter, devices))
  }
  function openPair(row) {
    if (pairing) {
      filterAction.current++
      return
    }
    choosePair(row?.type === 'Lenses' ? { lens: row.id } : { camera: row?.id })
    if (row) document.querySelector('.gear-head')?.scrollIntoView({ block: 'start' })
  }
  const [selection, set] = useState(() => readCategory(new URLSearchParams(location.search), devices))
  const filter = pairing ? null : devices.some(row => row.type === selection) ? selection : 'All'
  const [selectedKit, setKit] = useState('All')
  const kits = lensSystems.filter(system =>
    devices.some(row => row.type === 'Lenses' && modelFor(row)?.system === system),
  )
  const kit = kits.includes(selectedKit) ? selectedKit : 'All'
  const items = [], other = []
  if (!pairing) {
    for (const row of devices) {
      if (filter !== 'All' && row.type !== filter) continue
      const model = modelFor(row)
      if (filter === 'Lenses' && kit !== 'All' && model?.system !== kit) continue
      if (model) items.push({ row, model })
      else other.push(row)
    }
  }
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
            runTransition={changeCategory}
            onChange={value => {
              if (request || value !== filter) {
                replaceUrl(deviceUrl(location.href, value, latestDevices.current))
              }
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
        {request && !pair && (
          <p className="pair-notice" role="status">
            No pair is available right now. Showing the equipment collection.
          </p>
        )}
        {fallback && (
          <div className="pair-notice">
            <p role="status">Your requested pair is unavailable. Showing an alternative.</p>
            <button onClick={() => choosePair({ camera: pair.camera.row.id, lens: pair.lens.row.id })}>
              Use this pair
            </button>
          </div>
        )}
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
              pair={pair} onChoose={choosePair} onPair={openPair} onPick={chooseModel} />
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
                const { id, type, title, text, sample } = device
                const image = catalogImage(device.image)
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
