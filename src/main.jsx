import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Menu,
  X,
  Play,
  Pause,
  RotateCcw,
  Check,
  Plus,
  Camera,
  Aperture,
  Mic,
  Sun,
  Video,
  MapPin,
  Clapperboard,
  Focus,
  ScanLine,
} from 'lucide-react'
import '@fontsource/anton/latin-400.css'
import './style.css'
import { KineticTitle, FocusFrame, useNavigation, useMagnets, expandProject } from './cinematic'
import './gear.css'
import SpecsLink from './SpecsLink'
import { modelFor } from './gearData'
const Gear = React.lazy(() => import('./Gear'))
import { shutter, WaveInvite, Star, useMotion, transition } from './motion'
import { servicesFor, profileUrl } from './catalog'
import Admin from './Admin'
import ProductionLine from './ProductionLine'
const Catalog = React.createContext(null)
const useCatalog = () => React.useContext(Catalog)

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
const go = (href) =>
  shutter(() => {
    history.pushState({}, '', href)
    window.dispatchEvent(new Event('popstate'))
  })
function Link({ href, children, ...props }) {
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
const contact = (s) => '/contact?service=' + encodeURIComponent(s)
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
function Modal({ title, children, onClose, kind = '', origin }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    const cleanup = expandProject(el, origin)
    document.body.style.overflow = 'hidden'
    return () => {
      cleanup?.()
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={kind}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="inside">
        <button className="close" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
const Eyebrow = ({ children }) => <p className="eyebrow">{children}</p>
const Strip = () => (
  <div className="strip" aria-label="Services">
    <div>
      {[
        'Photography',
        'Filmmaking',
        'Video Editing',
        'Storytelling',
        'Design',
        'Photography',
        'Filmmaking',
        'Video Editing',
        'Storytelling',
        'Design',
      ].map((s, i) => (
        <React.Fragment key={i}>
          <span aria-hidden={i > 4}>{s}</span>
          <i aria-hidden="true">✦</i>
        </React.Fragment>
      ))}
    </div>
  </div>
)
function Home() {
  const { projects } = useCatalog()
  const [reel, setReel] = useState(false)
  return (
    <>
      <section className="wrap hero">
        <div className="intro">
          <Eyebrow>A creative media collective</Eyebrow>
          <h1 aria-label="Visual Syndicate">
            <KineticTitle />
            <Star />
          </h1>
          <p className="desc">
            We tell stories beyond the screen through filmmaking, photography
            and design.
          </p>
          <div className="actions">
            <Link className="btn gold" href="/projects">
              Explore projects
            </Link>
            {projects.length > 0 && (
              <button className="btn ghost" onClick={() => setReel(true)}>
                <Play size={16} fill="currentColor" />
                Watch showreel
              </button>
            )}
          </div>
        </div>
        <div className="art">
          <FocusFrame />
          <img
            fetchPriority="high"
            src="/collective.webp"
            alt="A marble face with gold tape, film strip, clapperboard and vintage camera"
          />
        </div>
      </section>
      <Strip />
      {projects.length > 0 && (
        <section className="wrap section">
          <div className="heading">
            <h2>
              Selected <em>work</em>
            </h2>
            <Link className="more" href="/projects">
              View all projects
            </Link>
          </div>
          <Gallery list={projects.slice(0, 3)} />
        </section>
      )}
      <ProductionLine />
      <section className="wrap studio">
        <img
          src="/banner.webp"
          alt="Stories Beyond the Screen, Visual Syndicate poster"
          loading="lazy"
        />
        <div>
          <Eyebrow>Behind the lens</Eyebrow>
          <h2>
            The <em>collective</em>
          </h2>
          <p>
            Based in Bhubaneswar, we bring camera work, editing and design
            together. We can plan a shoot from scratch or shape the footage you
            already have.
          </p>
          <Link href="/team" className="more">
            Meet the team
          </Link>
        </div>
      </section>
      <Invite />
      {reel && <Reel onClose={() => setReel(false)} />}
    </>
  )
}
function Reel({ onClose }) {
  const { projects } = useCatalog()
  const scenes = [
    { image: '/logo.webp' },
    ...projects.slice(0, 4),
    { image: '/logo.webp' },
  ]
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(true)
  const length = 15000
  const current = Math.min(
    Math.floor(time / (length / scenes.length)),
    scenes.length - 1,
  )
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setTime((t) => Math.min(length, t + 50)), 50)
    return () => clearInterval(id)
  }, [playing, length])
  useEffect(() => {
    if (time === length) setPlaying(false)
  }, [time, length])
  const toggle = () => {
    if (time >= length) setTime(0)
    setPlaying(!playing)
  }
  return (
    <Modal kind="reel" title="Concept showreel" onClose={onClose}>
      <div className="screen">
        {scenes.map((s, i) => (
          <img
            key={i}
            src={s.image}
            alt={s.title || 'Visual Syndicate'}
            hidden={i !== current}
          />
        ))}
      </div>
      <div className="controls">
        <button
          onClick={toggle}
          aria-label={playing ? 'Pause' : time === length ? 'Replay' : 'Play'}
        >
          {playing ? <Pause /> : time === length ? <RotateCcw /> : <Play />}
        </button>
        <input
          type="range"
          aria-label="Showreel position"
          min={0}
          max={length}
          step="50"
          value={time}
          onChange={(e) => setTime(Number(e.target.value))}
        />
        <span>0:{String(Math.floor(time / 1000)).padStart(2, '0')} / 0:15</span>
      </div>
      <p className="note">
        Studio showreel · Silent montage{' '}
        {projects.slice(0, 4).some((p) => p.concept) && 'including AI concepts'}
      </p>
    </Modal>
  )
}
function Gallery({ list }) {
  const origin = useRef(null)
  const [active, setActive] = useState(null)
  return (
    <div className="gallery">
      {!list.length && <p>New work coming soon.</p>}
      {list.map((p) => (
        <button className="project" key={p.id} onClick={(event) => {
          origin.current = event.currentTarget.querySelector('.cover')
          setActive(p)
        }}>
          <div className="cover">
            <img src={p.image} alt="" loading="lazy" />
            <span>
              <Plus />
            </span>
          </div>
          <h3>{p.title}</h3>
          <small>
            {p.type} · {p.concept ? 'AI concept' : 'Studio project'}
          </small>
        </button>
      ))}
      {active && (
        <Modal
          onClose={() => setActive(null)}
          title={active.title}
          origin={origin.current}
          kind="projectDetails"
        >
          <img src={active.image} alt={active.title} />
          <div className="details">
            <Eyebrow>
              {active.type} · {active.concept ? 'AI concept' : 'Studio project'}
            </Eyebrow>
            <h2>{active.title}</h2>
            <p>{active.text}</p>
            {active.link && (
              <a
                className="more project-out"
                href={active.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                View full project
              </a>
            )}
            <Link
              className="btn gold"
              href={contact(
                active.type === 'Design' ? 'Design' : 'Photography',
              )}
            >
              Discuss a similar project
            </Link>
          </div>
        </Modal>
      )}
    </div>
  )
}
const Invite = () => <WaveInvite Link={Link} />
function Page({ label, first, last, children, description }) {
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
function Filters({ value, onChange, items }) {
  return (
    <div className="filters">
      {['All', ...new Set(items)].map((s) => (
        <button
          key={s}
          aria-pressed={value === s}
          onClick={() => transition(() => onChange(s))}
        >
          {s}
        </button>
      ))}
    </div>
  )
}
function Projects() {
  const { projects } = useCatalog()
  const [filter, set] = useState('All')
  return (
    <Page
      label="Portfolio"
      first="Our"
      last="projects"
      description="Explore the collective’s films, photography and design work."
    >
      <Filters
        value={filter}
        onChange={set}
        items={projects.map((p) => p.type)}
      />
      <Gallery
        list={projects.filter((p) => filter === 'All' || p.type === filter)}
      />
    </Page>
  )
}
function Devices() {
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
function ProfileLinks({ member }) {
  const profiles = [
    ['Portfolio', profileUrl('portfolio', member.portfolio)],
    ['Instagram', profileUrl('instagram', member.instagram)],
    ['LinkedIn', profileUrl('linkedin', member.linkedin)],
  ].filter(([, href]) => href)
  if (!profiles.length) return null
  return (
    <div className="profile-links">
      {profiles.map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer"
          aria-label={member.name + ' · ' + label + ' (opens in a new tab)'}>
          {label} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  )
}

const collaboration = {
  'sagar-kumar-mohakud': [
    [Focus, 'Photography', 'Sagar plans the key shots with the team, from portraits to the moments that tell the story of an event.'],
    [Clapperboard, 'Cinematography', 'He directs lighting, framing and camera movement on set.'],
    [ScanLine, 'Review', 'He reviews the images and footage with the editors to keep the final look consistent.'],
  ],
  founder: [
    [Focus, 'Client brief', 'Shreetam works with the client to define the story, the audience and what the team will deliver.'],
    [Clapperboard, 'Crew coordination', 'He brings the crew together and plans the shoot schedule with Sagar.'],
    [ScanLine, 'Delivery', 'He coordinates feedback with the editors and keeps the final delivery on schedule.'],
  ],
}

function Team() {
  const { team } = useCatalog()
  const leads = ['sagar-kumar-mohakud', 'founder']
    .map(id => team.find(member => member.id === id))
    .filter(Boolean)
  const crew = team.filter(member => !leads.includes(member))
  return (
    <Page
      label="The collective"
      first="Our"
      last="team"
      description="A Bhubaneswar-based media house working across film, photography and design."
    >
      {leads.map(member => (
        <article key={member.id} className="profile">
          {member.image ? (
            <img src={member.image} alt={member.name} />
          ) : (
            <div className="initials">{member.name.charAt(0)}</div>
          )}
          <div>
            <Eyebrow>{member.role}</Eyebrow>
            <h2>{member.name}</h2>
            <p>{member.text}</p>
            <ProfileLinks member={member} />
            <h3>How we work together</h3>
            {collaboration[member.id].map(([Icon, name, desc]) => (
              <div key={name} className="role">
                <Icon />
                <div>
                  <strong>{name}</strong>
                  <p>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      ))}
      {crew.length > 0 && (
        <div className="member-grid">
          {crew.map((m) => (
            <article key={m.id}>
              {m.image ? (
                <img src={m.image} alt={m.name} />
              ) : (
                <div className="initials">{m.name.charAt(0)}</div>
              )}
              <small>{m.role}</small>
              <h3>{m.name}</h3>
              <p>{m.text}</p>
              <ProfileLinks member={m} />
            </article>
          ))}
        </div>
      )}
      {!team.length && <p>Contact the collective to meet your crew.</p>}
    </Page>
  )
}
function Pricing() {
  const { pricing: packages } = useCatalog()
  return (
    <Page
      label="Plan your shoot"
      first="Project"
      last="pricing"
      description="Starting rates in INR. Your quote will depend on the location, crew, shoot duration and final deliverables."
    >
      <div className="rates">
        {!packages.length && <p>Request a custom quote for your project.</p>}
        {packages.map((pkg) => (
          <article key={pkg.name}>
            <h3>{pkg.name}</h3>
            <p>{pkg.tagline}</p>
            <div className="price">
              <small>From</small> ₹{pkg.price.toLocaleString('en-IN')}{' '}
              {pkg.sample && <small>Sample</small>}
            </div>
            <ul>
              {pkg.items.map((i) => (
                <li key={i}>
                  <Check size={18} />
                  {i}
                </li>
              ))}
            </ul>
            <Link className="btn gold" href={contact(pkg.name)}>
              Request a quote
            </Link>
          </article>
        ))}
      </div>
      <div className="faq">
        <h2>
          Common <em>questions</em>
        </h2>
        {[
          [
            'Can I combine photo and video coverage?',
            'Yes. Choose a custom project and include the date, location and both sets of deliverables so we can plan the crew.',
          ],
          [
            'Can you edit footage I already have?',
            'Yes. Include the length of the source footage, your target platform and your preferred final duration in the brief.',
          ],
          [
            'Are travel and equipment included?',
            'Travel, specialist equipment and extra crew depend on the shoot. Ask for an itemised estimate before booking.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </Page>
  )
}
function Contact() {
  const services = servicesFor(useCatalog())
  const initial = new URLSearchParams(location.search).get('service')
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [receipt, setReceipt] = useState(null)
  const [mine, setMine] = useState([])
  useEffect(() => {
    fetch('/api/mine')
      .then((res) => res.json())
      .then((d) => setMine(d.enquiries || []))
      .catch(() => {})
  }, [receipt])
  async function send(e) {
    e.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) setError(json.error || 'Please try again.')
      else setReceipt(json.id)
    } catch {
      setError(
        'Could not reach the studio. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="wrap contact">
      <div>
        <Eyebrow>Start a project</Eyebrow>
        <h1>
          Let's <em>talk</em>
        </h1>
        <p className="desc">
          Share your idea, location and timeline. Include a budget if you have
          one in mind.
        </p>
        <p className="location">
          <MapPin size={18} /> Bhubaneswar, India
        </p>
        {mine.length > 0 && (
          <details className="mine">
            <summary>
              My enquiries ({mine.length}) <Plus />
            </summary>
            {mine.map((item) => (
              <section key={item.id}>
                <strong>
                  {item.service} · {item.id.slice(0, 8)}
                </strong>
                <p>{item.brief}</p>
              </section>
            ))}
          </details>
        )}
      </div>
      {receipt ? (
        <div className="success" role="status">
          <Check size={44} />
          <h2>Brief received</h2>
          <p>
            Your enquiry was saved under reference <b>{receipt.slice(0, 8)}</b>.
          </p>
          <button className="btn ghost" onClick={() => setReceipt(null)}>
            Send another brief
          </button>
        </div>
      ) : (
        <form onSubmit={send}>
          <label>
            Your name
            <input
              autoComplete="name"
              required
              name="name"
              maxLength="100"
              placeholder="Full name"
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength="254"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Service
            <select
              name="service"
              required
              defaultValue={services.includes(initial) ? initial : ''}
            >
              <option value="" disabled>
                Select a service
              </option>
              {services.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Project brief
            <textarea
              name="brief"
              required
              minLength="10"
              maxLength="3000"
              rows="5"
              placeholder="What would you like to create?"
            />
          </label>
          <small>
            We’ll store these details to respond to your project enquiry.
          </small>
          {error && <p role="alert">{error}</p>}
          <button className="btn gold" disabled={busy}>
            {busy ? 'Sending…' : 'Send enquiry'}
          </button>
        </form>
      )}
    </section>
  )
}
function App() {
  const [url, setUrl] = useState(location.href)
  useEffect(() => {
    const update = () => {
      setUrl(location.href)
      window.scrollTo(0, 0)
    }
    addEventListener('popstate', update)
    return () => removeEventListener('popstate', update)
  }, [])
  const route = new URL(url).pathname.replace(/\/$/, '') || '/'
  const [catalog, setCatalog] = useState(null),
    [offline, setOffline] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const res = await fetch('/api/catalog', {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok) throw new Error()
        const next = await res.json()
        if (!controller.signal.aborted) {
          setCatalog((prev) => (prev?.version === next.version ? prev : next))
          setOffline(false)
        }
      } catch (e) {
        if (!controller.signal.aborted) setOffline(true)
      }
    }
    load()
    if (route !== '/admin') addEventListener('focus', load)
    return () => {
      controller.abort()
      removeEventListener('focus', load)
    }
  }, [route])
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
  useMagnets(url)
  useMotion(url + (catalog?.version || ''))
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
              catalog={catalog}
              setCatalog={setCatalog}
              offline={offline}
            />
          </main>
        ) : (
          <>
            <Header route={route} loaded={loaded} />
            <main key={url.split('#')[0]}>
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
