<script setup lang="ts">
// Copy page, beside the title of every page: the page's text as Markdown, the file that its
// <link rel="alternate"> names and docs/scripts/llms.mjs writes at build, to paste into an
// assistant. Beside it a menu: the Markdown itself, or the page opened in an assistant.
import { Button } from '@shapeon/vue/button'
import { Menu } from '@shapeon/vue/menu'
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, ref } from 'vue'
import { site } from '../seo'

const { page } = useData()
const path = computed(() => `/${page.value.relativePath}`)
const state = ref<'idle' | 'copying' | 'copied' | 'failed'>('idle')
const words = { idle: 'Copy page', copying: 'Copying…', copied: 'Copied', failed: 'Not copied' }
let timer: ReturnType<typeof setTimeout> | undefined
/** False once the page is left: a copy still under way then changes nothing. */
let alive = true

const text = async () => {
  const response = await fetch(path.value)
  if (!response.ok) throw new Error(`${path.value}: ${response.status}`)
  return response.text()
}

/** A write the browser never answers (no permission, no focus) ends here instead of hanging. */
const within = async <T>(work: Promise<T>, ms: number) => {
  let limit: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, reject) => {
    limit = setTimeout(() => reject(new Error('timed out')), ms)
  })
  try {
    return await Promise.race([work, late])
  } finally {
    clearTimeout(limit)
  }
}

const copy = async () => {
  if (state.value === 'copying') return
  // The last copy's word goes back to "Copy page" no more: this one decides.
  clearTimeout(timer)
  state.value = 'copying'
  try {
    // Safari lets a page write to the clipboard only in the click itself, not after a fetch has
    // been waited for: given a promise, the write starts now and its text comes when it is there.
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const blob = text().then((markdown) => new Blob([markdown], { type: 'text/plain' }))
      await within(navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]), 4000)
    } else {
      await within(
        text().then((markdown) => navigator.clipboard.writeText(markdown)),
        4000,
      )
    }
    if (!alive) return
    state.value = 'copied'
  } catch {
    if (!alive) return
    state.value = 'failed'
  }
  timer = setTimeout(() => {
    state.value = 'idle'
  }, 2000)
}
onBeforeUnmount(() => {
  alive = false
  clearTimeout(timer)
})

const items = [
  { value: 'view', label: 'View as Markdown' },
  { value: 'chatgpt', label: 'Open in ChatGPT' },
  { value: 'claude', label: 'Open in Claude' },
] as const

const open = (value: (typeof items)[number]['value']) => {
  const markdown = `${site}${path.value}`
  const ask = encodeURIComponent(`Read ${markdown} so I can ask you questions about it.`)
  const to = {
    view: path.value,
    chatgpt: `https://chatgpt.com/?q=${ask}`,
    claude: `https://claude.ai/new?q=${ask}`,
  }[value]
  window.open(to, '_blank', 'noopener')
}
</script>

<template>
  <div class="copy-page" role="group" aria-label="This page as Markdown">
    <!-- aria-disabled, not disabled: a button that is disabled loses the keyboard's focus. -->
    <Button data-size="sm" :aria-disabled="state === 'copying'" @click="copy">{{ words[state] }}</Button>
    <Menu
      :as="Button"
      :items="items"
      placement="bottom-end"
      data-size="sm"
      aria-label="More ways to use this page"
      @select="open"
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </Menu>
    <span class="said" aria-live="polite">{{ state === 'copied' ? 'The page is copied as Markdown.' : state === 'failed' ? 'The page could not be copied.' : '' }}</span>
  </div>
</template>

<style scoped>
/* Beside the page's title, on its right; the title's words flow round it. The title is
   positioned (for its anchor link) and would lie over a plain float and take its clicks. */
.copy-page {
  position: relative;
  z-index: 1;
  float: right;
  display: flex;
  gap: 4px;
  margin: 4px 0 12px 16px;
}
/* On a narrow screen, above the title on a line of its own: the title keeps the whole width. */
@media (max-width: 480px) {
  .copy-page {
    float: none;
    justify-content: flex-end;
    margin: 0 0 12px;
  }
}
.said {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
