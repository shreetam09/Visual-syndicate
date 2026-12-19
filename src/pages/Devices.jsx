import React, { useState } from 'react'
import { Camera, Aperture, Mic, Sun, Video } from 'lucide-react'
import SpecsLink from '../SpecsLink'
import { modelFor } from '../gearData'
import { useCatalog, Eyebrow, Filters, Invite } from '../Page'

const Gear = React.lazy(() => import('../Gear'))

export default function Devices() {
  const { devices } = useCatalog()
  const [selection, set] = useState(() => {
    const category = new URLSearchParams(location.search).get('category')
    return devices.find(row => row.type.toLowerCase() === category)?.type || 'All'
  })
  const filter = devices.some(row => row.type === selection) ? selection : 'All'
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
  const filtered = devices.filter(row => {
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
              set(value)
              setKit('All')
            }}
            items={devices.map((d) => d.type)}
          />
        </div>
        {filter === 'Lenses' && kits.length > 0 && (
          <div className="lens-kits" role="group" aria-label="Filter lenses by camera kit">
            <span>Camera kit</span>
            <Filters value={kit} onChange={setKit} items={kits} />
          </div>
        )}
        {items.length > 0 && (
          <React.Suspense
            fallback={
              <p className="load-gear" role="status">
                Loading 3D models…
              </p>
            }
          >
            <Gear key={filter + kit} items={items} />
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
