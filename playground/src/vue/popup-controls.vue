<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from '@shapeon/vue/dialog'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerRoot,
  DrawerTrigger,
} from '@shapeon/vue/drawer'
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
} from '@shapeon/vue/menu'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
  usePopover,
} from '@shapeon/vue/popover'
import { Select } from '@shapeon/vue/select'
import { Tooltip, useTooltip } from '@shapeon/vue/tooltip'
import { ref } from 'vue'
import { actions, cities, slowAnswers } from '../data'

const log = ref<string[]>([])
const add = (text: string) => log.value.push(text)
const grid = ref(true)
const size = ref<number | null>(1)
const removing = ref(false)
const error = ref('')
const hookMenu = useMenu({ placement: 'top-start' })
const hookTooltip = useTooltip()
const hookPopover = usePopover({ placement: 'top' })
const sharing = ref(false)
const sheet = ref(false)
const unsaved = ref(false)

const answer = slowAnswers()
async function erase() {
  add('asked')
  const done = await answer()
  error.value = done ? '' : 'Try again'
  return done
}
</script>

<template>
  <section aria-label="Popups">
    <h2>Menu, Tooltip, ConfirmDialog</h2>
    <div class="row">
      <Menu
        :as="Button"
        :items="actions"
        @select="
          (value, { item }) => {
            add(`${value}${item.danger ? '!' : ''}`)
            if (value === 'remove') removing = true
          }
        "
      >
        File
      </Menu>
      <MenuRoot>
        <MenuTrigger :as="Button">View</MenuTrigger>
        <MenuContent class="wide">
          <MenuGroup>
            <MenuGroupLabel>Show</MenuGroupLabel>
            <MenuCheckboxItem v-model="grid">
              Grid<MenuItemIndicator> ✓</MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem :model-value="false" disabled>Rulers</MenuCheckboxItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuRadioGroup v-model="size" aria-label="Size">
            <MenuRadioItem :value="1">Small</MenuRadioItem>
            <MenuRadioItem :value="2">Large</MenuRadioItem>
          </MenuRadioGroup>
          <MenuSeparator />
          <MenuRoot>
            <MenuTrigger>Share</MenuTrigger>
            <MenuContent>
              <MenuItem @select="add('email')">Email</MenuItem>
              <MenuItem @select="add('chat')">Chat</MenuItem>
            </MenuContent>
          </MenuRoot>
          <MenuRoot>
            <MenuTrigger disabled>More</MenuTrigger>
            <MenuContent><MenuItem>Nothing</MenuItem></MenuContent>
          </MenuRoot>
          <MenuItem as="a" href="#docs" @select="add('docs')">Docs</MenuItem>
          <MenuItem as="a" href="#nowhere" disabled @select="add('nowhere')">Old docs</MenuItem>
        </MenuContent>
      </MenuRoot>
      <button v-bind="hookMenu.getTriggerProps()">Hook menu</button>
      <div v-if="hookMenu.open" v-bind="hookMenu.getPositionerProps()">
        <div v-bind="hookMenu.getContentProps()">
          <div v-bind="hookMenu.getItemProps({ key: 'a', onSelect: () => add('by hand') })">
            By hand
          </div>
        </div>
      </div>
    </div>
    <MenuRoot>
      <MenuContextTrigger class="area">
        Right click here
        <Menu :items="actions" @select="(value) => add(`row ${value}`)">Row menu</Menu>
        <MenuRoot>
          <MenuContextTrigger>Inner area</MenuContextTrigger>
          <MenuContent aria-label="Inner">
            <MenuItem @select="add('inner')">Inner action</MenuItem>
          </MenuContent>
        </MenuRoot>
      </MenuContextTrigger>
      <MenuContent aria-label="Area">
        <MenuItem @select="add('copy')">Copy</MenuItem>
      </MenuContent>
    </MenuRoot>
    <ConfirmDialog
      v-model:open="removing"
      title="Remove the file?"
      confirm-label="Remove it"
      @confirm="add('removed')"
    />
    <div class="row">
      <Tooltip :as="Button" content="Saves the file" @click="add('keep')">Keep</Tooltip>
      <Tooltip content="">No hint</Tooltip>
      <DialogRoot>
        <Tooltip :as="DialogTrigger" content="Opens a window" placement="bottom">Info</Tooltip>
        <DialogContent aria-label="Info window">
          <DialogClose>Close info</DialogClose>
        </DialogContent>
      </DialogRoot>
      <button type="button" v-bind="hookTooltip.getTriggerProps()">Hook tooltip</button>
      <div v-if="hookTooltip.open" v-bind="hookTooltip.getPositionerProps()">
        <div v-bind="hookTooltip.getContentProps()">Hint by hand</div>
      </div>
      <ConfirmDialog
        class="question"
        trigger="Erase"
        title="Erase it?"
        description="Nothing is left."
        confirm-label="Erase all"
        cancel-label="Keep it"
        :confirm-props="{ class: 'danger' }"
        @confirm="erase"
      >
        <p role="alert">{{ error }}</p>
      </ConfirmDialog>
    </div>
    <div class="row">
      <Popover trigger="Filters" title="Filters" description="Narrow the list.">
        <Select label="Popover city" :items="cities" placeholder="Choose" />
        <PopoverClose @click="add('applied')">Apply</PopoverClose>
      </Popover>
      <PopoverRoot v-model:open="sharing" modal>
        <Tooltip :as="PopoverTrigger" content="Copies a link">Send link</Tooltip>
        <PopoverContent aria-label="Link">
          <a href="#shared">Open the link</a>
          <PopoverClose aria-label="Close link">×</PopoverClose>
        </PopoverContent>
      </PopoverRoot>
      <button v-bind="hookPopover.getTriggerProps()">Hook popover</button>
      <div v-if="hookPopover.open" v-bind="hookPopover.getPositionerProps()">
        <div v-bind="hookPopover.getContentProps()">
          <h2 v-bind="hookPopover.getTitleProps()">Hook panel</h2>
          <button type="button" v-bind="hookPopover.getCloseProps()">Close by hand</button>
        </div>
      </div>
    </div>
    <div class="row">
      <Drawer
        trigger="Order details"
        title="Order 1024"
        description="Paid, not shipped yet."
        @update:open="(open: boolean) => add(`order ${open}`)"
      >
        <Select label="Drawer city" :items="cities" placeholder="Choose" />
        <DrawerClose>Done</DrawerClose>
      </Drawer>
      <DrawerRoot v-model:open="sheet" side="bottom">
        <DrawerTrigger :as="Button">Sheet</DrawerTrigger>
        <DrawerBackdrop />
        <DrawerContent aria-label="Sheet">
          <DrawerClose @click="(event: MouseEvent) => event.preventDefault()">Stay</DrawerClose>
          <DrawerClose>Close sheet</DrawerClose>
        </DrawerContent>
      </DrawerRoot>
      <Drawer trigger="Menu panel" title="Sections" side="start" :modal="false">
        <a href="#orders">Orders</a>
      </Drawer>
      <DrawerRoot
        :open="unsaved"
        @update:open="(open: boolean) => (open ? (unsaved = true) : add('kept'))"
      >
        <DrawerTrigger :as="Button">Unsaved</DrawerTrigger>
        <DrawerContent aria-label="Unsaved">
          <Button @click="unsaved = false">Discard</Button>
        </DrawerContent>
      </DrawerRoot>
    </div>
    <output data-testid="log">{{ log.join(', ') }}</output>
    <output data-testid="sharing">{{ String(sharing) }}</output>
    <output data-testid="sheet">{{ String(sheet) }}</output>
    <output data-testid="view">{{ JSON.stringify({ grid, size }) }}</output>
  </section>
</template>
