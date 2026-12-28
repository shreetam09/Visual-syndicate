import React from 'react'
import { Check, Plus } from 'lucide-react'
import { useCatalog, Link, contact, Page } from '../Page'
import { quotablePackages } from '../inputValidation.js'

export default function Pricing() {
  const packages = quotablePackages(useCatalog())
  return (
    <Page
      label="Plan your shoot"
      first="Project"
      last="pricing"
      description="Starting rates in INR. Your quote will depend on the location, crew, shoot duration and final deliverables."
    >
      <div className="rates">
        {!packages.length && <p>Request a custom quote for your project.</p>}
        {packages.map((pkg) => (
          <article key={pkg.name}>
            <h3>{pkg.name}</h3>
            <p>{pkg.tagline}</p>
            <div className="price">
              <small>From</small> ₹{pkg.price.toLocaleString('en-IN')}{' '}
              {pkg.sample && <small>Sample</small>}
            </div>
            <ul>
              {pkg.items.map((i) => (
                <li key={i}>
                  <Check size={18} />
                  {i}
                </li>
              ))}
            </ul>
            <Link className="btn gold" href={contact(pkg.name)}>
              Request a quote
            </Link>
          </article>
        ))}
      </div>
      <div className="faq">
        <h2>
          Common <em>questions</em>
        </h2>
        {[
          [
            'Can I combine photo and video coverage?',
            'Yes. Choose a custom project and include the date, location and both sets of deliverables so we can plan the crew.',
          ],
          [
            'Can you edit footage I already have?',
            'Yes. Include the length of the source footage, your target platform and your preferred final duration in the brief.',
          ],
          [
            'Are travel and equipment included?',
            'Travel, specialist equipment and extra crew depend on the shoot. Ask for an itemised estimate before booking.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </Page>
  )
}
