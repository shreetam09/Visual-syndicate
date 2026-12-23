import { extraLenses } from './lenses.js'
import { equipment } from './equipment.js'

// The names are the keys shared by the catalogue and viewer. Use a stable ID for edits.
const sources = {
  'dji-mic-mini-2': 'https://www.dji.com/mic-mini-2/specs',
  'zve10': 'https://helpguide.sony.net/ilc/2070/v1/en/contents/TP1000201578.html',
  'sony-zve10-ii': 'https://helpguide.sony.net/ilc/2430/v1/en/contents/232h_specifications_ilc2430.html',
  'sony-a7-iii': 'https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001667693.html',
  'sony-a7-iv': 'https://helpguide.sony.net/ilc/2110/v1/en/contents/TP1000660153.html',
  'sony-fx30': 'https://helpguide.sony.net/ilc/2220/v1/en/contents/TP1000888850.html',
  'sony-fx6': 'https://www.sony.jp/pro-cam/products/ILME-FX6V/specification.html',
  's35gm': 'https://www.sony.jp/ichigan/products/SEL35F14GM/spec.html',
  's50': 'https://www.sony.jp/ichigan/products/SEL50F18F/spec.html',
  's2470gm': 'https://www.sony.jp/ichigan/products/SEL2470GM/spec.html',
  's70200gm': 'https://www.sony.jp/ichigan/products/SEL70200GM/spec.html',
  'sg85': 'https://www.sigma-global.com/en/lenses/a020_85_14/',
  'sg2470': 'https://www.sigma-global.com/en/lenses/a019_24_70_28/',
  's35': 'https://www.sigma-global.com/en/lenses/a021_35_14/',
  't1770': 'https://www.tamron.com/global/consumer/lenses/b070/spec.html',
  't2470': 'https://www.tamron.com/global/consumer/lenses/a032/spec.html',
  'n50': 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_50mmf14/',
  'n35': 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_35mmf14/',
  'n85': 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_85mmf18s/',
  'n2470f4': 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_24-70mmf4s/',
  'n2470f28': 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_24-70mmf28s/',
  'n18140': 'https://imaging.nikon.com/imaging/lineup/lens/f-mount/zoom/normalzoom/af-s_dx_18-140mmf_35-56g_ed_vr/',
  'nikon-z6-ii': 'https://imaging.nikon.com/imaging/lineup/mirrorless/z_6_2/',
  'z50ii': 'https://imaging.nikon.com/imaging/lineup/mirrorless/z50_2/',
  'nikon-zr': 'https://imaging.nikon.com/imaging/lineup/z_cinema/z_r/',
  'canon-r8': 'https://in.canon/en/consumer/eos-r8/body/specification',
  'canon-r6-v': 'https://in.canon/en/consumer/eos-r6-v/body/specification',
  'c2470': 'https://global.canon/en/c-museum/product/ef425.html',
  'c50': 'https://in.canon/en/consumer/rf50mm-f-1-8-stm/main/specification',
  'c85': 'https://global.canon/en/c-museum/product/ef313.html',
  'c35': 'https://in.canon/en/consumer/rf35mm-f-1-8-macro-is-stm/main/specification',
}

const originalModels = [
  {
    id: 'zve10',
    type: 'Camera',
    title: 'Sony ZV-E10',
    label: 'ZV-E10',
    brand: 'Sony',
    family: 'Mirrorless camera',
    text: 'For solo vlogs and product demos. The flip-out screen lets you check your framing while you speak or hold a product up to the lens.',
    specs: [
      ['Sensor', '24.2 MP APS-C'],
      ['Video', '4K up to 30p'],
      ['Lens mount', 'Sony E'],
      ['Display', '3-inch vari-angle LCD'],
    ],
  },
  {
    id: 'z50ii',
    type: 'Camera',
    title: 'Nikon Z50 II',
    label: 'Z50 II',
    brand: 'Nikon',
    family: 'Mirrorless camera',
    text: 'For sports, dance and live events. Follow the action through the viewfinder, or record a fast move in 4K at 60p for slow-motion playback.',
    specs: [
      ['Sensor', '20.9 MP DX (APS-C)'],
      ['Video', '4K up to 60p'],
      ['Lens mount', 'Nikon Z'],
      ['Viewfinder', '2.36M-dot OLED'],
    ],
  },
  {
    id: 'n50',
    system: 'Nikon',
    type: 'Lenses',
    title: 'Nikon 50mm f/1.4',
    label: '50mm f/1.4',
    brand: 'Nikon',
    family: 'NIKKOR Z · Standard prime',
    text: 'For portraits and detail shots. A wide aperture softens a busy background so a face, a wedding ring or a small product stands out.',
    specs: [
      ['Focal length', '50 mm'],
      ['Max aperture', 'f/1.4'],
      ['Mount', 'Nikon Z'],
      ['Filter size', '62 mm'],
    ],
  },
  {
    id: 't1770',
    system: 'Sony',
    type: 'Lenses',
    title: 'Tamron 17–70mm f/2.8',
    label: '17–70mm f/2.8',
    brand: 'Tamron',
    family: 'Di III-A VC RXD · Standard zoom',
    text: 'For events where the scene changes quickly. Zoom out for the whole venue, then zoom in for a reaction without stopping to change lenses.',
    specs: [
      ['Focal length', '17–70 mm'],
      ['Max aperture', 'f/2.8 constant'],
      ['Mount', 'Sony E · APS-C'],
      ['Filter size', '67 mm'],
    ],
  },
  {
    id: 's35',
    system: 'Sony',
    type: 'Lenses',
    title: 'Sigma 35mm f/1.4',
    label: '35mm f/1.4',
    brand: 'Sigma',
    family: 'DG DN Art · Wide prime',
    text: 'For interviews and street portraits in available light. Frame a person with some of their surroundings to show where their story takes place.',
    specs: [
      ['Focal length', '35 mm'],
      ['Max aperture', 'f/1.4'],
      ['Mount', 'Sony E'],
      ['Filter size', '67 mm'],
    ],
  },
]
const normalize = (s) =>
  s
    .toLowerCase()
    .replace('α', 'a')
    .replace(/[^a-z0-9]/g, '')
    .replace('markii', 'ii')

// Upgrade saved catalogues once. Never replace a customised record or bring back an item deleted in the admin panel.
function originalGear(content) {
  if (content.gearEdition) return content
  const defaults = ['Full-frame mirrorless', '24–70 mm zoom', '50 mm prime']
  const keep = content.devices.filter(
    (d) =>
      !(
        d.sample &&
        defaults.some((name, i) => d.id === 'gear-' + i && d.title === name)
      ),
  )
  const add = originalModels
    .filter((model) => !keep.some((row) => modelFor(row)?.id === model.id))
    .map(({ id, title, text, type }) => ({
      id,
      title,
      text,
      type,
      sample: false,
    }))
  return { ...content, gearEdition: 1, devices: [...add, ...keep] }
}

const cameras = [
  ['nikon-z6-ii', 'Nikon Z6 II', 'For portraits and evening events. Capture candid expressions in a dim reception hall while keeping the warmth of the room lighting.'],
  ['sony-a7-iii', 'Sony α7 III', 'For candid photography at weddings and events. Move between guests to capture quick reactions and quieter moments away from the stage.', ['Sony M3', 'Sony A7M3']],
  ['sony-a7-iv', 'Sony α7 IV', 'For shoots that need photos and video. At a product launch, capture stills for the press and switch to video for the live demonstration.', ['Sony M4', 'Sony A7M4']],
  ['sony-fx30', 'Sony FX30', 'For moving shots in tight spaces. Pair it with a gimbal to follow a performer backstage or guide viewers through a venue.'],
  ['sony-fx6', 'Sony FX6', 'For interviews, documentaries and live performances. Use it for long takes when a speaker or performer needs to continue without interruption.'],
  ['nikon-zr', 'Nikon ZR', 'For short films and location work with a small crew. Move from a wide view of the setting to close shots of the people in it.'],
  ['canon-r8', 'Canon EOS R8', 'For travel and lifestyle shoots. Its lightweight body makes it easy to carry between locations for portraits and handheld video.', ['Canon R8']],
  ['canon-r6-v', 'Canon EOS R6 Mark 5', 'For event coverage. Combine wide photographs of the crowd with close shots of speakers and short video clips for a highlight reel.', ['Canon R6 V', 'Canon EOS R6 V', 'Canon R6 Mark 5']],
  ['sony-zve10-ii', 'Sony ZV-E10 II', 'For tutorials and social videos. Film a presenter explaining a technique, then capture close views of each step for the edit.'],
]

// Artist-built body proportions in viewer units, not physical measurements.
const bodies = {
  'nikon-z6-ii': { style: 'nikon', label: 'Z6 II', size: 207, width: 135, height: 81, grip: 55 },
  'sony-a7-iii': { style: 'alpha', label: 'α7 III', size: 194, width: 127, height: 74, grip: 48 },
  'sony-a7-iv': { style: 'alpha', label: 'α7 IV', size: 199, width: 131, height: 78, grip: 55 },
  'sony-fx30': { style: 'cine', label: 'FX30', size: 189, width: 130, height: 76 },
  'sony-fx6': { style: 'rig', label: 'FX6', size: 288 },
  'nikon-zr': { style: 'cine', label: 'ZR', size: 198, width: 136, height: 80 },
  'canon-r8': { style: 'eos', label: 'EOS R8', size: 195, width: 132, height: 73, grip: 47 },
  'canon-r6-v': { style: 'eos', label: 'R6 Mark 5', size: 212, width: 139, height: 83, grip: 59 },
  'sony-zve10-ii': { style: 'compact', label: 'ZV-E10 II', size: 166, width: 116, height: 62, grip: 46 },
}
const microphone = {
  id: 'dji-mic-mini-2',
  title: 'DJI Mic Mini 2',
  brand: 'DJI',
  label: 'Mic Mini 2',
  family: 'Wireless microphone kit',
  type: 'Sound',
  text: 'Clip the transmitter near a speaker’s collar for interviews, walk-throughs and presenter-led videos. The microphone stays close to their voice as they move away from the camera.',
  specs: [
    ['Kit shown', '2 transmitters + 1 receiver'],
    ['Charging case', 'DMMC02 · 1,950 mAh'],
    ['Transmitter without clip or magnet', 'Approx. 11 g'],
  ],
}

export const models = [...originalModels, microphone, ...extraLenses, ...cameras.map(([id, title, text, aliases]) => {
  const body = bodies[id]
  const brand = title.split(' ')[0]
  const cinema = ['cine', 'rig'].includes(body.style)
  return {
    id, title, text, aliases, body, label: body.label, brand, type: 'Camera',
    family: cinema ? 'Cinema camera' : 'Mirrorless camera',
    specs: [
      ['Brand', brand],
      ['Model', body.label],
      ['3D view', id === 'canon-r6-v' ? 'Illustrative body concept' : 'Body and mount'],
    ],
  }
})].map(model => ({ ...model, source: sources[model.id] })).concat(equipment)

// Built-in IDs stay authoritative through Studio renames.
const byId = new Map(models.map(model => [model.id, model]))
const byName = new Map()
for (const model of models) {
  byName.set(normalize(model.title), model)
  for (const alias of model.aliases || []) byName.set(normalize(alias), model)
}
export function modelFor(row) {
  const builtIn = byId.get(row.id)
  if (builtIn) return builtIn
  const model = byName.get(normalize(row.title || '')) ?? byId.get(row.modelId)
  if (model?.id === 'dji-rs-4' && row.type && row.type.trim().toLowerCase() !== 'motion') return
  return model
}

// Carry an inferred association through a rename within Motion. Changing the
// category or naming a different known model corrects a mistaken match.
export function roninModelId(row, previous) {
  if (byId.has(row.id) || !row.type) return
  const candidate = previous ? { ...row, modelId: modelFor(previous)?.id } : row
  if (modelFor(candidate)?.id === 'dji-rs-4') return 'dji-rs-4'
}

export function roninSource(row) {
  const model = row && modelFor(row)
  if (model?.id === 'dji-rs-4') return model.source
}

function upgradeLegacyGear(content) {
  const current = originalGear(content)
  if (current.gearEdition >= 5) return current
  const devices = current.devices.map(row =>
    row.id === 'canon-r6-v' && row.title === 'Canon R6 V'
      ? { ...row, title: 'Canon EOS R6 Mark 5' }
      : row,
  )
  const sample = devices.findIndex(row =>
    row.id === 'gear-5' && row.sample && row.title === 'Wireless lavalier kit' &&
    !row.image && !row.specUrl && row.type === 'Sound' &&
    (row.text === 'For close dialogue and interviews on location.' ||
      row.text === 'Clip a small microphone near the speaker’s collar to keep their voice clear as they move. Useful for interviews, presentations and walking tours.'),
  )
  if (sample >= 0) devices.splice(sample, 1)
  const additions = models.filter(model =>
    model.id === microphone.id || (current.gearEdition < 4 && model.optic) ||
    (current.gearEdition < 2 && model.body),
  )
  for (const model of additions) {
    if (!devices.some(row => modelFor(row)?.id === model.id)) {
      const { id, title, text, type } = model
      devices.push({ id, title, text, type, sample: false })
    }
  }
  return { ...current, gearEdition: 5, devices }
}

export function withStudioGear(content) {
  const current = upgradeLegacyGear(content)
  if (current.gearEdition >= 7) return current
  const devices = current.devices.map(row => {
    const modelId = roninModelId(row)
    return modelId ? { ...row, modelId } : row
  })
  const present = new Set(devices.map(row => modelFor(row)?.id))
  const sample = devices.findIndex(row =>
    row.id === 'gear-3' && row.sample && row.type === 'Motion' && row.title === 'Three-axis gimbal' &&
    !row.image && !row.specUrl &&
    row.text === 'A gimbal steadies the camera as the operator walks. Use it for smooth venue tours, tracking shots or a slow move around a product.',
  )
  if (sample >= 0) devices.splice(sample, 1)
  // The RS 4 is new inventory even if the generic sample was removed earlier.
  const additions = equipment
    .filter(model => model.edition > current.gearEdition && !present.has(model.id))
    .map(({ id, title, text, type }) => ({ id, title, text, type, sample: false }))
  for (const row of additions) {
    if (sample >= 0 && row.id === 'dji-rs-4') devices.splice(sample, 0, row)
    else devices.push(row)
  }
  return { ...current, gearEdition: 7, devices }
}
