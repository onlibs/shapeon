import { DatePicker } from '@shapeon/react/date-picker'
import { FileUpload } from '@shapeon/react/file-upload'
import { ru, ShapeonProvider, uz } from '@shapeon/react/texts'

export function Languages() {
  return (
    <section aria-label="Languages">
      <h2>Texts</h2>
      <ShapeonProvider texts={uz}>
        <DatePicker label="Sana" name="sana" />
        <FileUpload label="Hujjat" name="hujjat" maxFileSize={1000} />
      </ShapeonProvider>
      <ShapeonProvider texts={ru}>
        <DatePicker label="Дата" name="data" />
      </ShapeonProvider>
    </section>
  )
}
