<script setup lang="ts">
// What Shapeon gives: cards of two sizes, each with a small picture of what it says.
import { en, ru, uz } from '@shapeon/vue/texts'
import { computed } from 'vue'
import FeatureText from './FeatureText.vue'
import { type Feature, features, sizes } from './features'

const of = (key: Feature['key']) => features.find((feature) => feature.key === key) as Feature
const largest = Math.max(...sizes.map((size) => size.kb))
const bars = computed(() => sizes.map((size) => ({ ...size, share: size.kb / largest })))
const colours = ['#18181b', '#2563eb', '#15803d', '#7c3aed', '#c2410c', '#e11d48']
// The components' own words, read from the texts they use: not written here a second time.
const languages = [
  { code: 'EN', texts: en },
  { code: 'UZ', texts: uz },
  { code: 'RU', texts: ru },
].map(({ code, texts }) => ({
  code,
  words: [texts.steps.prev, texts.steps.next, texts.cascadeSelect.placeholder],
}))
</script>

<template>
  <div class="bento">
    <article class="card wide">
      <div class="picture code">
        <div><span class="muted">// the usual case</span></div>
        <div>&lt;<b>Select</b> label="City" :items="cities" /&gt;</div>
        <div class="gap"><span class="muted">// your own markup</span></div>
        <div>&lt;<b>SelectRoot</b>&gt; &lt;<b>SelectTrigger</b> /&gt; &lt;<b>SelectContent</b>&gt;…</div>
      </div>
      <h3>{{ of('parts').title }}</h3>
      <FeatureText :text="of('parts').text" />
    </article>

    <article class="card wide">
      <div class="picture keys" aria-hidden="true">
        <kbd>Tab</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>Enter</kbd><kbd>Esc</kbd>
        <span class="badge">axe · 0 issues</span>
      </div>
      <h3>{{ of('access').title }}</h3>
      <FeatureText :text="of('access').text" />
    </article>

    <article class="card">
      <div class="picture pairs" aria-hidden="true">
        <div><code>city</code><span>Tashkent</span></div>
        <div><code>day</code><span>2026-12-31</span></div>
        <div><code>time</code><span>14:30</span></div>
      </div>
      <h3>{{ of('forms').title }}</h3>
      <FeatureText :text="of('forms').text" />
    </article>

    <article class="card">
      <svg class="picture core" viewBox="0 0 220 90" aria-hidden="true">
        <path d="M45 22 C 90 22, 90 45, 110 45 M45 68 C 90 68, 90 45, 110 45" />
        <path class="next" d="M126 45 H 160" />
        <circle cx="110" cy="45" r="16" />
        <text x="110" y="49">core</text>
        <text x="24" y="26" class="side">React</text>
        <text x="24" y="72" class="side">Vue</text>
        <!-- Only the adapters there are are named; the next one is a place, not a promise. -->
        <text x="190" y="49" class="side later">next</text>
      </svg>
      <h3>{{ of('core').title }}</h3>
      <FeatureText :text="of('core').text" />
    </article>

    <article class="card">
      <div class="picture html" aria-hidden="true">
        <div>&lt;button role="combobox"</div>
        <div>&nbsp;&nbsp;aria-expanded="false"&gt;</div>
        <div>&nbsp;&nbsp;Tashkent&lt;/button&gt;</div>
        <span class="badge">no hydration warnings</span>
      </div>
      <h3>{{ of('server').title }}</h3>
      <FeatureText :text="of('server').text" />
    </article>

    <article class="card">
      <div class="picture words" aria-hidden="true">
        <div v-for="language in languages" :key="language.code">
          <b>{{ language.code }}</b>
          <span v-for="word in language.words" :key="word">{{ word }}</span>
        </div>
      </div>
      <h3>{{ of('language').title }}</h3>
      <FeatureText :text="of('language').text" />
    </article>

    <article class="card">
      <div class="picture look" aria-hidden="true">
        <span v-for="colour in colours" :key="colour" class="dot" :style="{ background: colour }" />
        <span class="modes"><i class="light" /><i class="dark" /></span>
      </div>
      <h3>{{ of('look').title }}</h3>
      <FeatureText :text="of('look').text" />
    </article>

    <article class="card">
      <div class="picture bars" aria-hidden="true">
        <div v-for="bar in bars" :key="bar.name" class="bar">
          <span class="name">{{ bar.name }}</span>
          <span class="track"><i :style="{ inlineSize: `${Math.max(bar.share * 100, 3)}%` }" /></span>
          <span class="kb">{{ bar.kb }} kB</span>
        </div>
      </div>
      <h3>{{ of('small').title }}</h3>
      <FeatureText :text="of('small').text" />
    </article>
  </div>
</template>

<style scoped>
.bento {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
}
.card {
  grid-column: span 2;
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 22px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: linear-gradient(180deg, var(--vp-c-bg-soft), var(--vp-c-bg));
}
.card.wide {
  grid-column: span 3;
}
h3 {
  margin: 4px 0 0;
  font-size: 16px;
}
.picture {
  min-block-size: 110px;
  margin-block-end: 6px;
  padding: 14px;
  border-radius: 14px;
  background: var(--vp-c-bg);
  box-shadow: inset 0 0 0 1px var(--vp-c-divider);
}
.code,
.html {
  display: grid;
  align-content: center;
  gap: 2px;
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  white-space: nowrap;
  overflow: hidden;
}
/* A line wider than its card ends in an ellipsis, so it is seen to go on. */
.code > div,
.html > div {
  overflow: hidden;
  text-overflow: ellipsis;
}
.code b {
  color: var(--vp-c-text-1);
}
.muted {
  color: var(--vp-c-text-3);
}
.gap {
  margin-block-start: 8px;
}
.keys {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.keys kbd {
  padding: 6px 10px;
  border: 1px solid var(--vp-c-divider);
  border-block-end-width: 3px;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
}
.badge {
  margin-inline-start: auto;
  padding: 3px 10px;
  border-radius: 999px;
  background: color-mix(in oklab, #22c55e 16%, transparent);
  color: light-dark(#15803d, #86efac);
  font-size: 12px;
  font-weight: 600;
}
.html {
  position: relative;
}
.html .badge {
  justify-self: start;
  margin: 8px 0 0;
}
.pairs {
  display: grid;
  align-content: center;
  gap: 6px;
}
.pairs div {
  display: flex;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
}
.core {
  /* Its padding inside its width: else the picture stands out of its card. */
  box-sizing: border-box;
  inline-size: 100%;
}
.core path {
  fill: none;
  stroke: var(--vp-c-divider);
  stroke-width: 1.5;
  stroke-dasharray: 4 4;
}
.core circle {
  fill: var(--vp-c-text-1);
}
.core text {
  fill: var(--vp-c-bg);
  font-size: 9px;
  font-weight: 700;
  text-anchor: middle;
}
.core text.side {
  fill: var(--vp-c-text-2);
  font-size: 11px;
  font-weight: 600;
}
.core text.later {
  fill: var(--vp-c-text-3);
  font-weight: 400;
}
.core path.next {
  opacity: 0.5;
}
.words {
  display: grid;
  align-content: center;
  gap: 6px;
}
.words div {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
}
.words b {
  inline-size: 26px;
  color: var(--vp-c-text-3);
  font-size: 11px;
}
.words span {
  padding: 3px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 7px;
  background: var(--vp-c-bg-soft);
}
.look {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.dot {
  inline-size: 22px;
  block-size: 22px;
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--vp-c-bg), 0 0 0 4px var(--vp-c-divider);
}
.modes {
  display: flex;
  margin-inline-start: auto;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--vp-c-divider);
}
.modes i {
  inline-size: 36px;
  block-size: 36px;
}
.modes .light {
  background: #fff;
}
.modes .dark {
  background: #18181b;
}
.bars {
  display: grid;
  align-content: center;
  gap: 6px;
}
.bar {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr) 56px;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}
.bar .name {
  color: var(--vp-c-text-2);
}
.bar .kb {
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.track {
  block-size: 8px;
  border-radius: 999px;
  background: var(--vp-c-default-soft);
  overflow: hidden;
}
.track i {
  display: block;
  block-size: 100%;
  border-radius: inherit;
  background: var(--vp-c-text-1);
}
@media (max-width: 860px) {
  .card,
  .card.wide {
    grid-column: span 6;
  }
}
</style>
