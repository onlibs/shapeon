<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import {
  SortableList,
  SortableListContent,
  SortableListHandle,
  SortableListItem,
  SortableListLabel,
  SortableListRoot,
  type SortableMove,
  useSortableList,
} from '@shapeon/vue/sortable-list'
import { ref } from 'vue'

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
]
const colors = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
]
const steps = [
  { value: 'plan', label: 'Plan' },
  { value: 'build', label: 'Build' },
  { value: 'test', label: 'Test', disabled: true },
  { value: 'ship', label: 'Ship' },
]
const many = Array.from({ length: 24 }, (_, at) => ({ value: at + 1, label: `Row ${at + 1}` }))
const tasks = [
  { value: 'write', label: 'Write' },
  { value: 'read', label: 'Read' },
  { value: 'rest', label: 'Rest' },
]
const order = ref<string[]>(fruits.map((fruit) => fruit.value))
const move = ref<SortableMove | null>(null)
const sent = ref('')
const own = useSortableList({ items: tasks })
// Nothing goes to the first place, and Test stays where it is.
const notFirst = ({ to }: SortableMove) => to !== 0

function changed(next: string[], details: { move: SortableMove | null }) {
  order.value = next
  move.value = details.move
}
function send(event: Event) {
  sent.value = JSON.stringify(new FormData(event.currentTarget as HTMLFormElement).getAll('fruits'))
}
</script>

<template>
  <section aria-label="Sortables">
    <h2>SortableList</h2>
    <form data-testid="sortable-form" @submit.prevent="send">
      <SortableList
        label="Fruits"
        :items="fruits"
        :model-value="order"
        name="fruits"
        @update:model-value="changed"
      />
      <div class="row">
        <Button type="submit">Send order</Button>
        <Button type="reset">Reset order</Button>
      </div>
    </form>
    <output data-testid="sortable-state">{{
      JSON.stringify({ order, move: move && [move.value, move.from, move.to] })
    }}</output>
    <output data-testid="sortable-sent">{{ sent }}</output>
    <SortableList label="Row" :items="colors" orientation="horizontal" />
    <div dir="rtl">
      <SortableList label="Rtl row" :items="colors" orientation="horizontal" />
    </div>
    <SortableList label="Rules" :items="steps" :can-move="notFirst" />
    <SortableList label="Locked" :items="colors" disabled />
    <div class="sortable-scroll">
      <SortableList label="Long" :items="many" />
    </div>
    <SortableListRoot :api="own">
      <SortableListLabel>Tasks</SortableListLabel>
      <SortableListContent>
        <SortableListItem v-for="task in own.items" :key="task.value" :item="task">
          <SortableListHandle>⠿</SortableListHandle>
          {{ task.label }}
          <input :aria-label="`Note for ${task.label}`" />
        </SortableListItem>
      </SortableListContent>
    </SortableListRoot>
    <output data-testid="sortable-tasks">{{ JSON.stringify(own.value) }}</output>
  </section>
</template>
