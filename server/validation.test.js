import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { api } from './api.js'
import { openPostgres } from './postgres.js'
import { catalogImage, profileUrl } from '../src/catalogFields.js'
import {
  cleanEntry, cleanEnquiry, cleanSearch, InputError, quotablePackages, servicesFor, studioKey,
} from '../src/inputValidation.js'
import { initialCatalog } from '../src/catalog.js'

const contact = {
  name: "  D'Souza & ଓଡ଼ିଶା  ",
  email: '  client+video@example.org ',
  service: 'Filmmaking',
  brief: '  Plan 100% of our summer shoot; use the title "Select".\r\nBudget < 5000.  ',
}
const key = randomBytes(32).toString('hex')
const request = (db, path, body, ip = 'input-checks') => api(new Request('https://studio.test/api/' + path, {
  method: body ? 'POST' : 'GET',
  headers: { 'Content-Type': 'application/json', 'X-Studio-Request': '1', 'X-API-Key': key },
  body: body && JSON.stringify(body),
}), { db, adminKey: key, ip })

test('contact and search keep punctuation, Unicode and line breaks as data', () => {
  assert.deepEqual(cleanEnquiry(contact), {
    name: contact.name.trim(), email: contact.email.trim(), service: contact.service,
    brief: contact.brief.trim().replace('\r\n', '\n'),
  })
  assert.equal(cleanSearch("  O'Neil; 100%_  "), "O'Neil; 100%_")
  assert.throws(() => cleanSearch('x'.repeat(101)), InputError)
  assert.throws(() => cleanSearch('a\u0000b'), InputError)
  for (const field of [
    { name: '   ' }, { brief: '     too short     ' }, { name: 'a\nb' },
    { email: 'user@example.org\nextra' }, { email: 'a@b..c' }, { brief: '\u0000Invalid brief' },
    { name: '\ud800' }, { service: [] }, { brief: { text: 'This is not a string' } },
  ]) assert.throws(() => cleanEnquiry({ ...contact, ...field }), InputError)
})

test('Studio preserves existing header-compatible credentials and rejects invalid headers', async () => {
  const legacy = key + 'é'
  assert.equal(studioKey('\u00a0 ' + legacy + '\t\u2003'), legacy)
  assert.equal(studioKey(key.repeat(8)), key.repeat(8))
  for (const value of [key.slice(0, 31), key.repeat(9), key + '\nx', key + '\0', key + '€'])
    assert.equal(studioKey(value), null)
  const req = new Request('https://studio.test/api/admin/session', {
    method: 'POST',
    headers: { 'X-Studio-Request': '1', 'X-API-Key': studioKey(legacy) },
  })
  assert.equal((await api(req, { db: {}, adminKey: legacy, ip: 'legacy-key' })).status, 200)
})

test('briefs preserve editing cues as literal text and still reject HTML', () => {
  const brief = 'Open on the couple <fade> then <CUT> to the stage and <zoom>.'
  assert.equal(cleanEnquiry({ ...contact, brief }).brief, brief)
  for (const suffix of ['<b>End</b>', '<fade duration="2">']) {
    assert.throws(() => cleanEnquiry({ ...contact, brief: brief + suffix }), InputError)
  }
})

test('legacy quote forms can still request an exact existing package without changing Studio data', async () => {
  const legacy = '<b>Film</b>'
  const valid = 'Photo  & Film'
  const pricing = [legacy, valid, '  Padded ', ''].map(name => ({ name }))
  const catalog = { ...initialCatalog, pricing }
  const saved = []
  const db = {
    readCatalog: async () => ({ version: 'legacy', payload: JSON.stringify(catalog) }),
    insert: async row => saved.push(row[5]),
  }
  assert.deepEqual(quotablePackages(catalog), [pricing[1]])
  assert.deepEqual(servicesFor(catalog), [valid, 'Design', 'Custom project'])
  const response = await request(db, 'catalog')
  assert.deepEqual((await response.json()).content.pricing, pricing)
  for (const service of ['<b>Unknown</b>', 'Padded']) {
    const rejected = await request(db, 'enquiries', { ...contact, service }, 'legacy')
    assert.equal(rejected.status, 400)
    assert.match((await rejected.json()).error, /Choose Custom project/)
  }
  for (const service of [legacy, valid]) {
    assert.equal((await request(db, 'enquiries', { ...contact, service }, 'legacy')).status, 201)
  }
  assert.deepEqual(saved, [legacy, valid])
})

test('Studio rejects invalid optional fields, invalid flags and non-text content', () => {
  const item = { title: '  Motion study ', type: ' Video ', text: 'Cut 1\r\nCut 2' }
  const cleaned = cleanEntry('projects', {
    ...item, image: 'ignored', id: 'ignored', link: 'HTTPS://EXAMPLE.ORG/film?a=1&b=2',
  })
  assert.deepEqual(cleaned, {
    title: 'Motion study', type: 'Video', text: 'Cut 1\nCut 2',
    link: 'https://example.org/film?a=1&b=2', concept: false,
  })
  const team = { name: 'Sam', role: 'Photographer' }
  const pricing = { price: 0, name: 'Studio', tagline: 'Details', items: ['Tripod'] }
  for (const [kind, entry] of [
    ['team', { ...team, text: '<b>Biography</b>' }],
    ['team', { ...team, text: 'a'.repeat(1501) }],
    ['team', { ...team, role: 'Role\tOther' }],
    ['team', { ...team, instagram: 'https://instagram.com.example.org/user' }],
    ['projects', { ...item, title: '<i>Title</i>' }],
    ['projects', { ...item, link: 'https://example.org/' + 'a'.repeat(1000) }],
    ['projects', { ...item, link: ['https://example.org'] }],
    ['devices', { ...item, specUrl: false }],
    ['devices', { ...item, text: 'Line\u0007bell' }],
    ['devices', { ...item, sample: 'false' }],
    ['pricing', { ...pricing, items: ['<b>bold</b>'] }],
    ['pricing', { ...pricing, price: 1.5 }],
    ['pricing', { ...pricing, items: Array(16).fill('Item') }],
  ]) assert.throws(() => cleanEntry(kind, entry), InputError)
})

test('only valid web destinations and local catalogue images render', () => {
  const boundary = 'https://example.org/'.padEnd(1000, 'a')
  assert.equal(profileUrl('portfolio', boundary), boundary)
  assert.equal(profileUrl('portfolio', boundary + 'a'), null)
  for (const address of [
    'javascript:', 'data:text/plain,example', '//example.org', 'http://example.org',
    'https://user@example.org', 'https://example.org/<b>', 'https://example.org/\t',
    'https:///example.org', 'https://example.org\\example', 'https://example.org/\u0000',
  ]) {
    assert.equal(profileUrl('portfolio', address), null)
    assert.equal(catalogImage(address), undefined)
  }
  assert.equal(profileUrl('linkedin', 'https://www.linkedin.com/in/artist'), 'https://www.linkedin.com/in/artist')
  for (const path of ['/study-0.webp', '/api/media/345af703-3892-4037-a8f7-f952ab6d1602.jpg'])
    assert.equal(catalogImage(path), path)
  for (const path of ['//example.org/img.jpg', '/page.html', '/api/admin/session', '/../a.webp', '/photo.svg'])
    assert.equal(catalogImage(path), undefined)
})

test('direct API requests enforce form rules and never write rejected entries', async () => {
  const db = { readCatalog: async () => null }
  for (const field of [{ name: '<b>Client</b>' }, { email: 'x@a.' }, { brief: 'Title\u0000' }])
    assert.equal((await request(db, 'enquiries', { ...contact, ...field })).status, 400)
  const { version } = await (await request(db, 'catalog')).json()
  for (const [kind, entry] of [
    ['team', { name: 'Jo', role: 'Artist', text: '<i>notes</i>' }],
    ['projects', { title: 'Title', type: 'Film', text: 'Notes', link: 'data:text/plain,test' }],
    ['devices', { title: 'Kit', type: '<em>Motion</em>', text: 'Notes' }],
    ['pricing', { name: 'A', tagline: 'T', price: '123', items: ['First'] }],
  ]) {
    const result = await request(db, 'admin/content/' + kind, { version, entry })
    assert.equal(result.status, 400)
  }
  for (const query of ['offset=1abc', 'limit=51', 'limit=-1', 'q=%00', 'q=%09', 'q=' + 'a'.repeat(101)])
    assert.equal((await request(db, 'admin/enquiries?' + query)).status, 400)
})

test('Studio finds literal editing cues and legacy package labels in PostgreSQL', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const legacy = '<b>Film</b>'
  const brief = 'Begin with <fade> and close with <zoom>.'
  const submitted = await request(db, 'enquiries', { ...contact, brief }, 'db-cues')
  assert.equal(submitted.status, 201)
  const { id } = await submitted.json()
  const oldId = crypto.randomUUID()
  await db.insert([oldId, new Date().toISOString(), null, 'Jo', contact.email.trim(), legacy, 'Film day at the studio'])
  for (const [q, expected] of [['<fade>', id], ['<zoom>', id], [legacy, oldId]]) {
    const result = await request(db, 'admin/enquiries?' + new URLSearchParams({ q }))
    assert.equal(result.status, 200)
    assert.deepEqual((await result.json()).enquiries.map(row => row.id), [expected])
  }
})

test('PostgreSQL stores and searches punctuation literally and keeps records separate', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const first = await request(db, 'enquiries', contact, 'db-text')
  assert.equal(first.status, 201)
  const { id } = await first.json()
  const second = { ...contact, name: 'Different client', brief: 'Another film enquiry.' }
  assert.equal((await request(db, 'enquiries', second, 'db-text')).status, 201)
  for (const q of ["D'Souza", '100%', 'shoot;', '"Select"']) {
    const result = await request(db, 'admin/enquiries?' + new URLSearchParams({ q }))
    const { total, enquiries } = await result.json()
    assert.equal(total, 1)
    assert.equal(enquiries[0].id, id)
    assert.equal(enquiries[0].brief, cleanEnquiry(contact).brief)
  }
  assert.equal((await db.inbox(0, '', 10)).total, 2)
})
