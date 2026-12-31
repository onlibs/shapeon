<script setup lang="ts">
import {
  Kanban,
  type KanbanColumnValue,
  type KanbanMove,
  type KanbanNewCard,
  type KanbanPlace,
} from '@shapeon/vue/kanban'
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

const people = [
  { value: 'ann', label: 'Ann' },
  { value: 'bob', label: 'Bob' },
]
const teamTasks = [
  { value: 'l', label: 'Lima', column: 'todo', lane: 'ann' },
  { value: 'm', label: 'Mike', column: 'todo', lane: 'ann' },
  { value: 'n', label: 'November', column: 'doing', lane: 'ann' },
  { value: 'o', label: 'Oscar', column: 'todo', lane: 'bob' },
  { value: 'p', label: 'Papa', column: 'done', lane: 'bob' },
]

// A long column, drawn in part.
const backlogColumns = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'next', label: 'Next' },
]
const backlogTasks = [
  ...Array.from({ length: 1000 }, (_, at) => ({
    value: `t${at + 1}`,
    label: `Task ${at + 1}`,
    column: 'backlog',
  })),
  { value: 'n1', label: 'Next one', column: 'next' },
]

// Cards picked and moved together.
const pickStages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]
const pickTasks = [
  { value: 'q', label: 'Quebec', column: 'todo' },
  { value: 'r', label: 'Romeo', column: 'todo' },
  { value: 's', label: 'Sierra', column: 'todo' },
  { value: 't', label: 'Tango', column: 'doing' },
  { value: 'u', label: 'Uniform', column: 'done' },
]

/** A place as the state output shows it: `todo:0`, or with a lane `ann/todo:0`. */
const shortPlace = (place: KanbanPlace) =>
  `${place.lane === undefined ? '' : `${place.lane}/`}${place.column}:${place.index}`

/** A move as the state output shows it. */
const shortMove = (move: KanbanMove | null) =>
  move &&
  (move.type === 'cards'
    ? [move.values, move.from.map(shortPlace), move.to.map(shortPlace)]
    : move.type === 'card'
      ? [move.value, shortPlace(move.from), shortPlace(move.to)]
      : [move.value, move.from, move.to])

/** A board as the state output shows it: each part of a column, `ann/todo:l,m` with a lane. */
const shortBoard = (board: KanbanColumnValue[]) =>
  board.map(
    ({ column, lane, cards }) =>
      `${lane === undefined ? '' : `${lane}/`}${column}:${cards.join(',')}`,
  )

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

const team = ref<KanbanColumnValue[]>([])
const teamMove = ref<KanbanMove | null>(null)
const collapsed = ref<string[]>([])
const teamChanged = (next: KanbanColumnValue[], details: { move: KanbanMove | null }) => {
  team.value = next
  teamMove.value = details.move
}

const backlogSizes = ref<number[]>([])
const backlogMove = ref<KanbanMove | null>(null)
const backlogChanged = (next: KanbanColumnValue[], details: { move: KanbanMove | null }) => {
  backlogSizes.value = next.map((part) => part.cards.length)
  backlogMove.value = details.move
}

const pick = ref<KanbanColumnValue[]>([])
const pickMove = ref<KanbanMove | null>(null)
const picked = ref<string[]>([])
const pickChanged = (next: KanbanColumnValue[], details: { move: KanbanMove | null }) => {
  pick.value = next
  pickMove.value = details.move
}

// Cards added under a column: Doing takes one card in all, and has it.
const addStages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 1 },
  { value: 'done', label: 'Done' },
]
const addCards = ref([
  { value: 'v', label: 'Victor', column: 'todo', lane: 'ann' },
  { value: 'w', label: 'Whiskey', column: 'doing', lane: 'bob' },
])
const added = ref<KanbanNewCard | null>(null)
const addsFail = ref(false)
// A failing add waits for the answer until the button gives it: a test reads the form in between.
const addAnswers: (() => void)[] = []
const answerAdds = () => {
  for (const one of addAnswers.splice(0)) one()
}
const onAdd = (card: KanbanNewCard) => {
  added.value = card
  if (addsFail.value)
    return new Promise((_, reject) => addAnswers.push(() => reject(new Error('no'))))
  addCards.value = [
    ...addCards.value,
    {
      value: `new${addCards.value.length}`,
      label: card.text,
      column: String(card.column),
      lane: String(card.lane),
    },
  ]
  return undefined
}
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
        board: shortBoard(board),
        move: shortMove(move),
      })
    }}</output>
    <Kanban label="Locked board" :columns="stages" :cards="tasks" disabled />
    <Kanban
      v-model:collapsedLanes="collapsed"
      label="Team"
      :columns="stages"
      :cards="teamTasks"
      :lanes="people"
      :model-value="team.length ? team : undefined"
      @update:model-value="teamChanged"
    />
    <output data-testid="team-state">{{
      JSON.stringify({ board: shortBoard(team), move: shortMove(teamMove), collapsed })
    }}</output>
    <Kanban
      label="Backlog board"
      :columns="backlogColumns"
      :cards="backlogTasks"
      virtual
      @update:model-value="backlogChanged"
    />
    <output data-testid="backlog-state">{{
      JSON.stringify({ sizes: backlogSizes, move: shortMove(backlogMove) })
    }}</output>
    <Kanban
      v-model:selected="picked"
      label="Pick board"
      :columns="pickStages"
      :cards="pickTasks"
      multiple
      :model-value="pick.length ? pick : undefined"
      @update:model-value="pickChanged"
    />
    <output data-testid="pick-state">{{
      JSON.stringify({ board: shortBoard(pick), move: shortMove(pickMove), selected: picked })
    }}</output>
    <label><input v-model="addsFail" type="checkbox" /> Adds fail</label>
    <button type="button" @click="answerAdds">Answer adds</button>
    <Kanban label="Add board" :columns="addStages" :cards="addCards" :lanes="people" @add="onAdd" />
    <output data-testid="add-state">{{
      JSON.stringify({
        cards: addCards.map((card) => `${card.lane}/${card.column}:${card.label}`),
        added,
      })
    }}</output>
  </section>
</template>
