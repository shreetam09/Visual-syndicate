import React from 'react'
import { Clapperboard, Focus, ScanLine } from 'lucide-react'
import { catalogImage, profileUrl } from '../catalogFields.js'
import { useCatalog, Eyebrow, Page } from '../Page'

function Portrait({ member }) {
  const src = catalogImage(member.image)
  return src
    ? <img src={src} alt={member.name} />
    : <div className="initials">{member.name.charAt(0)}</div>
}

function ProfileLinks({ member }) {
  const profiles = [
    ['Portfolio', profileUrl('portfolio', member.portfolio)],
    ['Instagram', profileUrl('instagram', member.instagram)],
    ['LinkedIn', profileUrl('linkedin', member.linkedin)],
  ].filter(([, href]) => href)
  if (!profiles.length) return null
  return (
    <div className="profile-links">
      {profiles.map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer"
          aria-label={member.name + ' · ' + label + ' (opens in a new tab)'}>
          {label} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  )
}

const collaboration = {
  'sagar-kumar-mohakud': [
    [Focus, 'Photography', 'Sagar plans the key shots with the team, from portraits to the moments that tell the story of an event.'],
    [Clapperboard, 'Cinematography', 'He directs lighting, framing and camera movement on set.'],
    [ScanLine, 'Review', 'He reviews the images and footage with the editors to keep the final look consistent.'],
  ],
  founder: [
    [Focus, 'Client brief', 'Shreetam works with the client to define the story, the audience and what the team will deliver.'],
    [Clapperboard, 'Crew coordination', 'He brings the crew together and plans the shoot schedule with Sagar.'],
    [ScanLine, 'Delivery', 'He coordinates feedback with the editors and keeps the final delivery on schedule.'],
  ],
}

export default function Team() {
  const { team } = useCatalog()
  const leads = Object.keys(collaboration)
    .map(id => team.find(member => member.id === id))
    .filter(Boolean)
  const crew = team.filter(member => !leads.includes(member))
  return (
    <Page
      label="The collective"
      first="Our"
      last="team"
      description="A Bhubaneswar-based media house working across film, photography and design."
    >
      {leads.map(member => (
        <article key={member.id} className="profile">
          <Portrait member={member} />
          <div>
            <Eyebrow>{member.role}</Eyebrow>
            <h2>{member.name}</h2>
            <p>{member.text}</p>
            <ProfileLinks member={member} />
            <h3>How we work together</h3>
            {collaboration[member.id].map(([Icon, name, desc]) => (
              <div key={name} className="role">
                <Icon />
                <div>
                  <strong>{name}</strong>
                  <p>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      ))}
      {crew.length > 0 && (
        <div className="member-grid">
          {crew.map((m) => (
            <article key={m.id}>
              <Portrait member={m} />
              <small>{m.role}</small>
              <h3>{m.name}</h3>
              <p>{m.text}</p>
              <ProfileLinks member={m} />
            </article>
          ))}
        </div>
      )}
      {!team.length && <p>Contact the collective to meet your crew.</p>}
    </Page>
  )
}
