<script setup lang="ts">
import { Alert } from '@shapeon/vue/alert'
import { Avatar } from '@shapeon/vue/avatar'
import { Breadcrumbs } from '@shapeon/vue/breadcrumbs'
import { Button } from '@shapeon/vue/button'
import { Calendar } from '@shapeon/vue/calendar'
import { Carousel } from '@shapeon/vue/carousel'
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { Checkbox } from '@shapeon/vue/checkbox'
import { CheckboxGroup } from '@shapeon/vue/checkbox-group'
import { Combobox } from '@shapeon/vue/combobox'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { DatePicker } from '@shapeon/vue/date-picker'
import { Dialog, DialogClose } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { FileUpload } from '@shapeon/vue/file-upload'
import { Input } from '@shapeon/vue/input'
import { MaskInput } from '@shapeon/vue/mask-input'
import { Menu } from '@shapeon/vue/menu'
import { MultiSelect } from '@shapeon/vue/multi-select'
import { NumberInput } from '@shapeon/vue/number-input'
import { Pagination } from '@shapeon/vue/pagination'
import { PinInput } from '@shapeon/vue/pin-input'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { SelectContent, SelectLabel, SelectRoot, SelectTrigger } from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Tabs } from '@shapeon/vue/tabs'
import { Textarea } from '@shapeon/vue/textarea'
import { TimeInput } from '@shapeon/vue/time-input'
import { Toaster } from '@shapeon/vue/toast'
import { Tooltip } from '@shapeon/vue/tooltip'
import { h } from 'vue'

/** A region with its districts: drawn by the server as it is chosen. */
const places = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [{ value: 'chilanzar', label: 'Chilonzor' }],
  },
]

useHead({ title: 'Shapeon with Nuxt', htmlAttrs: { lang: 'en' } })

const sections = [
  { value: 1, label: 'Intro', content: () => h('p', 'Server panel') },
  { value: 2, label: 'More', content: 'Second panel' },
]

const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
]
</script>

<template>
  <main>
    <h1>Nuxt</h1>
    <Field label="Email" description="We never share it." error="Enter a valid email">
      <Input name="email" />
    </Field>
    <SelectRoot :items="cities" :default-value="2" name="city">
      <SelectLabel>City</SelectLabel>
      <SelectTrigger />
      <SelectContent />
    </SelectRoot>
    <Checkbox default-checked>I agree</Checkbox>
    <Switch default-checked>Alerts</Switch>
    <RadioGroup label="Home" :items="cities" :default-value="1" />
    <CheckboxGroup label="Visited" :items="cities" :default-value="[2]" name="visited" />
    <NumberInput label="Guests" name="guests" :min="1" :default-value="2" />
    <MaskInput aria-label="Phone" mask="+998 (##) ###-##-##" name="phone" default-value="901234567" />
    <PinInput label="Server code" name="pin" default-value="12" />
    <Combobox label="Server town" name="town" :items="cities" :default-value="2" />
    <MultiSelect label="Server places" name="towns" :items="cities" :default-value="[2, 1]" />
    <DatePicker label="Server day" name="day" default-value="2026-12-18" />
    <Field label="Server time"><TimeInput name="time" default-value="14:30" list /></Field>
    <Field label="Server place">
      <CascadeSelect name="place" :items="places" :default-value="['tashkent', 'chilanzar']" />
    </Field>
    <FileUpload label="Server file" name="file" accept=".pdf" />
    <Field label="Note"><Textarea default-value="From the server" auto-resize /></Field>
    <Menu :items="cities">Actions</Menu>
    <Tooltip :as="Button" content="Saves it">Save</Tooltip>
    <ConfirmDialog trigger="Ask" title="Sure?" />
    <Dialog trigger="Open" title="Server title" description="From the server.">
      <DialogClose>Close</DialogClose>
    </Dialog>
    <Dialog default-open :modal="false" title="Open at first" />
    <Button loading>Saving</Button>
    <Alert type="warning" title="Keep it safe" />
    <Toaster />
    <Tabs aria-label="Sections" :items="sections" />
    <Avatar name="Server Avatar" />
    <Pagination :page-count="12" :page="4" href="?page={page}" />
    <Breadcrumbs :items="[{ label: 'Start', href: '/' }, { label: 'Server page' }]" />
    <Progress label="Server progress" :value="60" />
    <Carousel
      aria-label="Server slides"
      :items="['One', 'Two', 'Three', 'Four', 'Five']"
      :slides-per-page="2"
      loop="rewind"
    >
      <template #item="{ item }">{{ item }}</template>
    </Carousel>
    <Calendar
      :events="[
        { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
        { value: 'trip', label: 'Server trip', start: '2027-01-08', end: '2027-01-11' },
      ]"
      date="2027-01-05"
      time-zone="Asia/Tashkent"
    />
  </main>
</template>
