import { Alert } from '@shapeon/react/alert'
import { Avatar } from '@shapeon/react/avatar'
import { Breadcrumbs } from '@shapeon/react/breadcrumbs'
import { Button } from '@shapeon/react/button'
import { Calendar } from '@shapeon/react/calendar'
import {
  CarouselControl,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselItemGroup,
  CarouselNextTrigger,
  CarouselPrevTrigger,
  CarouselRoot,
} from '@shapeon/react/carousel'
import { CascadeSelect } from '@shapeon/react/cascade-select'
import { Checkbox } from '@shapeon/react/checkbox'
import { CheckboxGroup } from '@shapeon/react/checkbox-group'
import { Combobox } from '@shapeon/react/combobox'
import { ConfirmDialog } from '@shapeon/react/confirm-dialog'
import { DatePicker } from '@shapeon/react/date-picker'
import { Dialog, DialogClose } from '@shapeon/react/dialog'
import { Field } from '@shapeon/react/field'
import { FileUpload } from '@shapeon/react/file-upload'
import { Input } from '@shapeon/react/input'
import { MaskInput } from '@shapeon/react/mask-input'
import { Menu } from '@shapeon/react/menu'
import { MultiSelect } from '@shapeon/react/multi-select'
import { NumberInput } from '@shapeon/react/number-input'
import { Pagination } from '@shapeon/react/pagination'
import { PinInput } from '@shapeon/react/pin-input'
import { Progress } from '@shapeon/react/progress'
import { RadioGroup } from '@shapeon/react/radio-group'
import { SelectContent, SelectLabel, SelectRoot, SelectTrigger } from '@shapeon/react/select'
import { Switch } from '@shapeon/react/switch'
import { Tabs } from '@shapeon/react/tabs'
import { Textarea } from '@shapeon/react/textarea'
import { TimeInput } from '@shapeon/react/time-input'
import { Toaster } from '@shapeon/react/toast'
import { Tooltip } from '@shapeon/react/tooltip'

/** A region with its districts: drawn by the server as it is chosen. */
const places = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [{ value: 'chilanzar', label: 'Chilonzor' }],
  },
]

const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
]

// A server component: no 'use client' here, and the parts work as they are.
export default function Page() {
  return (
    <main>
      <h1>Next.js</h1>
      <Field label="Email" description="We never share it." error="Enter a valid email">
        <Input name="email" />
      </Field>
      <SelectRoot items={cities} defaultValue={2} name="city">
        <SelectLabel>City</SelectLabel>
        <SelectTrigger />
        <SelectContent />
      </SelectRoot>
      <Checkbox defaultChecked>I agree</Checkbox>
      <Switch defaultChecked>Alerts</Switch>
      <RadioGroup label="Home" items={cities} defaultValue={1} />
      <CheckboxGroup label="Visited" items={cities} defaultValue={[2]} name="visited" />
      <NumberInput label="Guests" name="guests" min={1} defaultValue={2} />
      <MaskInput
        aria-label="Phone"
        mask="+998 (##) ###-##-##"
        name="phone"
        defaultValue="901234567"
      />
      <PinInput label="Server code" name="pin" defaultValue="12" />
      <Combobox label="Server town" name="town" items={cities} defaultValue={2} />
      <MultiSelect label="Server places" name="towns" items={cities} defaultValue={[2, 1]} />
      <DatePicker label="Server day" name="day" defaultValue="2026-12-18" />
      <Field label="Server time">
        <TimeInput name="time" defaultValue="14:30" list />
      </Field>
      <Field label="Server place">
        <CascadeSelect name="place" items={places} defaultValue={['tashkent', 'chilanzar']} />
      </Field>
      <FileUpload label="Server file" name="file" accept=".pdf" />
      <Field label="Note">
        <Textarea defaultValue="From the server" autoResize />
      </Field>
      <Menu items={cities}>Actions</Menu>
      <Tooltip as={Button} content="Saves it">
        Save
      </Tooltip>
      <ConfirmDialog trigger="Ask" title="Sure?" />
      <Dialog trigger="Open" title="Server title" description="From the server.">
        <DialogClose>Close</DialogClose>
      </Dialog>
      <Dialog defaultOpen modal={false} title="Open at first" />
      <Button loading>Saving</Button>
      <Alert type="warning" title="Keep it safe" />
      <Toaster />
      <Tabs
        aria-label="Sections"
        items={[
          { value: 1, label: 'Intro', content: <p>Server panel</p> },
          { value: 2, label: 'More', content: 'Second panel' },
        ]}
      />
      <Avatar name="Server Avatar" />
      <Pagination pageCount={12} page={4} href="?page={page}" />
      <Breadcrumbs items={[{ label: 'Start', href: '/' }, { label: 'Server page' }]} />
      <Progress label="Server progress" value={60} />
      <CarouselRoot aria-label="Server slides" count={5} slidesPerPage={2} loop="rewind">
        <CarouselItemGroup>
          {['One', 'Two', 'Three', 'Four', 'Five'].map((slide, index) => (
            <CarouselItem key={slide} index={index}>
              {slide}
            </CarouselItem>
          ))}
        </CarouselItemGroup>
        <CarouselControl>
          <CarouselPrevTrigger />
          <CarouselIndicatorGroup />
          <CarouselNextTrigger />
        </CarouselControl>
      </CarouselRoot>
      <Calendar
        events={[
          { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
          { value: 'trip', label: 'Server trip', start: '2027-01-08', end: '2027-01-11' },
        ]}
        date="2027-01-05"
        timeZone="Asia/Tashkent"
      />
    </main>
  )
}
