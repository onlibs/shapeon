import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { carouselLoop } from '@shapeon/core'
import { describe, expect, it } from 'vitest'
import {
  type ConfiguratorSchema,
  changed,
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
  WIDTH,
} from '../.vitepress/theme/configurator'
import { button } from './button'
import { carousel } from './carousel'
import { skeleton } from './skeleton'
import { theme } from './theme'
import { toast } from './toast'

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
    // The preview gets what the code writes: nothing for a default.
    expect(previewProps(skeleton, values)).toEqual({})
    expect(previewProps(skeleton, { ...values, animation: 'wave' })).toEqual({ animation: 'wave' })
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
    // Too wide for a line: each attribute on its own, as Prettier writes it.
    expect(frameworkCode('react', schema, values)).toContain(
      [
        '  return (',
        '    <Carousel',
        '      aria-label="Photos"',
        '      slidesPerPage={3}',
        '      allowMouseDrag',
        '      autoSize={false}',
        '    />',
        '  )',
      ].join('\n'),
    )
    expect(frameworkCode('vue', schema, values)).toContain(
      [
        '  <Carousel',
        '    aria-label="Photos"',
        '    :slides-per-page="3"',
        '    allow-mouse-drag',
        '    :auto-size="false"',
        '  />',
      ].join('\n'),
    )
    // One that fits stays on one line.
    expect(frameworkCode('react', schema, { per: 3, drag: false, auto: true })).toContain(
      '  return <Carousel aria-label="Photos" slidesPerPage={3} />',
    )
  })
})

describe('attributes, words inside, and the page', () => {
  it('a look attribute goes on the component as it is, and its words between the tags', () => {
    const values = { ...defaults(button), variant: 'primary', size: 'lg', loading: true, radius: 1 }
    expect(previewAttrs(button, values)).toEqual({ 'data-variant': 'primary', 'data-size': 'lg' })
    // The tag fits in a line, the words with it do not: they go on their own.
    expect(frameworkCode('react', button, values)).toContain(
      [
        '  return (',
        '    <Button className="save" data-variant="primary" data-size="lg" loading>',
        '      Save',
        '    </Button>',
        '  )',
      ].join('\n'),
    )
    expect(frameworkCode('vue', button, values)).toContain(
      [
        '  <Button class="save" data-variant="primary" data-size="lg" loading>',
        '    Save',
        '  </Button>',
      ].join('\n'),
    )
    expect(frameworkCode('vue', button, { ...values, size: 'md' })).toContain(
      '  <Button class="save" data-variant="primary" loading>Save</Button>',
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

describe('templates', () => {
  it("the carousel's loop says what the engine does, also with autoplay", () => {
    const loop = (choice: string, autoplay: boolean) => {
      const values = { ...defaults(carousel), loop: choice, autoplay }
      const props = previewProps(carousel, values)
      return carouselLoop({ count: 5, ...(props as object) })
    }
    // The default: stops, and goes round once it plays by itself.
    expect([loop('auto', false), loop('auto', true)]).toEqual(['none', 'infinite'])
    // Stop is a stop, also with autoplay: written as `false`.
    expect([loop('none', false), loop('none', true)]).toEqual(['none', 'none'])
    expect(loop('rewind', true)).toBe('rewind')
    const stop = { ...defaults(carousel), loop: 'none', autoplay: true }
    expect(frameworkCode('react', carousel, stop)).toContain('      loop={false}\n      autoplay\n')
    expect(frameworkCode('vue', carousel, stop)).toContain(':loop="false" autoplay')
    expect(frameworkCode('react', carousel, { ...stop, loop: 'auto' })).not.toContain('loop')
  })

  it('a toast of the kind chosen, the plain one by `show`', () => {
    for (const framework of ['react', 'vue']) {
      expect(frameworkCode(framework, toast, defaults(toast))).toContain("toaster.show('Saved')")
      const success = frameworkCode(framework, toast, { ...defaults(toast), type: 'success' })
      expect(success).toContain("toaster.success('Saved')")
      expect(success).not.toContain('toaster.show(')
    }
    expect(frameworkCode('react', toast, { ...defaults(toast), max: 2 })).toContain(
      '<Toaster max={2} />',
    )
    expect(frameworkCode('vue', toast, { ...defaults(toast), max: 2 })).toContain(
      '<Toaster :max="2" />',
    )
  })
})

describe('every configurator of the docs', () => {
  const schemas = readdirSync(import.meta.dirname).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  )
  const kit = read('packages/kit/src/components.css')
  const tokens = read('packages/kit/src/tokens.css')
  const kitAll = [kit, tokens, read('packages/kit/src/themes.css')].join('\n')
  const core = read('api/core.d.ts')
  const reports = ['api/react.d.ts', 'api/vue.d.ts'].map(read)
  /** An interface of a report with those it extends, which may come from the core. */
  const bodyOf = (report: string, name: string, seen = new Set<string>()): string => {
    if (seen.has(name)) return ''
    seen.add(name)
    const found =
      report.match(
        new RegExp(`interface ${name}(?:<[^{]*?>)?(\\s+extends [^{]*)?\\s*\\{([\\s\\S]*?)\\n\\}`),
      ) ??
      core.match(
        new RegExp(`interface ${name}(?:<[^{]*?>)?(\\s+extends [^{]*)?\\s*\\{([\\s\\S]*?)\\n\\}`),
      )
    if (!found) return ''
    const parents = (found[1] ?? '').replace(/^\s*extends\s+/, '').split(',')
    const names = parents.map((parent) => parent.trim().match(/^\w+/)?.[0]).filter(Boolean)
    return [found[2], ...names.map((parent) => bodyOf(report, parent as string, seen))].join('\n')
  }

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
            const options = bodyOf(report, `${schema.component}Options`)
            expect(options, `${schema.component}Options`).not.toBe('')
            expect(options, target.prop).toMatch(new RegExp(`\\b${target.prop}\\?:`))
          }
        } else if ('attr' in target) {
          // Every value but the default (which is no attribute) is one the kit draws; a switch
          // is the attribute alone.
          if (control.kind === 'switch') {
            // Off is the kit's default, no attribute: a switch that is on at first could not
            // be taken off by the code.
            expect(control.default, `${control.name}: off at first`).toBe(false)
            expect(kitAll, `[${target.attr}]`).toMatch(new RegExp(`\\[${target.attr}\\]`))
          } else if (control.kind === 'select') {
            for (const option of control.options.map(optionValue))
              if (option !== control.default)
                expect(kitAll, `${target.attr}="${option}"`).toContain(`${target.attr}="${option}"`)
          } else throw new Error(`${control.name}: an attribute takes a select or a switch`)
        } else if ('code' in target) {
          // Only a template writes it: each framework's, with the value in it.
          expect(schema.template, `${control.name}: a template`).toBeDefined()
          const other =
            control.kind === 'select'
              ? control.options.map(optionValue).find((option) => option !== control.default)
              : control.kind === 'switch'
                ? !control.default
                : control.max
          for (const framework of ['react', 'vue']) {
            const first = frameworkCode(framework, schema, defaults(schema))
            const code = frameworkCode(framework, schema, {
              ...defaults(schema),
              [control.name]: other as never,
            })
            expect(code, `${framework}: ${control.name}`).toContain(String(other))
            expect(code, `${framework}: ${control.name} changes the code`).not.toBe(first)
          }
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

describe('how a configurator reads', () => {
  const schemas: ConfiguratorSchema[] = [button, carousel, skeleton, theme, toast]

  it('every choice of a list starts with a capital: a value alone reads as words', () => {
    expect(optionLabel('bottom-end')).toBe('Bottom end')
    expect(optionLabel({ value: 'md', label: 'Medium' })).toBe('Medium')
    for (const schema of schemas)
      for (const control of schema.controls)
        if (control.kind === 'select')
          for (const option of control.options)
            expect(optionLabel(option), `${control.name}: ${optionValue(option)}`).toMatch(/^[A-Z]/)
  })

  it('no line of the code is wider than a line, with every control changed', () => {
    for (const schema of schemas) {
      const values = Object.fromEntries(
        schema.controls.map((control) => {
          if (control.kind === 'range') return [control.name, control.max]
          if (control.kind === 'switch') return [control.name, !control.default]
          // The longest choice that is not the default.
          const others = control.options.map(optionValue).filter((v) => v !== control.default)
          return [control.name, others.reduce((a, b) => (b.length > a.length ? b : a))]
        }),
      )
      const code = ['react', 'vue'].map((framework) => frameworkCode(framework, schema, values))
      for (const line of [...code, htmlCode(schema, values), cssCode(schema, values)]
        .join('\n')
        .split('\n'))
        expect(line.length, line).toBeLessThanOrEqual(WIDTH)
    }
  })
})
