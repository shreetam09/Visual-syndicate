import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { openPostgres, prepareStudio } from './postgres.js'
import { catalog, change } from './studio.js'
import { initialCatalog } from '../src/catalog.js'
import { modelFor, models, withStudioGear } from '../src/gearData.js'
import {
  compareLenses, deviceUrl, pairingDetails, pairingInventory,
  pairUrl, readCategory, readPair, selectPair,
} from '../src/lensCompatibility.js'
import { api } from './api.js'

const sample = {
  name: "Alex O'Neil",
  email: 'test@example.com',
  service: 'Filmmaking',
  brief: 'Short film for our launch.',
}
const send = (data, ctx) =>
  api(
    new Request('https://studio.test/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' },
    }),
    ctx,
  )
const read = (ctx, key) =>
  api(
    new Request('https://studio.test/api/admin/enquiries', {
      headers: key ? { 'x-api-key': key } : {},
    }),
    ctx,
  )

test('PostgreSQL stores a brief across restarts and only releases it with the configured key', async () => {
  const dir = await mkdtemp(join(os.tmpdir(), 'vs-test-'))
  const ctx = {
    ip: 'test-save',
    adminKey: randomBytes(32).toString('hex'),
    db: await openPostgres(null, dir),
  }
  try {
    const response = await send(sample, ctx)
    assert.equal(response.status, 201)
    const { id } = await response.json()
    await ctx.db.close()
    ctx.db = await openPostgres(null, dir)
    assert.equal((await read(ctx)).status, 401)
    assert.equal((await read(ctx, 'wrong')).status, 401)
    assert.equal(
      (await read({ ...ctx, adminKey: undefined }, ctx.adminKey)).status,
      401,
    )
    const { enquiries } = await (await read(ctx, ctx.adminKey)).json()
    assert.equal(enquiries.length, 1)
    const { created, ...saved } = enquiries[0]
    assert.ok(Number.isFinite(Date.parse(created)))
    assert.deepEqual(saved, { ...sample, id })
  } finally {
    await ctx.db.close()
    await rm(dir, { recursive: true, force: true })
  }
})
test('Invalid submissions are rejected before database access', async () => {
  for (const extra of [
    { email: 'invalid' },
    { brief: 'Hi' },
    { service: 'Unknown' },
    { name: '  ' },
  ]) {
    assert.equal(
      (await send({ ...sample, ...extra }, { ip: 'test-invalid' })).status,
      400,
    )
  }
  assert.equal(
    (await send({ ...sample, brief: 'a'.repeat(18000) }, { ip: 'test-size' }))
      .status,
    413,
  )
})
test('Excessive repeat submissions are throttled', async () => {
  const ctx = { ip: 'test-limit', db: { insert: async () => {} } }
  for (let i = 0; i < 8; i++)
    assert.equal((await send(sample, ctx)).status, 201)
  assert.equal((await send(sample, ctx)).status, 429)
})
test('admin can manage every section, search original enquiries and reject stale changes', async () => {
  const db = await openPostgres(null, 'memory://')
  const adminKey = randomBytes(32).toString('hex')
  const media = new Map()
  const ctx = {
    ip: 'cms',
    adminKey,
    db,
    media: {
      get: (id) => media.get(id),
      put: (id, b) => media.set(id, b),
      delete: async (id) => media.delete(id),
    },
  }
  const call = (path, method = 'GET', body, key = adminKey) =>
    api(
      new Request('https://studio.test/api/' + path, {
        method,
        headers: {
          'x-api-key': key,
          'x-studio-request': '1',
          'Content-Type': 'application/json',
        },
        body: body && JSON.stringify(body),
      }),
      ctx,
    )
  const state = async () => (await call('catalog')).json()
  const write = (kind, method, data) =>
    call('admin/content/' + kind, method, data)
  try {
    assert.equal(
      (
        await call(
          'admin/content/team',
          'DELETE',
          { version: 'initial', id: 'founder' },
          'wrong',
        )
      ).status,
      401,
    )
    assert.equal((await call('admin/session', 'POST')).status, 200)
    await send(sample, ctx)
    for (const [kind, entry] of Object.entries({
      team: {
        name: 'Amit', role: 'Editor',
        portfolio: 'https://example.com/work',
        instagram: 'https://www.instagram.com/example/',
        linkedin: 'https://linkedin.com/in/example',
      },
      devices: {
        title: 'Test camera',
        type: 'Camera',
        text: 'For documentary shoots',
        specUrl: 'https://example.com/camera',
      },
      projects: {
        title: 'Short Film',
        type: 'Film',
        text: 'Synopsis',
        link: 'https://example.com/',
      },
      pricing: {
        price: 16999,
        name: 'Creative',
        items: ['Editing'],
        tagline: 'Test package',
      },
    })) {
      const before = await state()
      const photo =
        kind === 'projects'
          ? 'data:image/jpeg;base64,' +
            Buffer.from([
              255, 216, 255, 224, 0, 8, 0, 0, 0, 0, 255, 217,
            ]).toString('base64')
          : undefined
      const create = await write(kind, 'POST', {
        version: before.version,
        entry,
        photo,
      })
      assert.equal(create.status, 200)
      const after = await state()
      const previousIds = before.content[kind].map((item) => item.id)
      const row = after.content[kind].find((item) => !previousIds.includes(item.id))
      assert.ok(row)
      const expectedIds = kind === 'projects'
        ? [row.id, ...previousIds]
        : [...previousIds, row.id]
      assert.deepEqual(after.content[kind].map((item) => item.id), expectedIds)
      if (kind === 'devices') {
        assert.equal(row.specUrl, entry.specUrl)
        const badUrl = await write(kind, 'PUT', {
          version: after.version, id: row.id, entry: { ...entry, specUrl: 'http://example.com' },
        })
        assert.equal(badUrl.status, 400)
      }
      if (kind === 'team') {
        for (const key of ['portfolio', 'instagram', 'linkedin'])
          assert.equal(row[key], entry[key])
        for (const invalid of [
          { portfolio: 'javascript:alert(1)' },
          { linkedin: 'https://linkedin.com.example.org/' },
          { instagram: 'https://user@instagram.com/' },
          { portfolio: 'http://example.org/' },
        ]) {
          const result = await write(kind, 'PUT', {
            version: after.version, id: row.id, entry: { ...entry, ...invalid },
          })
          assert.equal(result.status, 400)
        }
        entry.instagram = ''
      }
      if (photo) assert.equal((await call(row.image.slice(5))).status, 200)
      const body = {
        version: after.version,
        id: row.id,
        entry: {
          ...entry,
          price: 12999,
          role: 'Director',
          text: 'Updated description',
        },
      }
      assert.equal((await write(kind, 'PUT', body)).status, 200)
      assert.equal((await write(kind, 'PUT', body)).status, 409)
      const fresh = await state()
      assert.deepEqual(fresh.content[kind].map((item) => item.id), expectedIds)
      if (kind === 'team') {
        const updated = fresh.content.team.find((m) => m.id === row.id)
        assert.equal(updated.instagram, undefined)
        assert.equal(updated.portfolio, entry.portfolio)
      }
      if (kind === 'pricing') {
        assert.equal(fresh.content.pricing.at(-1).price, 12999)
        assert.equal(
          (await send({ ...sample, service: 'Creative' }, ctx)).status,
          201,
        )
      }
      assert.equal(
        (await write(kind, 'DELETE', { id: row.id, version: fresh.version }))
          .status,
        200,
      )
      assert.deepEqual((await state()).content[kind], before.content[kind])
    }
    assert.equal(media.size, 0)
    const inbox = await (await call('admin/enquiries?q=creative')).json()
    assert.equal(inbox.total, 1)
    assert.equal(inbox.enquiries[0].email, sample.email)
    const paged = await (await call('admin/enquiries?limit=1&offset=1')).json()
    assert.equal(paged.total, 2)
    assert.equal(paged.enquiries.length, 1)
  } finally {
    await db.close()
  }
})

test('camera inventory upgrades once and respects Studio edits and removals', () => {
  const cameras = withStudioGear(initialCatalog).devices.filter(row => row.type === 'Camera')
  assert.equal(cameras.length, 11)
  assert.equal(new Set(cameras.map(row => row.id)).size, 11)
  assert.ok(cameras.every(row => !row.sample))
  const custom = { id: 'custom', type: 'Camera', title: 'Sony A7 IV', text: 'Studio notes' }
  const existing = withStudioGear({ gearEdition: 1, devices: [custom] })
  assert.equal(existing.devices.filter(d => d.type === 'Camera').length, 9)
  assert.deepEqual(existing.devices[0], custom)
  existing.devices = existing.devices.filter(d => d.id !== 'sony-fx6')
  assert.equal(withStudioGear(existing).devices.filter(d => d.type === 'Camera').length, 8)
})

test('each studio camera has its own viewer model and the R6 rename respects saved edits', () => {
  const cameras = withStudioGear(initialCatalog).devices.filter(d => d.type === 'Camera')
  const ids = cameras.map(row => modelFor(row).id)
  assert.equal(new Set(ids).size, 11)
  const saved = { id: 'canon-r6-v', title: 'Canon R6 V', text: 'Saved details' }
  const upgrade = row => withStudioGear({ gearEdition: 2, devices: [row] }).devices.filter(d => d.id === row.id)
  assert.deepEqual(upgrade(saved), [{ ...saved, title: 'Canon EOS R6 Mark 5' }])
  const custom = { ...saved, title: 'Studio camera' }
  assert.deepEqual(upgrade(custom), [custom])
})

test('lens inventory upgrades once, with distinct optics and preserved Studio entries', () => {
  const lenses = withStudioGear(initialCatalog).devices.filter(d => d.type === 'Lenses')
  assert.equal(lenses.length, 19)
  const optics = lenses.map(modelFor)
  assert.equal(new Set(optics.map(m => m.id)).size, 19)
  for (const [system, count] of [['Sony', 8], ['Nikon', 7], ['Canon', 4]]) {
    assert.equal(optics.filter(m => m.system === system).length, count)
  }
  assert.ok(lenses.every(d => !d.sample && d.text.length > 50))
  const custom = { id: 'custom', type: 'Lenses', title: 'Sony 35mm GM f/1.4', text: 'Saved' }
  const upgraded = withStudioGear({ gearEdition: 3, devices: [custom] })
  assert.equal(upgraded.devices.filter(d => d.type === 'Lenses').length, 16)
  assert.equal(upgraded.devices[0], custom)
  assert.equal(modelFor(custom).id, 's35gm')
  upgraded.devices = upgraded.devices.filter(row => row.id !== 'c35')
  assert.equal(withStudioGear(upgraded).devices.filter(d => d.type === 'Lenses').length, 15)
})

test('collection and pairing use the same lens order and keep ties in Studio order', () => {
  const ids = ['c50', 's70200gm', 'n35', 's2470gm', 'sg2470', 's35gm', 'n2470f4']
  const lenses = ids.map(id => modelFor({ id }))
  const ordered = [...lenses].sort(compareLenses)
  assert.deepEqual(ordered.map(lens => lens.id),
    ['s2470gm', 'sg2470', 's35gm', 's70200gm', 'n2470f4', 'n35', 'c50'])
  const kits = pairingInventory([...lenses, modelFor({ id: 'sony-a7-iv' })])
  assert.deepEqual(kits[0].lenses.map(lens => lens.model), ordered.slice(0, 4))
})

test('3D pairing covers the published bodies and lenses with the right mounts', () => {
  const kits = pairingInventory(models)
  const adapters = new Map([
    ['n18140', 'FTZ'], ['t2470', 'FTZ'], ['c85', 'EF–EOS R'], ['c2470', 'EF–EOS R'],
  ])
  assert.equal(kits.length, 11)
  assert.equal(new Set(kits.flatMap(k => k.lenses.map(l => l.row.id))).size, 19)
  for (const camera of kits) {
    const brand = camera.model.brand
    assert.equal(camera.lenses.length, { Sony: 8, Nikon: 7, Canon: 4 }[brand])
    for (const lens of camera.lenses) {
      assert.equal(lens.model.system, brand)
      const fit = pairingDetails(camera.model, lens.model)
      assert.equal(fit.mount, { Sony: 'Sony E', Nikon: 'Nikon Z', Canon: 'Canon RF' }[brand])
      assert.equal(fit.adapter, adapters.get(lens.model.id))
    }
  }
  const defaults = selectPair(kits)
  assert.equal(defaults.camera.row.id, 'sony-a7-iv')
  assert.equal(defaults.lens.row.id, 's2470gm')
  assert.equal(selectPair(kits, 'canon-r8', 's35gm').lens.model.system, 'Canon')
  assert.equal(selectPair(kits, null, 'n50').camera.model.brand, 'Nikon')
})

test('pairing honours Studio edits, removals and stale selections', () => {
  const camera = { id: 'zve10', type: 'Camera', title: 'Studio body' }
  const lens = { id: 'custom', type: 'Lenses', title: 'Sony 35mm f/1.4 GM' }
  assert.deepEqual(pairingInventory([camera]), [])
  assert.deepEqual(pairingInventory([camera, { ...lens, type: 'Sound' }]), [])
  const kits = pairingInventory([camera, lens])
  const pair = selectPair(kits, 'removed', 'missing')
  assert.equal(pair.camera.row, camera)
  assert.equal(pair.lens.row, lens)
  assert.equal(selectPair([]), null)
})

test('pairing links round-trip independently of Studio categories', () => {
  const devices = [{ type: 'Pairing' }]
  const legacy = new URL('https://studio.test/devices?category=pairing&ref=test#gear')
  assert.equal(readPair(legacy.searchParams), null)
  legacy.searchParams.set('model', 'body')
  assert.equal(readPair(legacy.searchParams), null)
  legacy.searchParams.set('lens', 'zoom')
  assert.deepEqual(readPair(legacy.searchParams), { camera: 'body', lens: 'zoom' })

  const link = new URL(pairUrl(legacy.href, 'body 1', 'lens+2'))
  assert.equal(link.searchParams.get('view'), 'pairing')
  assert.equal(link.searchParams.has('category'), false)
  assert.deepEqual(readPair(link.searchParams), { camera: 'body 1', lens: 'lens+2' })
  const category = new URL(deviceUrl(link.href, 'Pairing', devices))
  assert.equal(readPair(category.searchParams), null)
  assert.equal(category.searchParams.get('category'), 'Pairing')
  assert.equal(category.searchParams.get('exactCategory'), '1')
  assert.equal(deviceUrl(link.href, 'All', devices), 'https://studio.test/devices?ref=test#gear')
})

test('category links preserve published models and distinguish exact Studio labels', () => {
  const devices = [{ id: 'nikon-z6-ii', type: 'Camera' }, { type: 'Audio' }, { type: 'audio' }]
  const link = 'https://studio.test/devices?category=camera&model=nikon-z6-ii'
  assert.equal(readCategory(new URL(link).searchParams, devices), 'Camera')
  assert.equal(readCategory(new URLSearchParams('category=audio'), devices), 'Audio')
  assert.equal(deviceUrl(link, 'All', devices), 'https://studio.test/devices?model=nikon-z6-ii')
  for (const type of ['Audio', 'audio']) {
    const query = new URL(deviceUrl(link, type, devices)).searchParams
    assert.equal(readCategory(query, devices), type)
    assert.equal(query.get('model'), 'nikon-z6-ii')
    assert.equal(deviceUrl('https://studio.test/devices?' + query, 'All', devices),
      'https://studio.test/devices?model=nikon-z6-ii')
  }
})

test('saved category links survive a later Studio label that differs only in case', () => {
  for (const [selected, added] of [['Camera', 'camera'], ['audio', 'Audio']]) {
    const devices = [{ type: 'Other' }, { type: selected }]
    const saved = new URL(deviceUrl('https://studio.test/devices', selected, devices))
    devices[0].type = added
    assert.equal(readCategory(saved.searchParams, devices), selected)
    const legacy = new URLSearchParams({ category: selected.toLowerCase() })
    assert.equal(readCategory(legacy, devices), added)
  }
})

test('category transitions drop removed models and clear exact labels in pairing mode', () => {
  const link = 'https://studio.test/devices?category=camera&exactCategory=1&model=nikon-z6-ii'
  assert.equal(deviceUrl(link, 'All', []), 'https://studio.test/devices')
  assert.equal(new URL(pairUrl(link, 'body', 'lens')).searchParams.has('exactCategory'), false)
})

test('an unrecognized Studio title keeps its standalone selection while the row exists', () => {
  const devices = [{ id: 'custom', type: 'Camera', title: 'Under revision' }]
  const link = 'https://studio.test/devices?category=camera&model=custom'
  assert.equal(deviceUrl(link, 'All', devices), 'https://studio.test/devices?model=custom')
})

test('a temporary display fallback leaves the original pairing restorable', () => {
  const link = new URLSearchParams('view=pairing&model=sony-a7-iv&lens=s70200gm')
  const requested = readPair(link)
  const display = rows => selectPair(pairingInventory(rows), requested.camera, requested.lens)
  assert.equal(display([]), null)
  assert.notEqual(display(models.filter(m => m.id !== 'sony-a7-iv')).camera.row.id, requested.camera)
  assert.notEqual(display(models.filter(m => m.id !== 's70200gm')).lens.row.id, requested.lens)
  assert.equal(display(models).camera.row.id, 'sony-a7-iv')
  assert.equal(display(models).lens.row.id, 's70200gm')
})

test('each 3D model links to a distinct product, manufacturer range or manual', () => {
  assert.equal(models.length, 48)
  assert.equal(new Set(models.map(m => m.id)).size, models.length)
  assert.equal(new Set(models.map(m => m.source)).size, models.length)
  for (const model of models) {
    const url = new URL(model.source)
    assert.equal(url.protocol, 'https:')
    if (model.id === 'comica-cvm-wm300' || model.id === 'godox-ad200') {
      assert.equal(url.hostname, model.id === 'godox-ad200' ? 'www.bhphotovideo.com' : 'ikancorp.com')
      assert.match(url.pathname, /\.pdf$/)
      assert.match(model.sourceLabel, /manual/)
    } else {
      assert.match(url.hostname, /(^|\.)(dji\.com|sony\.net|sony\.jp|nikon\.com|sigma-global\.com|tamron\.com|canon|canon\.com|hiffin\.in|digitek\.net\.in|rode\.com|godox\.com)$/)
    }
  }
})

test('DJI transmitter replaces the sample while keeping custom audio records', () => {
  const sound = withStudioGear(initialCatalog).devices.filter(d => d.type === 'Sound')
  assert.equal(sound.length, 4)
  assert.equal(modelFor(sound[0]).id, 'dji-mic-mini-2')
  assert.equal(sound[0].sample, false)
  const sample = initialCatalog.devices.find(row => row.id === 'gear-5')
  const custom = { ...sample, text: 'Studio microphone' }
  const saved = withStudioGear({ gearEdition: 4, devices: [custom] })
  const additions = withStudioGear({ gearEdition: 5, devices: [] }).devices
  assert.deepEqual(saved.devices, [custom, sound[0], ...additions])
  saved.devices.splice(1, 1)
  assert.deepEqual(withStudioGear(saved).devices, [custom, ...additions])
  const existing = { ...sound[0], id: 'studio-mic', text: 'Our interview mic' }
  const upgraded = withStudioGear({ gearEdition: 4, devices: [sample, existing] })
  assert.deepEqual(upgraded.devices, [existing, ...additions])
})

test('edition 5 gains all 17 newer models once, preserving custom entries and earlier deletions', () => {
  const { devices, gearEdition } = withStudioGear({ gearEdition: 5, devices: [] })
  assert.equal(gearEdition, 7)
  assert.equal(devices.length, 17)
  for (const [type, count] of [['Sound', 3], ['Lighting', 11], ['Drones', 2], ['Motion', 1]]) {
    assert.equal(devices.filter(row => row.type === type).length, count)
  }
  for (const row of devices) {
    assert.equal(modelFor({ title: row.title }).id, row.id)
    assert.ok(!row.sample && row.text.length > 50)
    assert.equal(modelFor(row).specs.length, 3)
  }
  const mic = { id: 'custom', title: 'Rode VideoMic GO II', type: 'Sound', text: 'Saved copy' }
  const light = { id: 'hiffin-hf-250pro', type: 'Lighting', title: 'Studio key', text: 'Our light' }
  const saved = withStudioGear({ gearEdition: 5, devices: [mic, light] })
  assert.deepEqual(saved.devices.slice(0, 2), [mic, light])
  assert.deepEqual(new Set(saved.devices.map(row => modelFor(row).id)), new Set(devices.map(row => row.id)))
  assert.equal(saved.devices.length, 17)
  saved.devices = saved.devices.filter(row => row.id !== 'dji-mini-3')
  assert.equal(withStudioGear(saved).devices.length, 16)
})

test('edition 6 replaces only the untouched gimbal sample and respects Ronin edits', () => {
  const upgrade = devices => withStudioGear({ gearEdition: 6, devices })
  const sample = initialCatalog.devices.find(row => row.id === 'gear-3')
  const updated = upgrade([sample])
  assert.deepEqual(updated.devices.map(row => row.id), ['dji-rs-4'])
  const custom = { ...sample, text: 'Our spare gimbal' }
  const ronin = { ...updated.devices[0], id: 'studio-rs', title: 'DJI Ronin 4', text: 'Studio notes' }
  assert.deepEqual(upgrade([custom, ronin]).devices, [custom, ronin])
  assert.deepEqual(upgrade([sample, ronin]).devices, [ronin])
  assert.deepEqual(withStudioGear({ ...updated, devices: [] }).devices, [])
})

test('the catalogue version identifies the served gear edition and protects stale saves', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const first = await catalog(db)
  assert.notEqual(first.version, 'initial')
  assert.equal((await catalog(db)).version, first.version)
  const previous = JSON.stringify({ ...initialCatalog, gearEdition: 1 })
  assert.ok(await db.saveCatalog('initial', 'saved', previous))
  const served = await catalog(db)
  assert.notEqual(served.version, 'saved')
  assert.ok(served.content.devices.some(device => device.id === 'dji-mic-mini-2'))
  const remove = version => change(new Request('https://studio.test/', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version, id: 'dji-mic-mini-2' }),
  }), db, {}, 'devices')
  assert.equal((await remove('saved')).status, 409)
  const saved = await remove(served.version)
  assert.equal(saved.status, 200)
  assert.deepEqual(await saved.json(), await catalog(db))
  assert.equal((await remove(served.version)).status, 409)
})

test('an almost-full pre-upgrade catalogue still accepts edits and successive removals', async t => {
  const legacy = { id: 'legacy', type: 'Camera', title: 'Sony α7 IV', text: 'Saved copy' }
  const camera = { ...legacy, id: 'sony-fx6', title: 'Sony FX6' }
  const other = { ...legacy, id: 'second', title: 'Film camera' }
  const data = { gearEdition: 1, devices: [legacy, camera, other], team: [], projects: [], pricing: [] }
  const member = { name: 'Artist', role: 'Editor', text: 'a'.repeat(1500), image: '' }
  const limit = 1500000
  const count = Math.floor((limit - Buffer.byteLength(JSON.stringify(data))) /
    (Buffer.byteLength(JSON.stringify({ ...member, id: '0000' })) + 1))
  data.team = Array.from({ length: count }, (_, i) => ({ ...member, id: String(i).padStart(4, '0') }))
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const payload = JSON.stringify(data)
  assert.ok(Buffer.byteLength(payload) <= limit)
  assert.ok(await db.saveCatalog('initial', 'older', payload))
  assert.ok(Buffer.byteLength(JSON.stringify((await catalog(db)).content)) > limit)
  async function write(method, id, entry, kind = 'team') {
    const { version } = await catalog(db)
    return change(new Request('https://studio.test/', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id, entry }),
    }), db, {}, kind)
  }
  assert.equal((await write('PUT', '0000', { ...member, name: 'Editor' })).status, 200)
  // The previous web client can still edit through the current API after a
  // client rollback. An unrelated update must retain the overflow devices.
  const before = await catalog(db)
  assert.equal(before.content.gearEdition, 7)
  assert.ok(JSON.parse((await db.readCatalog()).gear).overflow.some(d => d.id === 'dji-air-3'))
  assert.equal((await write('PUT', '0000', { ...member, name: 'Editor', role: 'Artist' })).status, 200)
  const after = await catalog(db)
  assert.equal(after.content.team[0].role, 'Artist')
  assert.deepEqual(after.content.devices, before.content.devices)
  const previous = await db.readCatalog()
  assert.ok(Buffer.byteLength(previous.payload) <= limit)
  assert.equal((await write('POST', null, { ...member, text: '音'.repeat(1500) })).status, 413)
  assert.deepEqual(await db.readCatalog(), previous)
  // A payload-only rollback can delete a row before a separately stored camera.
  const rollback = JSON.parse(previous.payload)
  assert.equal(rollback.devices.shift().id, legacy.id)
  assert.ok(await db.saveCatalog(previous.version, 'rollback', JSON.stringify(rollback), previous.gear))
  const restored = (await catalog(db)).content.devices
  assert.deepEqual(restored.slice(0, 2).map(d => d.id), [camera.id, other.id])
  assert.ok(!restored.some(row => row.title === legacy.title))
  const fx6 = (await catalog(db)).content.devices.find(row => row.id === 'sony-fx6')
  const tooLarge = { ...fx6, text: '音'.repeat(1500) }
  assert.equal((await write('PUT', fx6.id, tooLarge, 'devices')).status, 413)
  const revised = { ...fx6, text: 'Custom studio description' }
  assert.equal((await write('PUT', fx6.id, revised, 'devices')).status, 200)
  const reloaded = await catalog(db)
  assert.equal(reloaded.content.devices.find(row => row.id === fx6.id).text, revised.text)
  assert.equal((await write('DELETE', fx6.id, null, 'devices')).status, 200)
  assert.ok(!(await catalog(db)).content.devices.some(row => row.id === fx6.id))
  assert.ok(Buffer.byteLength((await db.readCatalog()).payload) <= limit)
  for (const id of ['0001', '0002']) assert.equal((await write('DELETE', id)).status, 200)
  const { content } = await catalog(db)
  assert.equal(content.team.length, count - 2)
  assert.equal(content.team[0].name, 'Editor')
  assert.equal(content.devices.filter(d => d.id === 'dji-mic-mini-2').length, 1)
})

test('saved device IDs take precedence over the title of another model', () => {
  const renamed = { id: 'sony-a7-iv', title: 'Sony α7 III', type: 'Camera', text: 'Studio edit' }
  assert.equal(modelFor(renamed).id, renamed.id)
  const { devices } = withStudioGear({ gearEdition: 1, devices: [renamed] })
  assert.deepEqual(devices.filter(row => row.id === renamed.id), [renamed])
  assert.ok(devices.some(row => row.id === 'sony-a7-iii'))
})

test('edition-less catalogues retain a customised original camera exactly once', () => {
  const custom = { id: 'legacy', title: 'Sony ZV-E10', text: 'Studio camera', type: 'Camera' }
  const upgraded = withStudioGear({ devices: [custom] })
  const matches = upgraded.devices.filter(device => modelFor(device)?.id === 'zve10')
  assert.deepEqual(matches, [custom])
})

test('a legacy device edit preserves the override, and current Studio can clear it', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const id = 'dji-mic-mini-2'
  const find = content => content.devices.find(device => device.id === id)
  async function save(specUrl) {
    const { version, content } = await catalog(db)
    const entry = { ...find(content), specUrl }
    if (specUrl === undefined) delete entry.specUrl
    const res = await change(new Request('https://studio.test/', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id, entry }),
    }), db, {}, 'devices')
    assert.equal(res.status, 200)
  }
  await save('HTTPS://example.com/specifications')
  await save(undefined)
  assert.equal(find((await catalog(db)).content).specUrl, 'https://example.com/specifications')
  const row = await db.readCatalog()
  assert.ok(!row.payload.includes('example.com/specifications'))
  const legacy = JSON.parse(row.payload)
  // The earlier writer retained only the device fields it knew about.
  const { type, title, sample, image } = find(legacy)
  const index = legacy.devices.findIndex(d => d.id === id)
  legacy.devices[index] = { id, type, title, sample, image, text: 'Updated by older Studio' }
  assert.ok(await db.saveCatalog(row.version, 'rollback', JSON.stringify(legacy), row.gear))
  const { content } = await catalog(db)
  assert.equal(find(content).text, 'Updated by older Studio')
  assert.equal(find(content).specUrl, 'https://example.com/specifications')
  assert.equal(content.deviceLinks, undefined)
  await save('')
  assert.equal(find((await catalog(db)).content).specUrl, undefined)
})

test('a rollback that filled the legacy payload still allows incremental recovery', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const base = { gearEdition: 5, projects: [], pricing: [], devices: [
    { id: 'test', type: 'Camera', title: 'Studio camera', text: 'Body' },
  ], team: [
    { id: 'one', name: 'Alpha', role: 'Editor', text: 'A', image: '' },
    { id: 'two', name: 'Bravo', role: 'Editor', text: 'B', image: '' },
  ] }
  const gear = JSON.stringify({ links: { test: 'https://example.com/' + 'a'.repeat(900) } })
  const payload = JSON.stringify(base)
  assert.ok(await db.saveCatalog('initial', 'head', payload, gear))
  // Simulate an older writer growing the payload without touching the gear column.
  const fill = { id: 'last', name: 'Staff', role: 'Editor', text: 'x'.repeat(1200) }
  base.team.push({ ...fill, text: '' })
  const count = Math.floor((1500000 - Buffer.byteLength(JSON.stringify(base)) - 1) /
    (Buffer.byteLength(JSON.stringify(fill)) + 1))
  for (let i = 0; i < count; i++)
    base.team.push({ ...fill, id: String(i).padStart(4, '0') })
  const gap = 1500000 - Buffer.byteLength(JSON.stringify(base))
  base.team[2].text = 'x'.repeat(gap)
  assert.ok(await db.saveCatalog('head', 'legacy', JSON.stringify(base), gear))
  async function write(method, id, entry) {
    const { version } = await catalog(db)
    return change(new Request('https://studio.test/', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id, entry }),
    }), db, {}, 'team')
  }
  assert.equal((await write('DELETE', 'one')).status, 200)
  const edited = { ...base.team[1], name: 'Chris' }
  assert.equal((await write('PUT', 'two', edited)).status, 200)
  assert.equal((await write('PUT', 'two', { ...edited, name: 'Longer' })).status, 413)
  assert.equal((await write('DELETE', '0000')).status, 200)
  assert.equal((await write('PUT', 'two', { ...edited, name: 'Longer' })).status, 200)
  assert.equal((await catalog(db)).content.devices[0].specUrl, JSON.parse(gear).links.test)
})

test('pre-provisioned Studio starts without ownership and checks gear access', async t => {
  const { PGlite } = await import('@electric-sql/pglite')
  const engine = new PGlite('memory://')
  t.after(() => engine.close())
  await prepareStudio(engine)
  await engine.exec(`
    CREATE ROLE studio_runtime;
    GRANT USAGE ON SCHEMA public TO studio_runtime;
    GRANT SELECT, INSERT ON enquiries TO studio_runtime;
    GRANT SELECT, INSERT, UPDATE (id, version, payload) ON studio TO studio_runtime;
    SET ROLE studio_runtime;
  `)
  await assert.rejects(prepareStudio(engine), /UPDATE on studio.gear/)
  await engine.exec(`
    RESET ROLE;
    GRANT UPDATE (gear) ON studio TO studio_runtime;
    SET ROLE studio_runtime;
  `)
  await prepareStudio(engine)
  await engine.query("INSERT INTO studio(id, version, payload, gear) VALUES('catalog','v1','{}','{}')")
  const result = await engine.query("UPDATE studio SET gear = 'updated' WHERE id = 'catalog' RETURNING gear")
  assert.equal(result.rows[0].gear, 'updated')
})

test('a database permission rejection discards only the pending upload', async () => {
  const denied = Object.assign(new Error('permission denied'), { code: '42501' })
  const db = {
    readCatalog: async () => undefined,
    saveCatalog: async () => { throw denied },
  }
  const media = new Map([['original.jpg', 'saved']])
  const { version } = await catalog(db)
  const photo = Buffer.from([255, 216, 255, 224, 0, 8, 0, 0, 0, 0, 255, 217])
  const req = new Request('https://studio.test/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      version,
      entry: { name: 'Amit', role: 'Editor' },
      photo: 'data:image/jpeg;base64,' + photo.toString('base64'),
    }),
  })
  await assert.rejects(change(req, db, {
    put: async (id, data) => media.set(id, data),
    delete: async id => media.delete(id),
  }, 'team'), denied)
  assert.deepEqual([...media.keys()], ['original.jpg'])
})
