<script setup lang="ts">
// The home page under the hero: Shapeon's components at a glance, what it gives, one behaviour
// in two looks, and an assistant that writes it. Everything shown is made of Shapeon and works.
import FeaturesBento from './FeaturesBento.vue'
import ShowAI from './ShowAI.vue'
import ShowLooks from './ShowLooks.vue'
import ShowMarquee from './ShowMarquee.vue'
</script>

<template>
  <div class="showcase vp-raw">
    <section aria-labelledby="home-components">
      <h2 id="home-components">44 components, one look</h2>
      <p>Point at a row to stop it. Every piece in it works.</p>
      <ShowMarquee />
    </section>

    <section aria-labelledby="home-gives">
      <h2 id="home-gives">What you get</h2>
      <p>Behaviour, accessibility and forms done once, on one core, for every framework.</p>
      <FeaturesBento />
    </section>

    <section aria-labelledby="home-looks">
      <h2 id="home-looks">One behaviour, any look</h2>
      <p>The same components, twice: the kit on the left, yours on the right. Change yours, move the line, copy the CSS.</p>
      <ShowLooks />
      <a class="more" href="/guide/kit#make-it-yours">Every token of the kit →</a>
    </section>

    <section aria-labelledby="home-ai">
      <h2 id="home-ai">Your assistant writes it right</h2>
      <p>llms.txt and an MCP server: it writes Shapeon from the docs, not from a guess.</p>
      <ShowAI />
    </section>
  </div>
</template>

<style>
/* What goes out to the screen's edges (100vw, with the scrollbar in it) makes no sideways scroll. */
.VPHome {
  overflow-x: clip;
}
</style>

<style scoped>
.more {
  justify-self: center;
  margin-block-start: 24px;
  font-weight: 600;
}
.showcase {
  display: grid;
  gap: 128px;
  max-inline-size: 1152px;
  margin: 80px auto 96px;
  padding-inline: 24px;
}
section {
  display: grid;
  gap: 8px;
}
h2,
section > p {
  justify-self: center;
  text-align: center;
}
h2 {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 32px;
  line-height: 1.2;
  letter-spacing: -0.02em;
}
section > p {
  max-inline-size: 36rem;
  margin: 0 0 40px;
  color: var(--vp-c-text-2);
}
</style>
