import { onBeforeUnmount, onMounted, type Ref } from 'vue'

const headings = 'h1, h2, h3, h4, h5, h6'

/**
 * Headings inside an example belong to it, not to the page: a board names its columns with an
 * `<h3>`. The theme builds the page's outline from every heading with an id and leaves out those
 * marked `ignore-header`; an example's are marked so, also the ones it draws later.
 */
export function useOwnHeadings(root: Ref<HTMLElement | null>): void {
  let observer: MutationObserver | undefined
  const mark = () => {
    for (const heading of root.value?.querySelectorAll(headings) ?? [])
      heading.classList.add('ignore-header')
  }
  onMounted(() => {
    mark()
    if (!root.value) return
    observer = new MutationObserver(mark)
    observer.observe(root.value, { childList: true, subtree: true })
  })
  onBeforeUnmount(() => observer?.disconnect())
}
