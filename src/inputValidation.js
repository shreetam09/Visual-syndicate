import { profileUrl } from './catalogFields.js'

// Forms accept plain text. Keep punctuation and international text intact.
// React handles text escaping and the database driver binds SQL parameters.
export class InputError extends Error {}

const nonText = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ud800-\udfff]/u
const markup = /<(?:\/?[a-z][\w:-]*(?:[\s/>]|$)|[!?])/i

function text(value, label, max, { optional = false, multiline = false } = {}) {
  if (optional && value === undefined) return ''
  if (typeof value !== 'string' || value.length > max)
    throw new InputError(label + ' must be text up to ' + max + ' characters.')
  if (nonText.test(value) || (!multiline && /[\r\n\t\u2028\u2029]/.test(value)))
    throw new InputError('Remove control characters from ' + label.toLowerCase() + '.')
  if (markup.test(value))
    throw new InputError('Use plain text without HTML in ' + label.toLowerCase() + '.')
  const cleaned = value.replace(/\r\n?/g, '\n').trim()
  if (!optional && !cleaned) throw new InputError(label + ' is required.')
  return cleaned
}

export function cleanSearch(value) {
  return text(value, 'Search', 100, { optional: true })
}

// The HTTP header can carry Latin-1 bytes and internal horizontal tabs.
// Only strip the surrounding whitespace that the transport strips.
export function studioKey(value) {
  if (typeof value !== 'string') return null
  const key = value.replace(/^[ \t]+|[ \t]+$/g, '')
  return /^[\t\x20-\x7e\x80-\xff]{32,512}$/.test(key) ? key : null
}

const packageName = value => text(value, 'Package name', 80)

// Keep legacy labels editable in Studio, but only advertise packages that
// can round-trip unchanged through the quote form and the enquiry API.
export function quotablePackages(catalog) {
  return catalog.pricing.filter(({ name }) => {
    try {
      return packageName(name) === name
    } catch (error) {
      if (error instanceof InputError) return false
      throw error
    }
  })
}

export function servicesFor(catalog) {
  const names = quotablePackages(catalog).map(pkg => pkg.name)
  return [...new Set([...names, 'Design', 'Custom project'])]
}

export const unavailableService =
  'This service is unavailable. Choose Custom project and send your brief again.'

export function cleanEnquiry(input) {
  const name = text(input?.name, 'Name', 100)
  const email = text(input?.email, 'Email', 254)
  let service
  try {
    service = text(input?.service, 'Service', 80)
  } catch (error) {
    // A form opened before a catalogue update may offer an obsolete label.
    if (error instanceof InputError) throw new InputError(unavailableService)
    throw error
  }
  const brief = text(input?.brief, 'Project brief', 3000, { multiline: true })
  const [local, domain, ...extra] = email.split('@')
  const labels = domain?.split('.')
  if (extra.length || !labels || labels.length < 2 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}$/i.test(local) ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..') ||
      !labels.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)))
    throw new InputError('Enter a valid email address.')
  if (brief.length < 10) throw new InputError('Include at least 10 characters in your brief.')
  return { name, email, service, brief }
}

function link(value, label, key = 'portfolio') {
  if (value === undefined || value === '') return ''
  const url = profileUrl(key, value)
  if (!url) throw new InputError('Enter a valid HTTPS link for ' + label + '.')
  return url
}

function flag(value) {
  if (value !== undefined && typeof value !== 'boolean')
    throw new InputError('Invalid checkbox value.')
  return value === true
}

// Return only fields allowed for this section. Record IDs, model associations
// and uploaded file paths are supplied separately by the server.
export function cleanEntry(kind, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new InputError('Invalid entry.')
  if (kind === 'pricing') {
    const name = packageName(input.name)
    const tagline = text(input.tagline, 'Short description', 200)
    const { price, items } = input
    if (!Number.isSafeInteger(price) || price < 0 || price > 99999999)
      throw new InputError('Enter a whole price from 0 to 99999999.')
    if (!Array.isArray(items) || !items.length || items.length > 15)
      throw new InputError('Include 1–15 items.')
    return {
      name, tagline, price,
      items: items.map(item => text(item, 'Package item', 160)),
      sample: flag(input.sample),
    }
  }
  if (kind === 'team') {
    const member = {
      name: text(input.name, 'Full name', 100),
      role: text(input.role, 'Role', 100),
      text: text(input.text, 'Bio', 1500, { optional: true, multiline: true }),
    }
    for (const key of ['portfolio', 'instagram', 'linkedin']) {
      const url = link(input[key], key, key)
      if (url) member[key] = url
    }
    return member
  }
  const entry = {
    title: text(input.title, 'Title', 100),
    type: text(input.type, 'Category', 60),
    text: text(input.text, 'Description', 1500, { multiline: true }),
  }
  if (entry.type.toLowerCase() === 'all') throw new InputError('Choose a category other than All.')
  if (kind === 'devices') {
    entry.sample = flag(input.sample)
    const url = link(input.specUrl, 'manufacturer specifications')
    if (url) entry.specUrl = url
  } else if (kind === 'projects') {
    entry.concept = flag(input.concept)
    entry.link = link(input.link, 'the project')
  } else {
    throw new InputError('Unknown section.')
  }
  return entry
}
