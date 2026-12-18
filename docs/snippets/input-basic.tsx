import { Input } from '@shapeon/react/input'
import { useState } from 'react'

export function SearchInput() {
  const [text, setText] = useState('')
  return (
    <div>
      <Input aria-label="Search" placeholder="Search" value={text} onValueChange={setText} />
      <output>{text.length} characters</output>
    </div>
  )
}
