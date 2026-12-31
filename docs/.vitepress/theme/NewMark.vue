<script setup lang="ts">
// "New" beside a part of a page that came after its component, while it is new:
// `## Swimlanes <New since="0.9.0" />`. The outline leaves it out, as it does the theme's badges.
import { useData } from 'vitepress'
import { computed } from 'vue'
import { isNew } from '../since'

const props = defineProps<{ since: string }>()
const { theme } = useData<{ version: string }>()
const shown = computed(() => isNew(props.since, theme.value.version))
</script>

<template>
  <span v-if="shown" class="VPBadge tip new-badge">New</span>
</template>
