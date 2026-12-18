import { Button } from '@shapeon/react/button'
import { Tooltip } from '@shapeon/react/tooltip'

export function CopyLink() {
  return (
    <div className="row">
      <Tooltip as={Button} content="Copies the address of this page">
        Copy link
      </Tooltip>
    </div>
  )
}
