import { normalizeProps, spreadProps, VanillaMachine } from '@zag-js/vanilla'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  afterExit,
  attrsOver,
  buttonAttrs,
  checkboxMachineProps,
  clampStep,
  connectMenu,
  connectRadioGroup,
  connectSelect,
  connectSwitch,
  connectTimer,
  dateFormatOf,
  datePickerDays,
  datePickerMachineProps,
  datePickerTexts,
  deprecated,
  drawerMachineProps,
  editDateText,
  en,
  fileSizeText,
  findItem,
  formatIsoDate,
  growWithText,
  type ItemData,
  idOf,
  joinIds,
  keepUserName,
  menuMachine,
  menuMachineProps,
  multiSelectChosen,
  nestMenu,
  parseTypedDate,
  partName,
  radioGroupMachine,
  radioGroupMachineProps,
  rejectionText,
  ru,
  selectCollection,
  selectMachine,
  selectMachineProps,
  splitFocusAttrs,
  switchMachine,
  switchMachineProps,
  timerBounds,
  timerMachine,
  timerMachineProps,
  toCalendarDate,
  uz,
  weekStartOf,
  withTexts,
} from './index'

afterEach(() => vi.restoreAllMocks())

describe('attributes', () => {
  it('joins part names and ids', () => {
    expect(partName('button', 'dialog-trigger')).toBe('button dialog-trigger')
    expect(partName('button', '')).toBe('button')
    expect(joinIds(undefined, '', false, 'a', 'b')).toBe('a b')
    expect(joinIds(undefined)).toBeUndefined()
  })

  it('a name that the user gives wins over ours', () => {
    expect(attrsOver({ 'aria-label': 'Results' }, { 'aria-label': 'Pagination' })).toEqual({})
    expect(attrsOver({ 'aria-label': '' }, { 'aria-label': 'Pagination' })).toEqual({
      'aria-label': 'Pagination',
    })
    expect(attrsOver({ 'aria-label': '  ' }, { 'aria-label': 'Pagination' })).toEqual({
      'aria-label': 'Pagination',
    })
    expect(attrsOver({}, { 'aria-label': 'Pagination' })).toEqual({ 'aria-label': 'Pagination' })
  })

  it('"not set" does not remove what the user set', () => {
    expect(attrsOver({ title: 'x', 'aria-describedby': 'a' }, { title: undefined })).toEqual({})
    expect(attrsOver({ 'aria-describedby': 'a' }, { 'aria-describedby': 'b' })).toEqual({
      'aria-describedby': 'a b',
    })
  })

  it('a loading button keeps focus, a disabled one does not', () => {
    expect(buttonAttrs({ loading: true }, true)).toMatchObject({
      'aria-disabled': true,
      'aria-busy': true,
      disabled: undefined,
    })
    expect(buttonAttrs({ disabled: true, loading: true }, true).disabled).toBe(true)
    expect(buttonAttrs({ disabled: true }, false)).toMatchObject({
      'aria-disabled': true,
      disabled: undefined,
    })
  })
})

describe('controls', () => {
  it('sends ARIA and focus attributes to the element with focus', () => {
    const on = () => {}
    const user = { class: 'a', 'aria-label': 'A', onFocus: on, onBlur: on, tabindex: 1 }
    expect(splitFocusAttrs({ ...user, autoFocus: true, onFocusLost: on })).toEqual([
      { 'aria-label': 'A', onFocus: on, onBlur: on, tabindex: 1, autoFocus: true },
      { class: 'a', onFocusLost: on },
    ])
  })

  it('a name from the user replaces the text next to the control', () => {
    expect(keepUserName({ 'aria-label': 'A' }, { 'aria-labelledby': 'x' })).toEqual({})
    expect(keepUserName({}, { 'aria-labelledby': 'x' })).toEqual({ 'aria-labelledby': 'x' })
  })

  it('ids have no spaces, and different values have different ids', () => {
    expect(idOf('r1', 'label', 'New York')).toBe('r1-label-New%20York')
    expect(idOf('a b')).not.toBe(idOf('a\tb'))
    expect(idOf('a b')).not.toBe(idOf('a%20b'))
  })

  it('finds items by value: zero, missing, none', () => {
    const items = [{ value: 0 }, { value: 'a' }]
    expect(findItem(items, '0')).toBe(items[0])
    expect(findItem(items, 'b')).toBeNull()
    expect(findItem(items, null)).toBeNull()
    expect(findItem([], '')).toBeNull()
  })

  it('a checkbox is indeterminate for good only when it is controlled', () => {
    const props = (options: object) =>
      checkboxMachineProps('c1', { ...options, indeterminate: true }, () => {}, undefined)
    expect(props({ checked: false }).checked).toBe('indeterminate')
    expect(props({}).checked).toBeUndefined()
    expect(props({}).defaultChecked).toBe('indeterminate')
  })
})

it('a step is a whole number from 0 to the count, whatever it was given', () => {
  expect(clampStep(2, 3)).toBe(2)
  expect(clampStep(3, 3)).toBe(3)
  expect(clampStep(9, 3)).toBe(3)
  expect(clampStep(-1, 3)).toBe(0)
  expect(clampStep(1.7, 3)).toBe(1)
  expect(clampStep(Number.NaN, 3)).toBe(0)
  expect(clampStep(Number.POSITIVE_INFINITY, 3)).toBe(0)
  expect(clampStep('2', 3)).toBe(0)
  expect(clampStep(2, Number.NaN)).toBe(0)
  expect(clampStep(2, -4)).toBe(0)
})

it('a drawer that asks a question does not close on a click outside, unless told to', () => {
  const props = (options: Parameters<typeof drawerMachineProps>[1]) =>
    drawerMachineProps('d', options, () => {}).closeOnInteractOutside
  expect(props({ role: 'alertdialog' })).toBe(false)
  expect(props({ role: 'alertdialog', closeOnInteractOutside: true })).toBe(true)
  expect(props({})).toBeUndefined()
  expect(props({ closeOnInteractOutside: false })).toBe(false)
})

it('a radio group gives numbers back, and the whole item', async () => {
  const items: ItemData<number>[] = [
    { value: 0, label: 'Zero' },
    { value: 1, label: 'One' },
  ]
  const onValueChange = vi.fn()
  const machine = new VanillaMachine(
    radioGroupMachine,
    radioGroupMachineProps('r1', { items, defaultValue: 0 }, onValueChange, undefined),
  )
  machine.start()
  const api = () => connectRadioGroup(machine.service, items, normalizeProps, undefined)
  expect(api().value).toBe(0)
  expect(api().getItemInputProps(items[0] as ItemData<number>).name).toBe('shapeon-r1')
  api().setValue(1)
  await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(1, { item: items[1] }))
  api().setValue(null)
  await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(null, { item: null }))
  machine.stop()
})

describe('menu without a framework', () => {
  const start = (id: string) => {
    const machine = new VanillaMachine(
      menuMachine,
      menuMachineProps(id, {}, () => {}),
    )
    machine.start()
    return machine
  }

  it('an outer menu forgets an inner one that is gone', async () => {
    const outer = start('outer')
    const inner = start('inner')
    const part = nestMenu(inner.service, outer.service)
    const children = () => Object.keys(outer.service.refs.get('children'))
    await vi.waitFor(() => expect(children()).toEqual(['inner']))
    part()
    expect(children()).toEqual([])
    inner.stop()
    outer.stop()
  })

  it('a long press belongs to the inner of two areas', async () => {
    const areaOf = (machine: ReturnType<typeof start>) => {
      const area = document.createElement('div')
      const attrs = connectMenu(machine.service, normalizeProps).getContextTriggerProps()
      area.addEventListener('pointerdown', attrs.onpointerdown as (event: Event) => void)
      return area
    }
    const outer = start('outer')
    const inner = start('inner')
    const area = areaOf(inner)
    areaOf(outer).append(area)
    area.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))
    await vi.waitFor(() => expect(inner.service.state.get()).toBe('opening:contextmenu'))
    expect(outer.service.state.get()).toBe('idle')
    inner.stop()
    outer.stop()
  })

  it('a click counts only while the menu is open, and never on a disabled item', async () => {
    const machine = start('m1')
    const api = () => connectMenu(machine.service, normalizeProps)
    const onSelect = vi.fn()
    const click = (item: object, target: Element = document.createElement('div')) => {
      const event = new MouseEvent('click', { cancelable: true })
      Object.defineProperty(event, 'currentTarget', { value: target })
      const props = api().getItemProps({ key: 'a', onSelect, ...item })
      ;(props.onclick as (event: Event) => void)(event)
      return event
    }
    click({})
    expect(onSelect).not.toHaveBeenCalled()
    api().setOpen(true)
    await vi.waitFor(() => expect(api().open).toBe(true))
    expect(click({ disabled: true }, document.createElement('a')).defaultPrevented).toBe(true)
    expect(onSelect).not.toHaveBeenCalled()
    click({})
    expect(onSelect).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(api().open).toBe(false))
    click({})
    expect(onSelect).toHaveBeenCalledOnce()
    machine.stop()
  })
})

it('a text area that stops growing is as it was before', async () => {
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const area = document.body.appendChild(document.createElement('textarea'))
  area.style.height = '40px'
  // jsdom lays nothing out: the text is as high as this.
  Object.defineProperty(area, 'scrollHeight', { get: () => 30 })
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const stop = growWithText(area)
  area.value = 'Text'
  await frame()
  expect(area.style.height).toBe('30px')
  area.value = 'More text'
  stop?.()
  await frame()
  expect(area.style.height).toBe('40px')
  expect(area.style.overflowY).toBe('')
  area.value = 'Again'
  await frame()
  expect(area.style.height).toBe('40px')
  area.remove()
  vi.unstubAllGlobals()
})

it('a text area keeps the height its corner is dragged to, and grows past it', async () => {
  const observed: (() => void)[] = []
  class Observer {
    constructor(callback: () => void) {
      observed.push(callback)
    }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const area = document.body.appendChild(document.createElement('textarea'))
  area.style.maxHeight = '300px'
  // jsdom lays nothing out: the text is as high as this.
  let text = 60
  Object.defineProperty(area, 'scrollHeight', { get: () => text })
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const press = (button = 0) =>
    area.dispatchEvent(new MouseEvent('pointerdown', { button, bubbles: true }))
  const letGo = () => window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }))
  const resized = async () => {
    for (const callback of observed) callback()
    await frame()
  }
  const stop = growWithText(area)
  await frame()
  expect(area.style.height).toBe('60px')

  // Held on the corner: no less than the text, and the pointer's height stays.
  press()
  expect(area.style.minHeight).toBe('60px')
  expect(area.style.height).toBe('60px')
  area.style.height = '150px'
  await resized()
  expect(area.style.height).toBe('150px')
  letGo()
  expect(area.style.minHeight).toBe('')
  await frame()
  expect(area.style.height).toBe('150px')

  // More text grows it past the height of the drag, and less goes back to it.
  text = 200
  area.value = 'More'
  await frame()
  expect(area.style.height).toBe('200px')
  text = 400
  area.value = 'Much more'
  await frame()
  expect([area.style.height, area.style.overflowY]).toEqual(['300px', 'auto'])
  text = 60
  area.value = 'Less'
  await frame()
  expect([area.style.height, area.style.overflowY]).toEqual(['150px', 'hidden'])

  // Dragged back down to the text: the height is the text's again.
  press()
  area.style.height = '60px'
  letGo()
  await frame()
  text = 100
  area.value = 'Again'
  await frame()
  expect(area.style.height).toBe('100px')
  text = 40
  area.value = 'Short'
  await frame()
  expect(area.style.height).toBe('40px')

  // Another button drags nothing: the text still sets the height.
  press(2)
  expect(area.style.minHeight).toBe('')
  text = 120
  area.value = 'Once more'
  await frame()
  expect(area.style.height).toBe('120px')

  // A window that loses focus lets go too.
  press()
  area.style.height = '250px'
  window.dispatchEvent(new Event('blur'))
  await frame()
  expect([area.style.height, area.style.minHeight]).toEqual(['250px', ''])

  // So does a menu, which may keep the pointer's letting go to itself.
  press()
  area.style.height = '270px'
  window.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
  expect(area.style.minHeight).toBe('')
  text = 280
  area.value = 'Past the menu'
  await frame()
  expect(area.style.height).toBe('280px')

  // Not drawn: nothing is measured, and the height stays for when it shows.
  text = 0
  area.value = 'Hidden'
  await frame()
  expect(area.style.height).toBe('280px')

  stop?.()
  expect([area.style.height, area.style.minHeight, area.style.overflowY]).toEqual(['', '', ''])
  area.remove()
  vi.unstubAllGlobals()
})

it('a text area that grows twice, or has a value that may not change, keeps its value working', async () => {
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const area = document.body.appendChild(document.createElement('textarea'))
  let text = 50
  Object.defineProperty(area, 'scrollHeight', { get: () => text })
  // The first one stops before the second: the second still measures a value the app sets.
  const first = growWithText(area)
  const second = growWithText(area)
  await frame()
  expect(area.style.height).toBe('50px')
  first?.()
  text = 70
  area.value = 'Two'
  await frame()
  expect([area.value, area.style.height]).toEqual(['Two', '70px'])
  second?.()
  area.value = 'Three'
  expect(area.value).toBe('Three')
  area.remove()

  // A `value` of its own that may not be changed: no error, and typing still measures.
  const fixed = document.body.appendChild(document.createElement('textarea'))
  Object.defineProperty(fixed, 'scrollHeight', { get: () => 90 })
  let kept = ''
  Object.defineProperty(fixed, 'value', {
    configurable: false,
    get: () => kept,
    set: (next: string) => {
      kept = next
    },
  })
  const stop = growWithText(fixed)
  fixed.value = 'Kept'
  fixed.dispatchEvent(new Event('input'))
  await frame()
  expect([fixed.value, fixed.style.height]).toEqual(['Kept', '90px'])
  stop?.()
  fixed.remove()
  vi.unstubAllGlobals()
})

it('says once that an id is ignored', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(attrsOver({ id: 'mine' }, { id: 'ours' })).toEqual({ id: 'ours' })
  attrsOver({ id: 'mine' }, { id: 'ours' })
  attrsOver({ id: 'same' }, { id: 'same' })
  expect(error).toHaveBeenCalledOnce()
})

describe('waiting for the closing animation', () => {
  const closed = (animation: object) => {
    const done = vi.fn()
    const element = document.createElement('div')
    element.getAnimations = () => [animation as Animation]
    const cancel = afterExit(element, done)
    return { done, cancel }
  }
  const timing = (endTime: number) => ({ getComputedTiming: () => ({ endTime }) })
  const frames = () => new Promise((resolve) => setTimeout(resolve, 60))

  it('waits for a running one, unless cancelled', async () => {
    let end = () => {}
    const finished = new Promise<void>((resolve) => {
      end = resolve
    })
    const running = { playState: 'running', effect: timing(100), finished }
    const waiting = closed(running)
    const cancelled = closed(running)
    await frames()
    expect(waiting.done).not.toHaveBeenCalled()
    cancelled.cancel()
    end()
    await frames()
    expect(waiting.done).toHaveBeenCalledOnce()
    expect(cancelled.done).not.toHaveBeenCalled()
  })

  it('does not wait for one that never ends', async () => {
    const never = new Promise(() => {})
    const paused = closed({ playState: 'paused', effect: timing(100), finished: never })
    const endless = closed({ playState: 'running', effect: timing(Infinity), finished: never })
    await frames()
    expect(paused.done).toHaveBeenCalledOnce()
    expect(endless.done).toHaveBeenCalledOnce()
  })
})

it('a multi-select gives its values in the order of the items, numbers as numbers', () => {
  const items = [
    { value: 1, label: 'One' },
    { value: 2, label: 'Two' },
    { value: 3, label: 'Three' },
  ]
  // Picked in another order; a value whose item is not there yet stays, as the app gave it.
  expect(multiSelectChosen(items, ['3', '1', '9'], [9])).toEqual({
    value: [1, 3, 9],
    items: [items[0], items[2]],
  })
  // Unknown to the app as well: nothing to keep.
  expect(multiSelectChosen(items, ['3', '9'])).toEqual({ value: [3], items: [items[2]] })
  expect(multiSelectChosen(items, [])).toEqual({ value: [], items: [] })
})

it('a date picker takes real ISO days only, and a range in its order', () => {
  expect(toCalendarDate('2026-12-18')?.toString()).toBe('2026-12-18')
  // Not a day of the calendar, not ISO, not text.
  for (const wrong of ['2026-02-31', '18.12.2026', '2026-12-1', '', 42, null])
    expect(toCalendarDate(wrong)).toBeUndefined()
  expect(datePickerDays(undefined)).toBeUndefined()
  expect(datePickerDays(null)).toEqual([])
  expect(datePickerDays('nope')).toEqual([])
  expect(datePickerDays({ start: '2026-12-10', end: '2026-12-03' })?.map(String)).toEqual([
    '2026-12-03',
    '2026-12-10',
  ])
  // Half a range is no range.
  expect(datePickerDays({ start: '2026-12-10', end: '' })).toEqual([])
})

it('typed dates are read strictly, in the order of the locale', () => {
  // Days that do not exist, parts of a date, and other text are no day: nothing is guessed.
  for (const wrong of [
    '02/31/2026',
    '02/29/2025',
    '04/31/2026',
    '12/0/2026',
    '00/00/0000',
    '12/18/12026',
    '12/18/26',
    '2026-02-31',
    'foo 5',
    '-1',
    '5',
    '12/18',
    '',
  ])
    expect(parseTypedDate(wrong, 'en-US')).toBeUndefined()
  expect(parseTypedDate(' 2/9/2028 ', 'en-US')).toBe('2028-02-09')
  expect(parseTypedDate('02/29/2028', 'en-US')).toBe('2028-02-29')
  expect(parseTypedDate('18.12.2026', 'de-DE')).toBe('2026-12-18')
  expect(parseTypedDate('18/12/2026', 'en-GB')).toBe('2026-12-18')
  expect(parseTypedDate('2026/12/18', 'ja-JP')).toBe('2026-12-18')
  // ISO text in any locale, the same day in any time zone.
  expect(parseTypedDate('2026-12-18', 'de-DE')).toBe('2026-12-18')
  // Written in the Gregorian calendar with Latin digits, also where the locale has others.
  expect(formatIsoDate('2026-12-18', 'en-US')).toBe('12/18/2026')
  expect(formatIsoDate('2026-12-18', 'de-DE')).toBe('18.12.2026')
  expect(formatIsoDate('2026-12-18', 'fa-IR')).toBe('2026/12/18')
  expect(parseTypedDate(formatIsoDate('2026-12-18', 'fa-IR'), 'fa-IR')).toBe('2026-12-18')
})

it('a date in the format of the app: any signs, any order', () => {
  expect(formatIsoDate('2026-12-18', 'en-US', 'dd | mm | yyyy')).toBe('18 | 12 | 2026')
  expect(formatIsoDate('2026-12-18', 'uz', 'yyyy-mm-dd')).toBe('2026-12-18')
  expect(parseTypedDate('18 | 12 | 2026', 'en-US', 'dd | mm | yyyy')).toBe('2026-12-18')
  expect(parseTypedDate('18*12*2026', 'en-US', 'dd*mm*yyyy')).toBe('2026-12-18')
  // A sign that is not in the format is still no date.
  expect(parseTypedDate('18*12*2026', 'en-US', 'dd/mm/yyyy')).toBeUndefined()
  expect(editDateText('en-US', 'dd | mm | yyyy', '18122026').text).toBe('18 | 12 | 2026')
  expect(editDateText('en-US', 'yyyy-mm-dd', '20261218').text).toBe('2026-12-18')
  // The format's own reading comes before ISO: here `2026-03-12` is the 3rd of December.
  expect(parseTypedDate('2026-03-12', 'en-US', 'yyyy-dd-mm')).toBe('2026-12-03')
  expect(editDateText('en-US', 'yyyy-dd-mm', '2026-03-12').text).toBe('2026-03-12')
  // A sign of more than one character is one sign.
  expect(editDateText('en-US', 'dd.mm. yyyy', '18.12. 2026').text).toBe('18.12. 2026')
  // A format without its three parts is none: the shape of the locale then.
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(dateFormatOf('dd.mm')).toBeUndefined()
  expect(dateFormatOf('dd.mm')).toBeUndefined()
  expect(dateFormatOf('dd.mm.yyyy.yyyy')).toBeUndefined()
  expect(dateFormatOf('ddd/mm/yyyy')).toBeUndefined()
  expect(dateFormatOf('yyyyy/mm/dd')).toBeUndefined()
  expect(dateFormatOf('dd/mm/2026')).toBeUndefined()
  expect(error).toHaveBeenCalledTimes(5)
  error.mockRestore()
  expect(dateFormatOf('dd.mm.yyyy')).toBe('dd.mm.yyyy')
})

it('typing in a date keeps its shape', () => {
  const type = (keys: string, locale = 'en-US', format?: string) => {
    let text = ''
    for (const key of keys) text = editDateText(locale, format, text + key).text
    return text
  }
  const paste = (text: string, locale = 'en-US', format?: string) =>
    editDateText(locale, format, text, text.length, true).text
  /** An edit in the middle: the text after it and where the caret stands, `|`. */
  const edit = (after: string) => {
    const caret = after.indexOf('|')
    const next = editDateText('en-US', undefined, after.replace('|', ''), caret)
    return `${next.text.slice(0, next.caret)}|${next.text.slice(next.caret)}`
  }
  // The signs between the parts come by themselves; nothing goes past the year.
  expect(type('12182026')).toBe('12/18/2026')
  expect(type('121820269')).toBe('12/18/2026')
  expect(type('ab')).toBe('')
  // A sign after one digit closes the part; after two, it only shows; not in the year.
  expect(type('1/5/2026')).toBe('01/05/2026')
  expect(type('12/')).toBe('12/')
  expect(type('2026/1/5', 'ja-JP')).toBe('2026/01/05')
  expect(type('2/', 'ja-JP')).toBe('2/')
  // In the shape of the calendar's own words.
  expect(type('18122026', 'uz', 'dd.mm.yyyy')).toBe('18.12.2026')
  expect(type('1.5.2026', 'uz', 'dd.mm.yyyy')).toBe('01.05.2026')
  // A month and a day stay real: a digit that can start none goes in with its zero, a second
  // digit that makes none is not taken; a day after its month knows how long the month is.
  expect(type('7')).toBe('07/')
  expect(type('13')).toBe('1')
  expect(type('00')).toBe('0')
  expect(type('1301')).toBe('10/1')
  expect(type('0230')).toBe('02/03/0')
  expect(type('0431')).toBe('04/3')
  expect(type('77', 'uz', 'dd.mm.yyyy')).toBe('07.07.')
  expect(type('3213', 'uz', 'dd.mm.yyyy')).toBe('31.03.')
  // A paste: signs close the parts, bare digits fill them in turn, ISO is its day, a time goes.
  expect(paste('1/5/2026')).toBe('01/05/2026')
  expect(paste('12182026')).toBe('12/18/2026')
  expect(paste('2026-12-25')).toBe('12/25/2026')
  expect(paste('12/18/2026 10:30')).toBe('12/18/2026')
  // Each part keeps its place: a deleted digit leaves a gap, a deleted sign comes back.
  expect(edit('0|/05/2026')).toBe('0|/05/2026')
  expect(edit('02|/05/2026')).toBe('02|/05/2026')
  expect(edit('12|18/2026')).toBe('12|/18/2026')
  // A sign typed in front of a sign closes the part; it does not make one more.
  expect(edit('12/1/|/2026')).toBe('12/01/|2026')
  expect(edit('12//|/2026')).toBe('12//|2026')
  // A paste in the middle takes the place of the digits after it; nothing moves along.
  expect(editDateText('en-US', undefined, '12/1998/2026', 6, true).text).toBe('12/19/2026')
  expect(paste('2026-12-25 10:30')).toBe('12/25/2026')
  // Backspace into the signs after the last part takes the digit before them.
  expect(editDateText('bg', undefined, '18.12.2026 г', 12, false, true).text).toBe('18.12.202')
  // A digit typed into a full part takes the place of the next one.
  expect(edit('12/2|18/2026')).toBe('12/2|8/2026')
  expect(edit('12/183|/2026')).toBe('12/18/3|026')
})

it('file sizes and the reasons for a file not taken, as text', () => {
  expect(fileSizeText(512)).toBe('512 B')
  expect(fileSizeText(1500)).toBe('1.5 kB')
  expect(fileSizeText(2_000_000)).toBe('2 MB')
  expect(fileSizeText(1500, 'de-DE')).toBe('1,5 kB')
  const file = new File(['x'], 'a.exe')
  const limits = { maxFiles: 3, maxFileSize: 1_000_000 }
  expect(rejectionText({ file, problems: ['FILE_INVALID_TYPE'] }, limits)).toBe(
    'This kind of file is not taken.',
  )
  expect(rejectionText({ file, problems: ['FILE_TOO_LARGE', 'TOO_MANY_FILES'] }, limits)).toBe(
    'Larger than 1 MB. No more than 3 files.',
  )
  expect(rejectionText({ file, problems: ['TOO_MANY_FILES'] }, {})).toBe('Only one file.')
  expect(
    rejectionText({ file, problems: ['TOO_MANY_FILES'] }, { maxFiles: '1' as unknown as number }),
  ).toBe('Only one file.')
})

it('texts: a whole language, some words over it, and the language of dates and sizes', () => {
  const words = withTexts(uz, { combobox: { empty: 'Topilmadi' }, locale: 'uz-Latn-UZ' })
  expect(words.combobox.empty).toBe('Topilmadi')
  // The other words of the group and of the other groups stay.
  expect(words.combobox.clear).toBe(uz.combobox.clear)
  expect(words.pagination).toBe(uz.pagination)
  expect(words.locale).toBe('uz-Latn-UZ')
  expect(withTexts(en, undefined)).toBe(en)
  // Russian counts.
  expect([1, 2, 5, 21].map(ru.combobox.results)).toEqual([
    '1 результат',
    '2 результата',
    '5 результатов',
    '21 результат',
  ])
  expect(ru.fileUpload.tooMany(3)).toBe('Не больше 3 файлов.')
  expect(ru.fileUpload.tooMany(21)).toBe('Не больше 21 файла.')
  // Sizes and dates in the language.
  expect(fileSizeText(10)).toBe('10 B')
  expect(fileSizeText(10, 'ru')).toBe('10 Б')
  expect(fileSizeText(10, 'uz')).toBe('10 bayt')
  expect(fileSizeText(1500, 'ru')).toBe('1,5 кБ')
  expect(formatIsoDate('2026-12-18', 'uz')).toBe('18/12/2026')
  expect(formatIsoDate('2026-12-18', 'ru')).toBe('18.12.2026')
  // A shape of its own: the same in every browser, also where `Intl` does not know the language.
  expect(formatIsoDate('2026-12-08', 'uz', 'dd.mm.yyyy')).toBe('08.12.2026')
  expect(parseTypedDate('8.12.2026', 'uz', 'dd.mm.yyyy')).toBe('2026-12-08')
  expect(parseTypedDate('12.08.2026', 'en-US', 'dd.mm.yyyy')).toBe('2026-08-12')
  expect(parseTypedDate('31.02.2026', 'uz', 'dd.mm.yyyy')).toBeUndefined()
  expect(uz.datePicker.words?.title(12, 2026)).toBe('Dekabr 2026')
  expect(uz.datePicker.words?.date(18, 12, 2026, 5)).toBe('juma, 18-dekabr, 2026')
  expect(ru.datePicker.words?.date(18, 12, 2026, 5)).toBe('пятница, 18 декабря 2026 г.')
  // The calendar's words only for a picker of their own language.
  expect(datePickerTexts(uz, 'uz-Latn-UZ').words).toBe(uz.datePicker.words)
  for (const picker of [
    datePickerTexts(uz, 'de'),
    datePickerTexts(withTexts(uz, { locale: 'ru-RU' }), undefined),
  ]) {
    expect(picker.words).toBeUndefined()
    expect(picker.placeholder).toEqual(en.datePicker.placeholder)
    // The words of the buttons stay.
    expect(picker.trigger(false)).toBe('Kalendarni ochish')
  }
  const file = new File(['x'], 'big.png')
  expect(
    rejectionText(
      { file, problems: ['FILE_TOO_LARGE'] },
      { maxFileSize: 1_000_000, locale: 'uz' },
      uz.fileUpload,
    ),
  ).toBe('Hajmi 1 MB dan katta.')
})

it('the first day of a week comes from the language, also where Intl has no week data', () => {
  expect([weekStartOf('uz'), weekStartOf('ru'), weekStartOf('en-US'), weekStartOf('fa')]).toEqual([
    1, 1, 0, 6,
  ])
  // Firefox: no week data, so the region decides.
  const proto = (Intl as unknown as { Locale: { prototype: Record<string, unknown> } }).Locale
    .prototype
  const own = Object.getOwnPropertyDescriptors(proto)
  try {
    Object.defineProperty(proto, 'getWeekInfo', { value: undefined, configurable: true })
    Object.defineProperty(proto, 'weekInfo', { get: () => undefined, configurable: true })
    expect([
      weekStartOf('uz'),
      weekStartOf('en-US'),
      weekStartOf('pt-PT'),
      weekStartOf('ar-EG'),
    ]).toEqual([1, 0, 0, 6])
  } finally {
    for (const key of ['getWeekInfo', 'weekInfo']) {
      delete proto[key]
      const descriptor = own[key]
      if (descriptor) Object.defineProperty(proto, key, descriptor)
    }
  }
  expect(weekStartOf('not a language!')).toBe(0)
})

describe('select without a framework', () => {
  const items: ItemData<number>[] = [
    { value: 0, label: 'Zero' },
    { value: 1, label: 'One' },
  ]

  /** The whole adapter for plain DOM. Another framework needs no more than this. */
  function mount(options: Partial<Parameters<typeof selectMachineProps<ItemData<number>>>[1]>) {
    document.body.innerHTML = '<div><button></button><select></select></div>'
    const onValueChange = vi.fn()
    const machine = new VanillaMachine(
      selectMachine,
      selectMachineProps<ItemData<number>>(
        's1',
        options,
        selectCollection(items),
        { onValueChange, onOpenChange: () => {} },
        undefined,
      ),
    )
    const api = () => connectSelect<ItemData<number>>(machine.service, normalizeProps, undefined)
    const render = () => {
      spreadProps(document.querySelector('div') as HTMLElement, api().getRootProps())
      spreadProps(document.querySelector('button') as HTMLElement, api().getTriggerProps())
    }
    machine.subscribe(render)
    machine.start()
    render()
    return { api, onValueChange, stop: () => machine.stop() }
  }

  it('keeps numbers, also zero', async () => {
    const { api, onValueChange, stop } = mount({ defaultValue: 0 })
    expect(api().value).toBe(0)
    expect(document.querySelector('button')?.getAttribute('role')).toBe('combobox')
    api().setValue(1)
    await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(1, { item: items[1] }))
    api().setValue(null)
    await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(null, { item: null }))
    stop()
  })

  it('always has an empty option, and sends nothing while empty', () => {
    const empty = mount({ name: 'n' })
    expect(empty.api().hiddenOptions.map((o) => o.value)).toEqual(['', '0', '1'])
    expect(empty.api().getHiddenSelectProps().name).toBeUndefined()
    empty.stop()
    const chosen = mount({ name: 'n', value: 1 })
    expect(chosen.api().getHiddenSelectProps().name).toBe('n')
    chosen.stop()
  })

  it('keeps a value whose item is not loaded yet', () => {
    const { api, stop } = mount({ name: 'n', value: 7 })
    expect(api().value).toBeNull()
    expect(api().hiddenOptions.map((o) => o.value)).toEqual(['', '7', '0', '1'])
    stop()
  })
})

it('tells about items with the same or an empty value', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  selectCollection([
    { value: 1, label: 'a' },
    { value: '1', label: 'b' },
    { value: '', label: 'c' },
  ])
  expect(error).toHaveBeenCalledTimes(2)
})

it('an old name still works, and says once in development what it is now', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const clearValue = deprecated('clearOld', 'clear', (value: number) => value * 2)
  expect([clearValue(1), clearValue(2)]).toEqual([2, 4])
  expect(error).toHaveBeenCalledTimes(1)
  expect(error).toHaveBeenCalledWith(expect.stringContaining('`clearOld` is now `clear`'))
  error.mockRestore()
})

describe('renamed options', () => {
  it('DatePicker: prevLabel still names the button, says once what it is now, and previousLabel wins', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const named = (options: Record<string, string>) =>
      (
        datePickerMachineProps(
          'd1',
          false,
          options,
          undefined,
          {} as never,
          undefined,
        ) as unknown as {
          translations: { prevTrigger(view: string): string }
        }
      ).translations.prevTrigger('day')
    expect(named({ prevLabel: 'Back' })).toBe('Back')
    expect(named({ prevLabel: 'Back' })).toBe('Back')
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]?.[0]).toContain('`prevLabel` is now `previousLabel`')
    expect(named({ previousLabel: 'Earlier', prevLabel: 'Back' })).toBe('Earlier')
    expect(named({})).toBe('Previous month')
    error.mockRestore()
  })
})

describe('the adapter of the guide (docs/guide/adapters.md)', () => {
  it('a Switch in plain DOM: the parts get their attributes, and a click turns it on', async () => {
    const root = document.createElement('div')
    document.body.append(root)
    root.innerHTML =
      '<label><input /><span data-control><span data-thumb></span></span><span data-label></span></label>'
    const changes: boolean[] = []
    const machine = new VanillaMachine(
      switchMachine,
      switchMachineProps(
        'switch-1',
        { name: 'news' },
        (checked) => changes.push(checked),
        undefined,
      ),
    )
    const api = () => connectSwitch(machine.service, normalizeProps, undefined)
    const find = (selector: string) => root.querySelector(selector) as HTMLElement
    const render = () => {
      const now = api()
      spreadProps(find('label'), now.getRootProps())
      spreadProps(find('input'), now.getInputProps())
      spreadProps(find('[data-control]'), now.getControlProps())
      spreadProps(find('[data-thumb]'), now.getThumbProps())
      spreadProps(find('[data-label]'), now.getLabelProps())
    }
    machine.subscribe(render)
    machine.start()
    render()
    const input = find('input') as HTMLInputElement
    expect(input.getAttribute('role')).toBe('switch')
    expect(input.name).toBe('news')
    expect(find('label').getAttribute('data-shapeon')).toBe('switch-root')
    input.click()
    // The machine tells the app after its own step.
    await vi.waitFor(() => expect(changes).toEqual([true]))
    expect(api().checked).toBe(true)
    expect(find('[data-control]').getAttribute('data-state')).toBe('checked')
    machine.stop()
    root.remove()
  })
})

describe('timer', () => {
  const words = { label: () => '' }
  const cases: [string, Parameters<typeof timerBounds>[0]][] = [
    ['below zero', { countdown: true, startMs: -5 }],
    ['an interval of zero', { startMs: 10, interval: 0 }],
    ['nothing to count down', { countdown: true, startMs: 1000, targetMs: 4000 }],
    ['nothing to count up', { startMs: 10_000, targetMs: 5000 }],
    ['the largest times', { countdown: true, startMs: 2 ** 53, targetMs: 2 ** 53 }],
    ['the largest start', { startMs: 1e308, targetMs: 1e308 }],
    ['not numbers', { startMs: Number.NaN, targetMs: Number.POSITIVE_INFINITY, interval: -1 }],
  ]
  it.each(cases)(
    '%s: the engine takes the limits, and the app never sees the added millisecond',
    (_, options) => {
      const machine = new VanillaMachine(
        timerMachine,
        timerMachineProps('t', options, words, undefined),
      )
      expect(() => machine.start()).not.toThrow()
      const api = connectTimer(machine.service, options, normalizeProps)
      const bounds = timerBounds(options)
      expect(bounds.interval).toBeGreaterThan(0)
      if (bounds.shifted) {
        const shown = options.countdown ? (bounds.targetMs ?? 0) : bounds.startMs
        expect(api.value).toBe(shown)
        expect(api.time.milliseconds).toBe(shown % 1000)
      }
      machine.stop()
    },
  )

  it('a reset in the frame after a restart stops the timer, as the button says', async () => {
    const options = { countdown: true, startMs: 5000 }
    const machine = new VanillaMachine(
      timerMachine,
      timerMachineProps('t', options, words, undefined),
    )
    machine.start()
    const api = () => connectTimer(machine.service, options, normalizeProps)
    // The engine takes each event a microtask later.
    const settled = () => new Promise((done) => setTimeout(done, 0))
    api().start()
    await settled()
    api().restart()
    await settled()
    expect(machine.service.state.get()).toBe('running:temp')
    api().reset()
    await settled()
    expect(machine.service.state.get()).toBe('idle')
    expect(api().value).toBe(5000)
    machine.stop()
  })
})
