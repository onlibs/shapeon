// The framework that a reader chose: React or Vue. Code tabs labelled with it switch together
// on every page, blocks for the other one hide (`<Fw only="vue">`), and the choice is kept.
import { ref } from 'vue'

export type Framework = 'react' | 'vue'

const KEY = 'shapeon-framework'
const TITLES: Record<Framework, string> = { react: 'React', vue: 'Vue' }

export const framework = ref<Framework>('react')

function stored(): Framework {
  try {
    return localStorage.getItem(KEY) === 'vue' ? 'vue' : 'react'
  } catch {
    return 'react'
  }
}

/** Turn every code group on the page to the chosen tab, through VitePress's own click. */
export function syncCodeGroups(): void {
  const title = TITLES[framework.value]
  for (const label of document.querySelectorAll<HTMLLabelElement>(
    `.vp-code-group .tabs label[data-title="${title}"]`,
  )) {
    const input = document.getElementById(label.htmlFor)
    if (input instanceof HTMLInputElement && !input.checked) input.click()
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
 * HTML, which has React; CSS has shown the chosen blocks since the first paint.
 */
export function readFramework(): void {
  framework.value = stored()
  document.documentElement.dataset.framework = framework.value
  syncCodeGroups()
}

/** In the browser, once: follow clicks on the code tabs. */
export function startFramework(): void {
  document.addEventListener('click', (event) => {
    const label = (event.target as Element | null)?.closest?.('.vp-code-group .tabs label')
    const title = label?.getAttribute('data-title')
    const next = (Object.keys(TITLES) as Framework[]).find((key) => TITLES[key] === title)
    // After VitePress has switched the clicked group.
    if (next && next !== framework.value) requestAnimationFrame(() => setFramework(next))
  })
}
