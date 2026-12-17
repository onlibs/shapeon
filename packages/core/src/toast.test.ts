import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { connectToaster, createToastStore, isHotkey, plain, type ToasterOptions } from './index'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

/** A store with a region, drawn by hand when `draw` is called. */
function setup(timing: ToasterOptions = {}) {
  const store = createToastStore<string>()
  store.attach('r', timing)
  const titles = () =>
    store.getState().toasts.map((toast) => `${toast.title}${toast.open ? '' : ' (closing)'}`)
  const draw = () => {
    const api = connectToaster(store, 'r', store.getState(), timing, plain)
    document.body.innerHTML = '<input><div id="r" tabindex="-1"></div>'
    const region = document.getElementById('r') as HTMLElement
    for (const toast of api.toasts) {
      const element = region.appendChild(document.createElement('div'))
      element.id = String(api.getToastProps(toast).id)
      element.append(document.createElement('button'))
    }
    return { region, input: document.querySelector('input') as HTMLInputElement }
  }
  return { store, titles, draw }
}
/** Long enough for promises, and for Node.js to find those that nobody handles. */
const { setTimeout: realTimeout } = globalThis
const settled = () => new Promise((resolve) => realTimeout(resolve, 10))

/** Declared here: core must not depend on the rest of Node.js. */
declare const process: {
  on(event: string, listener: (reason: unknown) => void): void
  off(event: string, listener: (reason: unknown) => void): void
}

describe('toasts', () => {
  it('go away by themselves, the newest first in the list', () => {
    const { store, titles } = setup()
    const onClose = vi.fn()
    store.show('a')
    vi.advanceTimersByTime(1000)
    store.success({ title: 'b', onClose })
    expect(titles()).toEqual(['b', 'a'])
    vi.advanceTimersByTime(4000)
    expect(titles()).toEqual(['b'])
    expect(onClose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(titles()).toEqual([])
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('stay when the duration is endless, zero, too long or wrong', () => {
    const { store, titles } = setup()
    for (const duration of [Number.POSITIVE_INFINITY, 0, 2 ** 31, Number.NaN, -1])
      store.show({ title: String(duration), duration })
    store.loading('loading')
    expect(titles()).toHaveLength(5)
    vi.advanceTimersByTime(2 ** 31)
    expect(titles()).toHaveLength(5)
  })

  it('wait until a region is there, so that it can announce them', () => {
    const store = createToastStore<string>()
    store.show({ title: 'a', duration: 100 })
    vi.advanceTimersByTime(1000)
    expect(store.getState().toasts).toEqual([])
    store.attach('r', { duration: 50 })
    expect(store.getState().toasts).toHaveLength(1)
    vi.advanceTimersByTime(99)
    expect(store.getState().toasts).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(store.getState().toasts).toHaveLength(0)
  })

  it('a page without a region is told so', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { store } = setup()
    store.show('a')
    vi.advanceTimersByTime(3000)
    expect(error).not.toHaveBeenCalled()
    createToastStore().show('a')
    vi.advanceTimersByTime(3000)
    expect(error).toHaveBeenCalledOnce()
  })

  it('the last region shows them, and the one before it when that one goes', () => {
    const { store } = setup()
    store.show({ title: 'a', duration: 1000 })
    vi.advanceTimersByTime(600)
    store.attach('second', {})
    expect(store.getState().region).toBe('second')
    store.detach('second')
    expect(store.getState().region).toBe('r')
    store.detach('r')
    expect(store.getState()).toMatchObject({ toasts: [], region: undefined })
    // Its time stops while nobody shows it.
    vi.advanceTimersByTime(5000)
    store.attach('r', {})
    vi.advanceTimersByTime(399)
    expect(store.getState().toasts).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(store.getState().toasts).toHaveLength(0)
  })

  it('wait for a place, and none of them comes while all are closed', () => {
    const { store, titles } = setup({ max: 2 })
    for (const title of ['a', 'b', 'c']) store.show(title)
    expect(titles()).toEqual(['b', 'a'])
    store.dismiss('toast-1')
    expect(titles()).toEqual(['c', 'b'])
    store.show('d')
    const seen: string[][] = []
    store.subscribe(() => seen.push(titles()))
    store.dismiss()
    expect(titles()).toEqual([])
    expect(seen.flat()).not.toContain('d')
  })

  it('a wrong `max` still shows one', () => {
    for (const max of [0, -1, Number.NaN]) {
      const { store, titles } = setup({ max })
      store.show('a')
      store.show('b')
      expect(titles()).toEqual(['a'])
    }
  })

  it('the same id changes the toast in its place and starts its time again', () => {
    const { store, titles } = setup()
    store.show({ id: 'x', title: 'old', description: 'text' })
    store.show('other')
    vi.advanceTimersByTime(4000)
    store.show({ id: 'x', title: 'new' })
    expect(titles()).toEqual(['other', 'new'])
    expect(store.getState().toasts[1]?.description).toBeUndefined()
    vi.advanceTimersByTime(4000)
    expect(titles()).toEqual(['new'])
    store.update('x', { type: 'loading' })
    vi.advanceTimersByTime(9000)
    expect(titles()).toEqual(['new'])
    store.update('x', { type: 'success' })
    vi.advanceTimersByTime(5000)
    expect(titles()).toEqual([])
    store.update('x', { title: 'nobody' })
    expect(titles()).toEqual([])
  })

  it('a closing toast stays for its animation, and can be opened again', async () => {
    const { store, titles, draw } = setup()
    const onClose = vi.fn()
    store.show({ id: 'x', title: 'a', onClose })
    draw()
    store.dismiss('x')
    store.dismiss('x')
    expect(titles()).toEqual(['a (closing)'])
    expect(onClose).toHaveBeenCalledOnce()
    store.update('x', { title: 'late' })
    expect(titles()).toEqual(['a (closing)'])
    store.show({ id: 'x', title: 'b' })
    vi.useRealTimers()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(titles()).toEqual(['b'])
    store.dismiss('x')
    await vi.waitFor(() => expect(titles()).toEqual([]))
  })

  it('their time stops in a hidden page, under the pointer and with keyboard focus', () => {
    const { store, titles, draw } = setup()
    store.show('a')
    const { region, input } = draw()
    const button = region.querySelector('button') as HTMLElement
    const stopsWhile = (start: () => void, end: () => void) => {
      start()
      expect(store.getState().paused).toBe(true)
      vi.advanceTimersByTime(60_000)
      expect(titles()).toEqual(['a'])
      end()
      expect(store.getState().paused).toBe(false)
    }
    const hidden = vi.spyOn(document, 'hidden', 'get')
    const visibility = (value: boolean) => () => {
      hidden.mockReturnValue(value)
      document.dispatchEvent(new Event('visibilitychange'))
    }
    stopsWhile(visibility(true), visibility(false))
    const over = (target: Element) => () =>
      target.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }))
    stopsWhile(over(button), over(input))
    const visible = vi.spyOn(button, 'matches').mockReturnValue(true)
    stopsWhile(
      () => button.focus(),
      () => input.focus(),
    )
    // A click leaves the focus there as well.
    visible.mockReturnValue(false)
    button.focus()
    expect(store.getState().paused).toBe(false)
    vi.advanceTimersByTime(5000)
    expect(titles()).not.toEqual(['a'])
  })

  it('leave no listeners behind', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const removed = vi.spyOn(window, 'removeEventListener')
    const { store } = setup()
    expect(add).not.toHaveBeenCalled()
    store.show('a')
    store.show('b')
    const count = add.mock.calls.length
    expect(count).toBeGreaterThan(0)
    store.dismiss()
    expect(removed.mock.calls).toEqual(add.mock.calls)
    store.show('c')
    store.detach('r')
    expect(add).toHaveBeenCalledTimes(count * 2)
    expect(removed.mock.calls).toEqual(add.mock.calls)
  })

  it('a server keeps nothing: it answers many people', () => {
    const { store } = setup()
    vi.stubGlobal('document', undefined)
    expect(store.show('a')).toBe('toast-1')
    vi.unstubAllGlobals()
    expect(store.getState().toasts).toEqual([])
  })
})

describe('toasts of some work', () => {
  it('show how it goes, in one toast', async () => {
    const { store, titles } = setup()
    const work = store.promise(() => Promise.resolve(3), {
      loading: 'loading',
      success: (count) => `done ${count}`,
    })
    expect(titles()).toEqual(['loading'])
    expect(await work).toBe(3)
    expect(titles()).toEqual(['done 3'])
    expect(store.getState().toasts[0]).toMatchObject({ type: 'success', duration: 5000 })
    // Closed while it works: the result is still news.
    const other = store.promise(Promise.resolve(), { loading: { id: 'x' }, success: 'again' })
    store.dismiss('x')
    await other
    expect(titles()).toEqual(['again', 'done 3'])
  })

  it('close without a result to show, also when making it fails', async () => {
    const { store, titles } = setup()
    await store.promise(Promise.resolve(), { loading: 'a' })
    expect(titles()).toEqual([])
    await store.promise(Promise.resolve(), { loading: 'a', success: () => undefined })
    expect(titles()).toEqual([])
    const fail = () => {
      throw new Error('wrong')
    }
    await expect(store.promise(Promise.resolve(), { loading: 'a', success: fail })).rejects.toThrow(
      'wrong',
    )
    expect(titles()).toEqual([])
  })

  it('older work does not cover newer work in the same toast', async () => {
    const { store, titles } = setup()
    let finish = (_: string) => {}
    const slow = store.promise(new Promise<string>((resolve) => (finish = resolve)), {
      loading: { id: 'x', title: 'first' },
      success: 'first done',
    })
    await store.promise(Promise.resolve(), {
      loading: { id: 'x', title: 'second' },
      success: 'second done',
    })
    finish('')
    await slow
    expect(titles()).toEqual(['second done'])
  })

  it('an error is said by the toast, or reaches the app', async () => {
    const { store, titles } = setup()
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    const reason = new Error('no')
    store.promise(Promise.reject(reason), { loading: 'a', error: (error) => String(error) })
    await settled()
    expect(titles()).toEqual(['Error: no'])
    expect(unhandled).not.toHaveBeenCalled()
    store.promise(Promise.reject(reason), { loading: 'b' })
    await settled()
    expect(titles()).toEqual(['Error: no'])
    expect(unhandled.mock.calls.map(([error]) => error)).toEqual([reason])
    await expect(store.promise(Promise.reject(reason), { loading: 'c' })).rejects.toBe(reason)
    await settled()
    expect(unhandled).toHaveBeenCalledOnce()
    process.off('unhandledRejection', unhandled)
    const broken = () => {
      throw reason
    }
    await expect(store.promise(broken, { loading: 'd', error: 'not started' })).rejects.toBe(reason)
    expect(titles()).toEqual(['not started', 'Error: no'])
  })

  it('a broken `onClose` stops neither the other toasts nor the work', async () => {
    const { store, titles } = setup()
    const uncaught = vi.fn()
    process.on('uncaughtException', uncaught)
    const reason = new Error('onClose')
    const onClose = () => {
      throw reason
    }
    store.info('a')
    store.info({ title: 'b', onClose })
    store.dismiss()
    expect(titles()).toEqual([])
    await expect(
      store.promise(Promise.resolve(1), { loading: { title: 'c', onClose } }),
    ).resolves.toBe(1)
    await settled()
    expect(uncaught.mock.calls.map(([error]) => error)).toEqual([reason, reason])
    process.off('uncaughtException', uncaught)
  })
})

describe('attributes of toasts', () => {
  it('a problem interrupts, the rest waits', () => {
    const { store } = setup()
    const role = (type?: 'error' | 'warning' | 'info') => {
      store.show({ id: 'x', title: 'a', type })
      const api = connectToaster(store, 'r', store.getState(), {}, plain)
      return api.toasts[0] && api.getToastProps(api.toasts[0]).role
    }
    expect([role('error'), role('warning'), role('info'), role()]).toEqual([
      'alert',
      'alert',
      'status',
      'status',
    ])
  })

  it('the button of a toast can keep it open, and works once', () => {
    const { store, draw } = setup()
    const onClick = vi.fn()
    store.show({ title: 'a', action: { label: 'Go', onClick } })
    const press = (event = { defaultPrevented: false, preventDefault: () => {} }) => {
      const api = connectToaster(store, 'r', store.getState(), {}, plain)
      const toast = api.toasts[0]
      if (toast) (api.getActionProps(toast).onClick as (event: object) => void)(event)
    }
    draw()
    press({ defaultPrevented: true, preventDefault: () => {} })
    expect(onClick).not.toHaveBeenCalled()
    onClick.mockImplementationOnce((event) => {
      event.defaultPrevented = true
    })
    press()
    expect(store.getState().toasts[0]?.open).toBe(true)
    press()
    expect(store.getState().toasts[0]?.open).toBe(false)
    press()
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('knows its keys on any keyboard', () => {
    const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init)
    expect(isHotkey('Alt+T', press({ altKey: true, code: 'KeyT', key: '†' }))).toBe(true)
    expect(isHotkey('alt + t', press({ altKey: true, code: 'KeyT', key: 'е' }))).toBe(true)
    expect(isHotkey('Alt+T', press({ altKey: true, shiftKey: true, code: 'KeyT' }))).toBe(false)
    expect(isHotkey('Alt+T', press({ code: 'KeyT', key: 't' }))).toBe(false)
    expect(isHotkey('F8', press({ code: 'F8', key: 'F8' }))).toBe(true)
    expect(isHotkey('Ctrl+1', press({ ctrlKey: true, code: 'Digit1', key: '1' }))).toBe(true)
    // What a browser sends when it fills a form in.
    expect(isHotkey('Alt+T', new Event('keydown') as KeyboardEvent)).toBe(false)
  })
})
