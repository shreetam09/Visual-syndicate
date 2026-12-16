import React, { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'

export default function Lens() {
  const ref = useRef(),
    open = useRef(false)
  const [expanded, set] = useState(false),
    [fallback, fail] = useState(false)
  useEffect(() => {
    let active = true,
      cleanup
    import('./optics')
      .then(({ mount }) => {
        if (active) cleanup = mount(ref.current, open)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
      cleanup?.()
    }
  }, [])
  return (
    <button
      className={'optic ' + (expanded ? 'expanded' : '')}
      aria-label={expanded ? 'Reassemble lens' : 'Explode lens view'}
      aria-pressed={expanded}
      onClick={() => {
        open.current = !open.current
        set(open.current)
      }}
    >
      <span className="lens-orbit" aria-hidden="true" />
      {fallback ? (
        <span className="lens-fallback" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : (
        <canvas ref={ref} />
      )}
      <span className="lens-hint">
        {expanded ? <RotateCcw size={16} /> : <Layers size={16} />}
        {expanded ? 'Reassemble' : 'Exploded view'}
      </span>
    </button>
  )
}
