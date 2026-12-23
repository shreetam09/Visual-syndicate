import React from 'react'
import { ExternalLink } from 'lucide-react'
import { profileUrl } from './catalogFields.js'

export default function SpecsLink({ device, model, children }) {
  const custom = profileUrl('portfolio', device.specUrl)
  const href = custom || model?.source
  if (!href) return null
  const label = custom && !device.defaultSpec
    ? (children || 'Specifications') + ' · ' + new URL(custom).host
    : model?.id === 'canon-r6-v'
      ? 'Canon EOS R6 V specifications'
      : model?.sourceLabel || children || 'Manufacturer specifications'
  const japanese = href.startsWith('https://www.sony.jp/')
  return (
    <a
      className="gear-source"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      hrefLang={japanese ? 'ja' : undefined}
    >
      {label}{japanese ? ' (Japanese)' : ''}
      <ExternalLink size={15} aria-hidden="true" />
    </a>
  )
}
