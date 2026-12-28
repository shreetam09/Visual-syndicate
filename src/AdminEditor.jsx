import React, { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { catalogImage, profileUrl } from './catalogFields.js'
import { cleanEntry } from './inputValidation.js'
import Overlay from './AdminOverlay'

async function compress(file) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 15728640
  )
    throw new Error('Choose a JPG, PNG or WebP under 15 MB.')
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#111'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.85)
    return data.length > 2400000 ? canvas.toDataURL('image/jpeg', 0.64) : data
  } finally {
    image.close()
  }
}

export default function Editor({ kind, label, dialog, close, save }) {
  const { entry, remove } = dialog
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [photo, setPhoto] = useState(''),
    [clear, setClear] = useState(false)
  const title = (remove ? 'Remove ' : entry.id ? 'Edit ' : 'Add ') + label
  const image = photo || (!clear && catalogImage(entry.image))
  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setBusy(true)
    setError('')
    try {
      setPhoto(await compress(file))
      setClear(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const data = Object.fromEntries(form)
    if (busy) return
    if (kind === 'pricing' && !remove) {
      data.price = data.price === '' ? NaN : Number(data.price)
      data.items = data.items
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean)
    }
    data.concept = form.has('concept')
    data.sample = form.has('sample')
    setError('')
    setBusy(true)
    try {
      const cleaned = remove ? undefined : cleanEntry(kind, data)
      if (!remove && kind === 'devices') {
        // A blank field explicitly clears a saved override. Omission preserves it.
        if (cleaned.specUrl) cleaned.explicitSpecUrl = true
        else cleaned.specUrl = ''
      }
      await save(remove ? 'DELETE' : entry.id ? 'PUT' : 'POST', {
        id: entry.id,
        entry: cleaned,
        photo,
        removeImage: clear,
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  const field = (key, label, max = 100, textarea = false, optional = false) => {
    const props = {
      name: key,
      required: !optional,
      maxLength: max,
      defaultValue: entry[key] || '',
    }
    return (
      <label>
        {label}
        {textarea ? <textarea {...props} rows={4} /> : <input {...props} />}
      </label>
    )
  }
  return (
    <Overlay title={title} close={close} busy={busy}>
      <form onSubmit={submit}>
        {remove ? (
          <p>
            Remove <strong>{entry.name || entry.title}</strong> from the
            website? This will also delete its uploaded image, if any. Existing
            enquiries will be kept.
          </p>
        ) : (
          <>
            {kind === 'team' ? (
              <>
                {field('name', 'Full name')}
                {field('role', 'Role')}
                {field('text', 'Bio (optional)', 1500, true, true)}
                {[
                  ['portfolio', 'Portfolio', 'https://example.com'],
                  ['instagram', 'Instagram', 'https://instagram.com/username'],
                  ['linkedin', 'LinkedIn', 'https://linkedin.com/in/username'],
                ].map(([key, label, example]) => (
                  <label key={key}>
                    {label} (optional)
                    <input
                      name={key}
                      type="url"
                      maxLength={1000}
                      placeholder={example}
                      defaultValue={entry[key] || ''}
                      onChange={(event) => {
                        const input = event.currentTarget
                        input.setCustomValidity(
                          !input.value || profileUrl(key, input.value)
                            ? ''
                            : 'Enter a valid ' + label + ' link starting with https://'
                        )
                      }}
                    />
                  </label>
                ))}
              </>
            ) : kind === 'pricing' ? (
              <>
                {field('name', 'Package name', 80)}
                <label>
                  Starting price (₹)
                  <input
                    type="number"
                    min="0"
                    max="99999999"
                    step="1"
                    name="price"
                    defaultValue={entry.price}
                    required
                  />
                </label>
                {field('tagline', 'Short description', 200)}
                <label>
                  What’s included (one per line)
                  <textarea
                    rows={4}
                    name="items"
                    maxLength={2414}
                    required
                    defaultValue={entry.items?.join('\n')}
                  />
                  <small>Up to 15 lines, 160 characters each</small>
                </label>
              </>
            ) : (
              <>
                {field(
                  'title',
                  kind === 'projects' ? 'Project title' : 'Device name',
                )}
                {field('type', 'Category', 60)}
                {field('text', 'Description', 1500, true)}
              </>
            )}
            {kind === 'projects' && (
              <>
                <label>
                  Project link (optional)
                  <input
                    name="link"
                    type="url"
                    pattern="[Hh][Tt][Tt][Pp][Ss]://.+"
                    placeholder="https://"
                    maxLength={1000}
                    defaultValue={entry.link}
                  />
                </label>
                <label className="checkline">
                  <input
                    name="concept"
                    type="checkbox"
                    defaultChecked={entry.concept}
                  />
                  Label as an AI concept
                </label>
              </>
            )}
            {kind === 'devices' && (
              <label>
                Manufacturer specifications URL (optional)
                <input
                  name="specUrl"
                  type="url"
                  pattern="[Hh][Tt][Tt][Pp][Ss]://.+"
                  placeholder="https://"
                  maxLength={1000}
                  defaultValue={entry.defaultSpec ? '' : entry.specUrl || ''}
                />
                <small>Leave blank to use the built-in link when available.</small>
              </label>
            )}
            {['devices', 'pricing'].includes(kind) && (
              <label className="checkline">
                <input
                  name="sample"
                  type="checkbox"
                  defaultChecked={entry.sample}
                />
                Show sample label
              </label>
            )}
            {kind !== 'pricing' && (
              <div className="admin-upload">
                {image && <img src={image} alt="Image preview" />}
                <label>
                  <span>
                    <ImagePlus size={18} />
                    {image
                      ? 'Replace image'
                      : kind === 'projects'
                        ? 'Upload cover image'
                        : 'Add photo (optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={upload}
                  />
                </label>
                {image && kind !== 'projects' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto('')
                      setClear(true)
                    }}
                  >
                    Clear photo
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button
            className="btn ghost"
            type="button"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className={'btn ' + (remove ? 'danger' : 'gold')}
          >
            {busy
              ? 'Working…'
              : remove
                ? 'Remove'
                : entry.id
                  ? 'Save changes'
                  : 'Publish ' + label}
          </button>
        </div>
      </form>
    </Overlay>
  )
}
