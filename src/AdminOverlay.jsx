import React, { useEffect, useRef } from 'react'

// showModal makes the page-level retry button inert while an editor is open.
export const CatalogNotice = React.createContext(null)
import { X } from 'lucide-react'

export default function Overlay({ title, close, children, busy }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      className="admin-dialog"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      aria-label={title}
    >
      <div className="dialog-title">
        <h2>{title}</h2>
        <button
          type="button"
          aria-label="Close"
          disabled={busy}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <CatalogNotice.Consumer>{notice => notice}</CatalogNotice.Consumer>
      {children}
    </dialog>
  )
}
