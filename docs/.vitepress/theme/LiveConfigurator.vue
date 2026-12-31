<script setup lang="ts">
// A live look of a component with controls for its props, its look attributes and the kit's CSS
// variables, and the code that gives that look: in the framework the reader chose, and the CSS.
// With no component, it tunes the kit's theme: the code is the attributes of <html> and CSS. The
// controls are Shapeon's own components.
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { Select } from '@shapeon/vue/select'
import { Slider } from '@shapeon/vue/slider'
import { Switch } from '@shapeon/vue/switch'
import { computed, reactive, ref, useTemplateRef } from 'vue'
import {
  type ConfiguratorSchema,
  type Control,
  cssCode,
  defaults,
  frameworkCode,
  htmlCode,
  optionLabel,
  optionValue,
  previewAttrs,
  previewProps,
  previewStyle,
  stageAttrs,
  type Value,
} from './configurator'
import { FRAMEWORKS, framework, setFramework } from './framework'
import { useOwnHeadings } from './ownHeadings'

const { schema } = defineProps<{ schema: ConfiguratorSchema }>()
const values = reactive(defaults(schema))
useOwnHeadings(useTemplateRef<HTMLElement>('root'))

/** A number of a range on its step: no `0.07000000000000001` in the code. */
const onStep = (control: Control, value: number) => {
  if (control.kind !== 'range') return value
  const places = (String(control.step).split('.')[1] ?? '').length
  return Number(value.toFixed(places))
}
const set = (control: Control, value: unknown) => {
  values[control.name] = (typeof value === 'number' ? onStep(control, value) : value) as Value
}
const reset = () => Object.assign(values, defaults(schema))

const props = computed(() => previewProps(schema, values))
const style = computed(() => previewStyle(schema, values))
const attrs = computed(() => previewAttrs(schema, values))
const page = computed(() => stageAttrs(schema, values))
const code = computed(() =>
  schema.component ? frameworkCode(framework.value, schema, values) : htmlCode(schema, values),
)
const css = computed(() => cssCode(schema, values))

/** What the last press of a copy button did, for a moment: `code`, `css`, or that it failed. */
const copied = ref('')
async function copy(what: 'code' | 'css') {
  let done = what
  try {
    await navigator.clipboard.writeText(what === 'code' ? code.value : css.value)
  } catch {
    // No clipboard here (an unfocused page, an old browser): the reader selects the text.
    done = `${what}-failed` as typeof what
  }
  copied.value = done
  setTimeout(() => {
    if (copied.value === done) copied.value = ''
  }, 1500)
}
const label = (what: 'code' | 'css') =>
  copied.value === what ? 'Copied' : copied.value === `${what}-failed` ? 'Not copied' : 'Copy'
const itemsOf = (control: Control) =>
  control.kind === 'select'
    ? control.options.map((option) => ({ value: optionValue(option), label: optionLabel(option) }))
    : []
</script>

<template>
  <div ref="root" class="configurator vp-raw" role="group" aria-label="Configurator">
    <div class="stage">
      <!-- The page's theme: the attributes and tokens on an element around the preview. -->
      <div v-if="!schema.component" class="page" v-bind="page" :style="style">
        <slot :props="props" :style="{}" :attrs="{}" />
      </div>
      <slot v-else :props="props" :style="style" :attrs="attrs" :values="values" />
    </div>
    <div class="controls">
      <template v-for="control in schema.controls" :key="control.name">
        <Select
          v-if="control.kind === 'select'"
          :label="control.label"
          :items="itemsOf(control)"
          :model-value="values[control.name] as string"
          @update:model-value="set(control, $event)"
        />
        <Field v-else-if="control.kind === 'range'" :label="control.label">
          <Slider
            :model-value="values[control.name] as number"
            :min="control.min"
            :max="control.max"
            :step="control.step"
            show-value
            @update:model-value="set(control, $event)"
          />
        </Field>
        <Switch
          v-else
          :model-value="values[control.name] as boolean"
          @update:model-value="set(control, $event)"
        >
          {{ control.label }}
        </Switch>
      </template>
      <Button data-size="sm" class="reset" @click="reset">Reset</Button>
    </div>
    <div class="code">
      <p v-if="!code && !css" class="empty">The kit's own look: change a control, and its code shows here.</p>
      <div v-if="schema.component || code" class="bar">
        <span v-if="!schema.component" class="name">HTML</span>
        <div v-else class="tabs" role="group" aria-label="Framework">
          <button
            v-for="item in FRAMEWORKS"
            :key="item.key"
            type="button"
            :aria-pressed="framework === item.key"
            @click="setFramework(item.key)"
          >
            {{ item.label }}
          </button>
        </div>
        <Button data-size="sm" data-variant="ghost" @click="copy('code')">
          {{ label('code') }}<span class="sr-only"> the code</span>
        </Button>
      </div>
      <pre v-if="code"><code>{{ code }}</code></pre>
      <template v-if="css">
        <div class="bar">
          <span class="name">CSS</span>
          <Button data-size="sm" data-variant="ghost" @click="copy('css')">
            {{ label('css') }}<span class="sr-only"> the CSS</span>
          </Button>
        </div>
        <pre><code>{{ css }}</code></pre>
      </template>
      <p class="sr-only" aria-live="polite">
        {{ copied.endsWith('-failed') ? 'Not copied' : copied ? 'Copied' : '' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.configurator {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(220px, 280px);
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  overflow: hidden;
}
.stage {
  display: grid;
  place-items: center;
  padding: 24px;
  min-width: 0;
}
.stage > :deep(*) {
  inline-size: 100%;
  max-inline-size: 420px;
}
/* What is as wide as its words keeps its width: a Button, the trigger of a popover, a Tag. */
.stage > :deep(:is(button, [data-shapeon~="button"], [data-shapeon~="tag"])) {
  inline-size: auto;
}
/* No box of its own: the preview inside lays out in the stage, and inherits from it. */
.page {
  display: contents;
}
.page > :deep(*) {
  inline-size: 100%;
  max-inline-size: 420px;
}
.controls {
  display: grid;
  gap: 16px;
  align-content: start;
  padding: 20px;
  border-inline-start: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}
.reset {
  justify-self: start;
}
.code {
  grid-column: 1 / -1;
  border-top: 1px solid var(--vp-c-divider);
  background: var(--vp-code-block-bg);
}
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.tabs {
  display: flex;
  gap: 4px;
}
.tabs button,
.name {
  padding: 4px 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  font: inherit;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.tabs button {
  cursor: pointer;
}
.tabs button:hover {
  color: var(--vp-c-text-1);
}
.tabs button[aria-pressed="true"] {
  color: var(--vp-c-text-1);
  background: var(--vp-c-default-soft);
}
pre {
  margin: 0;
  padding: 14px 20px;
  overflow-x: auto;
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.6;
}
.empty {
  margin: 0;
  padding: 14px 20px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 720px) {
  .configurator {
    grid-template-columns: 1fr;
  }
  .controls {
    border-inline-start: 0;
    border-top: 1px solid var(--vp-c-divider);
  }
}
</style>
