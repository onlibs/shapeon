import { DatePicker } from '@shapeon/react/date-picker'
import { FileUpload } from '@shapeon/react/file-upload'
import { ShapeonProvider, uz } from '@shapeon/react/texts'

export function Uzbek() {
  return (
    <ShapeonProvider texts={uz}>
      <div className="stack">
        <DatePicker label="Yetkazish sanasi" name="sana" defaultValue="2026-12-18" />
        <FileUpload label="Hujjat" name="hujjat" maxFileSize={5_000_000} />
      </div>
    </ShapeonProvider>
  )
}
