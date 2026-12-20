import { Button } from '@shapeon/react/button'
import { Checkbox } from '@shapeon/react/checkbox'
import { Progress } from '@shapeon/react/progress'
import { Select } from '@shapeon/react/select'
import { Switch } from '@shapeon/react/switch'
import { Tag } from '@shapeon/react/tag'
import { cities } from './data'

export function KitLook() {
  return (
    <div className="stack">
      <div className="row">
        <Button data-variant="primary">Save</Button>
        <Button>Cancel</Button>
        <Button data-variant="ghost">More</Button>
        <Button data-variant="danger">Delete</Button>
        <Tag type="accent">New</Tag>
        <Tag type="success">Paid</Tag>
      </div>
      <div className="row">
        <Select label="City" items={cities} defaultValue={1} />
        <Checkbox defaultChecked>Remember me</Checkbox>
        <Switch defaultChecked>Notifications</Switch>
      </div>
      <Progress label="Uploading" value={64} />
    </div>
  )
}
