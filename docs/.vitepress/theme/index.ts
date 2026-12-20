import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, nextTick } from 'vue'
import FrameworkBlock from './FrameworkBlock.vue'
import FrameworkMemory from './FrameworkMemory.vue'
import { startFramework, syncCodeGroups } from './framework'
import KitThemes from './KitThemes.vue'
import { setKitTheme, storedKitTheme } from './kit'
import LiveDemo from './LiveDemo.vue'
import '@shapeon/kit/kit.css'
import './brand.css'
import './demo.css'

export default {
  extends: DefaultTheme,
  // Shapeon is for any framework: no switch in the bar. The code tabs choose, for every page.
  Layout: () => h(DefaultTheme.Layout, null, { 'layout-bottom': () => h(FrameworkMemory) }),
  enhanceApp({ app, router }) {
    // Short names: pages use them often.
    app.component('Demo', LiveDemo)
    app.component('Fw', FrameworkBlock)
    app.component('KitThemes', KitThemes)
    if (typeof window === 'undefined') return
    startFramework()
    setKitTheme(storedKitTheme())
    // After the new page is in place: VitePress swaps it only after onAfterPageLoad.
    router.onAfterRouteChange = () => nextTick(syncCodeGroups)
  },
} satisfies Theme
