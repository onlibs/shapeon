<script setup lang="ts">
import { Alert } from '@shapeon/vue/alert'
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { Dialog, DialogClose } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Menu } from '@shapeon/vue/menu'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { SelectContent, SelectLabel, SelectRoot, SelectTrigger } from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Textarea } from '@shapeon/vue/textarea'
import { Toaster } from '@shapeon/vue/toast'
import { Tooltip } from '@shapeon/vue/tooltip'

useHead({ title: 'Shapeon with Nuxt', htmlAttrs: { lang: 'en' } })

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
  </main>
</template>
