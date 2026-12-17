// The names are the keys shared by the catalogue and viewer. Use a stable ID for edits.
export const models = [
  {
    id: 'zve10',
    type: 'Camera',
    title: 'Sony ZV-E10',
    label: 'ZV-E10',
    brand: 'Sony',
    family: 'Mirrorless camera',
    mount: 'Sony E',
    text: 'A compact camera for vlogs, product demos and interviews. The side-opening screen lets a presenter check the framing while recording.',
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
    title: 'Nikon Z50 Mark II',
    label: 'Z50 II',
    brand: 'Nikon',
    family: 'Mirrorless camera',
    mount: 'Nikon Z',
    text: 'The Z50II pairs a deep grip with an electronic viewfinder for handheld photography. For fast action, it records 4K at up to 60p with a tighter crop.',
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
    text: 'A bright prime for portraits and close-up details. On the Z50II, its angle of view is similar to a 75mm lens on a full-frame camera.',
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
    text: 'Move from a wide venue shot to a close portrait without changing lenses. The maximum aperture stays at f/2.8 throughout the zoom range, and VC helps steady handheld shots.',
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
    text: 'A fast prime for low-light interviews and street portraits. On the ZV-E10 it gives a natural perspective, close to a 52.5mm lens on full frame.',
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
    .replace(/[^a-z0-9]/g, '')
    .replace('markii', 'ii')
export const modelFor = (row) =>
  models.find(
    (model) =>
      model.id === row.id || normalize(model.title) === normalize(row.title),
  )

// Upgrade saved catalogues once. Never replace a customised record or bring back an item deleted in the admin panel.
export function withStudioGear(content) {
  if (content.gearEdition) return content
  const defaults = ['Full-frame mirrorless', '24–70 mm zoom', '50 mm prime']
  const keep = content.devices.filter(
    (d) =>
      !(
        d.sample &&
        defaults.some((name, i) => d.id === 'gear-' + i && d.title === name)
      ),
  )
  const add = models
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
