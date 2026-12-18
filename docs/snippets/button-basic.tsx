import { Button } from '@shapeon/react/button'
import { useState } from 'react'

export function SaveButton() {
  const [saving, setSaving] = useState(false)
  const save = () => {
    setSaving(true)
    setTimeout(() => setSaving(false), 1500)
  }
  return (
    <div className="row">
      <Button loading={saving} onClick={save}>
        {saving ? 'Saving…' : 'Save'}
      </Button>
      <Button disabled>Delete</Button>
      <Button as="a" href="#links">
        A link
      </Button>
    </div>
  )
}
