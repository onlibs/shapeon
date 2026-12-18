import { Alert } from '@shapeon/react/alert'

export function StorageFull() {
  return (
    <Alert
      type="warning"
      title="Your storage is almost full"
      description="Delete old files or move to a bigger plan."
    />
  )
}
