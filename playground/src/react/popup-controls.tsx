import { Button } from '@shapeon/react/button'
import { ConfirmDialog } from '@shapeon/react/confirm-dialog'
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from '@shapeon/react/dialog'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerRoot,
  DrawerTrigger,
} from '@shapeon/react/drawer'
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  useMenu,
} from '@shapeon/react/menu'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
  usePopover,
} from '@shapeon/react/popover'
import { Select } from '@shapeon/react/select'
import { Tooltip, useTooltip } from '@shapeon/react/tooltip'
import { useState } from 'react'
import { actions, cities, slowAnswers } from '../data'

function HookMenu({ onSelect }: { onSelect: (name: string) => void }) {
  const menu = useMenu({ placement: 'top-start' })
  return (
    <>
      <button {...menu.getTriggerProps()}>Hook menu</button>
      {menu.open && (
        <div {...menu.getPositionerProps()}>
          <div {...menu.getContentProps()}>
            <div {...menu.getItemProps({ key: 'a', onSelect: () => onSelect('by hand') })}>
              By hand
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function HookTooltip() {
  const tooltip = useTooltip()
  return (
    <>
      <button type="button" {...tooltip.getTriggerProps()}>
        Hook tooltip
      </button>
      {tooltip.open && (
        <div {...tooltip.getPositionerProps()}>
          <div {...tooltip.getContentProps()}>Hint by hand</div>
        </div>
      )}
    </>
  )
}

function HookPopover() {
  const popover = usePopover({ placement: 'top' })
  return (
    <>
      <button {...popover.getTriggerProps()}>Hook popover</button>
      {popover.open && (
        <div {...popover.getPositionerProps()}>
          <div {...popover.getContentProps()}>
            <h2 {...popover.getTitleProps()}>Hook panel</h2>
            <button type="button" {...popover.getCloseProps()}>
              Close by hand
            </button>
          </div>
        </div>
      )}
    </>
  )
}

const answer = slowAnswers()

export function Popups() {
  const [log, setLog] = useState<string[]>([])
  const add = (text: string) => setLog((lines) => [...lines, text])
  const [grid, setGrid] = useState(true)
  const [size, setSize] = useState<number | null>(1)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const [sharing, setSharing] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [unsaved, setUnsaved] = useState(false)
  return (
    <section aria-label="Popups">
      <h2>Menu, Tooltip, ConfirmDialog</h2>
      <div className="row">
        <Menu
          as={Button}
          items={actions}
          onSelect={(value, { item }) => {
            add(`${value}${item.danger ? '!' : ''}`)
            if (value === 'remove') setRemoving(true)
          }}
        >
          File
        </Menu>
        <MenuRoot>
          <MenuTrigger as={Button}>View</MenuTrigger>
          <MenuContent className="wide">
            <MenuGroup>
              <MenuGroupLabel>Show</MenuGroupLabel>
              <MenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
                Grid
                <MenuItemIndicator> ✓</MenuItemIndicator>
              </MenuCheckboxItem>
              <MenuCheckboxItem checked={false} disabled>
                Rulers
              </MenuCheckboxItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuRadioGroup aria-label="Size" value={size} onValueChange={setSize}>
              <MenuRadioItem value={1}>Small</MenuRadioItem>
              <MenuRadioItem value={2}>Large</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuRoot>
              <MenuTrigger>Share</MenuTrigger>
              <MenuContent>
                <MenuItem onSelect={() => add('email')}>Email</MenuItem>
                <MenuItem onSelect={() => add('chat')}>Chat</MenuItem>
              </MenuContent>
            </MenuRoot>
            <MenuRoot>
              <MenuTrigger disabled>More</MenuTrigger>
              <MenuContent>
                <MenuItem>Nothing</MenuItem>
              </MenuContent>
            </MenuRoot>
            <MenuItem as="a" href="#docs" onSelect={() => add('docs')}>
              Docs
            </MenuItem>
            <MenuItem as="a" href="#nowhere" disabled onSelect={() => add('nowhere')}>
              Old docs
            </MenuItem>
          </MenuContent>
        </MenuRoot>
        <HookMenu onSelect={add} />
      </div>
      <MenuRoot>
        <MenuContextTrigger className="area">
          Right click here
          <Menu items={actions} onSelect={(value) => add(`row ${value}`)}>
            Row menu
          </Menu>
          <MenuRoot>
            <MenuContextTrigger>Inner area</MenuContextTrigger>
            <MenuContent aria-label="Inner">
              <MenuItem onSelect={() => add('inner')}>Inner action</MenuItem>
            </MenuContent>
          </MenuRoot>
        </MenuContextTrigger>
        <MenuContent aria-label="Area">
          <MenuItem onSelect={() => add('copy')}>Copy</MenuItem>
        </MenuContent>
      </MenuRoot>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title="Remove the file?"
        confirmLabel="Remove it"
        onConfirm={() => add('removed')}
      />
      <div className="row">
        <Tooltip as={Button} content="Saves the file" onClick={() => add('keep')}>
          Keep
        </Tooltip>
        <Tooltip content="">No hint</Tooltip>
        <DialogRoot>
          <Tooltip as={DialogTrigger} content="Opens a window" placement="bottom">
            Info
          </Tooltip>
          <DialogContent aria-label="Info window">
            <DialogClose>Close info</DialogClose>
          </DialogContent>
        </DialogRoot>
        <HookTooltip />
        <ConfirmDialog
          className="question"
          trigger="Erase"
          title="Erase it?"
          description="Nothing is left."
          confirmLabel="Erase all"
          cancelLabel="Keep it"
          confirmProps={{ className: 'danger' }}
          onConfirm={async () => {
            add('asked')
            const done = await answer()
            setError(done ? '' : 'Try again')
            return done
          }}
        >
          <p role="alert">{error}</p>
        </ConfirmDialog>
      </div>
      <div className="row">
        <Popover trigger="Filters" title="Filters" description="Narrow the list.">
          <Select label="Popover city" items={cities} placeholder="Choose" />
          <PopoverClose onClick={() => add('applied')}>Apply</PopoverClose>
        </Popover>
        <PopoverRoot modal open={sharing} onOpenChange={setSharing}>
          <Tooltip as={PopoverTrigger} content="Copies a link">
            Send link
          </Tooltip>
          <PopoverContent aria-label="Link">
            <a href="#shared">Open the link</a>
            <PopoverClose aria-label="Close link">×</PopoverClose>
          </PopoverContent>
        </PopoverRoot>
        <HookPopover />
      </div>
      <div className="row">
        <Drawer
          trigger="Order details"
          title="Order 1024"
          description="Paid, not shipped yet."
          onOpenChange={(open) => add(`order ${open}`)}
        >
          <Select label="Drawer city" items={cities} placeholder="Choose" />
          <DrawerClose>Done</DrawerClose>
        </Drawer>
        <DrawerRoot side="bottom" open={sheet} onOpenChange={setSheet}>
          <DrawerTrigger as={Button}>Sheet</DrawerTrigger>
          <DrawerBackdrop />
          <DrawerContent aria-label="Sheet">
            <DrawerClose onClick={(event) => event.preventDefault()}>Stay</DrawerClose>
            <DrawerClose>Close sheet</DrawerClose>
          </DrawerContent>
        </DrawerRoot>
        <Drawer trigger="Menu panel" title="Sections" side="start" modal={false}>
          <a href="#orders">Orders</a>
        </Drawer>
        <DrawerRoot open={unsaved} onOpenChange={(open) => (open ? setUnsaved(true) : add('kept'))}>
          <DrawerTrigger as={Button}>Unsaved</DrawerTrigger>
          <DrawerContent aria-label="Unsaved">
            <Button onClick={() => setUnsaved(false)}>Discard</Button>
          </DrawerContent>
        </DrawerRoot>
      </div>
      <output data-testid="log">{log.join(', ')}</output>
      <output data-testid="sharing">{String(sharing)}</output>
      <output data-testid="sheet">{String(sheet)}</output>
      <output data-testid="view">{JSON.stringify({ grid, size })}</output>
    </section>
  )
}
