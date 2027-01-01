import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.doUnmock('react')
  vi.resetModules()
})

const inertIn = async (version: string) => {
  vi.resetModules()
  vi.doMock('react', async (actual) => ({ ...(await actual<typeof import('react')>()), version }))
  return (await import('./inert')).inert as unknown
}

it('inert: a word for React 18, which puts it on the page as it is, and a yes for React 19', async () => {
  expect(await inertIn('18.3.1')).toBe('')
  expect(await inertIn('19.0.0')).toBe(true)
  expect(await inertIn('20.1.0')).toBe(true)
})
