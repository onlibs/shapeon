import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  type ConfiguratorSchema,
  changed,
  cssCode,
  defaults,
  frameworkCode,
  previewProps,
  previewStyle,
} from '../.vitepress/theme/configurator'
import { skeleton } from './skeleton'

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

describe('every configurator of the docs', () => {
  const schemas = readdirSync(import.meta.dirname).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  )
  const kit = read('packages/kit/src/components.css')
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
        if (control.kind === 'select') expect(control.options).toContain(control.default)
        if (control.kind === 'range') {
          expect(control.default).toBeGreaterThanOrEqual(control.min)
          expect(control.default).toBeLessThanOrEqual(control.max)
        }
      }
    }
  })
})
