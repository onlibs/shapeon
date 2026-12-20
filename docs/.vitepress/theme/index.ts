import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, nextTick } from 'vue'
import FrameworkBlock from './FrameworkBlock.vue'
import FrameworkSwitch from './FrameworkSwitch.vue'
import { startFramework, syncCodeGroups } from './framework'
import KitThemes from './KitThemes.vue'
import { setKitTheme, storedKitTheme } from './kit'
import LiveDemo from './LiveDemo.vue'
import '@shapeon/kit/kit.css'
import './brand.css'
import './demo.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'nav-bar-content-after': () => h(FrameworkSwitch) }),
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
