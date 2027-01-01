<script setup lang="ts">
import { Avatar } from '@shapeon/vue/avatar'
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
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
} from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Menu } from '@shapeon/vue/menu'
import { Pagination } from '@shapeon/vue/pagination'
import { RadioGroup } from '@shapeon/vue/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
} from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Tabs } from '@shapeon/vue/tabs'
import { Textarea } from '@shapeon/vue/textarea'
import { createToaster, Toaster } from '@shapeon/vue/toast'
import { Tooltip } from '@shapeon/vue/tooltip'
import { ref } from 'vue'
import { cities, langs, manyItems, photo, years } from '../data'
import Calendars from './calendar-controls.vue'
import Carousels from './carousel-controls.vue'
import Cascades from './cascade-controls.vue'
import Choices from './choice-controls.vue'
import Searches from './combobox-controls.vue'
import Dates from './date-controls.vue'
import Files from './file-controls.vue'
import Boards from './kanban-controls.vue'
import Looks from './look-controls.vue'
import Masks from './mask-controls.vue'
import Messages from './message-controls.vue'
import Picks from './multi-controls.vue'
import Navigation from './navigation-controls.vue'
import Numbers from './number-controls.vue'
import Outside from './outside-controls.vue'
import Pages from './page-controls.vue'
import Passwords from './password-controls.vue'
import Codes from './pin-controls.vue'
import Popups from './popup-controls.vue'
import Ratings from './rating-controls.vue'
import Sliders from './slider-controls.vue'
import Sortables from './sortable-controls.vue'
import StepsSection from './steps-controls.vue'
import Tables from './table-controls.vue'
import Languages from './text-controls.vue'
import Times from './time-controls.vue'
import Timers from './timer-controls.vue'
import Toggles from './toggle-controls.vue'

const clicks = ref(0)
const loading = ref(false)

const email = ref('')
const error = ref('')
const sent = ref('')
function submit(event: Event) {
  error.value = email.value.includes('@') ? '' : 'Enter a valid email'
  sent.value = JSON.stringify(
    Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement)),
  )
}

const city = ref<number | null>()
const region = ref('')

const open = ref(false)
const hook = useDialog()

const shown = ref(false)
const temporary = createToaster()
const mount = () => {
  shown.value = !shown.value
  if (shown.value) temporary.show('Temporary toast')
  else temporary.dismiss()
}
</script>

<template>
  <main>
    <h1>Vue</h1>

    <section aria-label="Button">
      <h2>Button</h2>
      <div class="row">
        <Button @click="clicks++">Count</Button>
        <Button :loading="loading" @click="clicks++">Save</Button>
        <Button @click="loading = !loading">Toggle loading</Button>
        <Button disabled @click="clicks++">Disabled</Button>
        <Button as="a" href="#link" @click="clicks++">Link</Button>
        <Button as="a" href="#off" disabled @click="clicks++">Disabled link</Button>
      </div>
      <output data-testid="clicks">{{ clicks }}</output>
    </section>

    <section aria-label="Form">
      <h2>Form</h2>
      <form @submit.prevent="submit">
        <Field label="Email" description="We never share it." :error="error">
          <Input v-model="email" name="email" />
        </Field>
        <Field label="City" description="Where you live.">
          <Select :items="cities" name="city" placeholder="Choose" :default-value="2" />
        </Field>
        <Field label="Language" required>
          <Select :items="langs" name="lang" placeholder="Choose" />
        </Field>
        <div class="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="sent">{{ sent }}</output>
    </section>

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

    <section aria-label="Select">
      <h2>Select</h2>
      <div class="row">
        <Select
          v-model="city"
          label="Controlled city"
          placeholder="Choose"
          :items="cities"
          @update:model-value="(_, { item }) => (region = item?.region ?? '')"
        >
          <template #item="{ item }">{{ item.label }}, {{ item.region }}</template>
        </Select>
        <Button @click="city = undefined">Clear city</Button>
        <SelectRoot :items="years" :default-value="2000" placement="top-start">
          <SelectLabel>Year</SelectLabel>
          <SelectTrigger />
          <SelectContent>
            <SelectItem v-for="item in years" :key="item.value" :item="item">
              {{ item.label }}<SelectItemIndicator> ✓</SelectItemIndicator>
            </SelectItem>
          </SelectContent>
        </SelectRoot>
        <Select label="Many items" :items="manyItems" virtual />
        <Select label="Read only" :items="langs" default-value="uz" readonly clearable />
        <Select label="Disabled select" :items="langs" default-value="uz" disabled clearable />
        <Select label="Clearable language" :items="langs" default-value="ru" placeholder="None" clearable />
      </div>
      <output data-testid="city">{{ JSON.stringify({ city: city ?? null, region }) }}</output>
    </section>

    <section aria-label="Dialog">
      <h2>Dialog</h2>
      <div class="row">
        <Dialog trigger="Simple" title="Simple dialog" description="One element.">
          <Field label="Name"><Input name="name" /></Field>
          <Select label="Dialog city" :items="cities" placeholder="Choose" />
          <DialogClose>Done</DialogClose>
        </Dialog>
        <DialogRoot role="alertdialog">
          <DialogTrigger :as="Button">Delete</DialogTrigger>
          <DialogBackdrop />
          <DialogContent>
            <DialogTitle>Delete the file?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
            <div class="row">
              <DialogClose :as="Button">Cancel</DialogClose>
              <DialogClose :as="Button" @click.prevent>Stay</DialogClose>
            </div>
          </DialogContent>
        </DialogRoot>
        <Button @click="open = true">Controlled</Button>
        <Dialog v-model:open="open" title="Controlled dialog">
          <Button @click="open = false">Close from code</Button>
        </Dialog>
        <button type="button" v-bind="hook.getTriggerProps()">Hook dialog</button>
        <div v-if="hook.open" v-bind="hook.getPositionerProps()">
          <div v-bind="hook.getContentProps()">
            <h2 v-bind="hook.getTitleProps()">Made by hand</h2>
            <button type="button" v-bind="hook.getCloseProps()">Close</button>
          </div>
        </div>
      </div>
      <output data-testid="open">{{ open }}</output>
    </section>

    <Popups />

    <Messages />
    <Navigation />
    <Looks />
    <Tables />

    <section aria-label="Lifecycle">
      <Button @click="mount">Mount</Button>
      <div v-if="shown" data-testid="mounted">
        <Field label="Temporary"><Input /></Field>
        <Checkbox>Temporary checkbox</Checkbox>
        <Switch>Temporary switch</Switch>
        <RadioGroup label="Temporary radio" :items="langs" />
        <Textarea aria-label="Temporary text" auto-resize />
        <Select label="Temporary select" :items="cities" :default-value="1" default-open />
        <Dialog trigger="Temporary dialog" title="Temporary" />
        <Menu :items="langs">Temporary menu</Menu>
        <Tooltip content="Temporary hint" default-open>Temporary tooltip</Tooltip>
        <ConfirmDialog trigger="Temporary question" title="Temporary" />
        <Toaster :toaster="temporary" label="Temporary" />
        <Tabs aria-label="Temporary tabs" :items="langs" />
        <Avatar :src="photo" name="Temporary" />
        <Pagination label="Temporary pages" :page-count="9" />
      </div>
    </section>
  </main>
</template>
