import { profileUrl } from './catalog.js'
import React, { useEffect, useRef, useState } from 'react'
import {
  Inbox,
  Users,
  Camera,
  Clapperboard,
  IndianRupee,
  Plus,
  Trash2,
  Pencil,
  X,
  Search,
  RefreshCw,
  Mail,
  LockKeyhole,
  ImagePlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'
import './admin.css'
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
function Overlay({ title, close, children, busy }) {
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
      {children}
    </dialog>
  )
}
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
      setQuery(term.trim())
      setOffset(0)
    }, 240)
    return () => clearTimeout(timer)
  }, [term])
  useEffect(() => {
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
          {!inbox.total ? (
            <div className="blank-state">
              <Mail />
              <h3>{query ? 'No matches' : 'No enquiries yet'}</h3>
              <p>
                {query
                  ? 'Try another name or service.'
                  : 'New briefs from your contact form will appear here.'}
              </p>
            </div>
          ) : (
            <div className="inbox-list">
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
            </div>
          )}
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
async function compress(file) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 15728640
  )
    throw new Error('Choose a JPG, PNG or WebP under 15 MB.')
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#111'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.85)
    return data.length > 2400000 ? canvas.toDataURL('image/jpeg', 0.64) : data
  } finally {
    image.close()
  }
}
function Editor({ kind, dialog, close, save }) {
  const { entry, remove } = dialog
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [photo, setPhoto] = useState(''),
    [clear, setClear] = useState(false)
  const label = sections[kind][2]
  const title = (remove ? 'Remove ' : entry.id ? 'Edit ' : 'Add ') + label
  const image = photo || (!clear && entry.image)
  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setBusy(true)
    setError('')
    try {
      setPhoto(await compress(file))
      setClear(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const data = Object.fromEntries(form)
    if (kind === 'pricing' && !remove) {
      data.price = Number(data.price)
      data.items = data.items
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean)
    }
    data.concept = form.has('concept')
    data.sample = form.has('sample')
    setError('')
    setBusy(true)
    try {
      await save(remove ? 'DELETE' : entry.id ? 'PUT' : 'POST', {
        id: entry.id,
        entry: data,
        photo,
        removeImage: clear,
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  const field = (key, label, max = 100, textarea = false, optional = false) => {
    const props = {
      name: key,
      required: !optional,
      maxLength: max,
      defaultValue: entry[key] || '',
    }
    return (
      <label>
        {label}
        {textarea ? <textarea {...props} rows={4} /> : <input {...props} />}
      </label>
    )
  }
  return (
    <Overlay title={title} close={close} busy={busy}>
      <form onSubmit={submit}>
        {remove ? (
          <p>
            Remove <strong>{entry.name || entry.title}</strong> from the
            website? This will also delete its uploaded image, if any. Existing
            enquiries will be kept.
          </p>
        ) : (
          <>
            {kind === 'team' ? (
              <>
                {field('name', 'Full name')}
                {field('role', 'Role')}
                {field('text', 'Bio (optional)', 1500, true, true)}
                {[
                  ['portfolio', 'Portfolio', 'https://example.com'],
                  ['instagram', 'Instagram', 'https://instagram.com/username'],
                  ['linkedin', 'LinkedIn', 'https://linkedin.com/in/username'],
                ].map(([key, label, example]) => (
                  <label key={key}>
                    {label} (optional)
                    <input
                      name={key}
                      type="url"
                      maxLength={1000}
                      placeholder={example}
                      defaultValue={entry[key] || ''}
                      onChange={(event) => {
                        const input = event.currentTarget
                        input.setCustomValidity(
                          !input.value || profileUrl(key, input.value)
                            ? ''
                            : 'Enter a valid ' + label + ' link starting with https://'
                        )
                      }}
                    />
                  </label>
                ))}
              </>
            ) : kind === 'pricing' ? (
              <>
                {field('name', 'Package name', 80)}
                <label>
                  Starting price (₹)
                  <input
                    type="number"
                    min="0"
                    max="99999999"
                    step="1"
                    name="price"
                    defaultValue={entry.price}
                    required
                  />
                </label>
                {field('tagline', 'Short description', 200)}
                <label>
                  What’s included (one per line)
                  <textarea
                    rows={4}
                    name="items"
                    required
                    defaultValue={entry.items?.join('\n')}
                  />
                  <small>Up to 15 lines, 160 characters each</small>
                </label>
              </>
            ) : (
              <>
                {field(
                  'title',
                  kind === 'projects' ? 'Project title' : 'Device name',
                )}
                {field('type', 'Category', 60)}
                {field('text', 'Description', 1500, true)}
              </>
            )}
            {kind === 'projects' && (
              <>
                <label>
                  Project link (optional)
                  <input
                    name="link"
                    type="url"
                    pattern="https://.+"
                    placeholder="https://"
                    maxLength={1000}
                    defaultValue={entry.link}
                  />
                </label>
                <label className="checkline">
                  <input
                    name="concept"
                    type="checkbox"
                    defaultChecked={entry.concept}
                  />
                  Label as an AI concept
                </label>
              </>
            )}
            {kind === 'devices' && (
              <label>
                Manufacturer specifications URL (optional)
                <input
                  name="specUrl"
                  type="url"
                  pattern="[Hh][Tt][Tt][Pp][Ss]://.+"
                  placeholder="https://"
                  maxLength={1000}
                  defaultValue={entry.specUrl || ''}
                />
                <small>Leave blank to use the built-in link when available.</small>
              </label>
            )}
            {['devices', 'pricing'].includes(kind) && (
              <label className="checkline">
                <input
                  name="sample"
                  type="checkbox"
                  defaultChecked={entry.sample}
                />
                Show sample label
              </label>
            )}
            {kind !== 'pricing' && (
              <div className="admin-upload">
                {image && <img src={image} alt="Image preview" />}
                <label>
                  <span>
                    <ImagePlus size={18} />
                    {image
                      ? 'Replace image'
                      : kind === 'projects'
                        ? 'Upload cover image'
                        : 'Add photo (optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={upload}
                  />
                </label>
                {image && kind !== 'projects' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto('')
                      setClear(true)
                    }}
                  >
                    Clear photo
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button
            className="btn ghost"
            type="button"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className={'btn ' + (remove ? 'danger' : 'gold')}
          >
            {busy
              ? 'Working…'
              : remove
                ? 'Remove'
                : entry.id
                  ? 'Save changes'
                  : 'Publish ' + label}
          </button>
        </div>
      </form>
    </Overlay>
  )
}
function Collection({ access, kind, catalog, setCatalog }) {
  const [dialog, setDialog] = useState(null),
    [notice, setNotice] = useState('')
  const [section, Icon, label] = sections[kind],
    rows = catalog.content[kind]
  const open = (entry = {}, remove = false) => {
    setDialog({ entry, remove })
    setNotice('')
  }
  const save = async (method, body) => {
    const next = await request('content/' + kind, access.key, method, {
      ...body,
      version: catalog.version,
    })
    setCatalog(next)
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
      {rows.map((r, i) => (
        <div className="admin-row" key={r.id}>
          {r.image ? (
            <img alt="" src={r.image} />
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
                login(new FormData(e.currentTarget).get('key').trim())
              }}
            >
              <label>
                Admin key
                <input
                  type="password"
                  name="key"
                  required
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
