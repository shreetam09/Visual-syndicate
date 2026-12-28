import { roninModelId, roninSource, withStudioGear } from '../src/gearData.js'
import { initialCatalog } from '../src/catalog.js'
import { cleanEntry, InputError } from '../src/inputValidation.js'

export const respond = (status, data) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
export const fail = (status, error) => respond(status, { error })

// An inventory rollout changes the public view even before Studio saves it.
// PostgreSQL still needs the exact stored revision for its conditional write.
// The patched edition 5 server can read the same revision and edition, but
// omits model associations and default URLs. A focus refresh must replace it.
const versionFor = (revision, content) => revision + ':gear-' + content.gearEdition + ':view-2'

function view(revision, content) {
  // Give the previous client's plain RS 4 card a link without charging the
  // Studio quota or saving the default as a user override.
  const devices = content.devices.map(device => {
    const source = roninSource(device)
    if (device.specUrl || !source) return device
    return { ...device, specUrl: source, defaultSpec: true }
  })
  return { version: versionFor(revision, content), content: { ...content, devices } }
}

// The old writer reads only payload and keeps the gear column intact. Keep
// links out of that public payload, including when a device is removed on rollback.
async function readStudio(db) {
  const row = await db.readCatalog()
  const stored = row ? JSON.parse(row.payload) : structuredClone(initialCatalog)
  const { deviceLinks, ...data } = stored
  const { links = deviceLinks, modelIds, overflow = [], order } = row?.gear ? JSON.parse(row.gear) : {}
  if (order) {
    // Older releases can delete payload rows and append new ones. Keep the
    // surviving IDs in their original order, then append any new arrivals.
    const rank = new Map(order.map((id, i) => [id, i]))
    const position = device => rank.get(device.id) ?? order.length
    data.devices.push(...overflow)
    data.devices.sort((a, b) => position(a) - position(b))
  } else {
    // Earlier previews used absolute positions.
    for (const [index, device] of overflow) data.devices.splice(index, 0, device)
  }
  for (const device of data.devices) {
    if (links && Object.hasOwn(links, device.id)) device.specUrl = links[device.id]
    if (modelIds && Object.hasOwn(modelIds, device.id)) device.modelId = modelIds[device.id]
  }
  return { revision: row?.version ?? 'initial', content: withStudioGear(data) }
}

export async function catalog(db) {
  const { revision, content } = await readStudio(db)
  return view(revision, content)
}

const limit = 1500000
const byteSize = record => Buffer.byteLength(JSON.stringify(record))
const seedSizes = new Map(
  withStudioGear({ gearEdition: 1, devices: [] }).devices.map(d => [d.id, byteSize(d)]),
)

// Only the new built-in rows get an allowance, capped at their default size.
// Store their actual values and positions if they won't fit in the legacy
// payload. Persisting the current edition makes removals permanent.
function encode(content) {
  const links = Object.create(null)
  const modelIds = Object.create(null)
  const records = content.devices.map(device => {
    const { specUrl, modelId, ...record } = device
    if (specUrl) links[record.id] = specUrl
    if (modelId) modelIds[record.id] = modelId
    return record
  })
  const overflow = []
  let payload = JSON.stringify({ ...content, devices: records })
  // URL overrides are user content even when stored separately.
  let extra = Object.keys(links).length ? byteSize(links) : 0
  if (Buffer.byteLength(payload) + extra > limit) {
    const remaining = new Map(seedSizes)
    const devices = records.filter(record => {
      const size = remaining.get(record.id)
      if (!size) return true
      remaining.delete(record.id)
      extra += Math.max(0, byteSize(record) - size)
      overflow.push(record)
      return false
    })
    payload = JSON.stringify({ ...content, devices })
  }
  return {
    payload,
    gear: JSON.stringify({
      links, modelIds, overflow,
      order: overflow.length ? records.map(record => record.id) : undefined,
    }),
    usage: Buffer.byteLength(payload) + extra,
  }
}

const conflict = () =>
  fail(
    409,
    'The site was edited elsewhere. Reload the panel to see the latest version.',
  )
const invalid = () => fail(400, 'Check the required fields and their lengths.')
export async function change(req, db, media, kind) {
  if (!Object.hasOwn(initialCatalog, kind)) return fail(404, 'Unknown section.')
  if (!['POST', 'PUT', 'DELETE'].includes(req.method))
    return fail(405, 'Unsupported action.')
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type') || ''))
    return fail(415, 'Send JSON.')
  const max = 2600000
  if (Number(req.headers.get('content-length')) > max)
    return fail(413, 'Choose a smaller image.')
  let input
  try {
    const reader = req.body.getReader(),
      decoder = new TextDecoder('utf-8', { fatal: true })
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
  if (input?.version !== versionFor(revision, content)) return conflict()
  // A rollback writer only counts payload. If it filled the remaining room,
  // allow non-growing changes so editors can reclaim space one item at a time.
  const budget = Math.max(limit, encode(content).usage)
  const rows = content[kind],
    creating = req.method === 'POST',
    deleting = req.method === 'DELETE'
  const index = rows.findIndex((row) => row.id === input.id)
  if (!creating && index === -1) return fail(404, 'Entry no longer exists.')
  const old = creating ? null : rows[index]
  let bytes, asset
  if (deleting) rows.splice(index, 1)
  else {
    if ((input.removeImage !== undefined && typeof input.removeImage !== 'boolean') ||
        (input.photo !== undefined && typeof input.photo !== 'string') ||
        (input.entry?.explicitSpecUrl !== undefined && typeof input.entry.explicitSpecUrl !== 'boolean'))
      return invalid()
    let row
    try {
      row = cleanEntry(kind, input.entry)
    } catch (error) {
      if (error instanceof InputError) return fail(400, error.message)
      throw error
    }
    row.id = old?.id || crypto.randomUUID()
    if (kind === 'devices') {
      // Infer the binding on the server, never from form metadata.
      const modelId = roninModelId(row, old)
      if (modelId) row.modelId = modelId
      // An unmodified older form can only echo a default it actually received.
      // A URL typed when adopting a new model is deliberate, even if it matches.
      if (old?.specUrl && !Object.hasOwn(input.entry, 'specUrl')) row.specUrl = old.specUrl
      if (row.specUrl && !old?.specUrl && input.entry.explicitSpecUrl !== true &&
          row.specUrl === roninSource(old)) delete row.specUrl
    }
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
    if (!creating) rows[index] = row
    else if (kind === 'projects') rows.unshift(row)
    else rows.push(row)
  }
  const encoded = encode(content),
    next = crypto.randomUUID()
  if (encoded.usage > budget || Buffer.byteLength(encoded.payload) > limit)
    return fail(413, 'The catalogue has reached its storage limit.')
  if (asset) await media.put(asset, bytes)
  let saved
  try {
    saved = await db.saveCatalog(revision, next, encoded.payload, encoded.gear)
  } catch (error) {
    // Permissions can change after startup. A PostgreSQL permission rejection
    // guarantees the write failed. A lost connection can leave commit status unknown.
    if (asset && error.code === '42501') await media.delete(asset).catch(() => {})
    throw error
  }
  if (!saved) {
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
