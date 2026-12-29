<script setup lang="ts">
// The components that are only a look: the same DOM as in React.
import { Button } from '@shapeon/vue/button'
import { Card, CardRoot, CardTitle } from '@shapeon/vue/card'
import { EmptyState } from '@shapeon/vue/empty-state'
import { Skeleton } from '@shapeon/vue/skeleton'
import { Tag } from '@shapeon/vue/tag'
import { ref } from 'vue'

const cities = ref(['Toshkent', 'Samarqand', 'Buxoro'])
// Taken out after a pretend request, as an app that asks a server first.
const later = ref(['Andijon', 'Namangan'])
const dropLater = (city: string) =>
  setTimeout(() => (later.value = later.value.filter((c) => c !== city)), 300)
</script>

<template>
  <section aria-label="Looks">
    <h2>Card, Tag, Skeleton, EmptyState</h2>
    <div class="row">
      <Card title="Order" description="Three items">
        Body
        <template #footer><Button>Open</Button></template>
      </Card>
      <CardRoot as="article">
        <CardTitle as="h3">Parts</CardTitle>
      </CardRoot>
      <Tag>Draft</Tag>
      <Tag type="success">Paid</Tag>
      <div class="row" data-testid="later-tags">
        <Tag v-for="city in later" :key="city" @remove="dropLater(city)">{{ city }}</Tag>
      </div>
      <div class="row" data-testid="removable-tags">
        <Tag v-for="city in cities" :key="city" @remove="cities = cities.filter((c) => c !== city)">
          {{ city }}
        </Tag>
      </div>
      <Skeleton style="inline-size: 4rem" />
      <Skeleton animation="wave" style="inline-size: 4rem" />
      <!-- A word the kit does not know: it pulses. -->
      <Skeleton :animation="'zigzag' as never" style="inline-size: 4rem" />
      <EmptyState description="Later">
        <template #icon>∅</template>
        <Button>Add</Button>
      </EmptyState>
      <EmptyState title="" />
    </div>
  </section>
</template>
