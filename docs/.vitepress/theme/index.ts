import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { defineAsyncComponent, h, nextTick } from 'vue'
import CopyPage from './CopyPage.vue'
import FrameworkBlock from './FrameworkBlock.vue'
import FrameworkMemory from './FrameworkMemory.vue'
import { startFramework, syncCodeGroups } from './framework'
import HeroBackdrop from './hero/HeroBackdrop.vue'
import KitThemes from './KitThemes.vue'
import { setKitTheme, storedKitTheme } from './kit'
import LiveConfigurator from './LiveConfigurator.vue'
import LiveDemo from './LiveDemo.vue'
import NewMark from './NewMark.vue'
import '@shapeon/kit/kit.css'
import './brand.css'
import './demo.css'

/** Its own chunk: the components the home page shows load on the home page only. */
const HomeShowcase = defineAsyncComponent(() => import('./showcase/HomeShowcase.vue'))

export default {
  extends: DefaultTheme,
  // Shapeon is for any framework: no switch in the bar. The code tabs choose, for every page.
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(FrameworkMemory),
      // Beside every page's title: the page as Markdown, for an assistant.
      'doc-before': () => h(CopyPage),
      // The live background of the home page; the mark sits where a hero image would.
      'home-hero-before': () => h(HeroBackdrop),
      'home-hero-image': () => h('div', { class: 'hero-anchor' }),
      // Shapeon's components as pieces of real apps, between the hero and the features.
      'home-features-before': () => h(HomeShowcase),
    }),
  enhanceApp({ app, router }) {
    // Short names: pages use them often.
    app.component('Demo', LiveDemo)
    app.component('Configurator', LiveConfigurator)
    app.component('Fw', FrameworkBlock)
    app.component('KitThemes', KitThemes)
    app.component('New', NewMark)
    // The place at the end of the home page where its live background ends in the word Shapeon.
    app.component('HeroFinale', () => h('div', { class: 'hero-finale', 'aria-hidden': 'true' }))
    if (typeof window === 'undefined') return
    startFramework()
    setKitTheme(storedKitTheme())
    // After the new page is in place: VitePress swaps it only after onAfterPageLoad.
    router.onAfterRouteChange = () => nextTick(syncCodeGroups)
  },
} satisfies Theme
