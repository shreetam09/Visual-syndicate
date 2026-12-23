import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Menu, X, MapPin } from 'lucide-react'
import '@fontsource/anton/latin-400.css'
import './style.css'
import './responsive.css'
import './effects.css'
import { useNavigation, useMagnets } from './cinematic'
import './gear.css'
import { useMotion } from './motion'
import Admin from './Admin'
import { Catalog, Link } from './Page'
import { Home, Projects } from './pages/Portfolio'
import Devices from './pages/Devices'
import Team from './pages/Team'
import Pricing from './pages/Pricing'
import Contact from './pages/Contact'

const links = {
  '/': 'Home',
  '/projects': 'Projects',
  '/#process': 'Process',
  '/devices': 'Devices',
  '/team': 'Team',
  '/pricing': 'Pricing',
}
const pages = {
  ...links,
  '/admin': 'Studio admin',
  '/contact': 'Start a project',
}

function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Visual Syndicate home">
      <span className="mark">
        <img src="/logo.webp" alt="" />
      </span>
      <span>
        Visual<b>Syndicate</b>
      </span>
    </Link>
  )
}

function Header({ route, loaded }) {
  const [onProcess, setOnProcess] = useState(false)
  useEffect(() => {
    const target = document.getElementById('process')
    if (!loaded || route !== '/' || !target) return
    const watch = new IntersectionObserver(
      ([entry]) => setOnProcess(entry.isIntersecting),
      { rootMargin: '-20% 0px -45%' },
    )
    watch.observe(target)
    return () => {
      watch.disconnect()
      setOnProcess(false)
    }
  }, [route, loaded])
  const [open, setOpen] = useState(false)
  const toggleRef = useRef(null)
  const navRef = useRef(null)
  useNavigation(navRef, open, route, onProcess)
  useEffect(() => {
    if (!open) return
    const wide = matchMedia('(min-width: 961px)')
    const close = () => setOpen(false)
    const esc = (e) => {
      if (e.key === 'Escape') {
        close()
        toggleRef.current?.focus({ preventScroll: true })
      }
    }
    const outside = (e) => {
      if (!navRef.current?.contains(e.target) && !toggleRef.current?.contains(e.target)) close()
    }
    navRef.current?.querySelector('a')?.focus({ preventScroll: true })
    wide.addEventListener('change', close)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    addEventListener('popstate', close)
    addEventListener('keydown', esc)
    return () => {
      wide.removeEventListener('change', close)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      removeEventListener('popstate', close)
      removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <header>
      <div className="wrap top">
        <Brand />
        <nav
          onClick={() => setOpen(false)}
          ref={navRef}
          id="nav"
          className={open ? 'open' : ''}
        >
          {Object.entries(links).map(([path, name]) => (
            <Link
              key={path}
              href={path}
              aria-current={
                (onProcess && route === '/' ? '/#process' : route) === path
                  ? 'page'
                  : undefined
              }
            >
              {name}
            </Link>
          ))}
          <span className="nav-marker" aria-hidden="true" />
        </nav>
        <Link href="/contact" className="btn gold talk">
          Let's talk
        </Link>
        <button
          ref={toggleRef}
          className="toggle"
          aria-expanded={open}
          aria-controls="nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer>
      <div className="wrap bottom">
        <Brand />
        <span>
          <MapPin size={16} /> Bhubaneswar, India
        </span>
        <Link href="/admin" className="admin-link">
          Studio admin
        </Link>
        <small>© {new Date().getFullYear()} Visual Syndicate</small>
      </div>
    </footer>
  )
}

function App() {
  const [{ url, visit }, setNavigation] = useState(() => ({ url: location.href, visit: 0 }))
  function replaceDeviceUrl(href) {
    history.replaceState(history.state, '', href)
    setNavigation(previous => ({ ...previous, url: href }))
  }
  useEffect(() => {
    const update = () => {
      const href = location.href
      setNavigation(previous => {
        const fragmentOnly = previous.url !== href && previous.url.split('#')[0] === href.split('#')[0]
        return { url: href, visit: fragmentOnly ? previous.visit : previous.visit + 1 }
      })
      window.scrollTo(0, 0)
    }
    addEventListener('popstate', update)
    return () => removeEventListener('popstate', update)
  }, [])
  const route = new URL(url).pathname.replace(/\/$/, '') || '/'
  const [catalog, setCatalog] = useState(null),
    [offline, setOffline] = useState(false),
    [studioVisit, setStudioVisit] = useState(null)
  const catalogView = useRef(null)
  function applyStudioSave(next, previousVersion) {
    // If the editor has left Studio, refresh the destination from the server.
    // A delayed save response may already be older than that page's data.
    const current = catalogView.current
    if (!current) return
    if (current.visit !== visit) {
      current.load()
      return
    }
    current.publish(next, previousVersion)
  }
  useEffect(() => {
    const controller = new AbortController()
    let issued = 0
    let applied = 0
    // Revisions are opaque. A successful write identifies exactly which
    // snapshot is stale, even when a background read is still in flight.
    const superseded = new Set()
    function publish(next, previousVersion) {
      superseded.add(previousVersion)
      setCatalog(prev => prev?.version === previousVersion ? next : prev)
      setOffline(false)
    }
    async function load() {
      // Keep earlier reads usable if a later refresh fails. Once a newer read
      // succeeds, an older response can no longer replace it.
      const request = ++issued
      try {
        const res = await fetch('/api/catalog', {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok) throw new Error()
        const next = await res.json()
        if (!controller.signal.aborted && request > applied && !superseded.has(next.version)) {
          applied = request
          setCatalog((prev) => (prev?.version === next.version ? prev : next))
          // Never open an editor using cached data while entering Studio.
          if (route === '/admin') setStudioVisit(visit)
          setOffline(false)
        }
      } catch (e) {
        // Retry replaces the editor only if this visit has no usable catalogue.
        if (!controller.signal.aborted && request === issued && !applied) setOffline(true)
      }
    }
    catalogView.current = { visit, load, publish }
    load()
    if (route !== '/admin') addEventListener('focus', load)
    return () => {
      catalogView.current = null
      controller.abort()
      removeEventListener('focus', load)
    }
  }, [route, visit])
  const loaded = !!catalog
  useEffect(() => {
    if (loaded && route === '/' && location.hash === '#process') {
      let cancelled = false
      document.fonts.ready.then(() => {
        if (!cancelled) document.getElementById('process')?.scrollIntoView()
      })
      return () => {
        cancelled = true
      }
    }
  }, [url, loaded])
  // In-place selections and fragment changes keep the viewer mounted.
  const pageKey = route === '/devices' ? 'devices-' + visit : url.split('#')[0]
  const motionKey = route === '/devices' ? pageKey : url
  useMagnets(motionKey)
  useMotion(motionKey + (catalog?.version || ''))
  const View = {
    '/': Home,
    '/projects': Projects,
    '/devices': Devices,
    '/team': Team,
    '/pricing': Pricing,
    '/contact': Contact,
  }[route]
  useEffect(() => {
    document.title =
      (pages[route] || 'Page unavailable') + ' | Visual Syndicate'
  }, [route])
  return (
    <>
      <Catalog.Provider value={catalog?.content}>
        {route === '/admin' ? (
          <main>
            <Admin
              Brand={Brand}
              catalog={studioVisit === visit ? catalog : null}
              setCatalog={applyStudioSave}
              offline={offline}
            />
          </main>
        ) : (
          <>
            <Header route={route} loaded={loaded} />
            <main key={pageKey}>
              {!catalog ? (
                <div className="wrap page">
                  {offline ? (
                    <>
                      <p>We couldn’t load the studio. Please try again.</p>
                      <button
                        className="more"
                        onClick={() => location.reload()}
                      >
                        Retry
                      </button>
                    </>
                  ) : (
                    <p role="status">Loading studio…</p>
                  )}
                </div>
              ) : View === Devices ? (
                <Devices replaceUrl={replaceDeviceUrl} />
              ) : View ? (
                <View />
              ) : (
                <div className="wrap page">
                  <h1>Page missing</h1>
                  <Link href="/" className="btn gold">
                    Go home
                  </Link>
                </div>
              )}
            </main>
            <Footer />
          </>
        )}
      </Catalog.Provider>
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
