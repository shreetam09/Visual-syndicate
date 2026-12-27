import React, { useState, useEffect } from 'react'
import { Check, Plus, MapPin } from 'lucide-react'
import { servicesFor } from '../catalogFields.js'
import { cleanEnquiry, InputError } from '../inputValidation.js'
import { useCatalog, Eyebrow } from '../Page'
import ParticleVoid from '../ParticleVoid'

export default function Contact() {
  const services = servicesFor(useCatalog())
  const initial = new URLSearchParams(location.search).get('service')
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [receipt, setReceipt] = useState(null)
  const [mine, setMine] = useState([])
  useEffect(() => {
    fetch('/api/mine')
      .then((res) => res.json())
      .then((d) => setMine(d.enquiries || []))
      .catch(() => {})
  }, [receipt])
  async function send(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const data = cleanEnquiry(Object.fromEntries(new FormData(e.currentTarget)))
      if (!services.includes(data.service)) throw new InputError('Choose an available service.')
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) setError(json.error || 'Please try again.')
      else setReceipt(json.id)
    } catch (err) {
      setError(err instanceof InputError ? err.message :
        'Could not reach the studio. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="wrap contact">
      <div className="contact-intro">
        <Eyebrow>Start a project</Eyebrow>
        <h1>
          Let's <em>talk</em>
        </h1>
        <p className="desc">
          Share your idea, location and timeline. Include a budget if you have
          one in mind.
        </p>
        <p className="location">
          <MapPin size={18} /> Bhubaneswar, India
        </p>
        {mine.length > 0 && (
          <details className="mine">
            <summary>
              My enquiries ({mine.length}) <Plus />
            </summary>
            {mine.map((item) => (
              <section key={item.id}>
                <strong>
                  {item.service} · {item.id.slice(0, 8)}
                </strong>
                <p>{item.brief}</p>
              </section>
            ))}
          </details>
        )}
        <ParticleVoid />
      </div>
      {receipt ? (
        <div className="success" role="status">
          <Check size={44} />
          <h2>Brief received</h2>
          <p>
            Your enquiry was saved under reference <b>{receipt.slice(0, 8)}</b>.
          </p>
          <button className="btn ghost" onClick={() => setReceipt(null)}>
            Send another brief
          </button>
        </div>
      ) : (
        <form onSubmit={send}>
          <label>
            Your name
            <input
              autoComplete="name"
              required
              name="name"
              maxLength="100"
              placeholder="Full name"
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength="254"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Service
            <select
              name="service"
              required
              defaultValue={services.includes(initial) ? initial : ''}
            >
              <option value="" disabled>
                Select a service
              </option>
              {services.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Project brief
            <textarea
              name="brief"
              required
              minLength="10"
              maxLength="3000"
              rows="5"
              placeholder="What would you like to create?"
            />
          </label>
          <small>
            We’ll store these details to respond to your project enquiry.
          </small>
          {error && <p role="alert">{error}</p>}
          <button className="btn gold" disabled={busy}>
            {busy ? 'Sending…' : 'Send enquiry'}
          </button>
        </form>
      )}
    </section>
  )
}
