import { describe, expect, it, vi } from 'vitest'
import {
  comboboxCollection,
  comboboxItem,
  comboboxItems,
  comboboxMachineProps,
  comboboxMatches,
} from './combobox'
import { sameKeys, uniqueValues } from './items'

const regions = [
  { value: 1, label: 'Fargʻona' },
  { value: 2, label: "Qoraqalpog'iston" },
  { value: 3, label: 'Namangan', disabled: true },
  { value: 4, label: 'Café' },
]

describe('combobox', () => {
  it('finds items with no regard to case, marks over letters or the kind of apostrophe', () => {
    const find = (search: string | null) =>
      comboboxMatches(regions, search, undefined).map((item) => item.value)
    expect(find("farg'o")).toEqual([1])
    expect(find('FARGʻ')).toEqual([1])
    expect(find('qoraqalpog‘')).toEqual([2])
    expect(find('cafe')).toEqual([4])
    expect(find('on')).toEqual([1, 2])
    expect(find('zzz')).toEqual([])
    // Nothing typed, or only spaces: every item, the same list.
    expect(comboboxMatches(regions, null, undefined)).toBe(regions)
    expect(comboboxMatches(regions, '  ', undefined)).toBe(regions)
    expect(find('  nam ')).toEqual([3])
  })

  it('a filter of the app, or none for results from a server', () => {
    expect(comboboxMatches(regions, 'x', false)).toBe(regions)
    const filter = vi.fn((item: { value: number }, search: string) => String(item.value) === search)
    expect(comboboxMatches(regions, ' 2 ', filter)).toEqual([regions[1]])
    expect(filter).toHaveBeenCalledWith(regions[0], '2')
  })

  it('the item of a value: from the items, or one known from before', () => {
    const picked = { value: 9, label: 'From the server' }
    const shown = { value: 8, label: 'Shown before' }
    expect(comboboxItem(regions, 2, [])).toBe(regions[1])
    expect(comboboxItem(regions, '2', [picked])).toBe(regions[1])
    expect(comboboxItem(regions, 9, [picked, shown])).toBe(picked)
    // A pick that the app refused: the item shown before still names the value.
    expect(comboboxItem(regions, 8, [picked, shown])).toBe(shown)
    expect(comboboxItem(regions, 9, [null, undefined])).toBeNull()
    expect(comboboxItem(regions, 7, [picked, shown])).toBeNull()
    expect(comboboxItem(regions, null, [picked])).toBeNull()
  })

  it('tells the engine the text, the matches and the names; the item comes from all of them', () => {
    const changes = vi.fn()
    const matches = [regions[1]] as typeof regions
    const state = {
      items: regions,
      matches,
      collection: comboboxCollection(matches),
      value: 1,
      item: regions[0] ?? null,
      text: 'qora',
    }
    const handlers = {
      onValueChange: changes,
      onOpenChange: () => {},
      onType: () => {},
      onLeave: () => {},
    }
    const props = comboboxMachineProps(
      'c',
      { name: 'region', placement: 'top', resultsLabel: '{count} ta natija' },
      state,
      handlers,
      { controlId: 'f-control', labelId: 'f-label', describedBy: undefined } as never,
    )
    // The hidden input sends the value; the input with the text has no name.
    expect([props.name, props.inputValue, props.value, props.openOnClick]).toEqual([
      undefined,
      'qora',
      ['1'],
      true,
    ])
    expect(props.ids?.input).toBe('f-control')
    expect(props.ids?.label).toBe('f-label')
    expect(props.ids?.item?.('a b')).toBe('c-item-a%20b')
    expect(props.positioning).toEqual({ placement: 'top', gutter: 8, sameWidth: false })
    expect(props.translations?.resultsCount?.(3)).toBe('3 ta natija')
    expect(props.translations?.noResults).toBe('No results')
    // The selected item is not among the matches: it is found among all the items.
    props.onValueChange?.({ value: ['1'], items: [] })
    expect(changes).toHaveBeenLastCalledWith(1, { item: regions[0] })
    props.onValueChange?.({ value: [], items: [] })
    expect(changes).toHaveBeenLastCalledWith(null, { item: null })
    const plain = comboboxMachineProps(
      'c',
      { id: 'own' },
      { ...state, value: null },
      handlers,
      undefined,
    )
    expect([plain.value, plain.ids?.input, plain.translations?.resultsCount?.(1)]).toEqual([
      [],
      'own',
      '1 result',
    ])
  })
})

describe('combobox with multiple', () => {
  it('keeps each value once, as the engine tells them apart', () => {
    expect(uniqueValues([1, '1', 2, 1, 'a', 'a'])).toEqual([1, 2, 'a'])
    expect(uniqueValues([])).toEqual([])
    expect(sameKeys([1, 2], ['1', '2'])).toBe(true)
    expect(sameKeys([1, 2], [2, 1])).toBe(false)
    expect(sameKeys([1], [1, 1])).toBe(false)
  })

  it('finds the items of the values, and shows a value whose item is not known', () => {
    const items = [
      { value: 1, label: 'Toshkent' },
      { value: 2, label: 'Samarqand' },
    ]
    const gone = { value: 3, label: 'Buxoro' }
    expect(comboboxItems(items, [2, 3, 4], [gone])).toEqual([
      items[1],
      gone,
      { value: 4, label: '4' },
    ])
  })
})
