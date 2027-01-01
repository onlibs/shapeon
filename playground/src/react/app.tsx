import { Avatar } from '@shapeon/react/avatar'
import { Button } from '@shapeon/react/button'
import { Checkbox } from '@shapeon/react/checkbox'
import { ConfirmDialog } from '@shapeon/react/confirm-dialog'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  useDialog,
} from '@shapeon/react/dialog'
import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { Menu } from '@shapeon/react/menu'
import { Pagination } from '@shapeon/react/pagination'
import { RadioGroup } from '@shapeon/react/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
} from '@shapeon/react/select'
import { Switch } from '@shapeon/react/switch'
import { Tabs } from '@shapeon/react/tabs'
import { Textarea } from '@shapeon/react/textarea'
import { createToaster, Toaster } from '@shapeon/react/toast'
import { Tooltip } from '@shapeon/react/tooltip'
import { useState } from 'react'
import { cities, langs, manyItems, photo, years } from '../data'
import { Calendars } from './calendar-controls'
import { Carousels } from './carousel-controls'
import { Cascades } from './cascade-controls'
import { Choices } from './choice-controls'
import { Searches } from './combobox-controls'
import { Dates } from './date-controls'
import { Files } from './file-controls'
import { Boards } from './kanban-controls'
import { Looks } from './look-controls'
import { Masks } from './mask-controls'
import { Messages } from './message-controls'
import { Picks } from './multi-controls'
import { Navigation } from './navigation-controls'
import { Numbers } from './number-controls'
import { Outside } from './outside-controls'
import { Pages } from './page-controls'
import { Passwords } from './password-controls'
import { Codes } from './pin-controls'
import { Popups } from './popup-controls'
import { Ratings } from './rating-controls'
import { Sliders } from './slider-controls'
import { Sortables } from './sortable-controls'
import { StepsSection } from './steps-controls'
import { Tables } from './table-controls'
import { Languages } from './text-controls'
import { Times } from './time-controls'
import { Timers } from './timer-controls'
import { Toggles } from './toggle-controls'

function Buttons() {
  const [clicks, setClicks] = useState(0)
  const [loading, setLoading] = useState(false)
  const count = () => setClicks((n) => n + 1)
  return (
    <section aria-label="Button">
      <h2>Button</h2>
      <div className="row">
        <Button onClick={count}>Count</Button>
        <Button loading={loading} onClick={count}>
          Save
        </Button>
        <Button onClick={() => setLoading((on) => !on)}>Toggle loading</Button>
        <Button disabled onClick={count}>
          Disabled
        </Button>
        <Button as="a" href="#link" onClick={count}>
          Link
        </Button>
        <Button as="a" href="#off" disabled onClick={count}>
          Disabled link
        </Button>
      </div>
      <output data-testid="clicks">{clicks}</output>
    </section>
  )
}

function Form() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  return (
    <section aria-label="Form">
      <h2>Form</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setError(email.includes('@') ? '' : 'Enter a valid email')
          setSent(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))))
        }}
      >
        <Field label="Email" description="We never share it." error={error}>
          <Input name="email" value={email} onValueChange={setEmail} />
        </Field>
        <Field label="City" description="Where you live.">
          <Select items={cities} name="city" placeholder="Choose" defaultValue={2} />
        </Field>
        <Field label="Language" required>
          <Select items={langs} name="lang" placeholder="Choose" />
        </Field>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="sent">{sent}</output>
    </section>
  )
}

function Selects() {
  const [city, setCity] = useState<number | null>()
  const [region, setRegion] = useState('')
  return (
    <section aria-label="Select">
      <h2>Select</h2>
      <div className="row">
        <Select
          label="Controlled city"
          placeholder="Choose"
          items={cities}
          value={city}
          onValueChange={(value, { item }) => {
            setCity(value)
            setRegion(item?.region ?? '')
          }}
          renderItem={(item) => `${item.label}, ${item.region}`}
        />
        <Button onClick={() => setCity(undefined)}>Clear city</Button>
        <SelectRoot items={years} defaultValue={2000} placement="top-start">
          <SelectLabel>Year</SelectLabel>
          <SelectTrigger />
          <SelectContent>
            {years.map((item) => (
              <SelectItem key={item.value} item={item}>
                {item.label}
                <SelectItemIndicator> ✓</SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </SelectRoot>
        <Select label="Many items" items={manyItems} virtual />
        <Select label="Read only" items={langs} defaultValue="uz" readOnly clearable />
        <Select label="Disabled select" items={langs} defaultValue="uz" disabled clearable />
        <Select
          label="Clearable language"
          items={langs}
          defaultValue="ru"
          placeholder="None"
          clearable
        />
      </div>
      <output data-testid="city">{JSON.stringify({ city: city ?? null, region })}</output>
    </section>
  )
}

function HookDialog() {
  const dialog = useDialog()
  return (
    <>
      <button type="button" {...dialog.getTriggerProps()}>
        Hook dialog
      </button>
      {dialog.open && (
        <div {...dialog.getPositionerProps()}>
          <div {...dialog.getContentProps()}>
            <h2 {...dialog.getTitleProps()}>Made by hand</h2>
            <button type="button" {...dialog.getCloseProps()}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function Dialogs() {
  const [open, setOpen] = useState(false)
  return (
    <section aria-label="Dialog">
      <h2>Dialog</h2>
      <div className="row">
        <Dialog trigger="Simple" title="Simple dialog" description="One element.">
          <Field label="Name">
            <Input name="name" />
          </Field>
          <Select label="Dialog city" items={cities} placeholder="Choose" />
          <DialogClose>Done</DialogClose>
        </Dialog>
        <DialogRoot role="alertdialog">
          <DialogTrigger as={Button}>Delete</DialogTrigger>
          <DialogBackdrop />
          <DialogContent>
            <DialogTitle>Delete the file?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
            <div className="row">
              <DialogClose as={Button}>Cancel</DialogClose>
              <DialogClose as={Button} onClick={(event) => event.preventDefault()}>
                Stay
              </DialogClose>
            </div>
          </DialogContent>
        </DialogRoot>
        <Button onClick={() => setOpen(true)}>Controlled</Button>
        <Dialog open={open} onOpenChange={setOpen} title="Controlled dialog">
          <Button onClick={() => setOpen(false)}>Close from code</Button>
        </Dialog>
        <HookDialog />
      </div>
      <output data-testid="open">{String(open)}</output>
    </section>
  )
}

const temporary = createToaster()

/** Mounted and unmounted many times by the memory test. */
function Lifecycle() {
  const [shown, setShown] = useState(false)
  return (
    <section aria-label="Lifecycle">
      <Button
        onClick={() => {
          setShown((on) => !on)
          if (shown) temporary.dismiss()
          else temporary.show('Temporary toast')
        }}
      >
        Mount
      </Button>
      {shown && (
        <div data-testid="mounted">
          <Field label="Temporary">
            <Input />
          </Field>
          <Checkbox>Temporary checkbox</Checkbox>
          <Switch>Temporary switch</Switch>
          <RadioGroup label="Temporary radio" items={langs} />
          <Textarea aria-label="Temporary text" autoResize />
          <Select label="Temporary select" items={cities} defaultValue={1} defaultOpen />
          <Dialog trigger="Temporary dialog" title="Temporary" />
          <Menu items={langs}>Temporary menu</Menu>
          <Tooltip content="Temporary hint" defaultOpen>
            Temporary tooltip
          </Tooltip>
          <ConfirmDialog trigger="Temporary question" title="Temporary" />
          <Toaster toaster={temporary} label="Temporary" />
          <Tabs aria-label="Temporary tabs" items={langs} />
          <Avatar src={photo} name="Temporary" />
          <Pagination label="Temporary pages" pageCount={9} />
        </div>
      )}
    </section>
  )
}

export function App() {
  return (
    <main>
      <h1>React</h1>
      <Buttons />
      <Form />
      <Choices />
      <Numbers />
      <Sliders />
      <Ratings />
      <Toggles />
      <Sortables />
      <Boards />
      <Calendars />
      <Timers />
      <Carousels />
      <Masks />
      <Codes />
      <Searches />
      <Picks />
      <Dates />
      <Times />
      <Cascades />
      <Files />
      <Passwords />
      <StepsSection />
      <Languages />
      <Pages />
      <Outside />
      <Selects />
      <Dialogs />
      <Popups />
      <Messages />
      <Navigation />
      <Looks />
      <Tables />
      <Lifecycle />
    </main>
  )
}
