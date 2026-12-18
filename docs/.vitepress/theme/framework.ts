// The framework that a reader chose. Code tabs labelled with its name switch together on every
// page, blocks for the others hide (`<Fw only="vue">`), and the choice is kept. The frameworks
// are listed once, in docs/frameworks.json: a new adapter is one more line there.
import { ref } from 'vue'
import frameworks from '../../frameworks.json'

export type Framework = string

export const FRAMEWORKS: readonly { key: Framework; label: string }[] = frameworks
const KEY = 'shapeon-framework'
const first = FRAMEWORKS[0]?.key ?? 'react'

export const framework = ref<Framework>(first)

function stored(): Framework {
  try {
    const value = localStorage.getItem(KEY)
    return FRAMEWORKS.some((item) => item.key === value) ? (value as Framework) : first
  } catch {
    return first
  }
}

/**
 * Turn every code group on the page to the chosen tab, as VitePress does on a click: the tab's
 * input is checked and the block at its place is shown. Not with a click, which also scrolls the
 * tab into view: the page would jump to the last group.
 */
export function syncCodeGroups(): void {
  const label = FRAMEWORKS.find((item) => item.key === framework.value)?.label
  if (!label) return
  for (const tab of document.querySelectorAll<HTMLLabelElement>('.vp-code-group .tabs label')) {
    if (tab.getAttribute('data-title') !== label) continue
    const input = document.getElementById(tab.htmlFor)
    const group = tab.closest('.vp-code-group')
    if (!(input instanceof HTMLInputElement) || input.checked || !group) continue
    const blocks = Array.from(group.querySelector('.blocks')?.children ?? [])
    const shown = blocks[Array.from(group.querySelectorAll('.tabs input')).indexOf(input)]
    if (!shown) continue
    input.checked = true
    for (const block of blocks) block.classList.toggle('active', block === shown)
  }
}

export function setFramework(next: Framework): void {
  framework.value = next
  document.documentElement.dataset.framework = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  syncCodeGroups()
}

/**
 * In the browser, after hydration: read the choice. Before it the page must match the server's
 * HTML, which has the first framework; CSS has shown the chosen blocks since the first paint.
 */
export function readFramework(): void {
  framework.value = stored()
  document.documentElement.dataset.framework = framework.value
  syncCodeGroups()
}

/** In the browser, once: follow clicks on the code tabs. */
export function startFramework(): void {
  document.addEventListener('click', (event) => {
    const tab = (event.target as Element | null)?.closest?.('.vp-code-group .tabs label')
    const title = tab?.getAttribute('data-title')
    const next = FRAMEWORKS.find((item) => item.label === title)?.key
    // After VitePress has switched the clicked group.
    if (next && next !== framework.value) requestAnimationFrame(() => setFramework(next))
  })
}
