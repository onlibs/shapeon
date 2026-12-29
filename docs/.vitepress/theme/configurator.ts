// What a configurator of a docs page shows: controls for a component's props, its look
// attributes and the kit's CSS variables, and the code that gives the look chosen, for each
// framework and for CSS. Only what differs from the defaults is written, so the code is what an
// app has to add. A schema with no component tunes the whole page: the kit's theme.
import frameworks from '../../frameworks.json'

/**
 * A prop of the component. `as`: a choice that stands for another value. `always`: written at its
 * default too, for a prop the component cannot do without, such as a mask.
 */
export interface PropTarget {
  prop: string
  as?: Readonly<Record<string, Literal>>
  always?: true
}

/**
 * Where a control's value goes: a prop of the component, an attribute the kit reads (on the
 * component, or on `<html>` for the page; a switch writes it bare), a CSS variable of the kit, or
 * a value only the schema's own code template uses, such as the type of a toast.
 */
export type Target =
  | PropTarget
  | { attr: string }
  | { cssVar: string; unit?: string }
  | { code: string }

interface Base<Value> {
  /** A key of the values, unique in the schema. */
  name: string
  /** The words beside the control. */
  label: string
  default: Value
  target: Target
}

/** A choice: the value itself, or a value with the words that the control shows for it. */
export type Option = string | { value: string; label: string }

export type Control =
  | (Base<string> & { kind: 'select'; options: readonly Option[] })
  | (Base<number> & { kind: 'range'; min: number; max: number; step: number })
  | (Base<boolean> & { kind: 'switch' })

export type Value = string | number | boolean
export type Values = Record<string, Value>

/** A prop's value as the code writes it: a value, or a list or options such as a format. */
export type Literal = Value | readonly Literal[] | { readonly [key: string]: Literal }

/** A component's look: its props and attributes, and its variables under a class of the app. */
export interface ComponentSchema {
  /** The component, as it is imported: `Skeleton`. */
  component: string
  /** Its entry point: `skeleton` for `@shapeon/react/skeleton`. */
  from: string
  controls: readonly Control[]
  /** The class that carries the CSS variables, without its dot. */
  className: string
  /** Attributes written as they are on the component in the code, such as a size. */
  fixed?: Readonly<Record<string, string>>
  /** What the component holds in the code, such as a button's words. */
  children?: string
  /**
   * The whole code of a framework, where the component needs more than its tag (items and how
   * to draw them, a toaster): given the attributes as they are written, for `openTag`.
   */
  template?: Readonly<
    Record<string, (parts: { attrs: readonly string[]; values: Values }) => string>
  >
}

/** The whole page's theme: attributes on `<html>`, tokens under `:root`. */
export interface PageSchema {
  component?: undefined
  from?: undefined
  controls: readonly Control[]
  className?: undefined
  fixed?: undefined
  children?: undefined
  template?: undefined
}

export type ConfiguratorSchema = ComponentSchema | PageSchema

/**
 * The value of an option, and the words of the control for it: a value alone reads as words,
 * `bottom-end` as `Bottom end`, so every choice of a list starts the same way.
 */
export const optionValue = (option: Option): string =>
  typeof option === 'string' ? option : option.value
export const optionLabel = (option: Option): string =>
  typeof option === 'string'
    ? option.charAt(0).toUpperCase() + option.slice(1).replace(/-/g, ' ')
    : option.label

/** The values a configurator starts with. */
export function defaults(schema: ConfiguratorSchema): Values {
  return Object.fromEntries(schema.controls.map((control) => [control.name, control.default]))
}

/** The controls whose value is not the default. */
export function changed(schema: ConfiguratorSchema, values: Values): Control[] {
  return schema.controls.filter(
    (control) => (values[control.name] ?? control.default) !== control.default,
  )
}

const isProp = (target: Target): target is PropTarget => 'prop' in target

/** A prop's value: a choice may stand for another value, such as `none` for `false`. */
const propValue = (control: Control, value: Value): Literal => {
  const { target } = control
  return isProp(target) && target.as && typeof value === 'string' && value in target.as
    ? (target.as[value] as Literal)
    : value
}
const isAttr = (target: Target): target is { attr: string } => 'attr' in target
const isVar = (target: Target): target is { cssVar: string; unit?: string } => 'cssVar' in target

/** A prop's name in Vue: the adapters write `readOnly` as HTML does, `readonly`. */
export const vueName = (prop: string): string => (prop === 'readOnly' ? 'readonly' : prop)

/**
 * The props of the preview, a Vue component: those that differ, as the code writes them, under
 * their Vue names; the rest stay unset.
 */
export function previewProps(schema: ConfiguratorSchema, values: Values): Record<string, Literal> {
  const props: Record<string, Literal> = {}
  for (const [prop, value] of written(schema, values)) props[vueName(prop)] = value
  return props
}

/** The props the code writes, in the order of the controls: those that differ, and `always`. */
function written(schema: ConfiguratorSchema, values: Values): (readonly [string, Literal])[] {
  const differ = new Set(changed(schema, values))
  return schema.controls.flatMap((control) => {
    const { target } = control
    return isProp(target) && (target.always || differ.has(control))
      ? [[target.prop, propValue(control, values[control.name] ?? control.default)] as const]
      : []
  })
}

/** An attribute's value: a switch that is on writes it bare. */
const attrValue = (value: Value) => (value === true ? '' : String(value))

/** The attributes that differ from the defaults: the kit's default needs none. */
export function previewAttrs(schema: ConfiguratorSchema, values: Values): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const control of changed(schema, values))
    if (isAttr(control.target))
      attrs[control.target.attr] = attrValue(values[control.name] as Value)
  return attrs
}

const cssValue = (value: Value, unit = '') => `${value}${unit}`

/**
 * The attributes of the element around a page's preview: every attribute control with its value,
 * the default too, so the preview shows the kit's own look (not the docs' theme), and so the kit
 * declares its derived tokens there again (`--shapeon-radius-control` from `--shapeon-radius-md`):
 * a token set on the element then works as it does on `:root`. A value the kit has no rule for,
 * such as the mode `page`, only does that.
 */
export function stageAttrs(schema: ConfiguratorSchema, values: Values): Record<string, string> {
  if (schema.component) return {}
  const attrs: Record<string, string> = {}
  for (const control of schema.controls)
    if (isAttr(control.target))
      attrs[control.target.attr] = attrValue(values[control.name] ?? control.default)
  return attrs
}

/** The CSS variables that differ from the defaults, as a style for the preview. */
export function previewStyle(schema: ConfiguratorSchema, values: Values): Record<string, string> {
  const style: Record<string, string> = {}
  for (const control of changed(schema, values)) {
    const { target } = control
    if (isVar(target)) style[target.cssVar] = cssValue(values[control.name] as Value, target.unit)
  }
  return style
}

/** `slidesPerPage` → `slides-per-page`: how Vue templates write props. */
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/** A value as JavaScript: `[0, 25]`, `{ style: 'currency' }`, its texts in single quotes. */
export function literal(value: Literal): string {
  if (Array.isArray(value)) return `[${value.map(literal).join(', ')}]`
  if (typeof value === 'object') {
    const entries = Object.entries(value).map(([key, item]) => `${key}: ${literal(item)}`)
    return `{ ${entries.join(', ')} }`
  }
  return typeof value === 'string'
    ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
    : String(value)
}

/** A prop in JSX: a string as text, the rest in braces; `true` alone. */
function jsxProp(name: string, value: Literal): string {
  if (value === true) return name
  return typeof value === 'string'
    ? `${name}=${JSON.stringify(value)}`
    : `${name}={${literal(value)}}`
}

/** A prop in a Vue template: a string as text, the rest bound; `true` alone. */
function vueProp(name: string, value: Literal): string {
  const key = kebab(vueName(name))
  if (value === true) return key
  return typeof value === 'string'
    ? `${key}=${JSON.stringify(value)}`
    : `:${key}="${literal(value)}"`
}

/** The widest line of the code, as Prettier writes it. */
export const WIDTH = 80

/**
 * A tag that opens, `<Carousel a b>`: on one line when it fits in `WIDTH`, else each attribute on
 * a line of its own and the end on the last, as Prettier writes it. `indent` is where the tag
 * starts; `end` closes it: `>`, or ` />` for a tag alone.
 */
export function openTag(
  name: string,
  attrs: readonly string[],
  indent: string,
  end: string,
): string {
  const line = `${indent}<${[name, ...attrs].join(' ')}${end}`
  if (line.length <= WIDTH || attrs.length === 0) return line
  return [
    `${indent}<${name}`,
    ...attrs.map((attr) => `${indent}  ${attr}`),
    `${indent}${end.trim()}`,
  ].join('\n')
}

/** A whole tag with its words inside: on one line when it fits, the words on their own if not. */
function element(name: string, attrs: readonly string[], children: string, indent: string) {
  if (!children) return openTag(name, attrs, indent, ' />')
  const line = `${indent}<${[name, ...attrs].join(' ')}>${children}</${name}>`
  if (line.length <= WIDTH) return line
  return [openTag(name, attrs, indent, '>'), `${indent}  ${children}`, `${indent}</${name}>`].join(
    '\n',
  )
}

const packageOf = (framework: string) =>
  frameworks.find((item) => item.key === framework)?.package ?? `@shapeon/${framework}`

/** The code of one framework: the import and the component with what differs. */
export function frameworkCode(
  framework: string,
  schema: ConfiguratorSchema,
  values: Values,
): string {
  const { component } = schema
  if (!component) return ''
  const vue = framework === 'vue'
  const props = written(schema, values)
  const hasCss = Object.keys(previewStyle(schema, values)).length > 0
  const attrs = [
    ...(hasCss ? [`${vue ? 'class' : 'className'}="${schema.className}"`] : []),
    ...Object.entries(schema.fixed ?? {}).map(
      ([name, value]) => `${name}=${JSON.stringify(value)}`,
    ),
    ...Object.entries(previewAttrs(schema, values)).map(([name, value]) =>
      value === '' ? name : `${name}=${JSON.stringify(value)}`,
    ),
    ...props.map(([name, value]) => (vue ? vueProp(name, value) : jsxProp(name, value))),
  ]
  const own = schema.template?.[framework]
  if (own) return own({ attrs, values })
  const children = schema.children ?? ''
  const from = `${packageOf(framework)}/${schema.from}`
  // A whole component in each framework: pasted into a file of its own, it draws the look.
  if (!vue) {
    const tag = element(component, attrs, children, '')
    const body =
      !tag.includes('\n') && `  return ${tag}`.length <= WIDTH
        ? [`  return ${tag}`]
        : ['  return (', element(component, attrs, children, '    '), '  )']
    return [
      `import { ${component} } from '${from}'`,
      '',
      `export function ${component}Example() {`,
      ...body,
      '}',
      '',
    ].join('\n')
  }
  return [
    '<script setup lang="ts">',
    `import { ${component} } from '${from}'`,
    '</script>',
    '',
    '<template>',
    element(component, attrs, children, '  '),
    '</template>',
    '',
  ].join('\n')
}

/** For the page's theme: the attributes on `<html>`, or an empty text when none differs. */
export function htmlCode(schema: ConfiguratorSchema, values: Values): string {
  if (schema.component) return ''
  const attrs = Object.entries(previewAttrs(schema, values)).map(
    ([name, value]) => ` ${name}=${JSON.stringify(value)}`,
  )
  return attrs.length ? `<html${attrs.join('')}>\n` : ''
}

/** The CSS for the variables that differ, or an empty text when none does. */
export function cssCode(schema: ConfiguratorSchema, values: Values): string {
  const lines = Object.entries(previewStyle(schema, values)).map(
    ([name, value]) => `  ${name}: ${value};`,
  )
  const selector = schema.component ? `.${schema.className}` : ':root'
  return lines.length ? `${selector} {\n${lines.join('\n')}\n}\n` : ''
}
