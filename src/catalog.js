export const packages = [
  {
    name: 'Photography',
    price: '5,000',
    tagline: 'Portraits, products or a small event.',
    items: [
      'Up to 2 hours on location',
      '25 colour-corrected photos',
      'High-resolution digital gallery',
    ],
  },
  {
    name: 'Filmmaking',
    price: '12,000',
    tagline: 'A short film for your brand or event.',
    items: [
      'Half-day shoot at one location',
      '60–90 second edited film',
      'Colour grade and two revision rounds',
    ],
  },
  {
    name: 'Video editing',
    price: '3,000',
    tagline: 'A finished cut from your footage.',
    items: [
      'Up to 30 minutes of source material',
      'One edit up to 60 seconds',
      'Captions and one revision round',
    ],
  },
]
export const services = [
  ...packages.map((item) => item.name),
  'Design',
  'Custom project',
]
export const projects = [
  {
    title: 'After the Encore',
    type: 'Events',
    image: '/study-0.webp',
    text: 'The last chorus from the artist’s point of view. Amber backlight picks out a single silhouette while a thousand phone lights bring the crowd into the frame.',
    concept: true,
  },
  {
    title: 'Blue Hour',
    type: 'Commercial',
    image: '/study-1.webp',
    text: 'A motorcycle campaign built around the stillness before a ride. A single warm headlight cuts through the cool reflections of a rain-soaked road.',
    concept: true,
  },
  {
    title: 'Abhinaya',
    type: 'Portraits',
    image: '/study-2.webp',
    text: 'An Odissi portrait study in red and silver. A narrow shaft of light draws the eye to the dancer’s expression and the details of her headpiece.',
    concept: true,
  },
  {
    title: 'Stories Beyond the Screen',
    type: 'Design',
    image: '/banner.webp',
    text: 'Our wide-format Visual Syndicate poster pairs a taped marble face with a vintage camera and a clapperboard. The torn edges and yellow sun set the visual language for the collective.',
  },
  {
    title: 'Create, Capture, Inspire',
    type: 'Design',
    image: '/poster.webp',
    text: 'The portrait edition of our launch artwork. Film perforations frame the message for a vertical feed, with our creative disciplines set alongside the collage.',
  },
]
export const devices = [
  [
    'Camera',
    'Full-frame mirrorless',
    'For portraits, handheld sequences and low-light event coverage.',
  ],
  [
    'Lenses',
    '24–70 mm zoom',
    'For moving between a wide scene and a close portrait without a lens change.',
  ],
  [
    'Lenses',
    '50 mm prime',
    'For interviews and detailed portraits with soft backgrounds.',
  ],
  [
    'Motion',
    'Three-axis gimbal',
    'A gimbal steadies the camera as the operator walks. Use it for smooth venue tours, tracking shots or a slow move around a product.',
  ],
  [
    'Lighting',
    'Bi-colour LED and softbox',
    'The LED matches warm indoor light or cooler daylight. The softbox spreads that light to soften shadows on faces and reduce harsh reflections on products.',
  ],
  [
    'Sound',
    'Wireless lavalier kit',
    'Clip a small microphone near the speaker’s collar to keep their voice clear as they move. Useful for interviews, presentations and walking tours.',
  ],
]

export const initialCatalog = {
  team: [
    {
      id: 'sagar-kumar-mohakud',
      name: 'Sagar Kumar Mohakud',
      role: 'Founder of Visual Syndicate',
      text: 'Sagar founded Visual Syndicate and oversees all photography and cinematography. He guides the team’s choices on lighting, framing and camera movement to shape the look of each project.',
      image: '/sagar-mohakud.jpg',
    },
    {
      id: 'founder',
      name: 'P Shreetam Kumar',
      role: 'Co-Founder & Manager of Visual Syndicate',
      text: "Shreetam co-founded Visual Syndicate and manages the studio’s day-to-day work. He works with clients to shape each brief, brings the right crew together and keeps projects on track from the first conversation to final delivery.",
      image: '/shreetam.jpg',
    },
  ],
  devices: devices.map(([type, title, text], i) => ({
    id: 'gear-' + i,
    type,
    title,
    text,
    sample: true,
  })),
  projects: projects.map((p, i) => ({ ...p, id: 'work-' + i })),
  pricing: packages.map((p, i) => ({
    ...p,
    id: 'price-' + i,
    price: Number(p.price.replaceAll(',', '')),
    sample: true,
  })),
}
export const servicesFor = (catalog) =>
  Array.from(
    new Set([
      ...catalog.pricing.map((p) => p.name),
      'Design',
      'Custom project',
    ]),
  )

export function profileUrl(key, value) {
  if (typeof value !== 'string' || value.length > 1000 ||
      !/^https:\/\//i.test(value) || /[\x00-\x20\\]/.test(value)) return null
  try {
    const url = new URL(value)
    if (url.username || url.password || url.href.length > 1000) return null
    if (key !== 'portfolio') {
      const domain = key + '.com'
      if (url.hostname !== domain && !url.hostname.endsWith('.' + domain)) return null
    }
    return url.href
  } catch {
    return null
  }
}
