<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Checkbox, useCheckbox } from '@shapeon/vue/checkbox'
import { CheckboxGroup, CheckboxGroupRoot } from '@shapeon/vue/checkbox-group'
import { Field } from '@shapeon/vue/field'
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemLabel,
  RadioGroupLabel,
  RadioGroupRoot,
} from '@shapeon/vue/radio-group'
import { Switch } from '@shapeon/vue/switch'
import { Textarea } from '@shapeon/vue/textarea'
import { ref } from 'vue'
import { chores, days, langs, plans, tasks } from '../data'

const sent = ref('')
const off = ref(false)
const done = ref<string[]>(['Write'])
const lang = ref<string | null>()
const price = ref<number>()
const blurs = ref(0)
const picked = ref<number[]>()
const chosen = ref<string[]>([])
const hook = useCheckbox({ defaultChecked: true })

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function toggle(task: string, checked: boolean) {
  done.value = checked ? [...done.value, task] : done.value.filter((name) => name !== task)
}
</script>

<template>
  <section aria-label="Choices">
    <h2>Checkbox, Switch, Radio, Textarea, CheckboxGroup</h2>
    <form @submit.prevent="submit">
      <fieldset :disabled="off">
        <Field description="Read them first.">
          <Checkbox name="terms" required>
            I agree
            <template #indicator>✓</template>
          </Checkbox>
        </Field>
        <Checkbox name="news" :value="7" default-checked>News</Checkbox>
        <Checkbox name="locked" default-checked readonly>Locked</Checkbox>
        <Switch name="alerts" default-checked @blur="blurs++">Alerts</Switch>
        <Field label="Plan" description="You can change it later.">
          <RadioGroup
            name="plan"
            :items="plans"
            :default-value="2"
            @update:model-value="(_, { item }) => (price = item?.price)"
          >
            <template #item="{ item }">{{ item.label }}, ${{ item.price }}</template>
          </RadioGroup>
        </Field>
        <RadioGroup name="tier" label="Fixed tier" :items="plans" :default-value="1" readonly />
        <Field label="Note">
          <Textarea name="note" rows="2" auto-resize default-value="One" />
        </Field>
        <Field label="Days" description="Pick any.">
          <CheckboxGroup
            name="days"
            :items="days"
            :default-value="[2]"
            orientation="horizontal"
            @update:model-value="(value) => (picked = value)"
          />
        </Field>
      </fieldset>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
        <Button @click="off = !off">Toggle fieldset</Button>
      </div>
      <RadioGroupRoot v-model="lang" :items="langs" orientation="horizontal" @blur="blurs++">
        <RadioGroupLabel>Site language</RadioGroupLabel>
        <RadioGroupItem v-for="item in langs" :key="item.value" :item="item">
          <RadioGroupItemLabel />
          <RadioGroupItemControl />
        </RadioGroupItem>
      </RadioGroupRoot>
    </form>
    <div class="row">
      <Checkbox
        aria-label="All tasks"
        :model-value="done.length === tasks.length"
        :indeterminate="done.length > 0 && done.length < tasks.length"
        @update:model-value="(checked) => (done = checked ? tasks : [])"
      />
      <Checkbox
        v-for="task in tasks"
        :key="task"
        :model-value="done.includes(task)"
        @update:model-value="(checked) => toggle(task, checked)"
      >
        {{ task }}
      </Checkbox>
      <Checkbox :model-value="false" @update:model-value="blurs += 100">Refused</Checkbox>
      <Switch disabled>Disabled switch</Switch>
      <label v-bind="hook.getRootProps()">
        <input v-bind="hook.getInputProps()" />
        <span v-bind="hook.getLabelProps()">By hand: {{ hook.checked ? 'on' : 'off' }}</span>
      </label>
      <Button @click="lang = null">Clear language</Button>
    </div>
    <CheckboxGroupRoot v-model="chosen" aria-label="Chores" class="row">
      <Checkbox
        aria-label="All chores"
        :model-value="chosen.length === chores.length"
        :indeterminate="chosen.length > 0 && chosen.length < chores.length"
        @update:model-value="(checked) => (chosen = checked ? chores : [])"
      />
      <Checkbox v-for="chore in chores" :key="chore" :value="chore">{{ chore }}</Checkbox>
    </CheckboxGroupRoot>
    <output data-testid="choices">{{ sent }}</output>
    <output data-testid="groups">{{ JSON.stringify({ picked: picked ?? null, chosen }) }}</output>
    <output data-testid="chosen">{{
      JSON.stringify({ lang: lang ?? null, price: price ?? null, blurs })
    }}</output>
  </section>
</template>
