import { Button } from '@shapeon/react/button'
import { Card, CardRoot, CardTitle } from '@shapeon/react/card'
import { EmptyState } from '@shapeon/react/empty-state'
import { Skeleton } from '@shapeon/react/skeleton'
import { Tag } from '@shapeon/react/tag'
import { useState } from 'react'

/** The components that are only a look: the same DOM as in Vue. */
export function Looks() {
  const [cities, setCities] = useState(['Toshkent', 'Samarqand', 'Buxoro'])
  // Taken out after a pretend request, as an app that asks a server first.
  const [later, setLater] = useState(['Andijon', 'Namangan'])
  const dropLater = (city: string) =>
    setTimeout(() => setLater((all) => all.filter((c) => c !== city)), 300)
  return (
    <section aria-label="Looks">
      <h2>Card, Tag, Skeleton, EmptyState</h2>
      <div className="row">
        <Card title="Order" description="Three items" footer={<Button>Open</Button>}>
          Body
        </Card>
        <CardRoot as="article">
          <CardTitle as="h3">Parts</CardTitle>
        </CardRoot>
        <Tag>Draft</Tag>
        <Tag type="success">Paid</Tag>
        <div className="row" data-testid="later-tags">
          {later.map((city) => (
            <Tag key={city} onRemove={() => dropLater(city)}>
              {city}
            </Tag>
          ))}
        </div>
        <div className="row" data-testid="removable-tags">
          {cities.map((city) => (
            <Tag key={city} onRemove={() => setCities(cities.filter((c) => c !== city))}>
              {city}
            </Tag>
          ))}
        </div>
        <Skeleton style={{ inlineSize: '4rem' }} />
        <Skeleton animation="wave" style={{ inlineSize: '4rem' }} />
        {/* A word the kit does not know: it pulses. */}
        <Skeleton animation={'zigzag' as never} style={{ inlineSize: '4rem' }} />
        <EmptyState icon="∅" description="Later">
          <Button>Add</Button>
        </EmptyState>
        <EmptyState title="" />
      </div>
    </section>
  )
}
