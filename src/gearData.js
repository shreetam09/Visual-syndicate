// The names are the keys shared by the catalogue and viewer. Use a stable ID for edits.
const originalModels = [
  {
    id: 'zve10',
    type: 'Camera',
    title: 'Sony ZV-E10',
    label: 'ZV-E10',
    brand: 'Sony',
    family: 'Mirrorless camera',
    mount: 'Sony E',
    text: 'For solo vlogs and product demos. The flip-out screen lets you check your framing while you speak or hold a product up to the lens.',
    specs: [
      ['Sensor', '24.2 MP APS-C'],
      ['Video', '4K up to 30p'],
      ['Lens mount', 'Sony E'],
      ['Display', '3-inch vari-angle LCD'],
    ],
    source:
      'https://www.sony.co.in/electronics/support/e-mount-body-zv-e-series/zv-e10/specifications',
  },
  {
    id: 'z50ii',
    type: 'Camera',
    title: 'Nikon Z50 II',
    label: 'Z50 II',
    brand: 'Nikon',
    family: 'Mirrorless camera',
    mount: 'Nikon Z',
    text: 'For sports, dance and live events. Follow the action through the viewfinder, or record a fast move in 4K at 60p for slow-motion playback.',
    specs: [
      ['Sensor', '20.9 MP DX (APS-C)'],
      ['Video', '4K up to 60p'],
      ['Lens mount', 'Nikon Z'],
      ['Viewfinder', '2.36M-dot OLED'],
    ],
    source: 'https://www.nikonusa.com/p/z50ii/2044/overview',
  },
  {
    id: 'n50',
    type: 'Lenses',
    title: 'Nikon 50mm f/1.4',
    label: '50mm f/1.4',
    brand: 'Nikon',
    family: 'NIKKOR Z · Standard prime',
    mount: 'Nikon Z',
    text: 'For portraits and detail shots. A wide aperture softens a busy background so a face, a wedding ring or a small product stands out.',
    specs: [
      ['Focal length', '50 mm'],
      ['Max aperture', 'f/1.4'],
      ['Mount', 'Nikon Z'],
      ['Filter size', '62 mm'],
    ],
    source: 'https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_50mmf14/',
  },
  {
    id: 't1770',
    type: 'Lenses',
    title: 'Tamron 17–70mm f/2.8',
    label: '17–70mm f/2.8',
    brand: 'Tamron',
    family: 'Di III-A VC RXD · Standard zoom',
    mount: 'Sony E',
    text: 'For events where the scene changes quickly. Zoom out for the whole venue, then zoom in for a reaction without stopping to change lenses.',
    specs: [
      ['Focal length', '17–70 mm'],
      ['Max aperture', 'f/2.8 constant'],
      ['Mount', 'Sony E · APS-C'],
      ['Filter size', '67 mm'],
    ],
    source: 'https://www.tamron.com/global/consumer/lenses/b070/spec.html',
  },
  {
    id: 's35',
    type: 'Lenses',
    title: 'Sigma 35mm f/1.4',
    label: '35mm f/1.4',
    brand: 'Sigma',
    family: 'DG DN Art · Wide prime',
    mount: 'Sony E',
    text: 'For interviews and street portraits in available light. Frame a person with some of their surroundings to show where their story takes place.',
    specs: [
      ['Focal length', '35 mm'],
      ['Max aperture', 'f/1.4'],
      ['Mount', 'Sony E'],
      ['Filter size', '67 mm'],
    ],
    source: 'https://www.sigma-global.com/en/lenses/a021_35_14/',
  },
]
const normalize = (s) =>
  s
    .toLowerCase()
    .replace('α', 'a')
    .replace(/[^a-z0-9]/g, '')
    .replace('markii', 'ii')
export const modelFor = (row) =>
  models.find(
    (model) =>
      model.id === row.id || normalize(model.title) === normalize(row.title) ||
      model.aliases?.some(alias => normalize(alias) === normalize(row.title)),
  )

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
    .filter((model) => !keep.some((row) => modelFor(row) === model))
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
export const models = [...originalModels, ...cameras.map(([id, title, text, aliases]) => {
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
})]

export function withStudioGear(content) {
  const current = originalGear(content)
  if (current.gearEdition >= 3) return current
  const devices = current.devices.map(row =>
    row.id === 'canon-r6-v' && row.title === 'Canon R6 V'
      ? { ...row, title: 'Canon EOS R6 Mark 5' }
      : row,
  )
  if (current.gearEdition < 2) {
    for (const model of models.filter(m => m.body)) {
      if (!devices.some(row => modelFor(row) === model)) {
        const { id, title, text, type } = model
        devices.push({ id, title, text, type, sample: false })
      }
    }
  }
  return { ...current, gearEdition: 3, devices }
}
