import { Skeleton } from '@shapeon/react/skeleton'

export function LoadingOrder() {
  return (
    <div aria-busy="true" className="row">
      <Skeleton style={{ inlineSize: '2.5rem', blockSize: '2.5rem', borderRadius: '50%' }} />
      <div style={{ display: 'grid', gap: '8px', flex: 1 }}>
        <Skeleton style={{ inlineSize: '40%' }} />
        <Skeleton style={{ inlineSize: '80%' }} />
      </div>
    </div>
  )
}
