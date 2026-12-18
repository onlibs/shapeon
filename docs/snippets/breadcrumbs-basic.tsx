import { Breadcrumbs } from '@shapeon/react/breadcrumbs'

const path = [
  { label: 'Home', href: '/' },
  { label: 'Phones', href: '?section=phones' },
  { label: 'Accessories' },
  { label: 'Cases' },
]

export function Path() {
  return <Breadcrumbs items={path} />
}
