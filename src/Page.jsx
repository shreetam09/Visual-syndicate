import React from 'react'
import { shutter, WaveInvite, transition } from './motion'

export const Catalog = React.createContext(null)
export const useCatalog = () => React.useContext(Catalog)

const go = (href) =>
  shutter(() => {
    history.pushState({}, '', href)
    window.dispatchEvent(new Event('popstate'))
  })

export function Link({ href, children, ...props }) {
  return (
    <a
      href={href}
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return
        e.preventDefault()
        if (href === '/#process' && location.pathname === '/') {
          if (location.hash !== '#process') history.pushState({}, '', href)
          document.getElementById('process')?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'instant'
              : 'smooth',
          })
          return
        }
        go(href)
      }}
    >
      {children}
    </a>
  )
}

export const contact = (s) => '/contact?service=' + encodeURIComponent(s)

export const Eyebrow = ({ children }) => <p className="eyebrow">{children}</p>

export const Invite = () => <WaveInvite Link={Link} />

export function Page({ label, first, last, children, description }) {
  return (
    <>
      <section className="wrap page">
        <div>
          <div>
            <Eyebrow>{label}</Eyebrow>
            <h1>
              {first} <em>{last}</em>
            </h1>
            <p className="desc">{description}</p>
          </div>
        </div>
        {children}
      </section>
      <Invite />
    </>
  )
}

export function Filters({ value, onChange, items, children }) {
  return (
    <div className="filters">
      {children}
      {['All', ...new Set(items)].map((s) => (
        <button
          key={s}
          aria-pressed={value === s}
          onClick={event => {
            // A view transition can run after Back/Forward has changed the page.
            const button = event.currentTarget, href = location.href
            transition(() => {
              if (button.isConnected && location.href === href) onChange(s)
            })
          }}
        >
          {s}
        </button>
      ))}
    </div>
  )
}
