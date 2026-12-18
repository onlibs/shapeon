import { FileUpload } from '@shapeon/react/file-upload'
import { useState } from 'react'

export function Documents() {
  const [files, setFiles] = useState<File[]>([])
  return (
    <div>
      <FileUpload
        label="Documents"
        name="documents"
        accept={['.pdf', '.txt', '.docx']}
        maxFiles={3}
        maxFileSize={5_000_000}
        value={files}
        onValueChange={setFiles}
      />
      <output>value: {JSON.stringify(files.map((file) => file.name))}</output>
    </div>
  )
}
