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
