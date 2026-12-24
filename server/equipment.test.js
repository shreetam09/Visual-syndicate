import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openPostgres } from './postgres.js'
import { catalog, change } from './studio.js'
import { initialCatalog } from '../src/catalog.js'
import { modelFor, models, withStudioGear } from '../src/gearData.js'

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
  const adopted = { ...ronin, modelId: 'dji-rs-4' }
  assert.deepEqual(upgrade([custom, ronin]).devices, [custom, adopted])
  assert.deepEqual(upgrade([sample, ronin]).devices, [adopted])
  assert.deepEqual(withStudioGear({ ...updated, devices: [] }).devices, [])
})

test('removing the sample does not suppress new inventory, but removing the RS 4 does', () => {
  const upgraded = withStudioGear({ gearEdition: 6, devices: [] })
  assert.deepEqual(upgraded.devices.map(row => row.id), ['dji-rs-4'])
  assert.deepEqual(withStudioGear({ ...upgraded, devices: [] }).devices, [])
})

test('a Ronin name outside Motion does not adopt the gimbal or suppress the new model', () => {
  const camera = { id: 'custom', title: 'DJI Ronin 4', type: 'Camera', text: 'Camera rig' }
  const { devices } = withStudioGear({ gearEdition: 6, devices: [camera] })
  assert.deepEqual(devices[0], camera)
  assert.equal(modelFor(devices[0]), undefined)
  assert.equal(devices[1].id, 'dji-rs-4')
  const corrected = { ...camera, type: 'Motion', title: 'Sony FX6', modelId: 'dji-rs-4' }
  assert.equal(modelFor(corrected).id, 'sony-fx6')
})

test('restoring the current API refreshes a saved edition 7 view without a write', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const devices = [{ id: 'dji-rs-4', type: 'Motion', title: 'Our gimbal', text: 'Studio notes' }]
  assert.ok(await db.saveCatalog('initial', 'saved', JSON.stringify({ gearEdition: 7, devices })))
  const previousVersion = 'saved:gear-7'
  const current = await catalog(db)
  assert.notEqual(current.version, previousVersion)
  assert.equal(current.content.devices[0].specUrl, 'https://www.dji.com/rs-4/specs')
  const stale = await change(new Request('https://studio.test/', {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: previousVersion, id: devices[0].id }),
  }), db, {}, 'devices')
  assert.equal(stale.status, 409)
  assert.deepEqual(await catalog(db), current)
})

test('an adopted Ronin keeps its model and links across a Studio rename and reload', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const original = {
    id: 'custom-rs', title: 'DJI Ronin 4', type: 'Motion',
    image: '/existing.jpg', sample: false, text: 'Studio notes',
  }
  const data = { gearEdition: 6, devices: [original], team: [], projects: [], pricing: [] }
  assert.ok(await db.saveCatalog('initial', 'saved', JSON.stringify(data)))
  const source = 'https://www.dji.com/rs-4/specs'
  const override = 'https://example.com/manual'
  async function save(method, entry) {
    const { version } = await catalog(db)
    const result = await change(new Request('https://studio.test/', {
      method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id: original.id, entry }),
    }), db, {}, 'devices')
    assert.equal(result.status, 200)
    const reloaded = await catalog(db)
    assert.deepEqual(await result.json(), reloaded)
    return reloaded.content.devices
  }
  const [before] = (await catalog(db)).content.devices
  assert.equal(before.specUrl, source)
  const renamed = { ...original, title: 'Our stabilizer' }
  // Edition 6 echoes the fallback URL but knows nothing about model IDs.
  const rows = await save('PUT', { ...renamed, specUrl: before.specUrl })
  assert.deepEqual(rows, [{ ...renamed, modelId: 'dji-rs-4', specUrl: source, defaultSpec: true }])
  assert.equal(modelFor(rows[0]).id, 'dji-rs-4')
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, {})
  const [custom] = await save('PUT', { ...renamed, specUrl: override, modelId: 'sony-fx6' })
  assert.equal(custom.specUrl, override)
  assert.equal(custom.defaultSpec, undefined)
  assert.equal(modelFor(custom).id, 'dji-rs-4')
  assert.deepEqual(await save('PUT', renamed), [custom])
  assert.deepEqual(await save('PUT', { ...renamed, specUrl: '' }), rows)
  const [corrected] = await save('PUT', { ...rows[0], type: 'Camera', title: 'Sony FX6' })
  assert.equal(corrected.id, original.id)
  assert.equal(corrected.modelId, undefined)
  assert.equal(corrected.specUrl, undefined)
  assert.equal(modelFor(corrected).id, 'sony-fx6')
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).modelIds, {})
  const [reassigned] = await save('PUT', original)
  assert.equal(reassigned.modelId, 'dji-rs-4')
  assert.deepEqual(await save('DELETE'), [])
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).modelIds, {})
  const [other] = await save('POST', { ...renamed, modelId: 'dji-rs-4', defaultSpec: true })
  assert.equal(modelFor(other), undefined)
  assert.equal(other.specUrl, undefined)
  // A legacy create form cannot have prefilled an automatic URL.
  const created = await save('POST', { ...original, specUrl: source })
  const added = created.find(device => device.id !== other.id)
  assert.equal(added.specUrl, source)
  assert.equal(added.defaultSpec, undefined)
  assert.equal(JSON.parse((await db.readCatalog()).gear).links[added.id], source)
})

test('Studio separates a resulting RS 4 default from an explicit URL on a correction', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const source = 'https://www.dji.com/rs-4/specs'
  const row = { id: 'rig', type: 'Motion', title: 'Handheld rig', text: 'Studio notes' }
  const data = { gearEdition: 7, devices: [row] }
  assert.ok(await db.saveCatalog('initial', 'saved', JSON.stringify(data)))
  async function rename(title, specUrl, explicitSpecUrl) {
    const { version } = await catalog(db)
    const entry = { ...row, title, specUrl, explicitSpecUrl }
    const result = await change(new Request('https://studio.test/', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id: row.id, entry }),
    }), db, {}, 'devices')
    assert.equal(result.status, 200)
    const saved = await catalog(db)
    assert.deepEqual(await result.json(), saved)
    return saved.content.devices[0]
  }
  // A blank legacy form had no default to echo, so its typed URL is intentional.
  const adopted = await rename('DJI RS 4', source)
  assert.equal(adopted.defaultSpec, undefined)
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, { rig: source })
  const ronin = await rename('DJI RS 4', '')
  assert.equal(ronin.defaultSpec, true)
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, {})
  const explicit = await rename('DJI RS 4', source, true)
  assert.equal(explicit.defaultSpec, undefined)
  assert.equal(explicit.specUrl, source)
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, { rig: source })
  assert.equal((await rename('DJI RS 4', '')).defaultSpec, true)
  const custom = await rename('Sony FX6', source, true)
  assert.equal(custom.specUrl, source)
  assert.equal(custom.defaultSpec, undefined)
  assert.equal(custom.explicitSpecUrl, undefined)
  assert.equal(modelFor(custom).id, 'sony-fx6')
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, { rig: source })
  // The same saved override must survive both a rename and a description edit.
  assert.equal((await rename('Ronin 4', source, true)).defaultSpec, undefined)
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, { rig: source })
  assert.equal((await rename('Ronin 4', '')).defaultSpec, true)
  assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, {})
  assert.equal((await rename('Sony FX6', source)).specUrl, undefined)
})

test('an existing DJI override survives unrelated edits and a later device correction', async t => {
  const db = await openPostgres(null, 'memory://')
  t.after(() => db.close())
  const source = 'https://www.dji.com/rs-4/specs'
  const row = { id: 'studio', type: 'Motion', title: 'Ronin 4', text: 'Studio notes' }
  const data = JSON.stringify({ gearEdition: 6, devices: [row] })
  const links = { studio: source }
  assert.ok(await db.saveCatalog('initial', 'saved', data, JSON.stringify({ links })))
  for (const edit of [
    { text: 'Changed description' },
    { text: 'Entered URL', specUrl: source, explicitSpecUrl: true },
    { type: 'Camera', title: 'Camera rig', specUrl: source },
  ]) {
    const { version } = await catalog(db)
    const result = await change(new Request('https://studio.test/', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, id: row.id, entry: { ...row, ...edit } }),
    }), db, {}, 'devices')
    assert.equal(result.status, 200)
    const [device] = (await catalog(db)).content.devices
    assert.equal(device.specUrl, source)
    assert.equal(device.defaultSpec, undefined)
    assert.deepEqual(JSON.parse((await db.readCatalog()).gear).links, links)
  }
})
