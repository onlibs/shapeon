import { describe, expect, it } from 'vitest'
import { plain } from './attrs'
import { connectBreadcrumbs } from './breadcrumbs'
import { connectProgress, type ProgressOptions } from './progress'

const progress = (options: ProgressOptions) => connectProgress('p', options, plain)
const text = (value: string) => value as unknown as number

describe('progress', () => {
  it('a value that is not known only moves', () => {
    for (const value of [
      text(' '),
      true as unknown as number,
      [] as unknown as number,
      undefined,
      null,
      text(''),
      Number.NaN,
      Number.POSITIVE_INFINITY,
      text('x'),
    ]) {
      const api = progress({ value })
      expect([api.value, api.percent, api.state, api.valueText]).toEqual([
        null,
        null,
        'indeterminate',
        '',
      ])
      const root = api.getRootProps() as Record<string, unknown>
      // Not set: the adapter draws no attribute.
      expect([root['aria-valuenow'], root['aria-valuetext'], root.style]).toEqual([
        undefined,
        undefined,
        undefined,
      ])
    }
  })

  it('a value within its edges, and wrong edges', () => {
    for (const [options, value, percent, state] of [
      [{ value: 0 }, 0, 0, 'loading'],
      [{ value: 40 }, 40, 40, 'loading'],
      [{ value: text('40') }, 40, 40, 'loading'],
      [{ value: 100 }, 100, 100, 'complete'],
      [{ value: -5 }, 0, 0, 'loading'],
      [{ value: 500 }, 100, 100, 'complete'],
      // Never 100% before it is done.
      [{ value: 99.9 }, 99.9, 99, 'loading'],
      [{ value: 99.9999999999 }, 99.9999999999, 99, 'loading'],
      // The division alone gives 56.99…
      [{ value: 57 }, 57, 57, 'loading'],
      [{ value: 0.29, max: 1 }, 0.29, 29, 'loading'],
      [{ value: 3, max: 9 }, 3, 33, 'loading'],
      [{ value: 15, min: 10, max: 20 }, 15, 50, 'loading'],
      // Nothing to do is all done.
      [{ value: 0, max: 0 }, 0, 100, 'complete'],
      [{ value: 5, min: 10, max: 2 }, 10, 100, 'complete'],
      [{ value: 50, min: Number.NaN, max: Number.POSITIVE_INFINITY }, 50, 50, 'loading'],
      [{ value: 2, min: text('1'), max: text('3') }, 2, 50, 'loading'],
    ] as const) {
      const api = progress(options)
      expect([api.value, api.percent, api.state], JSON.stringify(options)).toEqual([
        value,
        percent,
        state,
      ])
    }
  })

  it('says the value as the app writes it', () => {
    const api = progress({
      value: 3,
      max: 4,
      label: 'Files',
      valueText: '{value} of {max} files ({percent}%)',
    })
    expect(api.valueText).toBe('3 of 4 files (75%)')
    expect(api.getRootProps()).toMatchObject({
      role: 'progressbar',
      'aria-labelledby': 'p-label',
      'aria-valuemin': 0,
      'aria-valuemax': 4,
      'aria-valuenow': 3,
      'aria-valuetext': '3 of 4 files (75%)',
      'data-state': 'loading',
      style: { '--shapeon-progress': 75 },
    })
    expect(api.getLabelProps()).toMatchObject({ id: 'p-label' })
    expect(progress({ value: 1 }).valueText).toBe('1%')
    // Only a label that is given is drawn and named.
    for (const label of [undefined, ''])
      expect(progress({ value: 1, label }).getRootProps()).toMatchObject({
        'aria-labelledby': undefined,
      })
    expect(progress({ value: 1, valueText: '' }).getRootProps()).toMatchObject({
      'aria-valuetext': undefined,
    })
  })
})

describe('breadcrumbs', () => {
  it('only the current page is marked, and text has no address', () => {
    const api = connectBreadcrumbs({}, plain)
    expect(api.items).toEqual([])
    expect(api.getRootProps()).toMatchObject({ 'aria-label': 'Breadcrumb' })
    expect(connectBreadcrumbs({ label: 'Path' }, plain).getRootProps()).toMatchObject({
      'aria-label': 'Path',
    })
    expect(api.getLinkProps({ href: '/', current: true })).toMatchObject({
      href: '/',
      'aria-current': 'page',
      'data-state': 'active',
    })
    for (const href of [undefined, '', null as unknown as string])
      expect(api.getLinkProps({ href })).toMatchObject({
        href: undefined,
        'aria-current': undefined,
      })
    expect(api.getSeparatorProps()).toMatchObject({ 'aria-hidden': true })
  })
})
