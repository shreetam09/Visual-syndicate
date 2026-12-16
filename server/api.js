import { servicesFor, initialCatalog } from '../src/catalog.js'
import { catalog, change } from './studio.js'

const respond = (status, data) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
const fail = (status, error) => respond(status, { error })
const clean = (v) => (typeof v === 'string' ? v.trim() : '')
const attempts = new Map()
function limited(ip) {
  const now = Date.now()
  if (attempts.size > 5000)
    for (const [key, v] of attempts) if (v.until < now) attempts.delete(key)
  let record = attempts.get(ip)
  if (!record || record.until < now) {
    if (attempts.size > 10000) return true
    attempts.set(ip, (record = { until: now + 60000, n: 0 }))
  }
  return ++record.n > 8
}
async function keyValid(given, key) {
  if (!key || key.length < 32 || !given || given.length > 512) return false
  const hash = async (value) =>
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)),
    )
  const [a, b] = await Promise.all([hash(given), hash(key)])
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0
}
export async function api(
  req,
  { db, ip, adminKey, owner = null, authorize, media },
) {
  const { pathname, searchParams } = new URL(req.url)
  if (pathname === '/api/catalog' && req.method === 'GET')
    return respond(200, await catalog(db))
  if (
    /^\/api\/media\/[0-9a-f-]{36}\.jpg$/.test(pathname) &&
    req.method === 'GET'
  ) {
    const image = await media.get(pathname.slice(11))
    if (!image) return fail(404, 'Image not found.')
    return new Response(image, {
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      },
    })
  }
  if (pathname.startsWith('/api/admin/')) {
    if (req.headers.get('sec-fetch-site') === 'cross-site')
      return fail(403, 'Use the studio website.')
    if (req.method !== 'GET' && req.headers.get('x-studio-request') !== '1')
      return fail(403, 'Missing request header.')
    const ok = authorize
      ? await authorize(req)
      : await keyValid(req.headers.get('x-api-key'), adminKey)
    if (!ok) {
      if (limited('key:' + ip))
        return fail(429, 'Please try again in one minute.')
      return fail(
        401,
        authorize
          ? 'Sign in with the studio owner account.'
          : 'Enter the admin key from the server environment.',
      )
    }
    if (pathname === '/api/admin/session' && req.method === 'POST')
      return respond(200, { authenticated: true, hosted: !!authorize })
    if (pathname === '/api/admin/enquiries' && req.method === 'GET') {
      const offset = Math.max(
        0,
        Math.min(parseInt(searchParams.get('offset'), 10) || 0, 2147483647),
      )
      const limit = Math.max(
        1,
        Math.min(parseInt(searchParams.get('limit'), 10) || 50, 50),
      )
      return respond(
        200,
        await db.inbox(
          offset,
          (searchParams.get('q') || '').trim().slice(0, 100),
          limit,
        ),
      )
    }
    if (pathname.startsWith('/api/admin/content/'))
      return change(req, db, media, pathname.split('/').at(-1))
  }
  if (pathname === '/api/enquiries' && req.method === 'POST') {
    if (limited(ip))
      return fail(429, 'Please wait a minute before sending another enquiry.')
    if (
      !/^application\/json(?:\s*;|$)/i.test(
        req.headers.get('content-type') || '',
      )
    )
      return fail(415, 'Send JSON.')
    if (Number(req.headers.get('content-length')) > 16384)
      return fail(413, 'Your brief is too long.')
    let data
    try {
      const reader = req.body.getReader()
      let size = 0,
        raw = ''
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if ((size += value.length) > 16384)
          return fail(413, 'Your brief is too long.')
        raw += decoder.decode(value, { stream: true })
      }
      data = JSON.parse(raw + decoder.decode())
    } catch {
      return fail(400, 'Could not read this submission.')
    }
    const [name, email, service, brief] = [
      'name',
      'email',
      'service',
      'brief',
    ].map((k) => clean(data?.[k]))
    if (
      !name ||
      name.length > 100 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      [name, email, brief].some((v) => v.includes('\0'))
    )
      return fail(400, 'Enter your name and a valid email address.')
    const services = servicesFor(
      db?.readCatalog ? (await catalog(db)).content : initialCatalog,
    )
    if (!services.includes(service) || brief.length < 10 || brief.length > 3000)
      return fail(
        400,
        'Choose a service and include a brief of 10–3000 characters.',
      )
    const id = crypto.randomUUID(),
      created = new Date().toISOString()
    await db.insert([id, created, owner, name, email, service, brief])
    return respond(201, { id, created })
  }
  if (pathname === '/api/mine' && req.method === 'GET') {
    return respond(200, { enquiries: owner ? await db.mine(owner) : [] })
  }
  return fail(404, 'Unknown endpoint.')
}
