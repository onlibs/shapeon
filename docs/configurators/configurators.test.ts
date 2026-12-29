import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  type ConfiguratorSchema,
  changed,
  cssCode,
  defaults,
  frameworkCode,
  htmlCode,
  optionValue,
  previewAttrs,
  previewProps,
  previewStyle,
  stageAttrs,
} from '../.vitepress/theme/configurator'
import { button } from './button'
import { skeleton } from './skeleton'
import { theme } from './theme'

const root = join(import.meta.dirname, '..', '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

describe('the code of a configurator', () => {
  it('with the defaults: the component alone, and no CSS', () => {
    const values = defaults(skeleton)
    expect(changed(skeleton, values)).toEqual([])
    expect(frameworkCode('react', skeleton, values)).toBe(
      [
        "import { Skeleton } from '@shapeon/react/skeleton'",
        '',
        'export function SkeletonExample() {',
        '  return <Skeleton />',
        '}',
        '',
      ].join('\n'),
    )
    expect(frameworkCode('vue', skeleton, values)).toBe(
      [
        '<script setup lang="ts">',
        "import { Skeleton } from '@shapeon/vue/skeleton'",
        '</script>',
        '',
        '<template>',
        '  <Skeleton />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(cssCode(skeleton, values)).toBe('')
    expect(previewStyle(skeleton, values)).toEqual({})
    expect(previewProps(skeleton, values)).toEqual({ animation: 'pulse' })
  })

  it('only what differs: a prop, and the variables under one class', () => {
    const values = { ...defaults(skeleton), animation: 'wave', angle: 115, strength: 0.12 }
    expect(frameworkCode('react', skeleton, values)).toContain(
      '<Skeleton className="loading" animation="wave" />',
    )
    expect(frameworkCode('vue', skeleton, values)).toContain(
      '<Skeleton class="loading" animation="wave" />',
    )
    expect(cssCode(skeleton, values)).toBe(
      '.loading {\n  --shapeon-skeleton-angle: 115deg;\n  --shapeon-skeleton-strength: 0.12;\n}\n',
    )
    expect(previewStyle(skeleton, values)).toEqual({
      '--shapeon-skeleton-angle': '115deg',
      '--shapeon-skeleton-strength': '0.12',
    })
  })

  it('numbers and booleans as each framework writes them, names in kebab case for Vue', () => {
    const schema: ConfiguratorSchema = {
      component: 'Carousel',
      from: 'carousel',
      className: 'row',
      fixed: { 'aria-label': 'Photos' },
      controls: [
        {
          kind: 'range',
          name: 'per',
          label: 'Per page',
          min: 1,
          max: 4,
          step: 1,
          default: 1,
          target: { prop: 'slidesPerPage' },
        },
        {
          kind: 'switch',
          name: 'drag',
          label: 'Drag',
          default: false,
          target: { prop: 'allowMouseDrag' },
        },
        {
          kind: 'switch',
          name: 'auto',
          label: 'Auto',
          default: true,
          target: { prop: 'autoSize' },
        },
      ],
    }
    const values = { per: 3, drag: true, auto: false }
    expect(frameworkCode('react', schema, values)).toContain(
      '<Carousel aria-label="Photos" slidesPerPage={3} allowMouseDrag autoSize={false} />',
    )
    expect(frameworkCode('vue', schema, values)).toContain(
      '<Carousel aria-label="Photos" :slides-per-page="3" allow-mouse-drag :auto-size="false" />',
    )
  })
})

describe('attributes, words inside, and the page', () => {
  it('a look attribute goes on the component as it is, and its words between the tags', () => {
    const values = { ...defaults(button), variant: 'primary', size: 'lg', loading: true, radius: 1 }
    expect(previewAttrs(button, values)).toEqual({ 'data-variant': 'primary', 'data-size': 'lg' })
    expect(frameworkCode('react', button, values)).toContain(
      '<Button className="save" data-variant="primary" data-size="lg" loading>Save</Button>',
    )
    expect(frameworkCode('vue', button, values)).toContain(
      '<Button class="save" data-variant="primary" data-size="lg" loading>Save</Button>',
    )
    expect(cssCode(button, values)).toBe('.save {\n  --shapeon-radius-button: 1rem;\n}\n')
    // The defaults: no attribute at all, the kit's own look.
    expect(previewAttrs(button, defaults(button))).toEqual({})
    expect(frameworkCode('react', button, defaults(button))).toContain('<Button>Save</Button>')
  })

  it('the page: attributes on <html> and the tokens under :root, no component', () => {
    expect(htmlCode(theme, defaults(theme))).toBe('')
    expect(cssCode(theme, defaults(theme))).toBe('')
    const values = {
      ...defaults(theme),
      theme: 'blue',
      mode: 'dark',
      radius: 1,
      font: 'Georgia, "Times New Roman", serif',
    }
    expect(htmlCode(theme, values)).toBe(
      '<html data-shapeon-theme="blue" data-shapeon-mode="dark">\n',
    )
    expect(cssCode(theme, values)).toBe(
      ':root {\n  --shapeon-font: Georgia, "Times New Roman", serif;\n  --shapeon-radius-md: 1rem;\n}\n',
    )
    expect(frameworkCode('react', theme, values)).toBe('')
    expect(htmlCode(button, values)).toBe('')
  })

  it('the preview of the page has every attribute, the defaults too', () => {
    // The kit's own look, not the theme the docs are in; and the derived tokens declared again.
    expect(stageAttrs(theme, defaults(theme))).toEqual({
      'data-shapeon-theme': 'mono',
      'data-shapeon-mode': 'page',
    })
    expect(stageAttrs(theme, { ...defaults(theme), theme: 'rose' })).toMatchObject({
      'data-shapeon-theme': 'rose',
    })
    expect(stageAttrs(button, defaults(button))).toEqual({})
    // Where the kit declares them: a token set on the preview's element works as on :root.
    const tokens = read('packages/kit/src/tokens.css')
    const derived = tokens.match(/:where\(([^)]*)\)\s*\{[^}]*--shapeon-radius-control:/)?.[1]
    expect(derived).toContain('[data-shapeon-theme]')
    expect(derived).toContain('[data-shapeon-mode]')
  })
})

describe('every configurator of the docs', () => {
  const schemas = readdirSync(import.meta.dirname).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  )
  const kit = read('packages/kit/src/components.css')
  const tokens = read('packages/kit/src/tokens.css')
  const kitAll = [kit, tokens, read('packages/kit/src/themes.css')].join('\n')
  const reports = ['api/react.d.ts', 'api/vue.d.ts'].map(read)

  it.each(schemas)('%s: its props are the component’s, its variables the kit’s', async (file) => {
    const module = (await import(`./${file}`)) as Record<string, ConfiguratorSchema>
    for (const schema of Object.values(module)) {
      const names = schema.controls.map((control) => control.name)
      expect(new Set(names).size, 'names').toBe(names.length)
      for (const control of schema.controls) {
        const { target } = control
        if ('prop' in target) {
          // In each adapter's report, in the options of the component.
          for (const report of reports) {
            const options = report.match(
              new RegExp(`interface ${schema.component}Options[^{]*\\{([\\s\\S]*?)\\n\\}`),
            )?.[1]
            expect(options, `${schema.component}Options`).toBeDefined()
            expect(options, target.prop).toMatch(new RegExp(`\\b${target.prop}\\?:`))
          }
        } else if ('attr' in target) {
          // Every value but the default (which is no attribute) is one the kit draws.
          if (control.kind !== 'select')
            throw new Error(`${control.name}: an attribute takes a select`)
          for (const option of control.options.map(optionValue))
            if (option !== control.default)
              expect(kitAll, `${target.attr}="${option}"`).toContain(`${target.attr}="${option}"`)
        } else if (!schema.component) {
          // The page's theme: a token of the kit.
          expect(tokens, target.cssVar).toMatch(new RegExp(`\\n\\s+${target.cssVar}:`))
        } else {
          // Read by a rule of the component's own parts, not anywhere in the kit.
          const readers = [...kit.matchAll(new RegExp(`var\\(${target.cssVar}[,)]`, 'g'))].map(
            (match) => {
              const before = kit.slice(0, match.index)
              const open = before.lastIndexOf('{')
              const start = Math.max(
                before.lastIndexOf('}', open),
                before.lastIndexOf('{', open - 1),
              )
              return before.slice(start + 1, open)
            },
          )
          expect(
            readers.some((selector) => selector.includes(`data-shapeon~="${schema.from}`)),
            target.cssVar,
          ).toBe(true)
        }
        if (control.kind === 'select')
          expect(control.options.map(optionValue)).toContain(control.default)
        if (control.kind === 'range') {
          expect(control.default).toBeGreaterThanOrEqual(control.min)
          expect(control.default).toBeLessThanOrEqual(control.max)
        }
      }
    }
  })
})
