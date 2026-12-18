import { Field } from '@shapeon/react/field'
import { Textarea } from '@shapeon/react/textarea'
import { useState } from 'react'

export function NoteField() {
  const [note, setNote] = useState('')
  return (
    <Field label="Note" description={`${note.length} of 200 characters`}>
      <Textarea
        name="note"
        rows={2}
        maxLength={200}
        autoResize
        value={note}
        onValueChange={setNote}
      />
    </Field>
  )
}
