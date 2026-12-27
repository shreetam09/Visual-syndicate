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
      !/^https:\/\/[^/?#\\]/i.test(value) ||
      /[\s\x00-\x1f\x7f-\x9f\ud800-\udfff<>"\\]/u.test(value)) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 1000) return null
    if (key !== 'portfolio') {
      const domain = key + '.com'
      if (url.hostname !== domain && !url.hostname.endsWith('.' + domain)) return null
    }
    return url.href
  } catch {
    return null
  }
}

// The catalogue contains bundled pictures or Studio-generated JPEG paths.
// Uploaded previews are separately generated in the browser from decoded pixels.
export function catalogImage(value) {
  if (typeof value !== 'string' || value.length > 240) return
  if (/^\/[a-z0-9_-]+\.(?:jpe?g|png|webp)$/i.test(value) ||
      /^\/api\/media\/[0-9a-f-]{36}\.jpg$/.test(value)) return value
}
