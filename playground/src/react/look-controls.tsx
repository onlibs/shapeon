import { Button } from '@shapeon/react/button'
import { Card, CardRoot, CardTitle } from '@shapeon/react/card'
import { EmptyState } from '@shapeon/react/empty-state'
import { Skeleton } from '@shapeon/react/skeleton'
import { Tag } from '@shapeon/react/tag'

/** The components that are only a look: the same DOM as in Vue. */
export function Looks() {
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
        <Skeleton style={{ inlineSize: '4rem' }} />
        <EmptyState icon="∅" description="Later">
          <Button>Add</Button>
        </EmptyState>
        <EmptyState title="" />
      </div>
    </section>
  )
}
