import { Tag } from '@shapeon/react/tag'

export function OrderTags() {
  return (
    <div className="row">
      <Tag>Draft</Tag>
      <Tag type="accent">New</Tag>
      <Tag type="info">Packed</Tag>
      <Tag type="success">Paid</Tag>
      <Tag type="warning">Late</Tag>
      <Tag type="error">Cancelled</Tag>
    </div>
  )
}
