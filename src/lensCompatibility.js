import { modelFor } from './gearData.js'

const mounts = { Sony: 'Sony E', Nikon: 'Nikon Z', Canon: 'Canon RF' }
export const lensSystems = Object.keys(mounts)
const adapterFor = {
  t2470: 'FTZ', n18140: 'FTZ',
  c2470: 'EF–EOS R', c85: 'EF–EOS R',
}
const defaults = { Sony: 's2470gm', Nikon: 'n2470f28', Canon: 'c50' }

// Preview links included a lens. Never infer the view from current inventory.
export function readPair(query) {
  const legacy = query.get('category') === 'pairing' && query.get('lens')
  if (query.get('view') !== 'pairing' && !legacy) return null
  return { camera: query.get('model'), lens: query.get('lens') }
}

export function readCategory(query, devices) {
  const category = query.get('category')
  if (!category) return 'All'
  // Older URLs always matched the first label regardless of case.
  if (query.get('exactCategory') === '1' && devices.some(row => row.type === category)) return category
  return devices.find(row => row.type.toLowerCase() === category.toLowerCase())?.type || 'All'
}

export function pairUrl(href, camera, lens) {
  const url = new URL(href)
  const query = url.searchParams
  query.delete('category')
  query.delete('exactCategory')
  query.set('view', 'pairing')
  query.set('model', camera)
  query.set('lens', lens)
  return url.href
}

export function deviceUrl(href, category, devices) {
  const url = new URL(href)
  const query = url.searchParams
  const id = query.get('model')
  // A filter or title edit can hide the model without removing its Studio row.
  const keepModel = !readPair(query) && devices.some(row => row.id === id)
  if (query.get('view') === 'pairing') query.delete('view')
  if (!keepModel) query.delete('model')
  query.delete('lens')
  if (category === 'All') {
    query.delete('category')
    query.delete('exactCategory')
  } else {
    // Studio can add a differently capitalized label after this URL is shared.
    query.set('category', category)
    query.set('exactCategory', '1')
  }
  return url.href
}

export function compareLenses(a, b) {
  return lensSystems.indexOf(a.system) - lensSystems.indexOf(b.system) ||
    parseInt(a.label, 10) - parseInt(b.label, 10)
}

function compatible(camera, lens) {
  return camera?.type === 'Camera' && lens?.type === 'Lenses' &&
    camera.brand === lens.system && Object.hasOwn(mounts, camera.brand)
}

export function pairingDetails(camera, lens) {
  if (!compatible(camera, lens)) return null
  const adapter = adapterFor[lens.id]
  const notes = []
  if (lens.id === 't2470') notes.push('Check Tamron firmware and body support before use.')
  if (lens.id === 'n18140') notes.push('DX lens · cropped coverage on full frame.')
  if (lens.id === 't1770') notes.push('APS-C lens · check crop mode on full frame.')
  if (camera.id === 'canon-r6-v') notes.push('Illustrative concept body.')
  return { mount: mounts[camera.brand], adapter, note: notes.join(' ') }
}

// Resolve from the published rows so Studio renames, custom links and removals
// carry through even while the individual equipment list is filtered.
export function pairingInventory(devices) {
  const cameras = [], lenses = []
  for (const row of devices) {
    const model = modelFor(row)
    if (model?.type !== row.type) continue
    if (row.type === 'Camera') cameras.push({ row, model })
    if (row.type === 'Lenses') lenses.push({ row, model })
  }
  lenses.sort((a, b) => compareLenses(a.model, b.model))
  const kits = cameras.map(camera => ({
    ...camera,
    lenses: lenses.filter(lens => compatible(camera.model, lens.model)),
  })).filter(camera => camera.lenses.length)
  return kits.sort((a, b) => a.model.brand.localeCompare(b.model.brand))
}

export function selectPair(kits, cameraId, lensId) {
  const camera = kits.find(item => item.row.id === cameraId) ||
    kits.find(item => item.lenses.some(l => l.row.id === lensId)) ||
    kits.find(item => item.model.id === 'sony-a7-iv') || kits[0]
  if (!camera) return null
  const lens = camera.lenses.find(item => item.row.id === lensId) ||
    camera.lenses.find(item => item.model.id === defaults[camera.model.brand]) ||
    camera.lenses.find(item => !adapterFor[item.model.id]) || camera.lenses[0]
  return { camera, lens, ...pairingDetails(camera.model, lens.model) }
}
