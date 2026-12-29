// What a configurator of a component page shows: controls for its props and the kit's CSS
// variables, and the code that gives the look chosen, for each framework and for CSS. Only what
// differs from the defaults is written, so the code is what an app has to add.
import frameworks from '../../frameworks.json'

/** Where a control's value goes: a prop of the component, or a CSS variable of the kit. */
export type Target = { prop: string } | { cssVar: string; unit?: string }

interface Base<Value> {
  /** A key of the values, unique in the schema. */
  name: string
  /** The words beside the control. */
  label: string
  default: Value
  target: Target
}

export type Control =
  | (Base<string> & { kind: 'select'; options: readonly string[] })
  | (Base<number> & { kind: 'range'; min: number; max: number; step: number })
  | (Base<boolean> & { kind: 'switch' })

export type Value = string | number | boolean
export type Values = Record<string, Value>

export interface ConfiguratorSchema {
  /** The component, as it is imported: `Skeleton`. */
  component: string
  /** Its entry point: `skeleton` for `@shapeon/react/skeleton`. */
  from: string
  controls: readonly Control[]
  /** The class that carries the CSS variables, without its dot: `loading`. */
  className: string
  /** Attributes written as they are on the component in the code, such as a size. */
  fixed?: Readonly<Record<string, string>>
}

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

const isProp = (target: Target): target is { prop: string } => 'prop' in target

/** The props of the preview: every prop control, defaults too. */
export function previewProps(schema: ConfiguratorSchema, values: Values): Values {
  const props: Values = {}
  for (const control of schema.controls)
    if (isProp(control.target)) props[control.target.prop] = values[control.name] ?? control.default
  return props
}

const cssValue = (value: Value, unit = '') => `${value}${unit}`

/** The CSS variables that differ from the defaults, as a style for the preview. */
export function previewStyle(schema: ConfiguratorSchema, values: Values): Record<string, string> {
  const style: Record<string, string> = {}
  for (const control of changed(schema, values)) {
    const { target } = control
    if (!isProp(target)) style[target.cssVar] = cssValue(values[control.name] as Value, target.unit)
  }
  return style
}

/** `slidesPerPage` → `slides-per-page`: how Vue templates write props. */
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/** A prop in JSX: a string as text, the rest in braces; `true` alone. */
function jsxProp(name: string, value: Value): string {
  if (value === true) return name
  return typeof value === 'string' ? `${name}=${JSON.stringify(value)}` : `${name}={${value}}`
}

/** A prop in a Vue template: a string as text, the rest bound; `true` alone. */
function vueProp(name: string, value: Value): string {
  const key = kebab(name)
  if (value === true) return key
  return typeof value === 'string' ? `${key}=${JSON.stringify(value)}` : `:${key}="${value}"`
}

const packageOf = (framework: string) =>
  frameworks.find((item) => item.key === framework)?.package ?? `@shapeon/${framework}`

/** The code of one framework: the import and the component with the props that differ. */
export function frameworkCode(
  framework: string,
  schema: ConfiguratorSchema,
  values: Values,
): string {
  const vue = framework === 'vue'
  const props = changed(schema, values).flatMap((control) =>
    isProp(control.target) ? [[control.target.prop, values[control.name] as Value] as const] : [],
  )
  const hasCss = changed(schema, values).some((control) => !isProp(control.target))
  const attrs = [
    ...(hasCss ? [`${vue ? 'class' : 'className'}="${schema.className}"`] : []),
    ...Object.entries(schema.fixed ?? {}).map(
      ([name, value]) => `${name}=${JSON.stringify(value)}`,
    ),
    ...props.map(([name, value]) => (vue ? vueProp(name, value) : jsxProp(name, value))),
  ]
  const tag = `<${[schema.component, ...attrs].join(' ')} />`
  const from = `${packageOf(framework)}/${schema.from}`
  // A whole component in each framework: pasted into a file of its own, it draws the look.
  if (!vue)
    return [
      `import { ${schema.component} } from '${from}'`,
      '',
      `export function ${schema.component}Example() {`,
      `  return ${tag}`,
      '}',
      '',
    ].join('\n')
  return [
    '<script setup lang="ts">',
    `import { ${schema.component} } from '${from}'`,
    '</script>',
    '',
    '<template>',
    `  ${tag}`,
    '</template>',
    '',
  ].join('\n')
}

/** The CSS for the variables that differ, or an empty text when none does. */
export function cssCode(schema: ConfiguratorSchema, values: Values): string {
  const lines = Object.entries(previewStyle(schema, values)).map(
    ([name, value]) => `  ${name}: ${value};`,
  )
  return lines.length ? `.${schema.className} {\n${lines.join('\n')}\n}\n` : ''
}
