import { withStudioGear } from '../src/gearData.js'
import { initialCatalog, profileUrl } from '../src/catalog.js'

export const respond = (status, data) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
const fail = (status, error) => respond(status, { error })

// An inventory rollout changes the public view even before Studio saves it.
// PostgreSQL still needs the exact stored revision for its conditional write.
function view(revision, content) {
  return { version: revision + ':gear-' + content.gearEdition, content }
}

async function readStudio(db) {
  const row = await db.readCatalog()
  const stored = row ? JSON.parse(row.payload) : structuredClone(initialCatalog)
  return { revision: row?.version ?? 'initial', content: withStudioGear(stored) }
}

export async function catalog(db) {
  const { revision, content } = await readStudio(db)
  return view(revision, content)
}

// Reserve just the built-in bytes added since edition 1. A missing device
// frees no extra quota, and edits beyond its original size count normally.
const seedBytes = new Map(
  withStudioGear({ gearEdition: 1, devices: [] }).devices.map(device =>
    [device.id, Buffer.byteLength(JSON.stringify(device))],
  ),
)
function withinBudget(payload, devices) {
  let bytes = Buffer.byteLength(payload)
  const limit = 1500000
  if (bytes <= limit) return true
  const remaining = new Map(seedBytes)
  for (const device of devices) {
    const allowance = remaining.get(device.id)
    if (!allowance) continue
    remaining.delete(device.id)
    bytes -= Math.min(allowance, Buffer.byteLength(JSON.stringify(device)))
  }
  // Each omitted record removes one comma, except the last item in the array.
  const omitted = seedBytes.size - remaining.size
  const commas = Math.min(omitted, Math.max(0, devices.length - 1))
  return bytes - commas <= limit
}

const conflict = () =>
  fail(
    409,
    'The site was edited elsewhere. Reload the panel to see the latest version.',
  )
const invalid = () => fail(400, 'Check the required fields and their lengths.')
function field(v, limit) {
  return typeof v === 'string' && v.length <= limit && !v.includes('\0')
    ? v.trim()
    : ''
}
function validate(kind, x) {
  if (kind === 'pricing') {
    const name = field(x.name, 80),
      tagline = field(x.tagline, 200)
    if (
      !name ||
      !tagline ||
      !Number.isSafeInteger(x.price) ||
      x.price < 0 ||
      x.price > 99999999 ||
      !Array.isArray(x.items) ||
      x.items.length < 1 ||
      x.items.length > 15
    )
      return
    const items = x.items.map((i) => field(i, 160))
    if (items.every(Boolean))
      return { name, tagline, items, price: x.price, sample: x.sample === true }
    return
  }
  const text = field(x.text, 1500)
  if (kind === 'team') {
    const name = field(x.name, 100),
      role = field(x.role, 100)
    if (!name || !role) return
    const member = { name, role, text }
    for (const key of ['portfolio', 'instagram', 'linkedin']) {
      if (x[key] == null || x[key] === '') continue
      const link = profileUrl(key, x[key])
      if (!link) return
      member[key] = link
    }
    return member
  }
  const title = field(x.title, 100),
    type = field(x.type, 60)
  if (!title || !type || type.toLowerCase() === 'all' || !text) return
  if (kind === 'devices') {
    const device = { title, type, text, sample: x.sample === true }
    if (x.specUrl) {
      const specUrl = profileUrl('portfolio', x.specUrl)
      if (!specUrl) return
      device.specUrl = specUrl
    }
    return device
  }
  let link = field(x.link, 1000)
  if (link) {
    try {
      const url = new URL(link)
      if (url.protocol !== 'https:' || url.username || url.password) return
      link = url.href
    } catch {
      return
    }
  }
  return { title, type, text, concept: x.concept === true, link }
}
export async function change(req, db, media, kind) {
  if (!Object.hasOwn(initialCatalog, kind)) return fail(404, 'Unknown section.')
  if (!['POST', 'PUT', 'DELETE'].includes(req.method))
    return fail(405, 'Unsupported action.')
  if (!req.headers.get('content-type')?.startsWith('application/json'))
    return fail(415, 'Send JSON.')
  const max = 2600000
  if (Number(req.headers.get('content-length')) > max)
    return fail(413, 'Choose a smaller image.')
  let input
  try {
    const reader = req.body.getReader(),
      decoder = new TextDecoder()
    let raw = '',
      size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if ((size += value.length) > max)
        return fail(413, 'Choose a smaller image.')
      raw += decoder.decode(value, { stream: true })
    }
    input = JSON.parse(raw + decoder.decode())
  } catch {
    return invalid()
  }
  const { revision, content } = await readStudio(db)
  if (input?.version !== view(revision, content).version) return conflict()
  const rows = content[kind],
    creating = req.method === 'POST',
    deleting = req.method === 'DELETE'
  const index = rows.findIndex((row) => row.id === input.id)
  if (!creating && index === -1) return fail(404, 'Entry no longer exists.')
  const old = creating ? null : rows[index]
  let bytes, asset
  if (deleting) rows.splice(index, 1)
  else {
    const row = validate(kind, input.entry || {})
    if (!row) return invalid()
    row.id = old?.id || crypto.randomUUID()
    if (
      kind === 'pricing' &&
      rows.some(
        (item) =>
          item.id !== row.id &&
          item.name.toLowerCase() === row.name.toLowerCase(),
      )
    )
      return fail(400, 'That package name is already in use.')
    if (kind !== 'pricing') {
      row.image = input.removeImage ? '' : old?.image || ''
      if (input.photo) {
        if (
          typeof input.photo !== 'string' ||
          !input.photo.startsWith('data:image/jpeg;base64,')
        )
          return fail(400, 'Upload a JPEG image.')
        try {
          bytes = Uint8Array.from(atob(input.photo.slice(23)), (c) =>
            c.charCodeAt(0),
          )
        } catch {
          return invalid()
        }
        if (
          bytes.length < 10 ||
          bytes[0] !== 255 ||
          bytes[1] !== 216 ||
          bytes[2] !== 255 ||
          bytes.at(-2) !== 255 ||
          bytes.at(-1) !== 217
        )
          return fail(400, 'Invalid image file.')
        asset = crypto.randomUUID() + '.jpg'
        row.image = '/api/media/' + asset
      }
      if (kind === 'projects' && !row.image)
        return fail(400, 'Choose a cover image for this project.')
    }
    if (creating) kind === 'projects' ? rows.unshift(row) : rows.push(row)
    else rows[index] = row
  }
  const payload = JSON.stringify(content),
    next = crypto.randomUUID()
  if (!withinBudget(payload, content.devices))
    return fail(413, 'The catalogue has reached its storage limit.')
  if (asset) await media.put(asset, bytes)
  if (!(await db.saveCatalog(revision, next, payload))) {
    if (asset) await media.delete(asset).catch(() => {})
    return conflict()
  }
  if (
    old?.image?.startsWith('/api/media/') &&
    !rows.some((r) => r.image === old.image)
  )
    await media.delete(old.image.slice(11)).catch(() => {})
  return respond(200, view(next, content))
}
