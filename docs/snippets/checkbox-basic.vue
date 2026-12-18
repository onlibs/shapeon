<script setup lang="ts">
import { Checkbox } from '@shapeon/vue/checkbox'
import { ref } from 'vue'

const tasks = ['Write', 'Review', 'Ship']
const done = ref(['Write'])

function toggle(task: string, checked: boolean) {
  done.value = checked ? [...done.value, task] : done.value.filter((name) => name !== task)
}
</script>

<template>
  <div class="stack">
    <Checkbox
      :model-value="done.length === tasks.length"
      :indeterminate="done.length > 0 && done.length < tasks.length"
      @update:model-value="(checked: boolean) => (done = checked ? tasks : [])"
    >
      All tasks
    </Checkbox>
    <Checkbox
      v-for="task in tasks"
      :key="task"
      :model-value="done.includes(task)"
      @update:model-value="(checked: boolean) => toggle(task, checked)"
    >
      {{ task }}
    </Checkbox>
  </div>
</template>
