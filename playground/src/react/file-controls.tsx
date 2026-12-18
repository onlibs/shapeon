import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import { FileUpload } from '@shapeon/react/file-upload'
import { useState } from 'react'

const names = (files: readonly File[]) => files.map((file) => file.name)

export function Files() {
  const [sent, setSent] = useState('')
  const [photo, setPhoto] = useState<File[]>([])
  const [notes, setNotes] = useState<File[]>([])
  return (
    <section aria-label="Files">
      <h2>FileUpload</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(
            JSON.stringify(
              [...new FormData(event.currentTarget)].map(([key, value]) => [
                key,
                value instanceof File ? `${value.name}:${value.size}` : value,
              ]),
            ),
          )
        }}
      >
        <Field label="Photo" description="An image, up to 1 MB.">
          <FileUpload
            name="photo"
            accept="image/*"
            maxFileSize={1_000_000}
            required
            value={photo}
            onValueChange={setPhoto}
          />
        </Field>
        <FileUpload label="Documents" name="docs" accept={['.pdf', '.txt']} maxFiles={3} />
        {/* The app takes no file named "secret". */}
        <FileUpload
          label="Notes"
          name="notes"
          maxFiles={2}
          maxFileSize={100}
          value={notes}
          onValueChange={(files) => {
            if (!files.some((file) => file.name.startsWith('secret'))) setNotes(files)
          }}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="files">{sent}</output>
      <output data-testid="files-state">
        {JSON.stringify({ photo: names(photo), notes: names(notes) })}
      </output>
    </section>
  )
}
