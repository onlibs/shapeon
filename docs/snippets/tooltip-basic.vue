<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Tooltip } from '@shapeon/vue/tooltip'
</script>

<template>
  <div class="row">
    <Tooltip :as="Button" content="Copies the address of this page">Copy link</Tooltip>
  </div>
</template>
