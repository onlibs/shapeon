import { ConfirmDialog } from '@shapeon/react/confirm-dialog'
import { useState } from 'react'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export function DeleteFile() {
  const [deleted, setDeleted] = useState(false)
  return (
    <div className="row">
      <ConfirmDialog
        trigger="Delete the file"
        title="Delete report.pdf?"
        description="It cannot be brought back."
        confirmLabel="Delete"
        onConfirm={async () => {
          await wait(1000) // the request to your server
          setDeleted(true)
        }}
      />
      <output>{deleted ? 'deleted' : ''}</output>
    </div>
  )
}
