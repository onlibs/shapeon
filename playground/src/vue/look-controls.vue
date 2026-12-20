<script setup lang="ts">
// The components that are only a look: the same DOM as in React.
import { Button } from '@shapeon/vue/button'
import { Card, CardRoot, CardTitle } from '@shapeon/vue/card'
import { EmptyState } from '@shapeon/vue/empty-state'
import { Skeleton } from '@shapeon/vue/skeleton'
import { Tag } from '@shapeon/vue/tag'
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
      <Skeleton style="inline-size: 4rem" />
      <EmptyState description="Later">
        <template #icon>∅</template>
        <Button>Add</Button>
      </EmptyState>
      <EmptyState title="" />
    </div>
  </section>
</template>
