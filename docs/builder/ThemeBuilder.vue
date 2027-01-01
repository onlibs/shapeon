<script setup lang="ts">
// The theme builder: controls on the left, the kit's components in the theme on the right, and
// below them the CSS to copy. The theme is put on the whole page while the builder is open, so
// popups that leave the preview wear it too, and taken off when the page is left. It lives in
// the address, so a link shares it.
import { Alert } from '@shapeon/vue/alert'
import { Avatar } from '@shapeon/vue/avatar'
import { Button } from '@shapeon/vue/button'
import { Card } from '@shapeon/vue/card'
import { Checkbox } from '@shapeon/vue/checkbox'
import { Combobox } from '@shapeon/vue/combobox'
import { DataTable } from '@shapeon/vue/data-table'
import { DatePicker } from '@shapeon/vue/date-picker'
import { Dialog, DialogClose } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Kanban } from '@shapeon/vue/kanban'
import { Menu } from '@shapeon/vue/menu'
import { Pagination } from '@shapeon/vue/pagination'
import { PasswordInput } from '@shapeon/vue/password-input'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { RatingGroup } from '@shapeon/vue/rating-group'
import { Select } from '@shapeon/vue/select'
import { Skeleton } from '@shapeon/vue/skeleton'
import { Slider } from '@shapeon/vue/slider'
import { Switch } from '@shapeon/vue/switch'
import { Tabs } from '@shapeon/vue/tabs'
import { Tag } from '@shapeon/vue/tag'
import { Textarea } from '@shapeon/vue/textarea'
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import { Tooltip } from '@shapeon/vue/tooltip'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { orders } from '../snippets/data'
import { checks } from './contrast'
import {
  BUTTON_SHAPES,
  CSS_LIMIT,
  DEFAULT,
  decode,
  encode,
  FONTS,
  fromCss,
  kitCss,
  NEUTRALS,
  PRESETS,
  RANGES,
  SHADOWS,
  safeFont,
  same,
  TAG_SHAPES,
  type Theme,
  TONES,
  type Tone,
  themeCss,
} from './model'

const theme = reactive<Theme>(structuredClone(DEFAULT))
const mode = ref<'light' | 'dark'>('light')

// Accents: the kit's own themes, then any colour.
const ACCENTS = [
  { value: null, label: 'Black and white', swatch: '#18181b' },
  { value: '#2563eb', label: 'Blue', swatch: '#2563eb' },
  { value: '#15803d', label: 'Green', swatch: '#15803d' },
  { value: '#7c3aed', label: 'Violet', swatch: '#7c3aed' },
  { value: '#c2410c', label: 'Orange', swatch: '#c2410c' },
  { value: '#be123c', label: 'Rose', swatch: '#be123c' },
] as const
const KIT_TONE: Record<Tone, string> = {
  danger: '#dc2626',
  success: '#16a34a',
  warning: '#d97706',
  info: '#0284c7',
}

// "Your own…" is a choice of its own: the field shows from the moment it is chosen, before any
// name is typed, and stays while the name is not one of the list.
const ownFont = ref(false)
const preset = (font: string) => FONTS.some((item) => item.value === font)
const fontChoice = computed({
  get: () => (ownFont.value || !preset(theme.font) ? 'custom' : theme.font),
  set: (value: string | null) => {
    if (!value) return
    ownFont.value = value === 'custom'
    if (value === 'custom') setCustomFont(customFont.value)
    else theme.font = value
  },
})
const fontItems = [...FONTS, { value: 'custom', label: 'Your own…' }]
const customFont = ref('')
const setCustomFont = (value: string) => {
  customFont.value = value
  // The model's own rule (read() holds it for the address too); an empty field is the kit's font.
  if (value.trim() === '') theme.font = DEFAULT.font
  else if (safeFont(value)) theme.font = value
}

const setTone = (tone: Tone, value: string) => {
  theme.tones[tone] = /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : theme.tones[tone]
}
const setAccent = (value: string) => {
  if (/^#[\da-f]{6}$/i.test(value)) theme.accent = value.toLowerCase()
}

// The result: the CSS, the contrast, and the theme on the page. The page always wears the theme's
// CSS; what is shown, copied and downloaded is that or the same tokens as a kit's tokens.css.
const format = ref<'theme' | 'kit'>('theme')
const pageCss = computed(() => themeCss(theme))
const output = computed(() => (format.value === 'kit' ? kitCss(theme) : pageCss.value))
const fileName = computed(() => (format.value === 'kit' ? 'tokens.css' : 'theme.css'))
const failing = computed(() => checks(theme).filter((check) => check.ratio < check.least))
const total = computed(() => checks(theme).length)

let style: HTMLStyleElement | null = null
let modeBefore: string | undefined
let schemeBefore = ''
let saveTimer: ReturnType<typeof setTimeout> | undefined
// A whole theme at once: a preset, the kit again, or the one in the address.
const useTheme = (next: Theme) => {
  Object.assign(theme, structuredClone(next))
  ownFont.value = !preset(theme.font)
  customFont.value = ownFont.value ? theme.font : ''
}
const presetChoice = computed(() => PRESETS.find((one) => same(one.theme, theme))?.value ?? null)
const choosePreset = (value: string | null) => {
  const chosen = PRESETS.find((one) => one.value === value)
  if (!chosen) return
  useTheme(chosen.theme)
  imported.value = null
}

// Import: the CSS of a theme, the builder's or one's own, read back into the controls. The text
// is only read, never shown as CSS or put in the address: the theme made from it is.
const importOpen = ref(false)
const importText = ref('')
const importError = ref('')
const imported = ref<{ theme: Theme; found: number; left: [string, string][] } | null>(null)
// The note tells of the imported theme, so it shows while the theme is still that one.
const importNote = computed(() =>
  imported.value && same(imported.value.theme, theme) ? imported.value : null,
)
const importField = ref<HTMLElement | null>(null)
const openImport = () => {
  // Emptied first, so the next import is announced even when it says the same.
  importSaid.value = ''
  importError.value = ''
  importOpen.value = true
}
/** An error is said where the text is: focus goes back to it, and the field names the error. */
const refuse = async (message: string) => {
  importError.value = message
  await nextTick()
  importField.value?.querySelector('textarea')?.focus()
}
const importSaid = ref('')
watch(importText, () => {
  importError.value = ''
})
const importCss = () => {
  const text = importText.value
  if (text.trim() === '') return
  if (text.length > CSS_LIMIT) {
    refuse(`Longer than a theme: at most ${CSS_LIMIT.toLocaleString('en')} characters.`)
    return
  }
  const result = fromCss(text)
  if (result.found === 0) {
    refuse('No Shapeon tokens in it: a theme sets variables that start with --shapeon-.')
    return
  }
  useTheme(result.theme)
  imported.value = { theme: structuredClone(result.theme), found: result.found, left: result.left }
  importSaid.value = `Theme imported: ${result.found - result.left.length} of ${result.found} values kept.`
  importText.value = ''
  importOpen.value = false
}
/** A value of the pasted CSS as the note shows it: one line, and not too long. */
const shown = (value: string) => (value.length > 60 ? `${value.slice(0, 59)}…` : value)
onMounted(() => {
  useTheme(decode(new URLSearchParams(location.hash.slice(1)).get('theme') ?? ''))
  style = document.createElement('style')
  style.dataset.themeBuilder = ''
  document.head.append(style)
  modeBefore = document.documentElement.dataset.shapeonMode
  schemeBefore = document.documentElement.style.colorScheme
})
watch(
  [pageCss, mode],
  () => {
    if (!style) return
    // textContent, never HTML: and the CSS is made only of values the model has checked.
    style.textContent = pageCss.value
    // The site's dark mode sets `color-scheme` on <html> with a class, which beats the kit's
    // zero-specificity mode rule: set on the element itself, the preview's mode holds, for the
    // popups in <body> too.
    document.documentElement.dataset.shapeonMode = mode.value
    document.documentElement.style.colorScheme = mode.value
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      const code = encode(theme)
      history.replaceState(history.state, '', code ? `#theme=${code}` : location.pathname)
    }, 300)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  clearTimeout(saveTimer)
  style?.remove()
  document.documentElement.style.colorScheme = schemeBefore
  if (modeBefore === undefined) delete document.documentElement.dataset.shapeonMode
  else document.documentElement.dataset.shapeonMode = modeBefore
})

const copied = ref('')
const say = (what: string) => {
  copied.value = what
  setTimeout(() => {
    if (copied.value === what) copied.value = ''
  }, 2000)
}
const copyCss = async () => {
  try {
    await navigator.clipboard.writeText(output.value)
    say('CSS copied')
  } catch {
    say('Not copied')
  }
}
const copyLink = async () => {
  // Made from the theme itself: the address is written a moment after a change.
  const code = encode(theme)
  try {
    await navigator.clipboard.writeText(
      `${location.origin}${location.pathname}${code ? `#theme=${code}` : ''}`,
    )
    say('Link copied')
  } catch {
    say('Not copied')
  }
}
const download = () => {
  const url = URL.createObjectURL(new Blob([output.value], { type: 'text/css' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName.value
  // In the page while it is clicked, and the address kept a moment: Safari reads it after.
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const reset = () => {
  useTheme(DEFAULT)
  imported.value = null
}

// What the preview shows.
const cities = [
  { value: 'tashkent', label: 'Tashkent' },
  { value: 'samarkand', label: 'Samarkand' },
  { value: 'bukhara', label: 'Bukhara' },
]
const plans = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
]
const columns = [
  { key: 'customer' as const, label: 'Customer', sortable: true },
  { key: 'city' as const, label: 'City' },
  { key: 'total' as const, label: 'Total', sortable: true, align: 'end' as const },
]
const actions = [
  { value: 'edit', label: 'Edit' },
  { value: 'copy', label: 'Duplicate' },
  { value: 'remove', label: 'Delete' },
]
const tabs = [
  { value: 'one', label: 'Overview', content: 'The tabs take the accent and the radius.' },
  { value: 'two', label: 'Activity', content: 'Nothing new today.' },
  { value: 'three', label: 'Settings', content: 'Everything is saved.' },
]
const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]
const work = [
  { value: 'call', label: 'Call the bank', column: 'todo' },
  { value: 'report', label: 'Write the report', column: 'todo' },
  { value: 'meet', label: 'Team meeting', column: 'doing' },
  { value: 'mail', label: 'Answer the mail', column: 'done' },
]
const px = (n: number) => `${n}px`
const capital = (value: string) => value[0]?.toUpperCase() + value.slice(1)
</script>

<template>
  <div class="builder">
    <aside class="controls" aria-label="Your theme" :style="{ colorScheme: mode }">
      <section>
        <h2 id="preset-label">Start from</h2>
        <ToggleGroup
          data-size="sm"
          aria-labelledby="preset-label"
          :items="PRESETS.map(({ value, label }) => ({ value, label }))"
          :model-value="presetChoice"
          @update:model-value="choosePreset"
        />
        <Button data-size="sm" class="start" @click="openImport">Import CSS</Button>
        <Dialog
          v-model:open="importOpen"
          class="theme-import"
          title="Import a theme"
          description="Paste the CSS of a theme: one the builder wrote, the tokens.css of your kit, or your own. The controls take its --shapeon- tokens."
        >
          <div ref="importField">
            <Field label="CSS" :error="importError">
              <Textarea v-model="importText" rows="10" spellcheck="false" placeholder=":root { --shapeon-accent: #2563eb; }" />
            </Field>
          </div>
          <div class="theme-import-actions">
            <DialogClose>Cancel</DialogClose>
            <Button data-variant="primary" :disabled="importText.trim() === ''" @click="importCss">Import</Button>
          </div>
        </Dialog>
      </section>

      <section>
        <h2>Colour</h2>
        <span class="label" id="accent-label">Accent</span>
        <div class="swatches" role="group" aria-labelledby="accent-label">
          <button
            v-for="accent in ACCENTS"
            :key="accent.label"
            type="button"
            class="swatch"
            :style="{ background: accent.swatch }"
            :aria-pressed="theme.accent === accent.value"
            :aria-label="accent.label"
            :title="accent.label"
            @click="theme.accent = accent.value"
          />
          <label class="swatch own" :title="'Your own colour'">
            <input
              type="color"
              :value="theme.accent ?? '#18181b'"
              aria-label="Your own accent colour"
              @input="setAccent(($event.target as HTMLInputElement).value)"
            />
          </label>
        </div>

        <span class="label" id="neutral-label">Greys</span>
        <ToggleGroup
          data-size="sm"
          aria-labelledby="neutral-label"
          :items="NEUTRALS.map((value) => ({ value, label: capital(value) }))"
          :model-value="theme.neutral"
          @update:model-value="(next: string | null) => next && (theme.neutral = next as Theme['neutral'])"
        />

        <span class="label">States</span>
        <div class="tones">
          <div v-for="tone in TONES" :key="tone" class="tone">
            <label>
              <input
                type="color"
                :value="theme.tones[tone] ?? KIT_TONE[tone]"
                @input="setTone(tone, ($event.target as HTMLInputElement).value)"
              />
              <span>{{ tone }}</span>
            </label>
            <button
              v-if="theme.tones[tone]"
              type="button"
              class="undo"
              :aria-label="`The kit's ${tone} colour`"
              @click="theme.tones[tone] = null"
            >
              ↺
            </button>
          </div>
        </div>
      </section>

      <section>
        <h2>Shape</h2>
        <Field :label="`Small corners · ${px(theme.radiusSm)}`">
          <Slider v-model="theme.radiusSm" :min="RANGES.radiusSm[0]" :max="RANGES.radiusSm[1]" />
        </Field>
        <Field :label="`Controls · ${px(theme.radiusMd)}`">
          <Slider v-model="theme.radiusMd" :min="RANGES.radiusMd[0]" :max="RANGES.radiusMd[1]" />
        </Field>
        <Field :label="`Cards and popups · ${px(theme.radiusLg)}`">
          <Slider v-model="theme.radiusLg" :min="RANGES.radiusLg[0]" :max="RANGES.radiusLg[1]" />
        </Field>
      </section>

      <section>
        <h2>Type</h2>
        <Select label="Font" :items="fontItems" v-model="fontChoice" />
        <Field v-if="fontChoice === 'custom'" label="Font stack" description="Letters, digits, spaces, commas, quotes and dashes.">
          <Input :model-value="customFont" placeholder='Inter, system-ui, sans-serif' @update:model-value="setCustomFont" />
        </Field>
        <Field :label="`Text size · ${px(theme.text)}`">
          <Slider v-model="theme.text" :min="RANGES.text[0]" :max="RANGES.text[1]" />
        </Field>
        <Field :label="`Medium weight · ${theme.weightMedium}`">
          <Slider v-model="theme.weightMedium" :min="RANGES.weightMedium[0]" :max="RANGES.weightMedium[1]" :step="100" />
        </Field>
        <Field :label="`Strong weight · ${theme.weightStrong}`">
          <Slider v-model="theme.weightStrong" :min="RANGES.weightStrong[0]" :max="RANGES.weightStrong[1]" :step="100" />
        </Field>
      </section>

      <section>
        <h2>Density</h2>
        <Field :label="`Height of controls · ${px(theme.control)}`">
          <Slider v-model="theme.control" :min="RANGES.control[0]" :max="RANGES.control[1]" />
        </Field>
        <Field :label="`Padding of controls · ${px(theme.padding)}`">
          <Slider v-model="theme.padding" :min="RANGES.padding[0]" :max="RANGES.padding[1]" />
        </Field>
        <Field :label="`Space · ${px(theme.space)}`">
          <Slider v-model="theme.space" :min="RANGES.space[0]" :max="RANGES.space[1]" />
        </Field>
      </section>

      <section>
        <h2>Depth and motion</h2>
        <span class="label" id="shadow-label">Shadows</span>
        <ToggleGroup
          data-size="sm"
          aria-labelledby="shadow-label"
          :items="SHADOWS.map((value) => ({ value, label: capital(value) }))"
          :model-value="theme.shadow"
          @update:model-value="(next: string | null) => next && (theme.shadow = next as Theme['shadow'])"
        />
        <Field :label="`Strength · ${theme.depth}`">
          <Slider v-model="theme.depth" :min="0" :max="2" :step="0.25" :disabled="theme.shadow === 'none'" />
        </Field>
        <Field :label="`Speed of motion · ${theme.duration}ms`">
          <Slider v-model="theme.duration" :min="RANGES.duration[0]" :max="RANGES.duration[1]" :step="10" />
        </Field>
      </section>

      <section>
        <h2>Components</h2>
        <span class="label" id="button-label">Buttons</span>
        <ToggleGroup
          data-size="sm"
          aria-labelledby="button-label"
          :items="BUTTON_SHAPES.map((value) => ({ value, label: value === 'control' ? 'As controls' : 'Pill' }))"
          :model-value="theme.buttonShape"
          @update:model-value="(next: string | null) => next && (theme.buttonShape = next as Theme['buttonShape'])"
        />
        <span class="label" id="tag-label">Tags</span>
        <ToggleGroup
          data-size="sm"
          aria-labelledby="tag-label"
          :items="TAG_SHAPES.map((value) => ({ value, label: value === 'small' ? 'Small corners' : 'Pill' }))"
          :model-value="theme.tagShape"
          @update:model-value="(next: string | null) => next && (theme.tagShape = next as Theme['tagShape'])"
        />
        <Field :label="`Hover · ${theme.hover}%`">
          <Slider v-model="theme.hover" :min="RANGES.hover[0]" :max="RANGES.hover[1]" />
        </Field>
        <Field :label="`Slider thumb · ${px(theme.sliderThumb)}`">
          <Slider v-model="theme.sliderThumb" :min="RANGES.sliderThumb[0]" :max="RANGES.sliderThumb[1]" :step="2" />
        </Field>
        <Field :label="`Rating stars · ${px(theme.ratingSize)}`">
          <Slider v-model="theme.ratingSize" :min="RANGES.ratingSize[0]" :max="RANGES.ratingSize[1]" :step="2" />
        </Field>
        <Field :label="`Kanban column · ${px(theme.kanbanColumn)}`">
          <Slider v-model="theme.kanbanColumn" :min="RANGES.kanbanColumn[0]" :max="RANGES.kanbanColumn[1]" :step="8" />
        </Field>
        <Field :label="`Kanban column height · ${px(theme.kanbanHeight)}`">
          <Slider v-model="theme.kanbanHeight" :min="RANGES.kanbanHeight[0]" :max="RANGES.kanbanHeight[1]" :step="16" />
        </Field>
        <Field :label="`Skeleton light · ${theme.skeletonStrength}%`">
          <Slider v-model="theme.skeletonStrength" :min="RANGES.skeletonStrength[0]" :max="RANGES.skeletonStrength[1]" />
        </Field>
        <Field :label="`Skeleton round · ${theme.skeletonDuration}ms`">
          <Slider v-model="theme.skeletonDuration" :min="RANGES.skeletonDuration[0]" :max="RANGES.skeletonDuration[1]" :step="100" />
        </Field>
      </section>
    </aside>

    <div class="result">
      <div class="bar">
        <ToggleGroup
          aria-label="Mode of the preview"
          :items="[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]"
          :model-value="mode"
          @update:model-value="(next: string | null) => next && (mode = next as 'light' | 'dark')"
        />
        <span class="contrast" :data-bad="failing.length > 0 || undefined">
          {{
            failing.length === 0
              ? `Every pair reads (WCAG AA): ${total} checked`
              : `${failing.length} of ${total} pairs read too faintly`
          }}
        </span>
        <Button data-size="sm" data-variant="ghost" @click="reset">Start again</Button>
        <span class="hidden" aria-live="polite">{{ importSaid }}</span>
      </div>
      <ul v-if="failing.length" class="faint">
        <li v-for="check in failing" :key="check.mode + check.label">
          {{ check.mode }}: {{ check.label }} — {{ check.ratio.toFixed(2) }}:1, needs {{ check.least }}:1
        </li>
      </ul>
      <div v-if="importNote" class="imported">
        <p>
          Imported {{ importNote.found }} {{ importNote.found === 1 ? 'value' : 'values' }}.
          <template v-if="importNote.left.length">
            {{ importNote.left.length }} not kept: no control makes them, the builder holds them in
            its range or drops their <code>!important</code>, or the token was set before.
          </template>
          <template v-else>Every one is kept.</template>
        </p>
        <ul v-if="importNote.left.length">
          <li v-for="([name, value], i) in importNote.left" :key="i">
            <code>--shapeon-{{ name }}: {{ shown(value) }}</code>
          </li>
        </ul>
        <Button data-size="sm" data-variant="ghost" @click="imported = null">Hide</Button>
      </div>

      <div class="preview" :style="{ colorScheme: mode }">
        <Card as="section" title="Sign up" description="Fields, choices and buttons.">
          <Field label="Email"><Input placeholder="you@example.com" /></Field>
          <Field label="Password"><PasswordInput default-value="a-secret" /></Field>
          <Select label="City" :items="cities" default-value="samarkand" />
          <div class="row">
            <Checkbox :default-checked="true">I agree</Checkbox>
            <Switch :default-checked="true">News</Switch>
          </div>
          <template #footer>
            <Button>Later</Button>
            <Button data-variant="primary">Create</Button>
          </template>
        </Card>

        <Card as="section" title="Pickers">
          <DatePicker label="Day" default-value="2026-12-31" />
          <Combobox label="Find a city" :items="cities" placeholder="Type “bu”" />
          <RadioGroup :items="plans" default-value="year" orientation="horizontal" aria-label="Billing" />
          <Field label="Seats"><Slider :default-value="6" :max="20" show-value /></Field>
          <Field label="Your rating"><RatingGroup :default-value="4" name="rating" /></Field>
        </Card>

        <Card as="section" title="States">
          <Alert type="info" title="Heads up" description="The kit keeps every alert readable." />
          <Alert type="success" title="Saved" description="Your theme is in the address." />
          <Alert type="warning" title="Careful" description="Check the contrast above." />
          <Alert type="error" title="Failed" description="The payment was declined." />
          <div class="row">
            <Tag>Plain</Tag>
            <Tag type="accent">New</Tag>
            <Tag type="success">Paid</Tag>
            <Tag type="warning">Waiting</Tag>
            <Tag type="error">Late</Tag>
          </div>
        </Card>

        <Card as="section" title="Actions">
          <div class="row">
            <Button data-variant="primary">Primary</Button>
            <Button>Default</Button>
            <Button data-variant="ghost">Ghost</Button>
            <Button data-variant="danger">Delete</Button>
          </div>
          <div class="row">
            <Dialog trigger="Open a dialog" title="A dialog" description="It wears the theme too.">
              <Field label="Name"><Input default-value="Dilnoza" /></Field>
            </Dialog>
            <Menu :as="Button" :items="actions">A menu</Menu>
            <Tooltip :as="Button" content="A tooltip in the theme">A tooltip</Tooltip>
          </div>
          <Progress label="Storage" :value="64" />
          <div class="row">
            <Avatar name="Dilnoza Karimova" />
            <Avatar name="Jasur Tursunov" />
            <Avatar name="Malika Usmonova" />
          </div>
        </Card>

        <Card as="section" title="Navigation" class="wide">
          <Tabs :items="tabs" aria-label="A part of the page" />
          <Pagination :page-count="9" :default-page="3" />
        </Card>

        <Card as="section" title="Board" class="wide">
          <Kanban label="Sprint" :columns="stages" :cards="work" />
        </Card>

        <Card as="section" title="Loading" class="wide">
          <div class="row loading" aria-busy="true">
            <Skeleton style="inline-size: 2.5rem; block-size: 2.5rem; border-radius: 50%" />
            <div class="lines">
              <Skeleton animation="wave" style="inline-size: 40%" />
              <Skeleton animation="wave" style="inline-size: 80%" />
            </div>
          </div>
        </Card>

        <Card as="section" title="Data" class="wide">
          <DataTable :rows="orders" :columns="columns" label="Orders" data-size="sm" selectable :default-query="{ pageSize: 4 }" />
        </Card>
      </div>

      <div class="out">
        <div class="bar">
          <strong>Your theme</strong>
          <ToggleGroup
            data-size="sm"
            aria-label="Write it as"
            :items="[
              { value: 'theme', label: 'theme.css' },
              { value: 'kit', label: 'tokens.css of a kit' },
            ]"
            :model-value="format"
            @update:model-value="(next: string | null) => next && (format = next as 'theme' | 'kit')"
          />
          <span class="said" aria-live="polite">{{ copied }}</span>
          <Button data-size="sm" :disabled="!output" @click="copyCss">Copy CSS</Button>
          <Button data-size="sm" :disabled="!output" @click="download">Download {{ fileName }}</Button>
          <Button data-size="sm" @click="copyLink">Copy link</Button>
        </div>
        <p v-if="format === 'theme'" class="note">
          Put it after <code>@shapeon/kit/kit.css</code>. Your own CSS outside a layer still wins over it.
        </p>
        <p v-else class="note">
          The <code>tokens.css</code> of your own kit: in the layer <code>shapeon</code>, every selector
          in <code>:where()</code>. Import it after the Shapeon kit, as
          <a href="/guide/own-kit">Build your own kit</a> shows.
        </p>
        <pre v-if="output"><code>{{ output }}</code></pre>
        <p v-else class="empty">Nothing differs from the kit yet. Change something on the left.</p>
      </div>
    </div>
  </div>
</template>

<style>
/* The page's own words, above and below the builder: a page layout has no doc styles of its own.
   They are the children of the page's root, the one that holds the builder, so this does not hang
   on how deep VitePress puts that root. They start where the builder's own content starts. */
.theme-page div:has(> .builder) > :is(h1, h2, p, ul) {
  margin-inline: max(24px, calc((100% - 1400px) / 2 + 24px)) 24px;
}
.theme-page div:has(> .builder) > h1 {
  margin-block: 32px 8px;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.theme-page div:has(> .builder) > h2 {
  margin-block: 16px 8px;
  font-size: 20px;
  font-weight: 600;
}
.theme-page div:has(> .builder) > :is(p, ul) {
  max-inline-size: 48rem;
  margin-block: 0 12px;
  color: var(--vp-c-text-2);
  line-height: 1.6;
}
.theme-page div:has(> .builder) > :last-child {
  margin-block-end: 64px;
}
.theme-page div:has(> .builder) > ul {
  padding-inline-start: 20px;
  list-style: disc;
}
.theme-page div:has(> .builder) > ul > li + li {
  margin-block-start: 4px;
}
.theme-page div:has(> .builder) > :is(p, ul) a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
/* The import dialog is put in <body>, out of reach of the scoped styles. */
.theme-import {
  inline-size: min(40rem, calc(100vw - 32px));
}
.theme-import textarea {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 12.5px;
}
.theme-import-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.theme-page div:has(> .builder) > p code {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--vp-code-bg);
  font-size: 0.9em;
}
</style>

<style scoped>
.builder {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
  max-inline-size: 1400px;
  margin: 0 auto;
  padding: 24px 24px 48px;
}
.controls {
  position: sticky;
  top: calc(var(--vp-nav-height) + 16px);
  display: grid;
  gap: 28px;
  max-block-size: calc(100vh - var(--vp-nav-height) - 32px);
  padding: 20px;
  overflow: hidden auto;
  /* The controls wear the theme too, on its own ground: their words read in either mode. */
  border-radius: 20px;
  background: var(--shapeon-color-bg);
  color: var(--shapeon-color-fg);
  font-family: var(--shapeon-font);
  box-shadow: inset 0 0 0 1px var(--shapeon-color-border);
}
.controls section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  min-inline-size: 0;
}
/* A row of choices wraps rather than push the panel wider. */
.controls :deep([data-shapeon~='toggle-group-root']) {
  flex-wrap: wrap;
}
.controls h2 {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--shapeon-color-fg-muted);
}
.label {
  font-size: 13px;
  font-weight: 600;
}
.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.swatch {
  position: relative;
  inline-size: 28px;
  block-size: 28px;
  border: 0;
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--vp-c-divider);
  cursor: pointer;
}
.swatch[aria-pressed='true'] {
  box-shadow:
    0 0 0 2px var(--vp-c-bg),
    0 0 0 4px var(--vp-c-text-1);
}
.swatch.own {
  background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
  overflow: hidden;
}
.swatch input,
.tone input {
  inline-size: 100%;
  block-size: 100%;
  border: 0;
  padding: 0;
  opacity: 0;
  cursor: pointer;
}
.swatch.own input {
  position: absolute;
  inset: 0;
}
.tones {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.tone,
.tone label {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  text-transform: capitalize;
}
/* The colour inputs are see-through over their swatch: the ring shows where the focus is. */
.swatch:focus-within,
.tone input:focus-visible {
  outline: 2px solid var(--shapeon-color-focus);
  outline-offset: 2px;
}
.tone input {
  inline-size: 24px;
  block-size: 24px;
  flex: none;
  border-radius: 6px;
  opacity: 1;
  background: none;
}
.undo {
  margin-inline-start: auto;
  border: 0;
  background: none;
  color: var(--shapeon-color-fg-muted);
  cursor: pointer;
}
.result {
  display: grid;
  gap: 16px;
  min-inline-size: 0;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.contrast {
  flex: 1;
  color: var(--vp-c-text-2);
  font-size: 13px;
}
.contrast[data-bad] {
  color: var(--vp-c-danger-1);
  font-weight: 600;
}
.faint {
  margin: 0;
  padding: 12px 16px 12px 32px;
  border-radius: 12px;
  background: var(--vp-c-danger-soft);
  font-size: 13px;
}
/* The preview: the theme's own ground and text, in the theme's mode. */
.preview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding: 20px;
  border-radius: 20px;
  background: var(--shapeon-color-bg);
  color: var(--shapeon-color-fg);
  font-family: var(--shapeon-font);
  box-shadow: inset 0 0 0 1px var(--vp-c-divider);
}
.preview .wide {
  grid-column: 1 / -1;
}
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.loading .lines {
  display: grid;
  flex: 1;
  gap: 8px;
}
.out {
  display: grid;
  gap: 10px;
}
.note {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 13px;
}
.note a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
.note code,
.imported code {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--vp-code-bg);
  font-size: 0.9em;
}
.imported {
  display: grid;
  justify-items: start;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--vp-c-default-soft);
  font-size: 13px;
}
.imported p,
.imported ul {
  margin: 0;
}
.imported ul {
  padding-inline-start: 16px;
  list-style: disc;
}
.start {
  justify-self: start;
}
.hidden {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.out .bar strong {
  flex: 1;
}
.out pre {
  margin: 0;
  padding: 16px 18px;
  border-radius: 14px;
  background: #0f0f12;
  color: #e4e4e7;
  font-size: 12.5px;
  line-height: 1.7;
  overflow-x: auto;
}
.empty {
  margin: 0;
  color: var(--vp-c-text-2);
}
.said {
  color: var(--vp-c-text-2);
  font-size: 13px;
}
@media (max-width: 1200px) {
  .preview {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 960px) {
  .builder {
    grid-template-columns: minmax(0, 1fr);
  }
  .controls {
    position: static;
    max-block-size: none;
  }
  .preview {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
