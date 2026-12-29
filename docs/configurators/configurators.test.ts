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
  type Value,
  vueName,
  WIDTH,
} from '../.vitepress/theme/configurator'
import { button } from './button'
import { carousel } from './carousel'
import { listCode } from './items'
import { maskInput } from './mask-input'
import { numberInput } from './number-input'
import { ratingGroup } from './rating-group'
import { skeleton } from './skeleton'
import { slider } from './slider'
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

describe('lists and options', () => {
  it('a choice may stand for a list or for options: written as JavaScript, given as they are', () => {
    const values = { ...defaults(slider), thumbs: 'two', marks: 'quarters' }
    expect(previewProps(slider, values)).toEqual({
      defaultValue: [20, 80],
      marks: [0, 25, 50, 75, 100],
    })
    expect(frameworkCode('react', slider, values)).toContain(
      '      defaultValue={[20, 80]}\n      marks={[0, 25, 50, 75, 100]}\n',
    )
    expect(frameworkCode('vue', slider, values)).toContain(
      '    :default-value="[20, 80]"\n    :marks="[0, 25, 50, 75, 100]"\n',
    )
    const sum = { ...defaults(numberInput), format: 'sum' }
    expect(frameworkCode('react', numberInput, sum)).toContain(
      "formatOptions={{ style: 'currency', currency: 'UZS' }}",
    )
    expect(frameworkCode('vue', numberInput, sum)).toContain(
      `:format-options="{ style: 'currency', currency: 'UZS' }"`,
    )
  })

  it('a prop the component needs is written at its default too', () => {
    const values = defaults(maskInput)
    expect(changed(maskInput, values)).toEqual([])
    expect(previewProps(maskInput, values)).toEqual({ mask: '+998 (##) ###-##-##' })
    expect(frameworkCode('react', maskInput, values)).toContain(
      '<MaskInput aria-label="Number" mask="+998 (##) ###-##-##" />',
    )
    expect(frameworkCode('vue', maskInput, { ...values, mask: '## A ### AA' })).toContain(
      '<MaskInput aria-label="Number" mask="## A ### AA" />',
    )
  })

  it('`readOnly` is `readonly` in Vue, in the code and in the preview', () => {
    const rating = { ...defaults(ratingGroup), readOnly: true }
    expect(previewProps(ratingGroup, rating)).toEqual({ readonly: true })
    expect(frameworkCode('react', ratingGroup, rating)).toContain(' readOnly />')
    expect(frameworkCode('vue', ratingGroup, rating)).toContain(' readonly />')
  })
})

describe('items in the code', () => {
  it('a list is JavaScript that gives the items back, its texts escaped', () => {
    const items = [
      { value: 1, label: "O'zbekiston" },
      { value: 'a\\b', label: 'Xiva', disabled: true },
    ]
    const code = listCode('places', items)
    expect(code[1]).toBe("  { value: 1, label: 'O\\'zbekiston' },")
    expect(new Function(`${code.join('\n')}; return places`)()).toEqual(items)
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
  const pattern = (name: string) =>
    new RegExp(`interface ${name}(?:<[^{]*?>)?(\\s+extends [^{]*)?\\s*\\{([\\s\\S]*?)\\n\\}`)
  /** `A, Omit<B, "x">`: the parents, split at the commas outside the brackets. */
  const parentsOf = (text: string) => {
    const parts = ['']
    let depth = 0
    for (const char of text) {
      if (char === '<') depth++
      if (char === '>') depth--
      if (char === ',' && depth === 0) parts.push('')
      else parts[parts.length - 1] += char
    }
    return parts.map((part) => part.trim()).filter(Boolean)
  }
  /**
   * An interface of a report with those it extends, which may come from the core: `Omit` takes
   * its keys away, and an interface that extends its own name extends the core's.
   */
  const bodyOf = (report: string, name: string, seen = new Set<string>()): string => {
    const key = `${report === core ? 'core' : 'report'}:${name}`
    if (seen.has(key)) return ''
    seen.add(key)
    const found =
      report.match(pattern(name)) ?? (report === core ? null : core.match(pattern(name)))
    if (!found) return ''
    const parents = parentsOf((found[1] ?? '').replace(/^\s*extends\s+/, ''))
    const bodies = parents.map((parent) => {
      const omit = parent.match(/^Omit<(\w+)(?:<[^>]*>)?,(.*)>$/)
      const inner = omit?.[1] ?? parent.match(/^\w+/)?.[0] ?? ''
      const body = bodyOf(inner === name ? core : report, inner, seen)
      const gone = [...(omit?.[2] ?? '').matchAll(/"(\w+)"/g)].map((match) => match[1])
      return body
        .split('\n')
        .filter((line) => !gone.some((prop) => new RegExp(`^\\s*${prop}\\?:`).test(line)))
        .join('\n')
    })
    return [found[2], ...bodies].join('\n')
  }
  /**
   * A type or an interface as it is written, from its name at the start of a line (not an
   * import) to its end. Comments and texts are skipped, so a brace in them counts for nothing.
   */
  const declarationOf = (report: string, name: string): string => {
    const found = new RegExp(`^(?:export )?(?:declare )?(type|interface) ${name}\\b`, 'm').exec(
      report,
    )
    if (!found) return ''
    const start = found.index
    const block = found[1] === 'interface'
    let depth = 0
    for (let at = start; at < report.length; at++) {
      const char = report[at] as string
      const two = report.slice(at, at + 2)
      // To the end of a comment, or of the text if it has none.
      const past = (end: string) => {
        const found = report.indexOf(end, at + 2)
        return found < 0 ? report.length : found + end.length - 1
      }
      if (two === '//') at = past('\n')
      else if (two === '/*') at = past('*/')
      else if ('\'"`'.includes(char)) {
        let end = at + 1
        while (end < report.length && report[end] !== char) end += report[end] === '\\' ? 2 : 1
        at = end
      } else if ('{<('.includes(char)) depth++
      else if ('})'.includes(char) || (char === '>' && report[at - 1] !== '=')) {
        depth--
        if (block && char === '}' && depth === 0) return report.slice(start, at + 1)
      } else if (!block && char === ';' && depth === 0) return report.slice(start, at + 1)
    }
    return ''
  }
  /**
   * The props of a component's own type: what it writes, and the types it is made of. A type the
   * report leaves out, as it lists exports only (the `SimpleOptions` of a DatePicker), is read
   * from the adapter's source, that declaration alone.
   */
  const propsOf = (
    report: string,
    source: string,
    name: string,
    seen = new Set<string>(),
  ): string => {
    if (seen.has(`props:${name}`)) return ''
    seen.add(`props:${name}`)
    const text = declarationOf(report, name) || declarationOf(source, name)
    // The types it is made of, not those of a function's parameters (`(item, state: XState) =>`)
    // nor the state a hook returns (`GivenApi<UseXReturn>`): those are no props.
    let types = text
    for (let last = ''; last !== types; ) {
      last = types
      types = types.replace(/\([^()]*\)\s*=>/g, '')
    }
    const names = new Set(
      (types.match(/\b[A-Z]\w*/g) ?? []).filter((part) => !/Return$|^GivenApi$/.test(part)),
    )
    names.delete(name)
    const parts = [...names].map(
      (part) => bodyOf(report, part, seen) || propsOf(report, source, part, seen),
    )
    return [text, ...parts].join('\n')
  }

  it.each(schemas)('%s: its props are the component’s, its variables the kit’s', async (file) => {
    const module = (await import(`./${file}`)) as Record<string, unknown>
    // A schema has controls; a file may also hold what schemas share, such as items.
    const found = Object.values(module).filter(
      (value): value is ConfiguratorSchema =>
        typeof value === 'object' && value !== null && 'controls' in value,
    )
    expect(found.length > 0 || file === 'items.ts', file).toBe(true)
    for (const schema of found) {
      const names = schema.controls.map((control) => control.name)
      expect(new Set(names).size, 'names').toBe(names.length)
      // What the code writes as it is, such as a name: an `aria-` or `data-` attribute, or a
      // prop of the component in each adapter. A `label` on a component without one is lost.
      for (const name of Object.keys(schema.fixed ?? {}).filter(
        (name) => !/^(aria|data)-/.test(name),
      ))
        for (const [report, source] of [
          [reports[0], `packages/react/src/${schema.from}.tsx`],
          [reports[1], `packages/vue/src/${schema.from}.ts`],
        ] as const) {
          const options = bodyOf(report as string, `${schema.component}Options`)
          const own = propsOf(report as string, read(source), `${schema.component}Props`)
          expect(`${options}\n${own}`, name).toMatch(new RegExp(`(?:^|[{;])\\s*${name}\\??:`, 'm'))
        }
      for (const control of schema.controls) {
        const { target } = control
        if ('prop' in target) {
          // In each adapter's report, in the options of the component.
          // Vue under its own name: `readonly`. Or among the props the component adds to its
          // options, such as the marks of a slider.
          for (const [report, prop, source] of [
            [reports[0], target.prop, `packages/react/src/${schema.from}.tsx`],
            [reports[1], vueName(target.prop), `packages/vue/src/${schema.from}.ts`],
          ] as const) {
            const options = bodyOf(report as string, `${schema.component}Options`)
            expect(options, `${schema.component}Options`).not.toBe('')
            const own = propsOf(report as string, read(source), `${schema.component}Props`)
            // A member, at the start of a line or after `{` or `;`: not a parameter.
            const member = (optional: string) =>
              new RegExp(`(?:^|[{;])\\s*${prop}${optional}:`, 'm')
            expect(`${options}\n${own}`, prop).toMatch(member('\\??'))
            // A prop the component needs is written at its default too, or the code is wrong.
            if (member('').test(`${options}\n${own}`))
              expect(target.always, `${prop}: always`).toBe(true)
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
  // Every schema of the folder, so a new one is read too: what a file exports that has controls.
  const schemas = Object.values(
    import.meta.glob<Record<string, unknown>>(['./*.ts', '!./*.test.ts'], { eager: true }),
  )
    .flatMap((module) => Object.values(module))
    .filter(
      (value): value is ConfiguratorSchema =>
        typeof value === 'object' && value !== null && 'controls' in value,
    )

  it('reads a schema from every file of the folder', () => {
    const files = readdirSync(import.meta.dirname).filter(
      (file) => file.endsWith('.ts') && !file.endsWith('.test.ts') && file !== 'items.ts',
    )
    expect(schemas.length).toBe(files.length)
  })

  it('no choice of a list starts with a small letter: a value alone reads as words', () => {
    expect(optionLabel('bottom-end')).toBe('Bottom end')
    expect(optionLabel({ value: 'md', label: 'Medium' })).toBe('Medium')
    for (const schema of schemas)
      for (const control of schema.controls)
        if (control.kind === 'select')
          for (const option of control.options)
            expect(optionLabel(option), `${control.name}: ${optionValue(option)}`).toMatch(
              /^[^\s\p{Ll}]/u,
            )
  })

  it('every control writes itself into the code: none is lost, by a template either', () => {
    for (const schema of schemas)
      for (const control of schema.controls) {
        const other =
          control.kind === 'switch'
            ? !control.default
            : control.kind === 'range'
              ? control.default === control.max
                ? control.min
                : control.max
              : control.options.map(optionValue).find((value) => value !== control.default)
        const values = { ...defaults(schema), [control.name]: other as Value }
        const { target } = control
        if ('cssVar' in target) {
          expect(cssCode(schema, values), control.name).toContain(target.cssVar)
          continue
        }
        if (!schema.component) {
          // The page: its attributes on `<html>`.
          expect(htmlCode(schema, values), control.name).not.toBe(
            htmlCode(schema, defaults(schema)),
          )
          continue
        }
        // Each framework by itself: the other one's code does not make up for it.
        for (const framework of ['react', 'vue']) {
          const code = frameworkCode(framework, schema, values)
          expect(code, `${framework}: ${control.name}`).not.toBe(
            frameworkCode(framework, schema, defaults(schema)),
          )
          const name =
            'prop' in target
              ? framework === 'vue'
                ? vueName(target.prop).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
                : target.prop
              : 'attr' in target
                ? target.attr
                : undefined
          if (name) expect(code, `${framework}: ${control.name}`).toContain(name)
        }
      }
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
