<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage, AvatarRoot, useAvatar } from '@shapeon/vue/avatar'
import { Button } from '@shapeon/vue/button'
import { Input } from '@shapeon/vue/input'
import {
  Pagination,
  PaginationEllipsis,
  PaginationNext,
  PaginationPage,
  PaginationPages,
  PaginationPrevious,
  PaginationRoot,
  usePagination,
} from '@shapeon/vue/pagination'
import { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger, useTabs } from '@shapeon/vue/tabs'
import { type FunctionalComponent, h, ref } from 'vue'
import { brokenPhoto, drawing, photo, steps } from '../data'

const tabs = useTabs<string>({ defaultValue: null })
const avatar = useAvatar({ src: brokenPhoto, name: 'hook' })
const pagination = usePagination({ pageCount: 3, defaultPage: 9, label: 'Hook pages' })

/** What a router gives: a component that takes `href`. */
const RouterLink: FunctionalComponent = (_, { attrs, slots }) =>
  h('a', { 'data-router': '', ...attrs }, slots.default?.())

const step = ref<number | null>()
const shown = ref(steps)
const src = ref<string | undefined>(brokenPhoto)
const page = ref(1)
const busy = ref(false)

const follow = (event: MouseEvent) => {
  event.preventDefault()
  const link = (event.target as Element).closest('a[href]')
  if (link) page.value = Number(link.getAttribute('href')?.split('#')[1])
}
</script>

<template>
  <section aria-label="Navigation">
    <h2>Tabs, Avatar, Pagination</h2>
    <Tabs aria-label="Steps" :items="shown" @update:model-value="(value) => (step = value)">
      <template #item="{ item }">{{ item.label }} ({{ item.count }})</template>
    </Tabs>
    <Tabs v-model="step" aria-label="Same step" :items="steps">
      <template #content="{ item }"><b>{{ item.count }}</b></template>
    </Tabs>
    <div class="row">
      <Button @click="shown = steps.filter((item) => item.value !== 2)">Drop step</Button>
      <Button @click="step = null">No step</Button>
    </div>
    <TabsRoot default-value="the text" orientation="vertical" activation="manual" class="row">
      <TabsList aria-label="Editor">
        <TabsTrigger value="the text">Words</TabsTrigger>
        <TabsTrigger value="off" disabled>Off</TabsTrigger>
        <TabsTrigger value="the look">Look</TabsTrigger>
      </TabsList>
      <TabsContent value="the text" keep-mounted>
        <Input aria-label="Words in a panel" />
      </TabsContent>
      <TabsContent value="the look">Colors</TabsContent>
    </TabsRoot>
    <div v-bind="tabs.getRootProps()">
      <div v-bind="tabs.getListProps()" aria-label="Hook tabs">
        <button
          v-for="value in ['left', 'right']"
          :key="value"
          v-bind="tabs.getTriggerProps({ value })"
        >
          {{ value }}
        </button>
      </div>
      <div v-if="tabs.value" v-bind="tabs.getContentProps(tabs.value)">
        Panel on the {{ tabs.value }}
      </div>
    </div>
    <output data-testid="step">{{ JSON.stringify({ step }) }}</output>

    <div class="row">
      <Avatar :src="photo" name="Good Photo" :image-props="{ loading: 'lazy' }" />
      <Avatar :src="drawing" name="Drawn Photo" />
      <Avatar :src="src" name="Ali oʻgʻli Valiyev" />
      <Avatar name="Nobody" alt="">
        <template #fallback><i>?</i></template>
      </Avatar>
      <AvatarRoot :src="brokenPhoto" name="Çiğdem" class="square">
        <AvatarImage />
        <AvatarFallback />
      </AvatarRoot>
      <span v-bind="avatar.getRootProps()">
        <b v-if="avatar.status === 'error'" v-bind="avatar.getFallbackProps()">
          {{ avatar.initials }}
        </b>
        <img v-else v-bind="avatar.getImageProps()" />
      </span>
      <Button @click="src = photo">Right photo</Button>
      <Button @click="src = undefined">No photo</Button>
    </div>

    <Pagination v-model:page="page" :page-count="20" :disabled="busy" />
    <Button @click="busy = !busy">Toggle pages</Button>
    <Pagination
      label="Linked pages"
      :page-count="3"
      :page="page"
      href="?page={page}#{page}"
      :link-as="RouterLink"
      @click="follow"
    />
    <PaginationRoot
      label="Drawn pages"
      page-label="№ {page}"
      :page-count="9"
      :default-page="5"
      :siblings="0"
    >
      <PaginationPages v-slot="{ item }">
        <PaginationPage v-if="typeof item === 'number'" :page="item" :as="Button">
          № {{ item }}
        </PaginationPage>
        <PaginationEllipsis v-else>{{ item }}</PaginationEllipsis>
      </PaginationPages>
      <PaginationPrevious>←</PaginationPrevious>
      <PaginationNext>→</PaginationNext>
    </PaginationRoot>
    <nav v-bind="pagination.getRootProps()">
      <template v-for="item in pagination.items" :key="item">
        <button v-if="typeof item === 'number'" v-bind="pagination.getPageProps(item)">
          {{ item }}
        </button>
      </template>
    </nav>
    <output data-testid="page">{{ page }}</output>
  </section>
</template>
