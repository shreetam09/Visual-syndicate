import React, { useEffect, useState } from 'react'
import {
  Inbox,
  Users,
  Camera,
  Clapperboard,
  IndianRupee,
  Plus,
  Trash2,
  Pencil,
  Search,
  RefreshCw,
  Mail,
  LockKeyhole,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'
import './admin.css'
import Overlay from './AdminOverlay'
import Editor from './AdminEditor'
import { catalogImage } from './catalogFields.js'
import { cleanSearch, InputError } from './inputValidation.js'

const sections = {
  enquiries: ['Enquiries', Inbox],
  team: ['Team', Users, 'member'],
  devices: ['Devices', Camera, 'device'],
  projects: ['Projects', Clapperboard, 'project'],
  pricing: ['Pricing', IndianRupee, 'package'],
}

async function request(path, key, method = 'GET', payload, signal) {
  const response = await fetch('/api/admin/' + path, {
    method,
    signal,
    cache: 'no-store',
    headers: {
      'X-Studio-Request': '1',
      ...(key ? { 'X-API-Key': key } : {}),
      ...(payload ? { 'Content-Type': 'application/json' } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Request failed. Try again.')
  return data
}

const date = (s) =>
  new Date(s).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }) + ' IST'

function Enquiries({ access }) {
  const [term, setTerm] = useState(''),
    [query, setQuery] = useState(''),
    [offset, setOffset] = useState(0),
    [refresh, setRefresh] = useState(0)
  const [inbox, setInbox] = useState(null),
    [error, setError] = useState(''),
    [selected, select] = useState(null)
  const limit = 12
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setQuery(cleanSearch(term))
      } catch (error) {
        if (!(error instanceof InputError)) throw error
        setQuery(null)
      }
      setOffset(0)
    }, 240)
    return () => clearTimeout(timer)
  }, [term])
  useEffect(() => {
    if (query === null) {
      setError('Search using plain text without HTML or control characters.')
      return
    }
    const controller = new AbortController()
    setError('')
    setInbox(null)
    request(
      'enquiries?' + new URLSearchParams({ offset, limit, q: query }),
      access.key,
      'GET',
      null,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setInbox(data)
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message)
      })
    return () => controller.abort()
  }, [query, offset, refresh, access])
  return (
    <>
      <div className="admin-heading">
        <h1>Enquiries</h1>
        <button className="btn ghost" onClick={() => setRefresh((v) => v + 1)}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>
      <div className="admin-search">
        <Search size={19} />
        <input
          type="search"
          placeholder="Search names, emails, services or briefs"
          aria-label="Search enquiries"
          maxLength={100}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !inbox ? (
        <p role="status">Loading enquiries…</p>
      ) : (
        <>
          <div className="row-meta">
            <small>
              {inbox.total} {query ? 'matching ' : ''}
              {inbox.total === 1 ? 'enquiry' : 'enquiries'}
            </small>
            <small>Newest first</small>
          </div>
          {!inbox.total && (
            <div className="blank-state">
              <Mail />
              <h3>{query ? 'No matches' : 'No enquiries yet'}</h3>
              <p>
                {query
                  ? 'Try another name or service.'
                  : 'New briefs from your contact form will appear here.'}
              </p>
            </div>
          )}
          {inbox.enquiries.map((item) => (
            <button
              key={item.id}
              onClick={() => select(item)}
              className="inbox-row"
            >
              <span>
                <b>{item.name}</b>
                <small>{item.email}</small>
              </span>
              <span>
                <b>{item.service}</b>
                <small>{item.brief}</small>
              </span>
              <time>{date(item.created)}</time>
              <ChevronRight size={19} />
            </button>
          ))}
          {inbox.total > limit && (
            <div className="pager">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(offset - limit)}
              >
                <ChevronLeft size={18} />
                Previous
              </button>
              <span>
                {offset + 1}–{offset + inbox.enquiries.length} of {inbox.total}
              </span>
              <button
                disabled={offset + limit >= inbox.total}
                onClick={() => setOffset(offset + limit)}
              >
                Next
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <Overlay title="Project enquiry" close={() => select(null)}>
          <div className="brief">
            <small>
              {date(selected.created)} · Ref {selected.id.slice(0, 8)}
            </small>
            <h3>{selected.name}</h3>
            <p>{selected.email}</p>
            <h4>{selected.service}</h4>
            <p>{selected.brief}</p>
            <a
              className="btn gold"
              href={
                'mailto:' +
                encodeURIComponent(selected.email).replace('%40', '@') +
                '?subject=' +
                encodeURIComponent(
                  'Visual Syndicate | ' + selected.service + ' enquiry',
                )
              }
            >
              <Mail size={18} />
              Reply by email
            </a>
          </div>
        </Overlay>
      )}
    </>
  )
}

function Collection({ access, kind, catalog, setCatalog }) {
  const [dialog, setDialog] = useState(null),
    [notice, setNotice] = useState('')
  const [section, Icon, label] = sections[kind],
    rows = catalog.content[kind]
  const open = (entry = {}, remove = false) => {
    setDialog({ entry, remove, version: catalog.version })
    setNotice('')
  }
  const save = async (method, body) => {
    // A background refresh can advance another entry while this draft is open.
    // New entries have nothing to overwrite. Existing records must still match.
    const original = dialog.entry
    const latest = rows.find(row => row.id === original.id)
    // Fields are scalar values or ordered lists of strings. Their keys can be
    // returned in a different order after storage restores links and model IDs.
    const keys = Object.keys(original)
    const unchanged = latest && Object.keys(latest).length === keys.length &&
      keys.every(key => Object.hasOwn(latest, key) &&
        JSON.stringify(latest[key]) === JSON.stringify(original[key]))
    const version = method === 'POST' || unchanged ? catalog.version : dialog.version
    const next = await request('content/' + kind, access.key, method, {
      ...body,
      version,
    })
    setCatalog(next, version)
    setDialog(null)
    setNotice(
      method === 'DELETE'
        ? 'Removed from the website.'
        : 'Changes published to the website.',
    )
  }
  return (
    <>
      <div className="admin-heading">
        <h1>{section}</h1>
        <button className="btn gold" onClick={() => open()}>
          <Plus size={18} />
          Add {label}
        </button>
      </div>
      {notice && (
        <p className="saved" role="status">
          <Check size={17} />
          {notice}
        </p>
      )}
      <div className="row-meta">
        <small>
          {rows.length} {label}
          {rows.length === 1 ? '' : 's'}
        </small>
        <a href={'/' + kind} target="_blank" rel="noopener noreferrer">
          View page <ExternalLink size={15} />
        </a>
      </div>
      {!rows.length && (
        <div className="blank-state">
          <Icon />
          <h3>Add your first {label}</h3>
        </div>
      )}
      {rows.map((r) => (
        <div className="admin-row" key={r.id}>
          {catalogImage(r.image) ? (
            <img alt="" src={catalogImage(r.image)} />
          ) : (
            <span className="placeholder">
              <Icon />
            </span>
          )}
          <div className="row-copy">
            <b>{r.name || r.title}</b>
            <small>
              {r.type || r.role || r.tagline}
              {r.sample ? ' · Sample' : r.concept ? ' · AI concept' : ''}
            </small>
            {kind === 'pricing' && (
              <strong>₹{r.price.toLocaleString('en-IN')}</strong>
            )}
          </div>
          <button
            className="edit"
            aria-label={'Edit ' + (r.name || r.title)}
            onClick={() => open(r)}
          >
            <Pencil size={17} />
            <span>Edit</span>
          </button>
          <button
            className="trash"
            aria-label={'Remove ' + (r.name || r.title)}
            onClick={() => open(r, true)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      {dialog && (
        <Editor
          label={label}
          kind={kind}
          dialog={dialog}
          close={() => setDialog(null)}
          save={save}
        />
      )}
    </>
  )
}

export default function Admin({ Brand, catalog, setCatalog, offline }) {
  const [access, grant] = useState(null),
    [checking, setChecking] = useState(true),
    [error, setError] = useState('')
  const [kind, setKind] = useState('enquiries')
  async function login(key = '', initial = false) {
    setChecking(true)
    setError('')
    try {
      const result = await request('session', key, 'POST')
      grant({ key, hosted: result.hosted })
    } catch (e) {
      if (!initial || !e.message.startsWith('Enter the admin key'))
        setError(e.message)
    } finally {
      setChecking(false)
    }
  }
  useEffect(() => {
    login('', true)
  }, [])
  return (
    <div className="admin">
      <div className="admin-top">
        <Brand />
        <div>
          <a href="/">View site</a>
          {access && !access.hosted && (
            <button onClick={() => grant(null)}>
              <LockKeyhole size={16} />
              Lock
            </button>
          )}
        </div>
      </div>
      {!access ? (
        <section className="login">
          <p className="eyebrow">Private access</p>
          <h1>
            Studio <em>admin</em>
          </h1>
          {checking ? (
            <p>Checking access…</p>
          ) : error.includes('studio owner') ? (
            <p role="alert">{error}</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const key = new FormData(e.currentTarget).get('key').trim()
                if (!/^[\x20-\x7e]{32,512}$/.test(key)) {
                  setError('Enter the admin key from the server environment.')
                  return
                }
                login(key)
              }}
            >
              <label>
                Admin key
                <input
                  type="password"
                  name="key"
                  required
                  maxLength={512}
                  autoComplete="current-password"
                />
              </label>
              <small>Use the ADMIN_API_KEY from your server’s .env file.</small>
              {error && <p role="alert">{error}</p>}
              <button className="btn gold">Unlock panel</button>
            </form>
          )}
        </section>
      ) : (
        <div className="admin-frame">
          <aside>
            <p className="eyebrow">Studio admin</p>
            <div>
              {Object.entries(sections).map(([key, [label, Icon]]) => (
                <button
                  key={key}
                  aria-pressed={kind === key}
                  onClick={() => setKind(key)}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </div>
          </aside>
          <section className="admin-content" key={kind}>
            {kind === 'enquiries' ? (
              <Enquiries access={access} />
            ) : offline ? (
              <button className="btn ghost" onClick={() => location.reload()}>
                Retry loading
              </button>
            ) : catalog ? (
              <Collection
                kind={kind}
                access={access}
                catalog={catalog}
                setCatalog={setCatalog}
              />
            ) : (
              <p>Loading…</p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
