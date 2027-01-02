<script setup lang="ts">
import { Accordion } from '@shapeon/vue/accordion'
import { Alert } from '@shapeon/vue/alert'
import { Avatar } from '@shapeon/vue/avatar'
import { Breadcrumbs } from '@shapeon/vue/breadcrumbs'
import { Button } from '@shapeon/vue/button'
import {
  Calendar,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventDeletion,
  type CalendarEventUpdate,
  type CalendarNewEventData,
} from '@shapeon/vue/calendar'
import { Card } from '@shapeon/vue/card'
import { Carousel } from '@shapeon/vue/carousel'
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { Checkbox } from '@shapeon/vue/checkbox'
import { CheckboxGroup } from '@shapeon/vue/checkbox-group'
import { Combobox } from '@shapeon/vue/combobox'
import { ConfirmDialog } from '@shapeon/vue/confirm-dialog'
import { DataTable, type DataTableColumn } from '@shapeon/vue/data-table'
import { DatePicker } from '@shapeon/vue/date-picker'
import { Dialog } from '@shapeon/vue/dialog'
import { Drawer, DrawerClose } from '@shapeon/vue/drawer'
import { EmptyState } from '@shapeon/vue/empty-state'
import { Field } from '@shapeon/vue/field'
import { FileUpload } from '@shapeon/vue/file-upload'
import { Input } from '@shapeon/vue/input'
import { Kanban } from '@shapeon/vue/kanban'
import { MaskInput } from '@shapeon/vue/mask-input'
import { Menu } from '@shapeon/vue/menu'
import { MultiSelect } from '@shapeon/vue/multi-select'
import { NumberInput } from '@shapeon/vue/number-input'
import { Pagination } from '@shapeon/vue/pagination'
import { PasswordInput } from '@shapeon/vue/password-input'
import { PinInput } from '@shapeon/vue/pin-input'
import {
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from '@shapeon/vue/popover'
import { Progress } from '@shapeon/vue/progress'
import { RadioGroup } from '@shapeon/vue/radio-group'
import { RatingGroup } from '@shapeon/vue/rating-group'
import { Select } from '@shapeon/vue/select'
import { Skeleton } from '@shapeon/vue/skeleton'
import { Slider } from '@shapeon/vue/slider'
import { SortableList } from '@shapeon/vue/sortable-list'
import { Steps } from '@shapeon/vue/steps'
import { Switch } from '@shapeon/vue/switch'
import { Tabs } from '@shapeon/vue/tabs'
import { Tag } from '@shapeon/vue/tag'
import { Textarea } from '@shapeon/vue/textarea'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
import { TimeInput } from '@shapeon/vue/time-input'
import { Timer } from '@shapeon/vue/timer'
import { Toaster, toaster } from '@shapeon/vue/toast'
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import { Tooltip } from '@shapeon/vue/tooltip'
import { ref, watchEffect } from 'vue'
import { addresses, lazyRegions, loadPlaces, orders } from '../data'

const filters = ref(['Toshkent', 'Arzon', 'Yetkazish bepul'])
const modes = [
  { value: 'light', label: 'Yorugʻ' },
  { value: 'dark', label: 'Toʻq' },
]
const themes = [
  { value: 'mono', label: 'Qora-oq' },
  { value: 'blue', label: 'Koʻk' },
  { value: 'green', label: 'Yashil' },
  { value: 'violet', label: 'Binafsha' },
  { value: 'orange', label: 'Toʻq sariq' },
  { value: 'rose', label: 'Qizil' },
]

const orderColumns: DataTableColumn<(typeof orders)[number]>[] = [
  { key: 'customer', label: 'Mijoz', sortable: true },
  { key: 'city', label: 'Shahar', sortable: true },
  { key: 'total', label: 'Summa', sortable: true, align: 'end' },
]
// A value here, not only in the template: the linter would make the import a type.
const orderRows = orders
const mode = ref('light')
const theme = ref('mono')
watchEffect(() => {
  const root = document.documentElement.dataset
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

const questions = [
  {
    value: 'delivery',
    label: 'Yetkazib berish qancha vaqt oladi?',
    content: 'Toshkent boʻylab ikki kun.',
  },
  { value: 'payment', label: 'Qanday toʻlash mumkin?', content: 'Karta yoki naqd pul bilan.' },
  { value: 'return', label: 'Buyurtmani qaytarsa boʻladimi?', content: 'Oʻn toʻrt kun ichida.' },
  { value: 'off', label: 'Ulgurji savdo', content: '', disabled: true },
]

const saving = ref(false)
// Every way a skeleton moves, besides the pulse above.
const skeletonKinds = ['wave', 'shimmer', 'breathe', 'none'] as const
function save() {
  saving.value = true
  setTimeout(() => {
    saving.value = false
    toaster.success({ title: 'Saqlandi', description: 'Buyurtma roʻyxatga qoʻshildi.' })
  }, 1200)
}
const page = ref(3)
const slides = [
  { title: 'Yangi kolleksiya', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Bepul yetkazish', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: 'Chegirma 20%', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Sovgʻa kartasi', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Hafta mahsuloti', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]

// A month in Tashkent: a bar over two weeks, a busy day with "+2 more", a coloured event.
const calendarEvents = [
  { value: 'trip', label: 'Samarqand safari', start: '2027-01-08', end: '2027-01-12' },
  { value: 'plan', label: 'Reja', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'lunch', label: 'Tushlik', start: '2027-01-05T12:00' },
  { value: 'review', label: 'Koʻrib chiqish', start: '2027-01-05T14:00', color: '#e11d48' },
  { value: 'demo', label: 'Namoyish', start: '2027-01-05T16:00' },
  { value: 'holiday', label: 'Dam olish kuni', start: '2027-01-14' },
]
// The same week with its times: two events side by side, a night across two days. A drag moves
// an event, or makes a new one: the page keeps them.
const weekEvents = ref<CalendarEventData[]>([
  ...calendarEvents,
  { value: 'code', label: 'Kod koʻrigi', start: '2027-01-05T09:30', end: '2027-01-05T10:30' },
  { value: 'night', label: 'Tungi navbat', start: '2027-01-06T22:00', end: '2027-01-07T06:00' },
  {
    value: 'sync',
    label: 'Kelishuv',
    start: '2027-01-04T15:00',
    end: '2027-01-04T15:30',
    repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
  },
])
// A day with London and New York at the side of its times, and a meeting kept in London's time.
const zoneEvents: CalendarEventData[] = [
  {
    value: 'london',
    label: 'Londondagi uchrashuv',
    start: '2027-01-05T07:00',
    end: '2027-01-05T08:00',
    timeZone: 'Europe/London',
  },
]
// Berlin puts its clocks from 02:00 to 03:00 that night: the shift goes across the skipped hour.
const shiftEvents: CalendarEventData[] = [
  { value: 'shift', label: 'Navbatchilik', start: '2027-03-28T01:00', end: '2027-03-28T04:00' },
]
// A call at 10:00 in Tashkent: the zone chosen in the picker shows it at its time there.
const callEvents: CalendarEventData[] = [
  {
    value: 'call',
    label: 'Qoʻngʻiroq',
    start: '2027-01-05T10:00:00+05:00',
    end: '2027-01-05T11:00:00+05:00',
  },
]
// A time of an event that repeats changes the times the question was answered for.
function moveEvent({ event, start, end, recurrence }: CalendarEventChange) {
  weekEvents.value = [
    ...weekEvents.value.map((one) =>
      one.value !== event.value
        ? one
        : recurrence
          ? { ...one, ...recurrence.update }
          : { ...one, start, end },
    ),
    ...(recurrence?.add
      ? [{ ...event, ...recurrence.add, value: `${event.value}-${weekEvents.value.length}` }]
      : []),
  ]
}
function addEvent({ start, end, allDay, label }: CalendarNewEventData) {
  weekEvents.value = [
    ...weekEvents.value,
    { value: `new-${weekEvents.value.length}`, label, start, end, allDay },
  ]
}
function renameEvent({ event, label, recurrence }: CalendarEventUpdate) {
  const list = weekEvents.value
  const changed = list.map((one) =>
    one.value === event.value ? { ...one, ...(recurrence ? recurrence.update : { label }) } : one,
  )
  weekEvents.value = recurrence?.add
    ? [...changed, { ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
    : changed
}
function deleteEvent({ event, recurrence }: CalendarEventDeletion) {
  weekEvents.value = recurrence?.update
    ? weekEvents.value.map((one) =>
        one.value === event.value ? { ...one, ...recurrence.update } : one,
      )
    : weekEvents.value.filter((one) => one.value !== event.value)
}
const workingHours = { start: '09:00', end: '18:00' }
</script>

<template>
  <ShapeonProvider :texts="uz">
    <header class="bar">
      <h1>Shapeon kit: koʻrinish namunasi</h1>
      <RadioGroup v-model="mode" label="Rejim" :items="modes" orientation="horizontal" />
      <RadioGroup v-model="theme" label="Rang" :items="themes" orientation="horizontal" />
    </header>

    <main class="page">
      <Breadcrumbs :items="path" />

      <section class="bleed">
        <h2>Haftaning takliflari</h2>
        <Carousel
          aria-label="Haftaning takliflari"
          :items="slides"
          :slides-per-page="3"
          :spacing="16"
          loop="infinite"
          data-bleed
          data-fade
        >
          <template #item="{ item }">
            <div class="slide" :style="{ background: item.color }">{{ item.title }}</div>
          </template>
        </Carousel>
      </section>

      <div class="grid">
        <Card as="section" title="Yangi buyurtma" description="Mijoz va yetkazib berish maʼlumotlari.">
          <Field label="Ism" required>
            <Input name="name" placeholder="Ali Valiyev" />
          </Field>
          <Field label="Telefon" description="SMS shu raqamga keladi.">
            <MaskInput name="phone" mask="+998 (##) ###-##-##" placeholder="+998 (__) ___-__-__" />
          </Field>
          <div class="two">
            <Select label="Shahar" :items="cities" placeholder="Tanlang" :default-value="1" clearable />
            <DatePicker label="Yetkazish sanasi" default-value="2026-12-18" />
          </div>
          <div class="two">
            <Field label="Yetkazish vaqti">
              <TimeInput name="time" default-value="14:30" :step="15" list clearable />
            </Field>
            <Field label="Ish boshlanishi (12 soat)">
              <TimeInput default-value="09:00" :hour-cycle="12" list />
            </Field>
          </div>
          <div class="two">
            <Field label="Manzil">
              <CascadeSelect
                name="address"
                :items="addresses"
                :default-value="['tashkent', 'chilanzar', 'ch-1']"
                searchable
                clearable
              />
            </Field>
            <Field label="Yetkazish hududi">
              <CascadeSelect :items="lazyRegions" :load-children="loadPlaces" />
            </Field>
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
          <Field label="Parol" description="Kamida 8 ta belgi.">
            <PasswordInput name="password" autocomplete="new-password" default-value="maxfiy-so‘z" />
          </Field>
          <Field label="Izoh">
            <Textarea name="note" placeholder="Kuryer uchun izoh" />
          </Field>
          <Checkbox name="terms" :default-checked="true">Shartlarga roziman</Checkbox>
          <Switch name="sms" :default-checked="true">SMS orqali xabar berish</Switch>
          <template #footer>
            <Button>Bekor qilish</Button>
            <Button data-variant="primary" :loading="saving" @click="save">Saqlash</Button>
          </template>
        </Card>
        <Card as="section" title="Oʻchiq maydonlar" description="Oʻzgartirib boʻlmaydi va forma bilan yuborilmaydi.">
          <Field label="Mijoz" disabled>
            <Input name="locked-client" default-value="Ali Valiyev" />
          </Field>
          <div class="two">
            <Select label="Filial" :items="cities" :default-value="1" disabled />
            <Combobox label="Tuman" :items="regions" :default-value="regions[0]?.value" disabled />
          </div>
          <div class="two">
            <DatePicker label="Kun" default-value="2026-12-18" disabled />
            <NumberInput label="Miqdor" :default-value="2" disabled />
          </div>
          <div class="two">
            <Field label="Vaqt" disabled>
              <TimeInput default-value="14:30" list clearable />
            </Field>
            <Field label="Kirish kodi" disabled>
              <PasswordInput name="locked-code" default-value="maxfiy-so‘z" />
            </Field>
          </div>
        </Card>

        <div class="stack">
          <Card as="section" title="Tugmalar" description="Turi, oʻlchami va holati.">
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
              <PopoverRoot>
                <Tooltip :as="PopoverTrigger" content="Roʻyxatni saralash">Saralash</Tooltip>
                <PopoverContent>
                  <PopoverTitle>Saralash</PopoverTitle>
                  <PopoverDescription>Roʻyxatda faqat shular qoladi.</PopoverDescription>
                  <Checkbox default-checked>Toʻlangan</Checkbox>
                  <Checkbox>Yuborilgan</Checkbox>
                  <PopoverClose>Qoʻllash</PopoverClose>
                </PopoverContent>
              </PopoverRoot>
              <Dialog trigger="Oynani ochish" title="Manzilni oʻzgartirish" description="Yangi manzil keyingi buyurtmadan boshlab ishlaydi.">
                <Field label="Manzil">
                  <Input name="address" placeholder="Koʻcha, uy" />
                </Field>
                <Combobox label="Hudud" :items="regions" placeholder="Qidiring" />
                <DatePicker label="Yetkazish kuni" />
              </Dialog>
              <ConfirmDialog trigger="Oʻchirish" title="Buyurtmani oʻchirasizmi?" description="Buni qaytarib boʻlmaydi." confirm-label="Ha, oʻchirish" />
              <Drawer trigger="Tafsilotlar" title="Buyurtma 1024" description="Toʻlangan, hali yuborilmagan.">
                <Field label="Izoh">
                  <Input name="note" placeholder="Kuryer uchun" />
                </Field>
                <DrawerClose>Yopish</DrawerClose>
              </Drawer>
            </div>
            <div class="row">
              <Button @click="toaster.success({ title: 'Tayyor', description: 'Hammasi saqlandi.' })">Xabar: tayyor</Button>
              <Button @click="toaster.error({ title: 'Xato', description: 'Internet aloqasi yoʻq.' })">Xabar: xato</Button>
              <Button @click="toaster.show({ title: 'Yangi buyurtma keldi' })">Xabar: oddiy</Button>
            </div>
          </Card>

          <Card as="section" title="Holatlar">
            <Alert type="info" title="Eslatma" description="Narxlar QQS bilan koʻrsatilgan." />
            <Alert type="success" title="Toʻlandi" description="Toʻlov qabul qilindi." />
            <Alert type="warning" title="Kechikish" description="Ob-havo sababli yetkazish 1 kunga surildi." />
            <Alert type="error" title="Rad etildi" description="Karta balansi yetarli emas." />
            <div class="row">
              <Tag>Oddiy</Tag>
              <Tag type="accent">Yangi</Tag>
              <Tag type="success">Yetkazildi</Tag>
              <Tag type="warning">Kutilmoqda</Tag>
              <Tag type="error">Bekor qilingan</Tag>
            </div>
            <div class="row" data-testid="filters">
              <Tag v-for="f in filters" :key="f" type="accent" @remove="filters = filters.filter((x) => x !== f)">{{ f }}</Tag>
            </div>
            <Progress label="Yuklanmoqda" :value="64" />
            <Progress aria-label="Kutilmoqda" />
            <div class="row">
              <Avatar name="Ali Valiyev" />
              <Avatar name="Dilnoza Karimova" />
              <Avatar name="Jasur" />
              <span class="muted">3 ta kuryer ishda</span>
            </div>
          </Card>
        </div>

        <Card as="section" title="Karusel: strelkalar pastda, cheksiz (infinite)" class="wide">
          <Carousel aria-label="Aksiyalar" :items="slides" :slides-per-page="2" :spacing="12" autoplay>
            <template #item="{ item }">
              <div class="slide" :style="{ background: item.color }">{{ item.title }}</div>
            </template>
          </Carousel>
        </Card>
        <Card as="section" title="Karusel: strelkalar slayd ustida, orqaga (rewind)" class="wide">
          <Carousel aria-label="Mahsulot rasmlari" :items="slides" data-controls="overlay" loop="rewind">
            <template #item="{ item }">
              <div class="slide" :style="{ background: item.color }">{{ item.title }}</div>
            </template>
          </Carousel>
        </Card>
        <Card as="section" title="Vazifalar doskasi" class="wide">
          <Kanban
            label="Sprint"
            :columns="[
              { value: 'new', label: 'Yangi' },
              { value: 'work', label: 'Jarayonda', limit: 2 },
              { value: 'done', label: 'Tayyor' },
            ]"
            :cards="[
              { value: 'call', label: 'Mijozga qoʻngʻiroq', column: 'new' },
              { value: 'report', label: 'Oylik hisobot', column: 'new' },
              { value: 'site', label: 'Sayt menyusi', column: 'work' },
              { value: 'mail', label: 'Xatlarga javob', column: 'work' },
              { value: 'meet', label: 'Uchrashuv', column: 'done', disabled: true },
            ]"
          />
        </Card>
        <Card as="section" title="Kalendar" class="wide">
          <Calendar :events="calendarEvents" default-date="2027-01-05" time-zone="Asia/Tashkent" />
        </Card>
        <Card as="section" title="Hafta" class="wide">
          <Calendar
            :events="weekEvents"
            default-date="2027-01-05"
            default-view="week"
            time-zone="Asia/Tashkent"
            :working-hours="workingHours"
            @event-change="moveEvent"
            @event-create="addEvent"
            @event-delete="deleteEvent"
            @event-update="renameEvent"
          />
        </Card>
        <Card as="section" title="Zonalar" class="wide">
          <Calendar
            :events="zoneEvents"
            default-date="2027-01-05"
            default-view="day"
            :views="['day']"
            time-zone="Asia/Tashkent"
            :secondary-time-zones="['Europe/London', 'America/New_York']"
          />
        </Card>
        <Card as="section" title="Soat oʻzgarishi" class="wide">
          <Calendar
            :events="shiftEvents"
            default-date="2027-03-28"
            default-view="day"
            :views="['day']"
            time-zone="Europe/Berlin"
          />
        </Card>
        <Card as="section" title="Vaqt mintaqasi" class="wide">
          <Calendar
            :events="callEvents"
            default-date="2027-01-05"
            default-view="day"
            :views="['day', 'week']"
            default-time-zone="Asia/Tashkent"
            time-zone-picker
          />
        </Card>
        <Card as="section" title="Buyurtmalar" class="wide">
          <DataTable
            :rows="orderRows"
            :columns="orderColumns"
            label="Buyurtmalar"
            searchable
            selectable
            :default-selected="[2]"
            :default-query="{ pageSize: 5 }"
          >
            <template #cell-total="{ value }">{{ value }} ming soʻm</template>
          </DataTable>
          <DataTable
            data-size="sm"
            :rows="orderRows"
            :columns="orderColumns"
            label="Ixcham jadval"
            :default-query="{ pageSize: 4 }"
          />
        </Card>

        <Card as="section">
          <Accordion :items="questions" :default-value="['delivery']" :heading-level="2" />
        </Card>

        <Card as="section">
          <Tabs aria-label="Buyurtma" :items="tabs" default-value="main" />
          <Steps
            aria-label="Buyurtma berish"
            :default-step="1"
            completed="Buyurtma qabul qilindi."
            :items="[
              { label: 'Manzil', description: 'Qayerga', content: 'Toshkent, Amir Temur 1.' },
              { label: 'Yetkazish', content: 'Kuryer, ertaga.' },
              { label: 'Toʻlov', content: 'Naqd yoki karta bilan.' },
            ]"
          />
          <Pagination v-model:page="page" :page-count="12" />
        </Card>

        <Card as="section" title="Tanlovlar">
          <MultiSelect label="Ish kunlari" :items="days" :default-value="[1, 3]" placeholder="Tanlang" />
          <Field label="Narx">
            <Slider
              :default-value="[200000, 800000]"
              :max="1000000"
              :step="50000"
              :format-options="{ style: 'currency', currency: 'UZS', maximumFractionDigits: 0 }"
              show-value
            />
          </Field>
          <Combobox label="Viloyat" :items="regions" placeholder="Qidiring" />
          <RatingGroup label="Xizmat sifati" :default-value="3.5" allow-half />
          <Timer countdown :start-ms="90000" controls />
          <ToggleGroup
            aria-label="Koʻrinish"
            :items="[
              { value: 'list', label: 'Roʻyxat' },
              { value: 'grid', label: 'Jadval' },
              { value: 'map', label: 'Xarita' },
            ]"
            default-value="list"
          />
          <SortableList
            label="Bugungi ishlar"
            :items="[
              { value: 'call', label: 'Mijozga qoʻngʻiroq' },
              { value: 'report', label: 'Hisobot' },
              { value: 'meet', label: 'Uchrashuv', disabled: true },
            ]"
          />
          <Combobox
            label="Hududlar"
            multiple
            :items="regions"
            :default-value="['an', 'fg', 'nm']"
            placeholder="Qoʻshish"
          />
          <CheckboxGroup label="Qoʻshimcha xizmatlar" :items="extras" :default-value="['call']" />
          <PinInput label="Tasdiqlash kodi" :count="4" otp />
          <FileUpload label="Hujjatlar" :accept="['.pdf', '.jpg']" :max-files="3" />
        </Card>

        <Card as="section" title="Boʻsh va yuklanayotgan holat">
          <EmptyState title="Hali buyurtma yoʻq" description="Birinchi buyurtma kelganda shu yerda koʻrinadi.">
            <template #icon>☐</template>
            <Button data-variant="primary" data-size="sm">Buyurtma qoʻshish</Button>
          </EmptyState>
          <div class="row" aria-hidden="true">
            <Skeleton style="inline-size: 2.25rem; block-size: 2.25rem; border-radius: 50%" />
            <div class="stack" style="flex: 1; gap: 8px">
              <Skeleton style="inline-size: 60%" />
              <Skeleton style="inline-size: 90%" />
            </div>
          </div>
          <div v-for="kind in skeletonKinds" :key="kind" class="row" aria-hidden="true" :data-skeleton="kind">
            <small style="inline-size: 4.5rem">{{ kind }}</small>
            <Skeleton :animation="kind" style="flex: 1" />
          </div>
        </Card>
      </div>
    </main>
    <Toaster />
  </ShapeonProvider>
</template>
