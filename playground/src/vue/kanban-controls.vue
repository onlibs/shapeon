<script setup lang="ts">
import { Kanban, type KanbanColumnValue, type KanbanMove } from '@shapeon/vue/kanban'
import { ref } from 'vue'

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const tasks = [
  { value: 'a', label: 'Alpha', column: 'todo' },
  { value: 'b', label: 'Bravo', column: 'todo' },
  { value: 'c', label: 'Charlie', column: 'todo' },
  { value: 'd', label: 'Delta', column: 'doing' },
  { value: 'e', label: 'Echo', column: 'done' },
]

/** A move as the state output shows it. */
const shortMove = (move: KanbanMove | null) =>
  move &&
  (move.type === 'card'
    ? [move.value, `${move.from.column}:${move.from.index}`, `${move.to.column}:${move.to.index}`]
    : [move.value, move.from, move.to])

const board = ref<KanbanColumnValue[]>([])
const move = ref<KanbanMove | null>(null)
const fail = ref(false)
// Moves wait for the answer until the button gives it: a test reads the board in between.
const answers: (() => void)[] = []
const answer = () => {
  for (const one of answers.splice(0)) one()
}
const changed = (next: KanbanColumnValue[], details: { move: KanbanMove | null }) => {
  board.value = next
  move.value = details.move
}
const onMove = () =>
  fail.value ? new Promise((_, reject) => answers.push(() => reject(new Error('no')))) : undefined
</script>

<template>
  <section aria-label="Boards">
    <h2>Kanban</h2>
    <label><input v-model="fail" type="checkbox" /> Moves fail</label>
    <button type="button" @click="answer">Answer moves</button>
    <Kanban
      label="Sprint"
      :columns="stages"
      :cards="tasks"
      :model-value="board.length ? board : undefined"
      :on-move="onMove"
      @update:model-value="changed"
    />
    <output data-testid="kanban-state">{{
      JSON.stringify({
        board: board.map(({ column, cards }) => `${column}:${cards.join(',')}`),
        move: shortMove(move),
      })
    }}</output>
    <Kanban label="Locked board" :columns="stages" :cards="tasks" disabled />
  </section>
</template>
