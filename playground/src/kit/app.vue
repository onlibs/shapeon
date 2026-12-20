<script setup lang="ts">
import { Alert } from '@shapeon/vue/alert'
import { Avatar } from '@shapeon/vue/avatar'
import { Breadcrumbs } from '@shapeon/vue/breadcrumbs'
import { Button } from '@shapeon/vue/button'
import { Checkbox } from '@shapeon/vue/checkbox'
import { CheckboxGroup } from '@shapeon/vue/checkbox-group'
import { Combobox } from '@shapeon/vue/combobox'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { DatePicker } from '@shapeon/vue/date-picker'
import { Dialog } from '@shapeon/vue/dialog'
import { Field } from '@shapeon/vue/field'
import { FileUpload } from '@shapeon/vue/file-upload'
import { Input } from '@shapeon/vue/input'
import { MaskInput } from '@shapeon/vue/mask-input'
import { Menu } from '@shapeon/vue/menu'
import { MultiSelect } from '@shapeon/vue/multi-select'
import { NumberInput } from '@shapeon/vue/number-input'
import { Pagination } from '@shapeon/vue/pagination'
import { PinInput } from '@shapeon/vue/pin-input'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { Select } from '@shapeon/vue/select'
import { Switch } from '@shapeon/vue/switch'
import { Tabs } from '@shapeon/vue/tabs'
import { Textarea } from '@shapeon/vue/textarea'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
import { Toaster, toaster } from '@shapeon/vue/toast'
import { Tooltip } from '@shapeon/vue/tooltip'
import { ref, watchEffect } from 'vue'

const looks = [
  { value: 'neutral', label: 'Neytral' },
  { value: 'soft', label: 'Yumshoq' },
  { value: 'corporate', label: 'Korporativ' },
]
const modes = [
  { value: 'light', label: 'Yorugʻ' },
  { value: 'dark', label: 'Toʻq' },
]
const themes = [
  { value: 'blue', label: 'Koʻk' },
  { value: 'green', label: 'Yashil' },
  { value: 'violet', label: 'Binafsha' },
  { value: 'orange', label: 'Toʻq sariq' },
  { value: 'rose', label: 'Qizil' },
  { value: 'mono', label: 'Qora-oq' },
]

const look = ref('neutral')
const mode = ref('light')
const theme = ref('blue')
watchEffect(() => {
  const root = document.documentElement.dataset
  root.shapeonStyle = look.value
  root.shapeonMode = mode.value
  root.shapeonTheme = theme.value
})

const path = [
  { label: 'Bosh sahifa', href: '#' },
  { label: 'Buyurtmalar', href: '#' },
  { label: 'Yangi buyurtma' },
]
const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
  { value: 3, label: 'Buxoro' },
  { value: 4, label: 'Xiva', disabled: true },
  { value: 5, label: 'Nukus' },
]
const regions = [
  { value: 'an', label: 'Andijon' },
  { value: 'fg', label: 'Fargʻona' },
  { value: 'nm', label: 'Namangan' },
  { value: 'qd', label: 'Qashqadaryo' },
  { value: 'sx', label: 'Surxondaryo' },
]
const ways = [
  { value: 'pickup', label: 'Olib ketish' },
  { value: 'courier', label: 'Kuryer' },
  { value: 'express', label: 'Tezkor', disabled: true },
]
const days = [
  { value: 1, label: 'Dushanba' },
  { value: 2, label: 'Seshanba' },
  { value: 3, label: 'Chorshanba' },
  { value: 4, label: 'Payshanba' },
  { value: 5, label: 'Juma' },
]
const extras = [
  { value: 'wrap', label: 'Sovgʻa qogʻozi' },
  { value: 'call', label: 'Oldindan qoʻngʻiroq' },
  { value: 'lift', label: 'Qavatga olib chiqish' },
]
const actions = [
  { value: 'copy', label: 'Nusxa olish' },
  { value: 'print', label: 'Chop etish' },
  { value: 'archive', label: 'Arxivlash', disabled: true },
  { value: 'remove', label: 'Oʻchirish' },
]
const tabs = [
  { value: 'main', label: 'Umumiy', content: 'Buyurtma 18.12.2026 da yaratildi, 3 ta mahsulot.' },
  { value: 'log', label: 'Faollik', content: 'Kuryer yoʻlga chiqdi. Taxminiy vaqt: 40 daqiqa.' },
  { value: 'more', label: 'Sozlamalar', content: 'Bu buyurtma uchun xabarnomalar yoqilgan.' },
  { value: 'off', label: 'Arxiv', content: '', disabled: true },
]

const saving = ref(false)
function save() {
  saving.value = true
  setTimeout(() => {
    saving.value = false
    toaster.success({ title: 'Saqlandi', description: 'Buyurtma roʻyxatga qoʻshildi.' })
  }, 1200)
}
const page = ref(3)
</script>

<template>
  <ShapeonProvider :texts="uz">
    <header class="bar">
      <h1>Shapeon kit: koʻrinish namunasi</h1>
      <RadioGroup v-model="look" label="Uslub" :items="looks" orientation="horizontal" />
      <RadioGroup v-model="mode" label="Rejim" :items="modes" orientation="horizontal" />
      <RadioGroup v-model="theme" label="Rang" :items="themes" orientation="horizontal" />
    </header>

    <main class="page">
      <Breadcrumbs :items="path" />

      <div class="grid">
        <section data-shapeon="card">
          <div data-shapeon="card-header">
            <h2 data-shapeon="card-title">Yangi buyurtma</h2>
            <p data-shapeon="card-description">Mijoz va yetkazib berish maʼlumotlari.</p>
          </div>
          <Field label="Ism" required>
            <Input name="name" placeholder="Ali Valiyev" />
          </Field>
          <Field label="Telefon" description="SMS shu raqamga keladi.">
            <MaskInput name="phone" mask="+998 (##) ###-##-##" placeholder="+998 (__) ___-__-__" />
          </Field>
          <div class="two">
            <Select label="Shahar" :items="cities" placeholder="Tanlang" :default-value="1" />
            <DatePicker label="Yetkazish sanasi" default-value="2026-12-18" />
          </div>
          <div class="two">
            <NumberInput label="Soni" :default-value="2" :min="1" />
            <NumberInput
              label="Narxi"
              :default-value="450000"
              :format-options="{ style: 'currency', currency: 'UZS', maximumFractionDigits: 0 }"
            />
          </div>
          <RadioGroup label="Yetkazish turi" :items="ways" default-value="courier" orientation="horizontal" />
          <Field label="Email" error="Email toʻliq emas: @ dan keyin domen yozing.">
            <Input name="email" default-value="ali@" />
          </Field>
          <Field label="Izoh">
            <Textarea name="note" placeholder="Kuryer uchun izoh" />
          </Field>
          <Checkbox name="terms" :default-checked="true">Shartlarga roziman</Checkbox>
          <Switch name="sms" :default-checked="true">SMS orqali xabar berish</Switch>
          <div data-shapeon="card-footer">
            <Button>Bekor qilish</Button>
            <Button data-variant="primary" :loading="saving" @click="save">Saqlash</Button>
          </div>
        </section>

        <div class="stack">
          <section data-shapeon="card">
            <div data-shapeon="card-header">
              <h2 data-shapeon="card-title">Tugmalar</h2>
              <p data-shapeon="card-description">Turi, oʻlchami va holati.</p>
            </div>
            <div class="row">
              <Button data-variant="primary">Asosiy</Button>
              <Button>Oddiy</Button>
              <Button data-variant="ghost">Shaffof</Button>
              <Button data-variant="danger">Xavfli</Button>
            </div>
            <div class="row">
              <Button data-size="sm">Kichik</Button>
              <Button>Oʻrta</Button>
              <Button data-size="lg">Katta</Button>
              <Button data-variant="primary" loading>Yuklanmoqda</Button>
              <Button disabled>Oʻchiq</Button>
            </div>
            <div class="row">
              <Menu :as="Button" :items="actions">Amallar</Menu>
              <Tooltip :as="Button" content="Buyurtmani PDF qilib yuklab olish">Yuklab olish</Tooltip>
              <Dialog trigger="Oynani ochish" title="Manzilni oʻzgartirish" description="Yangi manzil keyingi buyurtmadan boshlab ishlaydi.">
                <Field label="Manzil">
                  <Input name="address" placeholder="Koʻcha, uy" />
                </Field>
              </Dialog>
              <ConfirmDialog trigger="Oʻchirish" title="Buyurtmani oʻchirasizmi?" description="Buni qaytarib boʻlmaydi." confirm-label="Ha, oʻchirish" />
            </div>
            <div class="row">
              <Button @click="toaster.success({ title: 'Tayyor', description: 'Hammasi saqlandi.' })">Xabar: tayyor</Button>
              <Button @click="toaster.error({ title: 'Xato', description: 'Internet aloqasi yoʻq.' })">Xabar: xato</Button>
              <Button @click="toaster.show({ title: 'Yangi buyurtma keldi' })">Xabar: oddiy</Button>
            </div>
          </section>

          <section data-shapeon="card">
            <div data-shapeon="card-header">
              <h2 data-shapeon="card-title">Holatlar</h2>
            </div>
            <Alert type="info" title="Eslatma" description="Narxlar QQS bilan koʻrsatilgan." />
            <Alert type="success" title="Toʻlandi" description="Toʻlov qabul qilindi." />
            <Alert type="warning" title="Kechikish" description="Ob-havo sababli yetkazish 1 kunga surildi." />
            <Alert type="error" title="Rad etildi" description="Karta balansi yetarli emas." />
            <div class="row">
              <span data-shapeon="tag">Oddiy</span>
              <span data-shapeon="tag" data-type="accent">Yangi</span>
              <span data-shapeon="tag" data-type="success">Yetkazildi</span>
              <span data-shapeon="tag" data-type="warning">Kutilmoqda</span>
              <span data-shapeon="tag" data-type="error">Bekor qilingan</span>
            </div>
            <Progress label="Yuklanmoqda" :value="64" />
            <Progress aria-label="Kutilmoqda" />
            <div class="row">
              <Avatar name="Ali Valiyev" />
              <Avatar name="Dilnoza Karimova" />
              <Avatar name="Jasur" />
              <span class="muted">3 ta kuryer ishda</span>
            </div>
          </section>
        </div>

        <section data-shapeon="card">
          <Tabs aria-label="Buyurtma" :items="tabs" default-value="main" />
          <Pagination v-model:page="page" :page-count="12" />
        </section>

        <section data-shapeon="card">
          <div data-shapeon="card-header">
            <h2 data-shapeon="card-title">Tanlovlar</h2>
          </div>
          <MultiSelect label="Ish kunlari" :items="days" :default-value="[1, 3]" placeholder="Tanlang" />
          <Combobox label="Viloyat" :items="regions" placeholder="Qidiring" />
          <CheckboxGroup label="Qoʻshimcha xizmatlar" :items="extras" :default-value="['call']" />
          <PinInput label="Tasdiqlash kodi" :count="4" otp />
          <FileUpload label="Hujjatlar" :accept="['.pdf', '.jpg']" :max-files="3" />
        </section>

        <section data-shapeon="card">
          <div data-shapeon="card-header">
            <h2 data-shapeon="card-title">Boʻsh va yuklanayotgan holat</h2>
          </div>
          <div data-shapeon="empty-state">
            <span data-shapeon="empty-state-icon" aria-hidden="true">☐</span>
            <p data-shapeon="empty-state-title">Hali buyurtma yoʻq</p>
            <p data-shapeon="empty-state-description">Birinchi buyurtma kelganda shu yerda koʻrinadi.</p>
            <Button data-variant="primary" data-size="sm">Buyurtma qoʻshish</Button>
          </div>
          <div class="row" aria-hidden="true">
            <span data-shapeon="skeleton" style="inline-size: 2.25rem; block-size: 2.25rem; border-radius: 50%" />
            <div class="stack" style="flex: 1; gap: 8px">
              <span data-shapeon="skeleton" style="inline-size: 60%" />
              <span data-shapeon="skeleton" style="inline-size: 90%" />
            </div>
          </div>
        </section>
      </div>
    </main>
    <Toaster />
  </ShapeonProvider>
</template>
