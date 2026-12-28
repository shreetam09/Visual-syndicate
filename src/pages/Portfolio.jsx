import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { X, Play, Pause, RotateCcw, Plus } from 'lucide-react'
import { KineticTitle, FocusFrame, expandProject } from '../cinematic'
import { Star } from '../motion'
import { useCatalog, Link, contact, Eyebrow, Invite, Page, Filters } from '../Page'
import ProductionLine from '../ProductionLine'
import { catalogImage, profileUrl } from '../catalogFields.js'

export function Home() {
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

export function Projects() {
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

const services = ['Photography', 'Filmmaking', 'Video Editing', 'Storytelling', 'Design']
// The second copy keeps the strip seamless when it rolls back to the start.
const Strip = () => (
  <div className="strip" aria-label="Services">
    <div>
      {services.concat(services).map((s, i) => (
        <React.Fragment key={i}>
          <span aria-hidden={i >= services.length}>{s}</span>
          <i aria-hidden="true">✦</i>
        </React.Fragment>
      ))}
    </div>
  </div>
)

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
            src={catalogImage(s.image)}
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
        {scenes.some((p) => p.concept) && 'including AI concepts'}
      </p>
    </Modal>
  )
}

const projectLabel = project =>
  project.type + ' · ' + (project.concept ? 'AI concept' : 'Studio project')

function Gallery({ list }) {
  const origin = useRef(null)
  const [active, setActive] = useState(null)
  const projectUrl = profileUrl('portfolio', active?.link)
  return (
    <div className="gallery">
      {!list.length && <p>New work coming soon.</p>}
      {list.map((p) => (
        <button className="project" key={p.id} onClick={(event) => {
          origin.current = event.currentTarget.querySelector('.cover')
          setActive(p)
        }}>
          <div className="cover">
            <img src={catalogImage(p.image)} alt="" loading="lazy" />
            <span>
              <Plus />
            </span>
          </div>
          <h3>{p.title}</h3>
          <small>{projectLabel(p)}</small>
        </button>
      ))}
      {active && (
        <Modal
          onClose={() => setActive(null)}
          title={active.title}
          origin={origin.current}
          kind="projectDetails"
        >
          <img src={catalogImage(active.image)} alt={active.title} />
          <div className="details">
            <Eyebrow>{projectLabel(active)}</Eyebrow>
            <h2>{active.title}</h2>
            <p>{active.text}</p>
            {projectUrl && (
              <a
                className="more project-out"
                href={projectUrl}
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

function Modal({ title, children, onClose, kind, origin }) {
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
