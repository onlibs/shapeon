import { Avatar } from '@shapeon/react/avatar'

export function People() {
  return (
    <div className="row">
      <Avatar src="/avatar.svg" name="Nodira Karimova" />
      <Avatar name="Ali oʻgʻli Valiyev" />
      <Avatar src="/missing.png" name="Sardor Rahimov" />
    </div>
  )
}
