import {
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDeleteTrigger,
  FileUploadItemGroup,
  FileUploadItemName,
  FileUploadItemPreviewImage,
  FileUploadLabel,
  FileUploadRejected,
  FileUploadRoot,
  FileUploadTrigger,
} from '@shapeon/react/file-upload'
import { useState } from 'react'

const keyOf = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

export function Photos() {
  const [photos, setPhotos] = useState<File[]>([])
  return (
    <FileUploadRoot
      name="photos"
      accept="image/*"
      maxFiles={4}
      value={photos}
      onValueChange={setPhotos}
    >
      <FileUploadLabel>Photos</FileUploadLabel>
      <FileUploadDropzone>
        Drop photos here, or <FileUploadTrigger>choose them</FileUploadTrigger>
      </FileUploadDropzone>
      <FileUploadItemGroup className="photos">
        {photos.map((photo) => (
          <FileUploadItem key={keyOf(photo)} file={photo}>
            <FileUploadItemPreviewImage />
            <FileUploadItemName />
            <FileUploadItemDeleteTrigger>Remove</FileUploadItemDeleteTrigger>
          </FileUploadItem>
        ))}
      </FileUploadItemGroup>
      <FileUploadRejected />
    </FileUploadRoot>
  )
}
