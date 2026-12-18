<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { MaskInput } from '@shapeon/vue/mask-input'
import { ref } from 'vue'

const phone = ref<string | null>('')
</script>

<template>
  <div>
    <Field label="Phone" description="A number in Uzbekistan.">
      <MaskInput
        v-model="phone"
        mask="+998 (##) ###-##-##"
        name="phone"
        placeholder="+998 (__) ___-__-__"
      />
    </Field>
    <output>value: {{ JSON.stringify(phone) }}</output>
  </div>
</template>
