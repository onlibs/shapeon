<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { RatingGroup } from '@shapeon/vue/rating-group'
import { ref } from 'vue'

const rating = ref<number | null>(3.5)
</script>

<template>
  <Field label="Your rating">
    <RatingGroup v-model="rating" name="rating" allow-half />
  </Field>
</template>
