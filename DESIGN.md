# Shapeon: dizayn hujjati

Holat: 2026-12-17. Prototip qabul qilindi, 0.1 ning hamma komponenti yozildi: forma elementlari, ochiladiganlar (Menu, Tooltip, ConfirmDialog), xabarlar (Toast, Alert), Tabs, Avatar va Pagination. 0.2 da Progress, Breadcrumbs, CheckboxGroup, NumberInput, MaskInput, PinInput, Combobox va MultiSelect tayyor.

**Shapeon** har qanday frameworkda ishlaydigan UI kutubxona. Komponentlar stilsiz keladi, ko'rinishni
tayyor kit yoki dasturchining o'z CSS'i beradi. Writeon bilan bitta oila, lekin alohida repo va versiya.

## 1. Qarorlar

| Qaror | Holat |
|---|---|
| Nom: Shapeon | Qabul qilindi |
| Xatti-harakat (fokus, klaviatura, ARIA) Zag.js'dan olinadi | Qabul qilindi |
| Boshlanishiga React va Vue | Qabul qilindi |
| Keyingi framework qo'shish yadroni o'zgartirmasligi kerak | Qabul qilindi |
| Kutubxona hech bir kompaniya yoki loyihaga bog'lanmaydi | Qabul qilindi |
| Avval hamma stilsiz komponentlar tugaydi, tayyor kit undan keyin alohida muhokama qilinadi | Qabul qilindi |
| Ungacha sinov stillari faqat lokal playground'da turadi, npm'ga chiqmaydi | Qabul qilindi |
| Faqat ko'rinishdan iborat komponentlar (Card, Tag, Skeleton, EmptyState) kit bosqichida | Qabul qilindi |
| Kit: bitta uslub (neytral), standart rangi qora-oq, rangli temalar va to'q rejim bilan (87-qoida) | Qabul qilindi, 2026-12-20 |
| 1.0 gacha API o'zgarishi mumkin, keyin faqat major'da: [VERSIONING.md](VERSIONING.md) | Qabul qilindi |
| Carousel kutubxona ichida, boshqa komponentlar kabi o'z kirish nuqtasi bilan (`@shapeon/react/carousel`), alohida paket emas: ishlatmagan ilovaga tushmaydi, Zag bitta versiyada qoladi, core, kit va docs umumiy | Qabul qilindi, 2026-12-25 |
| Flagman komponentlar 1.0 dan oldin keladi: boshqa kutubxonalarda kam uchraydigan yoki kuchli qismi pullik bo'lganlar. Maqsad: birinchi versiyaning o'zidayoq "zo'r kutubxona ekan" degan taassurot. Oddiy maska yoki format kabi narsalar emas (ularni moslashuvchan primitivlar ustida har kim yozadi), o'zi yozishga oylar ketadigan narsalar. Avval umumiy yadrolar: sichqoncha, barmoq va klaviatura bilan ishlaydigan sudrab-tashlash va vaqt yadrosi (vaqt o'qi, takrorlanish qoidalari, mintaqalar), DataTable kabi o'z kodimiz bilan. Ular ustida: Calendar (kun, hafta, oy, yil; voqealar va eslatmalar), resurs timeline (ish grafiklari: xodimlar, xonalar), Kanban. Keyin ehtiyojga qarab: Gantt, slot tanlash, DataGrid (Excel'dek tahrir), TreeGrid, Pivot, filtr quruvchi, dashboard to'ri | Qabul qilindi, 2026-12-26 (foydalanuvchi); ish hali boshlanmagan |
| Quyidagi hamma narsa | Taklif, prototipda sinalgan joylari 10-bo'limda |

## 2. Maqsad va chegara

**Maqsad:** oddiy ish bitta qatorda, murakkab ish ham mumkin, keraksiz kod ilovaga tushmaydi.

**Kirmaydi:** grafik, matn muharriri (Writeon bor), xarita, ikonka to'plami, forma validatsiyasi. Karusel avval shu ro'yxatda edi; 2026-12-25 dan u 0.8 rejasida (1-bo'limdagi qaror).

## 3. Paketlar

| Paket | Ichida nima |
|---|---|
| `@shapeon/core` | Zag ustidagi umumiy qatlam, qism nomlari, uz/ru/en matnlar. Frameworkni bilmaydi |
| `@shapeon/react` | React 18+ komponentlari va hook'lari |
| `@shapeon/vue` | Vue 3.5+ komponentlari va composable'lari (3.5: SSR'da barqaror `useId`) |
| `@shapeon/mcp` | AI agentlar uchun MCP server |
| `@shapeon/kit` | Tayyor ko'rinish: bitta CSS fayl (`@shapeon/kit/kit.css`), har qanday frameworkda. O'z kit'i uchun `tokens.css` va `themes.css` alohida |
| `playground/` (npm'ga chiqmaydi) | React va Vue'da sinov sahifalari va vaqtinchalik stillar |

Kompaniya yoki loyihaning o'z kit'i alohida repo'da, shu paketlar ustiga quriladi.

- Har komponent alohida kirish nuqtasi: `@shapeon/react/select`. Ishlatilmagani bundle'ga tushmaydi.
- Zag versiyalari aniq qotiriladi va birga yangilanadi. Aralash versiyada 5 ta komponent 51 KB o'rniga 80 KB chiqdi.

## 4. API qoidalari

Uch daraja, bitta komponent:

```tsx
// 1. Oddiy
<Select label="Shahar" items={cities} value={city} onValueChange={setCity} />

// 2. Qismlar: tartib va markup sizniki
<SelectRoot items={cities} value={city} onValueChange={setCity}>
  <SelectLabel>Shahar</SelectLabel>
  <SelectTrigger />
  <SelectContent>
    {cities.map((c) => <SelectItem key={c.value} item={c}>{c.label}</SelectItem>)}
  </SelectContent>
</SelectRoot>

// 3. To'liq nazorat
const select = useSelect({ items: cities })
```

```vue
<Select label="Shahar" :items="cities" v-model="city" />
```

1. Nomlar hamma joyda bir xil: `value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`. Vue'da `v-model` va `v-model:open`.
2. Callback'ning birinchi argumenti qiymatning o'zi, qo'shimcha ma'lumot ikkinchisida.
3. Holatlar: `disabled`, `readOnly`, `required`, `invalid`, `loading`.
4. Forma elementlari `name` oladi va oddiy `<form>` bilan yuboriladi. vee-validate va react-hook-form alohida adaptersiz ishlaydi.
5. Zag'ning tipi, nomi va hodisasi tashqariga chiqmaydi. Dvigatel almashsa, foydalanuvchi kodi o'zgarmaydi.
6. Xatolar `[shapeon]` bilan boshlanadi va qanday tuzatishni aytadi.
7. Qismlar alohida nom bilan eksport qilinadi (`SelectRoot`, `Select.Root` emas): server komponentda nuqtali nom ishlamaydi. Ikkala frameworkda nomlar bir xil.
8. Hamma komponentni Next'ning server komponentidan `'use client'`siz chaqirsa bo'ladi. Faqat funksiya beradigan prop'lar client tomonda qoladi.
9. Boshqa elementga aylantirish `as` bilan: `<DialogTrigger as={Button}>`, `<Button as={Link} href="/">`.
10. Foydalanuvchi hodisasi birinchi ishlaydi. Unda `event.preventDefault()` chaqirilsa, komponentning o'z ishi bekor bo'ladi.
11. `undefined` qiymat boshida "boshqarilmaydi" degani. Qiymat bir marta berilgan bo'lsa, keyingi `undefined` "bo'sh" degani, shuning uchun bo'sh `useState()` va `ref()` bexato ishlaydi.
12. Vue'da HTML atributlari HTML'dagidek yoziladi: `readonly`, `autocomplete`.
13. Forma elementiga berilgan `aria-*`, `tabIndex`, `autoFocus`, `onFocus` va `onBlur` fokus oladigan elementga boradi, qolgan atributlar (class, style, data-*) tashqi elementga. `id` ham boshqaruv elementiniki: `<label for>` ishlaydi. RadioGroup'da `aria-*` guruhning o'ziga tegishli, `autoFocus` esa tanlangan (bo'lmasa birinchi) variantga fokus beradi.
14. `checked` doim `true` yoki `false`. "Bir qismi tanlangan" holati alohida `indeterminate`, shuning uchun `onCheckedChange={setChecked}` qo'shimcha tekshiruvsiz yoziladi.
15. Ro'yxatdan tanlanadigan hamma komponent bir xil `items` oladi (`value`, `label`, `disabled`). Qiymat son bo'lsa, son bo'lib qaytadi.
16. `name` berilmagan element formaga hech narsa qo'shmaydi.
17. Ilova o'zgarishni rad etsa (qiymatni o'zgartirmasa), ekrandagi va formadagi holat eski qiymatga qaytadi.
18. `readOnly` element fokus oladi va forma bilan yuboriladi, `disabled` esa yo'q.
19. `Menu` va `Tooltip` sodda ko'rinishda tugmaning o'zi bo'lib yoziladi: `<Menu as={Button} items={actions}>Amallar</Menu>`. Shuning uchun ichiga ikkinchi tugma qo'yilmaydi va server komponentlarida ham ishlaydi.
20. Menyu ichidagi menyu alohida komponent emas: `MenuContent` ichiga qo'yilgan `MenuRoot` o'zi ichki menyuga aylanadi.
21. Yopilayotgan oyna bosishlarni qabul qilmaydi. Ikki marta tez bosish amalni ikki marta bajarmaydi va fokusni olib qo'ymaydi.
22. `ConfirmDialog` ish tugaguncha ochiq turadi: `onConfirm` promise qaytarsa tugma band bo'ladi. `false` qaytsa yoki ish xato bilan tugasa, savol ochiq qoladi.
23. `Tooltip` faqat oddiy matn uchun. Ikonkali tugmaga baribir `aria-label` kerak, sensorli ekranda maslahat chiqmaydi.
24. Xabar istalgan joydan bitta qatorda chiqadi: `toaster.success('Saqlandi')`. Sahifaga bir marta `<Toaster />` qo'yiladi. Ikkinchi joy kerak bo'lsa, `createToaster()`.
25. Toast vaqti sichqoncha ustida, klaviatura fokusi ichida va yashirin tabda to'xtaydi. `duration: 0` yoki `Infinity` bo'lsa, o'zi yopilmaydi. Bir vaqtda ko'pi bilan 5 ta ko'rinadi, qolgani navbatda kutadi.
26. Ochiq dialog, menyu yoki ro'yxat toast bosilganda yopilmaydi. Klaviatura bilan toastlarga `Alt+T` olib boradi, `Escape` qaytaradi, dialog ichida ham.
27. Toastdagi tugma qiladigan ishni boshqa joydan ham qilish mumkin bo'lsin: toast yo'qoladi va uni hamma ham ulgurib ko'rmaydi.
28. Toast uchun Zag ishlatilmaydi: u yopilgan har bir xabar id'sini abadiy saqlaydi. O'z kodimiz 4 KB atrofida.
29. `error` va `warning` ekran o'quvchisini to'xtatib aytiladi (`role="alert"`), qolgani navbatini kutadi (`role="status"`). `Alert`da `role`ni o'zgartirsa bo'ladi.
30. `Tabs` qiymat va ham `defaultValue` berilmasa birinchi ishlaydigan tabni ochadi. Ochiq tab ro'yxatdan chiqib ketsa, yana birinchisi ochiladi. `null` hech biri ochiq emas degani, unda ham klaviatura tablarga yetadi.
31. Faqat ochiq panel chiziladi. Ichidagi yozilgan matn yoki qidiruv tizimi uchun matn qolishi kerak bo'lsa, `keepMounted`.
32. `Avatar`da `<img>` serverdan keladigan HTML'da bor. Initsiallar faqat rasm bo'lmasa yoki yuklanmasa chiqadi. Yangi `src` holatni boshidan boshlaydi.
33. Initsiallar: birinchi va oxirgi so'zning birinchi harfi yoki raqami. Katta harfga tilga qaramasdan o'tkaziladi, aks holda server va brauzer boshqacha yozadi.
34. `Pagination`da tugmalar soni har sahifada bir xil, sichqoncha ostidagi tugma surilmaydi. Bitta sahifa o'rniga hech qachon `…` chiqmaydi.
35. Oxirgi sahifadagi "keyingi" tugma `disabled` emas, `aria-disabled`: fokus sahifa boshiga otilib ketmaydi.
36. Qidiruv tizimlari uchun `href="?page={page}"`: tugmalar o'rniga havolalar chiqadi, sahifani manzil belgilaydi. Routerning havolasi `linkAs` bilan beriladi.
37. `Progress`da qiymat berilmasa yoki `null` bo'lsa, qancha qolgani noma'lum (`data-state="indeterminate"`). Foiz pastga yaxlitlanadi: 100% faqat ish tugaganda chiqadi. Nomi `label` (u chiziladi) yoki `aria-label`.
38. Progress chizig'iga inline `width` berilmaydi. Root'da `--shapeon-progress` turadi (0 dan 100 gacha son), uzunlikni CSS shu sondan hisoblaydi: foydalanuvchining `width` qoidasi `!important`siz ishlaydi, aylana shakl ham shu son bilan chiziladi.
39. Progress ekran o'quvchisiga `valueText` bilan aytiladi: `{value} of {max} files`. Matn shablon, funksiya emas, shuning uchun server komponentida ham ishlaydi.
40. `Breadcrumbs`da oxirgi qadam joriy sahifa (`aria-current="page"`). `href`i yo'q yoki bo'sh qadam havola emas, oddiy matn. Ajratgich ekran o'quvchisidan yashirin: ro'yxatning o'zi qadamlar ekanini aytadi. Qadam bo'lmasa hech narsa chizilmaydi, bo'sh `nav` ham o'qilib qolardi.
41. `CheckboxGroup` bitta `name` bilan bir nechta qiymat yuboradi (`days=1&days=2`). Qiymatlar `items` tartibida keladi, son bo'lsa son bo'lib. Forma reset guruhni `defaultValue`'ga qaytaradi, u bo'lmasa birinchi `value`'ga. Checkbox'lar o'zini alohida reset qilmaydi, chunki keyin paydo bo'lgan checkbox guruhning birinchi qiymatini bilmaydi. Ilova rad etgan o'zgarish keyingisiga qo'shilmaydi.
42. Guruh ichidagi `value`li `Checkbox` guruhga tegishli: holatini, `name`, `disabled` va boshqalarni guruhdan oladi. `checked` berilgan checkbox (masalan, "hammasi") guruh ichida turadi, lekin uning qiymatiga kirmaydi.
43. Field ichida Field'ning label'i guruhni nomlaydi, har bir checkbox o'z id'sini saqlaydi.
44. Guruhdagi `required` faqat `data-required` beradi: HTML'da "kamida bittasi" degan qoida yo'q, uni ilova tekshiradi.
45. `NumberInput` qiymati son yoki `null` (bo'sh). Forma yashirin input orqali oddiy sonni yuboradi (`1234.5`): ekrandagi `$1,234.50` serverga bormaydi. Forma reset `defaultValue`'ga, u bo'lmasa birinchi qiymatga qaytaradi, CheckboxGroup'dagidek.
46. `onValueChange` yozish paytida ham chaqiriladi, qiymat doim `min` va `max` ichida bo'ladi. Chegara berilmasa, xavfsiz butun sonlar ichida: undan katta son raqamlarini yo'qotadi. Diapazondan chiqqan matn fokus ketganda yoki Enter bosilganda to'g'rilanadi. Hali tugamagan matn (`1.`, `-`, `007`) o'sha son bo'lib turguncha qayta yozilmaydi. Ilova bergan diapazondan tashqari son o'zgartirilmaydi, input `aria-invalid` bo'ladi.
47. `locale` provider'dan, u bo'lmasa `en-US`: server va brauzer bir xil matn chizadi. Ko'rinishni `formatOptions` belgilaydi (`Intl.NumberFormat` qoidalari: valyuta, foiz, kasr xonalari). NumberInput Zag'siz, o'zimizniki (82-qoida).
48. +/− tugmalari Tab bilan fokus olmaydi, klaviaturada strelkalar bor. Ekran o'quvchi bosganda ham ishlaydi. Tugmada so'z yozilsa, `incrementLabel` va `decrementLabel` ham o'sha so'z bo'ladi.
49. `MaskInput` maskasi: `#` raqam, `A` harf, `*` harf yoki raqam, qolgan belgi o'zicha yoziladi, `\` keyingi belgini o'zicha yozadi. Masalan `+998 (##) ###-##-##`.
50. Qiymat faqat yozilgan belgilar (`901234567`), forma ham shuni yashirin input orqali yuboradi. Ilova yoki server mask belgilari bilan bersa ham (`+998 (90) 123-45-67`, `+998901234567`), qiymat shu belgilarsiz olinadi.
51. Maska to'lmagan matn formani to'xtatadi: ko'rinadigan input'da maskadan qilingan `pattern` turadi, xabarni brauzer o'z tilida chiqaradi. Bo'sh input'ni faqat `required` to'xtatadi.
52. Tahrir eski va yangi matn farqidan hisoblanadi: o'rtada yozish, tanlab almashtirish va paste kursorni joyida qoldiradi. Faqat mask belgisi o'chirilsa, yonidagi yozilgan belgi o'chadi. To'liq raqam oldidagi kod (`+998`) paste'da tushib qoladi.
53. `PinInput` qiymati string (`"1234"`), forma ham butun kodni yuboradi. Kodning bir qismi formani to'xtatadi: yashirin input'da `pattern` bor, `required` bo'lsa bo'sh katakda brauzer xabari chiqadi.
54. O'rtadagi katak o'chirilsa, keyingilari chapga suriladi. Ilova o'zgarishni rad etsa, kataklar o'zgarishdan oldingi holatiga qaytadi. `autoSubmit` formani faqat kod yozib yoki paste qilib to'ldirilganda yuboradi, reset'dan keyin emas.
55. Har katakning ekran o'quvchi uchun nomi bor (`1 of 4`, `inputLabel` bilan o'zgaradi). Guruhni label yoki Field nomlaydi, Field label'i bosilsa yoziladigan katakka fokus o'tadi.
56. Bo'sh katakda default belgi yo'q (Zag'niki `○`, ekran o'quvchi uni "oq doira" deb o'qiydi). `otp` SMS'dagi kodni telefon taklif qiladigan qiladi.
57. `Combobox` qiymati Select'dagidek: `items`dan bittasining `value`si yoki `null`. Forma yashirin input orqali shu `value`ni yuboradi, input'dagi matnni emas. Hech narsa tanlanmagan bo'lsa, hech narsa yuborilmaydi.
58. Yozilgan matn ro'yxatni qisqartiradi: katta-kichik harf, harf ustidagi belgi va apostrof turi (`'`, `ʻ`, `‘`) farq qilmaydi. Enter birinchi mos elementni tanlaydi. Tanlangandan keyin input element nomini ko'rsatadi, ro'yxat yana hamma element bilan ochiladi. Boshqa qoida `filter` bilan beriladi.
59. Server qidiruvi: `filter={false}`, matn `onSearchChange`ga keladi, qidiruv tugaganda `''`. `loading` paytida ekran o'quvchiga yuklanayotgani aytiladi. Tanlangan element keyingi natijalarda bo'lmasa ham, uning nomi input'da qoladi.
60. Mos element tanlanmasa (Escape, fokus chiqdi), input tanlangan qiymat nomiga qaytadi. Input bo'shatilsa, qiymat `null` bo'ladi. Ilova rad etsa, eski nom qoladi. Forma reset `defaultValue`'ga, u bo'lmasa birinchi qiymatga qaytaradi.
61. Natijalar soni va "topilmadi" ekran o'quvchiga yozish to'xtaganda aytiladi (`resultsLabel`, `emptyLabel`). Ko'rinadigan "topilmadi" matni ekran o'quvchidan yashirin, ikki marta o'qilmaydi.
62. `MultiSelect` qiymati `items` qiymatlaridan massiv, doim `items` tartibida (qaysi tartibda tanlangani muhim emas). Son bo'lsa son bo'lib qaytadi, hech narsa tanlanmagan bo'lsa `[]`. `items`da hali yo'q qiymat (server ro'yxati yuklanayotgan bo'lsa) yo'qolmaydi: boshqa tanlovdan keyin ham ilova bergan ko'rinishida oxirida qaytadi, lekin `items` ro'yxatiga kirmaydi va trigger'da ko'rinmaydi.
63. Ro'yxat har tanlovdan keyin ochiq qoladi: bir nechtasini birdan belgilash uchun. Esc, Tab yoki tashqariga bosish yopadi. Trigger tanlanganlarning nomini vergul bilan ko'rsatadi, hech narsa bo'lmasa placeholder'ni.
64. Forma har qiymatni bitta `name` bilan yuboradi (`days=1&days=4`) yashirin `<select multiple>` orqali. CheckboxGroup'dan farqi: `required` HTML'ning o'zida ishlaydi, kamida bittasi tanlanmaguncha forma yuborilmaydi. Forma reset `defaultValue`'ga, u bo'lmasa birinchi qiymatga qaytaradi. Ilova rad etsa, eski tanlov qoladi.
65. Yopiq trigger'da strelkalar, Home/End va harflar qiymatni o'zgartirmaydi (Select'dan farqi): bir nechta qiymatda "keyingisi" degan narsa yo'q. Ochiq ro'yxatda Space va Enter belgilangan elementni qo'shadi yoki olib tashlaydi.
66. `DatePicker` qiymati ISO sana satri (`'2026-12-18'`) yoki `null`, `DateRangePicker` qiymati `{ start, end }` yoki `null`. Vaqt va vaqt zonasi yo'q: sana qaysi mamlakatda ochilsa ham o'sha sana. Forma yashirin input orqali ISO sanani yuboradi (`name`, oraliqda `startName` va `endName`), ekrandagi matnni emas.
67. Ekrandagi matn `locale` formatida (default `en-US`: server va brauzer bir xil yozadi), Grigorian kalendarda va lotin raqamlarida. Yozilgan matn fokus chiqqanda yoki Enter'da qat'iy o'qiladi: `locale` tartibida kun, oy va 4 xonali yil, yoki ISO. To'g'ri sana qiymat bo'ladi (`min`/`max` ichiga olinadi), bo'sh matn `null`. Mavjud bo'lmagan kun (`02/31/2026`), sananing bir qismi (`12/18`) yoki boshqa matn eski qiymatning matniga qaytadi: hech narsa taxmin qilinmaydi, Zag'dagidek bugungi sana qo'yilmaydi, vaqt zonasi ta'sir qilmaydi. Yozish paytida input sana shaklini ushlaydi (`editDateText`): sana qismlarga (kun, oy, yil) bo'linadi va har qism o'z joyida qoladi. Faqat raqam kiradi, ajratgich o'zi qo'yiladi, to'lgan qismga yozilgan raqam keyingisining o'rnini oladi, oxirgi qismdan keyin hech narsa yozilmaydi. O'rtadagi raqam o'chirilsa qolganlari surilmaydi, bo'shliq qoladi; o'chirilgan ajratgich qaytadi, faqat kursor siljiydi. Bir raqamdan keyin yozilgan ajratgich shu qismni yopadi (`1/` → `01/`, yil emas), paste'da har ajratgich yopadi (`1/5/2026` → `01/05/2026`), ajratgichsiz raqamlar qismlarni ketma-ket to'ldiradi, ISO o'z kuniga aylanadi (paste; kun birinchi turgan shaklda ISO qo'lda yozilmaydi, chunki qism chegaralari unga yo'l bermaydi). Yozilayotgan oy va kun haqiqiy qoladi: hech bir ikkinchi raqam to'ldira olmaydigan birinchi raqam nol bilan kiradi va qismni yopadi (`7` → `07/`), oy yoki kun bo'lmaydigan ikkinchi raqam qabul qilinmaydi (`13`, `00`, `32`); oy kundan oldin bo'lsa, kun oyning uzunligini biladi (fevralda `30` yo'q). Oyga nisbatan kun (`31.02`) o'qishda tekshiriladi. Tahrirdan oldingi matn kerak emas: faqat yangi matn va kursor o'qiladi, React va Vue bir xil ishlaydi. Bu birinchi qatlam, o'qish esa ikkinchisi.
72. Oraliqning ikki input'i guruh, label uni nomlaydi; input'lar `Start date` va `End date` (`startLabel`, `endLabel`). Tugmalar nomi `triggerLabel`, `prevLabel`, `nextLabel`, `clearLabel` bilan o'zgaradi. Ochiq kalendar faqat brauzerda chiziladi: "bugun" foydalanuvchining kuni.
68. `min`, `max` ISO satr, `isDateUnavailable(date)` ISO satr oladi. Bunday kunlar kalendarda `data-unavailable` bo'ladi va tanlanmaydi.
69. Kalendar kun, oy va yil ko'rinishida; sarlavhadagi tugma ko'rinishni almashtiradi. Tanlangandan keyin yopiladi (`closeOnSelect`), oraliqda ikkinchi sana tanlangach.
70. Oraliqda birinchi bosish boshlanish, ikkinchisi tugash; tugash oldinroq bo'lsa, joylari almashadi. Faqat boshlanish tanlanib yopilsa, qiymat o'zgarmaydi: yarim oraliq yuborilmaydi.
71. Forma reset, rad etilgan o'zgarish, Field va `required` boshqa inputlardagidek.
73. `FileUpload` qiymati qabul qilingan fayllar (`File[]`). `onValueChange(files, { rejected })` rad etilganlarni ham beradi: fayl va sabablar (`FILE_INVALID_TYPE`, `FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `TOO_MANY_FILES`, `FILE_EXISTS`).
74. Forma fayllarni yashirin `<input type="file">` orqali oladi: oddiy forma va `FormData` ularni yuboradi, `required` HTML'ning o'zida ishlaydi. Forma reset fayllarni `defaultValue`'ga, u bo'lmasa boshqariladigan komponentning birinchi qiymatiga qaytaradi.
75. Cheklovlar: `accept` (MIME yoki kengaytma: `image/*`, `.pdf`), `maxFiles` (default 1), `maxFileSize`, `minFileSize` (baytda). Cheklovdan o'tmagan fayl qiymatga kirmaydi, sababi bilan rad etilganlar ro'yxatiga tushadi; sodda ko'rinish sababni matn bilan ko'rsatadi (`rejectionText` bilan o'zgaradi).
76. Fayl tashlash (drag and drop) zonasi fayllarni va sichqoncha bosishini qabul qiladi, lekin tugma emas: klaviatura uchun yo'l uning ichidagi "Choose" tugmasi (Enter, Space). Tugma ichida tugma bo'lsa, ekran o'quvchi ikkalasini ham to'g'ri aytmaydi. Field'ning label'i fayl tanlash oynasini ochadi, tavsifi esa tugmani tasvirlaydi. Sahifaning boshqa joyiga tashlangan fayl brauzerda ochilib ketmaydi.
77. Rasm ko'rinishi uchun yaratilgan manzil (`URL.createObjectURL`) fayl olib tashlanganda yoki komponent yo'qolganda bo'shatiladi.
78. Komponent o'zi aytadigan har bir so'z (tugma nomi, ekran o'quvchiga xabar, fayl rad etilish sababi) `Texts` ichida turadi. `en` (default), `uz` va `ru` to'plamlari bor. `ShapeonProvider` ularni butun ilovaga beradi; ichki provider faqat o'zi bergan so'zlarni o'zgartiradi; komponentning prop'i (`triggerLabel` va hokazo) hammasidan ustun. Son qatnashgan so'zlar funksiya: ruscha ko'plik shakllari `Intl.PluralRules` bilan. Core'ga so'zlar alohida parametr bo'lib keladi, global holat yo'q: serverda so'rovlar bir-biriga aralashmaydi.
79. Sana brauzerga bog'liq emas. Chromium'da (Chrome, Edge, Yandex) o'zbekcha `Intl` ma'lumoti yo'q: oy `M12`, kunlar inglizcha chiqadi; WebKit ruscha kunni bosh harf bilan yozadi; server va brauzer ham farq qilishi mumkin. Shuning uchun `uz` va `ru` to'plamlari kalendarning o'z so'zlarini (oylar, kunlar, oy sarlavhasi, to'liq sana) va sana shaklini olib yuradi. O'zbekcha shakl `18.12.2026` (`dd.mm.yyyy`). Placeholder (`kk.oo.yyyy`), ekrandagi matn, o'qish va kiritiladigan belgilar shu shakldan olinadi. Boshqa tildagi `locale` prop'i berilsa, o'sha til uchun brauzerning `Intl`'i ishlatiladi.
80. Haftaning birinchi kuni `locale`'dan olinadi (`Intl.Locale` hafta ma'lumoti; Firefox'da u bo'lmasa, mintaqalar jadvali, ICU bilan solishtirilgan): `en-US` yakshanba, `uz` va `ru` dushanba. `startOfWeek` uni o'zgartiradi.
81. Muvozanat: oddiydan boshlanadi, kerak bo'lganda moslashuvchan. Pog'onalar: oddiy ko'rinish, keyin bitta bo'lak uchun slot, keyin parts, keyin hook. Pog'onalar orasida jarlik yo'q: har pog'onada bir xil API. Prop faqat tez-tez kerak bo'ladigan narsa uchun, qolgani slot yoki parts orqali. Tashqaridan boshqarishning bitta yo'li bor. Har komponentda amallar va holatlar bir xil nomlanadi (`open`, `setValue`, `clear`, `loading`). Ishlashi uchun shart bo'lmagan stil inline turmaydi.
82. Raqamlar brauzerga bog'liq emas. Chromium o'zbekcha raqamni inglizcha yozadi (`1,234.5`) va `1234,5`ni 12345 deb o'qishi mumkin. Shuning uchun `uz` va `ru` to'plamlari raqam so'zlarini (`number`: o'nlik vergul, minglar orasida bo'sh joy, foiz, pul va o'lchov nomlari) olib yuradi. Raqamni yozishda raqamlarning o'zi `en-US`'dan (u hamma brauzerda bor), belgilar va nomlar to'plamdan olinadi. O'qish o'zimizniki: `1234,5` ham, `1234.5` ham 1234.5; ikki ma'noli `1,234.5` umuman o'qilmaydi. NumberInput shu sababli Zag'siz yozildi: boshqariladigan input, qadamlar, bosib turilganda takrorlanadigan tugmalar va klaviatura o'zimizda (10 kB kichikroq).
83. Uzun ro'yxat sahifalab yuklanadi: `hasMore` va `onLoadMore({ signal })`. Ro'yxat oxiriga scroll qilinganda, oxirgi element klaviatura bilan belgilanganda yoki ro'yxat scroll'siz qisqa bo'lsa, keyingi sahifa so'raladi; har sahifa bir marta. Joyiga qo'yilmagan popup (balandlik chegarasi hali yo'q) qisqa hisoblanmaydi. Yangi qidiruv eski sahifa so'rovini `AbortSignal` bilan tugatadi; `onSearchChange(text, { signal })` ham shunday. `loading` paytida loading part'i chiqadi: ichiga ilovaning spinner'i qo'yiladi (React `renderLoading`, Vue `loading` slot, parts'da `ComboboxLoading`); ekran o'quvchi `loadingLabel`ni ro'yxatning o'zidan eshitadi. Mantiq core'da (`createMoreLoader`, `nearEnd`, `moreOf`): Combobox, Select va MultiSelect shundan foydalanadi, DataTable ham foydalanadi. Select va MultiSelect'da Zag yuklanishni e'lon qilmaydi: root'da doim turadigan, ko'rinmas `role="status"` bor (ro'yxat ichida emas, chunki `listbox` faqat option saqlaydi; yangi paydo bo'lgan live region o'qilmaydi), yuklanishda unga `loadingLabel` yoziladi; ro'yxat `aria-busy`. Ro'yxatdagi loading part'i faqat ko'rish uchun (`aria-hidden`).
84. Komponent o'zi chizadigan har bir tugma va ikonka part bo'ladi; part'ga children berilmasa, o'zining standart ichini chizadi. Shuning uchun faqat keraklisi almashtiriladi, qolgani o'zicha qoladi. Simple form'da shu part'ning ichi part nomi bilan almashtiriladi: React'da `ReactNode` prop, Vue'da kebab nomli slot (`indicator` → `CheckboxIndicator`, `prevTrigger` / `#prev-trigger` → `DatePickerPrevTrigger`, `increment` → `NumberInputIncrement`, `previous`/`next`/`ellipsis` → Pagination, `close` → `ToastClose`, `separator`). Shapeon qo'yadigan inline stil faqat ishlash uchun kerak bo'lganda (styling qo'llanmasida ro'yxat), va foydalanuvchining `style`i undan ustun: `attrsOver` uni xususiyatma-xususiyat ustiga qo'yadi (Vue'da avval `normalizeStyle`). Ikonkali tugmaning nomi ekran o'quvchi uchun texts'dan keladi, ikonkaga so'z kerak emas.
85. Tashqaridan boshqarishning yagona yo'li `api`: holati bor har komponent Root'ida va simple form'ida hook qaytargan narsani oladi. Komponent shu holat bilan chiziladi, sahifa esa uni o'qiydi va amallarini (`setOpen`, `setValue`, `focus`…) istalgan joydan chaqiradi; holat reaktiv, obuna kerak emas. `api` bilan sozlamalar (Vue'da `v-model` va hodisalar ham) hook'da. Majburiy sozlamasi bor komponentlarda (`items`, `mask`, `pageCount`) turlar sozlamani yoki `api`ni oladi, ikkalasini emas; hammasida dasturchi rejimida konsol `api` yonida berilgan sozlamani aytadi. Hook o'zi qaysi Field ichida chaqirilganini va o'z sozlamalarini belgilab qo'yadi: Root va simple form ro'yxatni, katak sonini, fayl chegarasini undan oladi; boshqa Field ichidagi Root ogohlantiradi. `api` birinchi render'dan beriladi yoki umuman berilmaydi: React'da hook'lar tartibi uchun, o'zgarsa aniq xato; Vue'da konsol aytadi. Submenu `api` olmaydi. Toaster store orqali (`toaster.show`), ConfirmDialog `open`/`onOpenChange` orqali boshqariladi: ConfirmDialog `api` olmaydi, chunki holatini o'zi ushlaydi.
86. Umumiy narsalar hamma komponentda bir xil nomlanadi: `open`/`setOpen`, `value`/`setValue`/`clear`, ko'pdan bittasi `remove`, `checked`/`setChecked`, `focus`, kalendar `goToPrev`/`goToNext`/`canGoPrev`/`canGoNext`, uzun ro'yxat `hasMore`/`loading`/`loadMore`. `open` faqat popup ochiq-yopiqligi (FileUpload'dagi fayl oynasi `openFilePicker`). Nom o'zgarsa, eskisi `@deprecated` bo'lib ishlayveradi, dasturchi rejimida bir marta yangi nomini aytadi (`deprecated()` core'da) va keyingi minor versiyada olib tashlanadi; releases sahifasi eski va yangisini yonma-yon ko'rsatadi.
87. Kit bitta uslubda: neytral (oq fon, nozik chiziqlar, o'rtacha radius). Uch uslub (neytral, yumshoq, korporativ) haqiqiy komponentlarda solishtirildi (#44), foydalanuvchi neytralni tanladi. Standart asosiy rang qora-oq (yorug' rejimda qora, to'q rejimda oq); rangli temalar: `blue`, `green`, `violet`, `orange`, `rose`, qaytarish uchun `mono`. Har temada oq matn asosiy rang ustida 4.5:1 dan kam emas, shuning uchun to'q rejimda ham bir xil to'q rang. Tugma turi va o'lchami yangi prop emas, atribut: `data-variant="primary|ghost|danger"`, `data-size="sm|lg"`. Kit CSS'i bitta fayl, build `@import`larni joyiga qo'yadi (bitta so'rov). Paket hozircha `private`: birinchi nashr reliz PR'ida qo'lda, keyin trusted publishing.
88. Faqat ko'rinishdan iborat komponentlar (Card, Tag, Skeleton, EmptyState) holatsiz, `api`siz va hook'siz: qism nomlari bilan oddiy element, simple form'i bor (Card: `title`, `description`, `footer`; EmptyState: `icon`, `title`, `description`, oxirida children). Core'ga kirmaydi, faqat EmptyState sarlavhasi texts'da (`emptyState.title`), berilmasa shu chiqadi, `null` yoki `''` hech narsa chiqarmaydi. Tag rangi `type` → `data-type` (`accent`, `info`, `success`, `warning`, `error`), olib tashlash tugmasi yo'q: u 1.0 dan keyingi TagsInput'ning ishi. Skeleton va EmptyState ikonkasi `aria-hidden`; yuklanayotgan joyga `aria-busy`ni ilova qo'yadi. Sarlavhalar `div`, daraja sahifaga qarab `as` bilan beriladi.
89. Sana matnining shaklini ilova `format` bilan beradi: `dd`, `mm`, `yyyy` bir martadan, istalgan tartibda, orasida istalgan belgi (`dd/mm/yyyy`, `yyyy-mm-dd`, `dd | mm | yyyy`). Ekrandagi matn, yozishdagi qismlar, placeholder, yozilgan matnni o'qish va yoziladigan belgilar shu bitta qiymatdan; qiymat va forma ISO qoladi. Ustunlik: `format`, keyin kalendarning o'z so'zlari (`uz`, `ru`), keyin `locale`. Uch qismi bo'lmagan format yo'q hisoblanadi: dasturchi rejimida har noto'g'ri format uchun bir marta konsolga yoziladi.
90. DataTable o'z yadrosida, TanStack'siz (uning yadrosining o'zi 25 kB). Brauzer va server uchun bitta so'rov shakli: `{ sort, search, filters, page, pageSize, cursor }`. Saralash bitta ustun bo'yicha: sarlavha bosilganda o'sish, kamayish, keyin kelgan tartibi. Filtr maydonlari (Select, DatePicker…) ilovaniki: DataTable faqat ularning holatini ushlaydi, standart filtr bir xil qiymat, ro'yxatdan biri yoki `{ from, to }` oralig'i, ustun o'z `filter`ini bera oladi. Ko'rinadigan narsa o'zgarsa (saralash, qidiruv, filtr, sahifa hajmi), birinchi sahifaga qaytiladi. Brauzerda: filtr, qidiruv, saralash, sahifa ketma-ketligida; qidiruv har so'zni istalgan qidiriladigan ustunda topadi, katta-kichik harf va o'zbekcha apostroflar (`ʻ ‘ ’ ' \``) farqsiz; tartib tilning `Intl.Collator`i bilan (raqam raqamdek, sana vaqtidek), bo'sh qiymat (NaN va noto'g'ri sana ham) ikki yo'nalishda ham oxirida, teng qiymatlar kelgan tartibida. Core funksiyalari sof, kesh yo'q: qatorlar joyida o'zgarishi mumkin (Vue), shuning uchun keshni adapter o'z vositasi bilan qiladi (`computed`, `useMemo`): mos qatorlar (`matchRows`) faqat sahifa o'zgarganda qayta hisoblanmaydi, qidiruv matnlari (`searchIndex`) qatorlar o'zgarmaguncha saqlanadi (100 000 qatorda saralash ~20 ms, indeks 26 ms, qidiruv 4 ms, sahifa 0.2 ms). Qatorning faqat o'z maydoni o'qiladi (meros olingani emas), `__proto__` kabi kalit oddiy kalit. Server rejimi sahifa raqami va jami son bilan, yoki raqamsiz API uchun `cursor` bilan. So'rov sahifa manzilida: `queryToSearchParams`/`queryFromSearchParams` (`sort=-total&q=…&f.city=…&f.tags[]=…&page=2`); standartga teng narsa yozilmaydi, olib tashlangan standart bo'sh yoziladi (qaytib kelmasin), ro'yxat `[]` bilan (bittalik ro'yxat ham ro'yxat qoladi), faqat `{from,to}` JSON o'qiladi; router ilovaniki. 0.3'ga kirmaydi: ustun kengligi va tartibini o'zgartirish, guruhlash, joyida tahrir, daraxt qatorlar.
91. DataTable qismlari oddiy `<table>` ustida: `DataTableRoot` (holat, ekran o'quvchi uchun `role="status"`: qidiruv yoki filtrdan keyin nechta qator qolgani), `Search` (`type="search"`, `data-shapeon="input data-table-search"`, kit input ko'rinishini oladi), `Table`, `Head`, `HeaderCell` (`scope="col"`, saralanadigan ustunda `aria-sort` va ichida tugma), `Body`, `Row`, `Cell` (`data-align`), `Empty` (barcha ustunlar bo'ylab bitta katak: "No rows yet" yoki qidiruvdan keyin "Nothing found"), `Pagination` (Pagination komponenti, bitta sahifada chizilmaydi, nomi jadvalnikidan: "Pages of Orders", landmark nomlari takrorlanmasin). Har qism o'zining standart ichini chizadi, children yoki slot uni almashtiradi; Vue'da hujayra `cell-<key>`, sarlavha `header-<key>`, bo'sh qator `empty` slotlari. `api` boshqa komponentlardagidek.
92. DataTable'da tanlash (`selectable`): har qator oldida oddiy `<input type="checkbox">` (`aria-label` qatorning birinchi katagidan: "Select Ali Valiyev"; katak bo'sh bo'lsa qator raqamidan: "Select row 4"), sarlavhada sahifadagi qatorlarni tanlaydigan quti ("Select the rows of this page"; bir qismi tanlansa `indeterminate`, bu faqat DOM xossasi, HTML'da yo'q). Tanlov qator kalitlari (`rowKey`, standart `id`, bo'lmasa qatorning barcha qatorlar ichidagi birinchi o'rni `#4`: saralash va qidiruvda o'zgarmaydi; bir obyekt ikki marta kelsa, bir xil `id`li ikki qatordek bitta kalit), sahifa, qidiruv va filtrdan keyin ham saqlanadi. Kalitlar doim qatorlar tartibida, takrorsiz, faqat hali bor qatorlarniki (o'chirilgan qator tanlovdan tushadi; `isSelected` ham shunday). Tanlangan qatorlar sof `selectedRowsOf`da, adapter uni qatorlar va kalitlar o'zgarguncha saqlaydi (100 000 qatorda bir o'tish ~3 ms, har renderda emas). Ilova tanlovni o'zgartirmay qoldirsa (controlled), quti eski holatini qayta ko'rsatadi: React `checked`ni o'zi tiklaydi, `indeterminate`ni va Vue'da ikkalasini adapter tiklaydi. Qator bosilganda tanlanmaydi, Shift bilan oraliq yo'q (keyin, kerak bo'lsa). `tr`da `data-selected` (`aria-selected` emas: oddiy jadvalda u yaroqsiz, faqat grid'da). `name` berilsa, root ichida har kalit uchun `type="hidden"` maydon: forma kalitlarni yuboradi. `selected`/`onSelectedChange` (Vue `v-model:selected`) yoki `defaultSelected`.
93. DataTable server rejimi (`server`): qatorlarni ilova yuklaydi, jadval o'zi so'ramaydi (har qanday so'rov kutubxonasi, router bilan ishlasin). Jadval faqat sahifadagi qatorlarni kelgan tartibida ko'rsatadi: saralamaydi, qidirmaydi, filtrlamaydi, sahifaga bo'lmaydi. `{ total }` bo'lsa raqamli sahifalar; `{ nextCursor }` bo'lsa cursor bilan (`null` oxirgi sahifa): sahifalar soni ko'rilgan sahifa + keyingisi, ko'rilgan sahifalar cursor'i adapterda (`Map`) saqlanadi, manzildan kelinganda oldingi sahifa noma'lum bo'lsa birinchi sahifaga qaytiladi; `total` `NaN`. Ortiqcha sahifa raqami faqat server javob bergandan keyin to'g'rilanadi (`loading === false` va `total > 0`): birinchi javobgacha jami son noma'lum (manzildagi 9-sahifa 1-ga aylanib ketmasin); `loading` berilmasa to'g'rilanmaydi (Vue'da ham `undefined`). Cursor xotirasi saralash, qidiruv, filtr yoki sahifa hajmi o'zgarsa tozalanadi; cursor'siz so'rov birinchi sahifa. Yaroqsiz `total` (NaN, manfiy) shu sahifagacha bo'lgan qatorlar soni deb olinadi. `loading`: jadvalda `aria-busy`, root'da `data-loading`, sahifa tugmalari `disabled` (fokus qoladi), qator yo'q bo'lsa "Loading…", natija soni yuklanish paytida aytilmaydi (eskisi bo'lardi). `onQueryChange(query, { signal })`: keyingi so'rovda signal tugaydi (Combobox'dagi `onSearchChange` kabi); debounce ilovada: shu signal bilan kutish. Tanlov boshqa sahifadagi kalitlarni saqlaydi (`selectedRowsOf(..., server)`): o'z kaliti yo'q qator tanlanmaydi (quti `disabled`; uning sahifadagi o'rni keyingi sahifada boshqa qatorniki), development'da bir marta ogohlantiriladi. `signal` jadval yangi so'rov berganda va yo'qolganda tugaydi; ilova so'rovni o'zi o'zgartirsa, eskisini o'zi to'xtatadi.
94. DataTable `virtual`: brauzerdagi ko'p qator sahifalar o'rniga bitta scroll qutida (`DataTableViewport`), faqat ko'rinadiganlari va atrofidagi bir nechtasi chiziladi, qolgani bo'sh joy qatorlari (`data-table-space`, `aria-hidden`). Hisob core'da sof: `virtualIndexes` (ko'rinadigan qatorlar + `overscan`, standart 6; o'lchanmagan quti 600px deb olinadi, SSR ham), `virtualItems` (qatorlar va bo'sh joylar). Qator balandligi bitta: birinchi chizilgan qatordan o'lchanadi, `rowHeight` faqat taxmin; kit'da katak bir qator (`nowrap`, `ellipsis`). Fokusdagi qator (`keep`) qayerda bo'lsa ham chiziladi: klaviatura joyini yo'qotmaydi. Scroll chizilgan qatorlar ichida bo'lsa qayta chizilmaydi. Quti balandligi inline `max-block-size: var(--shapeon-data-table-height, 30rem)`: balandliksiz quti hamma qatorni chizib sahifani qotirardi; ilova o'zgaruvchini o'z CSS'idan beradi. `aria-rowcount` (hammasi + sarlavha), `aria-rowindex`, quti `role="region"`, `tabindex=0`, jadval nomi bilan. Sarlavhadagi quti mos keladigan hamma qatorni tanlaydi ("Select all rows"); kalitlar faqat biror narsa tanlanganda o'qiladi. `server` bilan emas: u sahifalaydi (development'da bir marta aytiladi). 100 000 qator: saralash, qidiruv va sahifa core testida 2 soniya chegarasi bilan (O(n²) ni ushlash uchun), e2e'da ikki saralash 3 soniyadan kam.
95. CascadeSelect (viloyat → tuman → mahalla kabi ichma-ich tanlov) o'zimizniki: Zag'ning `cascade-select`i 1.49'da Beta, unda qidiruv ham, bosqichma-bosqich yuklash ham yo'q. Popup qatlami (joylashuv, Escape, tashqariga bosish) Zag popover'dan, TimeInput'dagidek (`keepOpenForToasts` bilan).
96. Elementlar daraxt: `{ value, label, disabled, children }`, Select elementining shakli ustiga `children`. `children` yo'q element barg; `branch: true` bo'lsa, farzandlari `loadChildren(item, { signal })`dan keladi. Qiymat yo'l: qiymatlar ro'yxati (`['toshkent', 'chilonzor', '12']`), `null` bo'sh. Asl holatda faqat barg tanlanadi; `anyLevel` istalgan darajani tanlashga ruxsat beradi. Yo'q yoki o'chirilgan elementga olib boradigan yo'l qabul qilinmaydi.
97. Trigger tugma, Select'dagidek: tanlangan yo'lni yorliqlari bilan yozadi (`Toshkent / Chilonzor / 12-mahalla`), ajratuvchi `separator` (asl ` / `). Forma yashirin input yo'lning oxirgi qiymatini yuboradi: server ko'pincha bargning id'sini kutadi; bargning qiymatlari butun daraxtda bir xil bo'lmasligi kerak, docs shuni aytadi. `required` bo'sh qiymatda formani to'xtatadi, reset `defaultValue`'ga qaytaradi.
98. Ochilganda har daraja o'z ustuni: ochiq yo'ldagi har element uchun bitta `role="listbox"` (nomi ota elementning yorlig'i, birinchisi komponentning nomi), elementlar `role="option"`, tanlangan yo'ldagilari `aria-selected`. Farzandi bor element `data-has-children` va ekran o'quvchi uchun texts'dan "ichida yana bor" so'zini oladi. Fokus ochiq ustunda, belgilangan element `aria-activedescendant` bilan: ↑ ↓ ustun ichida (o'chirilganini o'tib), Home/End, harf yozilsa shu harfdan boshlanadiganiga, → yoki Enter farzandli elementning ustunini ochadi (kerak bo'lsa yuklaydi), ← ota ustunga qaytadi, Enter/Space bargni tanlab yopadi, Escape yopib fokusni trigger'ga qaytaradi. Sichqoncha bosganda ham shunday: farzandli element ustunni ochadi, barg tanlanadi. `anyLevel` bilan farzandli elementni bosish (yoki Enter) uni tanlaydi va ustunini ochadi, panel ochiq qoladi.
99. Qidiruv (`searchable`): panel tepasida qidiruv maydoni (`role="combobox"`, fokus unda, `aria-activedescendant` natijada). Matn bo'lsa, ustunlar o'rniga bitta ro'yxat chiqadi: tanlanadigan mos elementlar to'liq yo'li bilan (`Toshkent / Chilonzor / 12-mahalla`), mos kelgan qismi `<mark>`da. Moslik yorliqda katta-kichik harfga va o'zbekcha tutuq belgisining shakliga (`ʻ ' ‘ ’ \``) qaramaydi. Qidiruv yuklangan elementlar ichida; serverdan qidirish uchun `searchItems(text, { signal })` yo'llar ro'yxatini qaytaradi, eski so'rov bekor qilinadi.
100. Yuklash: `branch` element ochilganda `loadChildren` chaqiriladi; ustun `aria-busy`, texts'dan "Yuklanmoqda". Kelgani engine'ning yo'l bo'yicha xaritasida saqlanadi (ilovaning obyektlari o'zgarmaydi), qayta ochilganda so'ralmaydi. Boshqa elementga o'tilsa, eski so'rov `signal` bilan bekor qilinadi va kech kelgan javob olinmaydi. Xato bo'lsa, ustunda xabar va "Qayta urinish" tugmasi. Boshlang'ich qiymat hali yuklanmagan yo'lda bo'lsa, yo'lning darajalari birin-ketin yuklanadi, trigger yorliqlarni ular kelganda yozadi.
101. Tor ekranda (36rem'dan tor, telefon) faqat oxirgi ochiq ustun ko'rinadi, tepasida "Orqaga" tugmasi (`back-trigger`, ← bilan bir xil); keng ekranda ustunlar yonma-yon, har biri o'zi aylanadi. Buni kit media query bilan qiladi; engine ikkala holatda bir xil qismlarni chizadi. Forma uchun native select root ichida turadi (kit root'ga `position: relative` beradi), shunda brauzer yetishmayotgan qiymatni o'sha joyda ko'rsatadi.
102. Matnlar `cascadeSelect` to'plamida (uz, ru, en): placeholder, orqaga, yuklanmoqda, natija yo'q, qidiruv, tozalash, xato, qayta urinish, "ichida yana bor". Simple form: `items`, `label`, `placeholder`, `separator`, `searchable`, `anyLevel`, `loadChildren`, `searchItems`, `clearable`, joylashuv va holatlar; part'lar: `Root`, `Label`, `Control`, `Trigger`, `ValueText`, `ClearTrigger`, `Content`, `Search`, `BackTrigger`, `Levels`, `Column`, `ColumnStatus`, `RetryTrigger`, `Item` (ichida `item-text`, `item-more`, `item-indicator`), `MatchList`, `Match`, `Empty`; forma uchun native `<select>` (`hidden-select`), uning yagona option'i har qiymat uchun yangi element (WebKit bo'sh topgan select'ni option joyida o'zgarsa ham invalid qoldiradi, FAILURES.md).
103. Ko'p yo'lni birga tanlash (`multiple`) 0.8'da yo'q, keyinroq.
104. Sudrab-tashlash yadrosi o'zimizniki (`packages/core/src/drag.ts`), kutubxonasiz: Zag'da yo'q, dnd-kit React hook'lariga bog'langan, SortableJS esa DOM'ni o'zi ko'chiradi va React yoki Vue holati bilan urishadi. Sichqoncha, barmoq va qalam bitta yo'ldan, Pointer Events bilan keladi; klaviatura alohida. Bitta yadro SortableList'ga, keyin Kanban, Calendar va resurs timeline'ga xizmat qiladi.
105. Ma'lumot ilovaniki: yadro hech narsani o'zi ko'chirmaydi. Tashlanganda yangi tartibni aytadi (`onValueChange(order, { items, move })`, `move` = `{ value, item, from, to }`, forma reset'ida `null`), ilova o'z ro'yxatini yangilaydi. Sudrash paytida adapter ro'yxatni "oldindan ko'rish" tartibida chizadi: sudralayotgan element nishon joyida turadi (`data-dragging="pointer"`, kit uni bo'sh joy qilib ko'rsatadi), kursor ortidan esa uning nusxasi yuradi. Hodisalar sudrash holatini render'dan emas, runtime'dan o'qiydi: bir necha `pointermove` adapter qayta chizguncha kelishi mumkin.
106. Nusxa (overlay) elementning DOM nusxasi (`cloneNode`), ildiz ichidagi bo'sh `overlay` qismga qo'yiladi (framework uning ichiga tegmaydi), `position: fixed`, `aria-hidden`, `inert`, id'lari olib tashlangan. Ildiz ichida turgani uchun ilovaning va kitning stillari, CSS o'zgaruvchilari unga ham tushadi. Har kadrda faqat `transform` o'zgaradi, framework qayta chizilmaydi. Joyi har safar o'lchab tuzatiladi: `transform` qilingan ota element `fixed`ni o'ziga bog'lasa ham nusxa kursor ostida qoladi. Tashlanganda nusxa elementning yangi joyiga suzib boradi va yo'qoladi.
107. Boshlash: tutqichdan har qanday ko'rsatkich bilan 4 px siljiganda (tutqichda `touch-action: none`, prop'larida keladi); elementning boshqa joyidan sichqoncha va qalam 4 px siljiganda, barmoq esa 250 ms bosib turilganda, shu vaqtda 8 px'dan ko'p siljisa bu scroll, sudrash boshlanmaydi. Boshlangandan keyin barmoq sahifani aylantirmaydi (`touchmove` to'xtatiladi), uzoq bosishdagi menyu chiqmaydi, matn belgilanmaydi. Ichidagi tugma, havola, input va `contenteditable`dan sudrash boshlanmaydi (tutqichning o'zi bundan mustasno). Escape sichqoncha bilan sudrashni ham bekor qiladi.
108. Nishon hisobi sof funksiya, DOM'siz sinaladi: sudrash boshidagi o'lchamlardan, ro'yxat kontentining koordinatalarida (scroll'ga chidamli). Sudralayotgan elementning boshi (tepasi yoki o'qish yo'nalishidagi chekkasi) qolgan elementlarning o'rtasidan o'tganda joy almashadi; o'z ro'yxatida u olib tashlanib, keyingilar uning o'rni qadar suriladi. Shuning uchun animatsiya yoki scroll paytida nishon titramaydi.
109. Avtoscroll: kursor scroll qutisi yoki oynaning chetiga 48 px'dan yaqin bo'lsa, chetga qanchalik yaqin bo'lsa shunchalik tez aylanadi (kadrda ko'pi bilan 16 px), nishon har kadrda qayta hisoblanadi.
110. Klaviatura tutqichda (`handle`, `<button>`): Space yoki Enter oladi, strelkalar ko'chiradi (vertikalda ↑ ↓, gorizontalda ← →, RTL'da teskari), Home va End boshi va oxiriga, Space yoki Enter qo'yadi, Escape bekor qilib joyiga qaytaradi, Tab bekor qilib fokusni o'tkazadi, boshqa joyga bosish ham bekor qiladi. Klaviaturada nusxa yo'q: element o'zi ko'chadi va fokus tutqichida qoladi.
111. Ekran o'quvchi: tutqich nomi "Ko'chirish: {element}", `aria-describedby` yashirin qo'llanmaga ("Olish uchun Space yoki Enter..."). Olish, har ko'chish, qo'yish va bekor qilish `aria-live="assertive"` holat qismida aytiladi ("Uchinchi element olindi, 5 tadan 3-o'rin"), sichqoncha bilan sudralganda ham. Matnlar `sortableList` to'plamida (uz, ru, en). Eskirgan `aria-grabbed` va `aria-dropeffect` ishlatilmaydi.
112. Joylar orasidagi siljish FLIP animatsiyasi (Web Animations, 150 ms); `prefers-reduced-motion`da animatsiya yo'q. `canMove({ value, item, from, to })` false qaytargan joy nishon bo'lmaydi: kursor oxirgi mumkin joyda qoladi, klaviatura undan sakrab o'tadi. `disabled` element olinmaydi, boshqalar uning yonidan o'tadi; butun ro'yxat ham `disabled` bo'ladi.
113. SortableList: bitta ro'yxat tartibi. Qiymat qiymatlar ro'yxati tartibda (`value`, `defaultValue`, `onValueChange`), elementlar Select shaklida (`{ value, label, disabled }`). `value`da yo'q element oxiriga qo'shiladi, elementda yo'q qiymat tashlanadi. `name` bo'lsa har qiymat tartibda yashirin input bo'lib forma bilan ketadi (`FormData.getAll(name)`), forma reset boshlang'ich tartibni qaytaradi. Qismlar: `Root` (holat, yashirin qo'llanma, `role="status"`, overlay), `Label`, `Content` (`<ul>`, `data-orientation`), `Item` (`<li>`, `data-value`, `data-dragging="pointer"` yoki `"keyboard"`, `data-disabled`), `Handle`. Simple form: `items`, `label`, `orientation`, `renderItem`, `name`, `disabled`, `canMove`; tutqich har elementning boshida.
114. Kanban: ustunlar va kartalar, o'sha yadroda. Qiymat ilovaniki: ustunlar tartibda, har birida kartalar qiymatlari tartibda (`[{ column, cards }]`, `value`, `defaultValue`, `onValueChange(value, { columns, move })`). Karta `{ value, label, column, disabled }`, ustun `{ value, label, limit, disabled }`. `value`da yo'q ustun oxiriga, joylanmagan karta o'z `column`ining oxiriga qo'shiladi; yo'q qiymat va doskada yo'q ustunning kartasi tashlanadi. `move` karta uchun `{ type: 'card', value, item, from: { column, index }, to: { column, index } }`, ustun uchun `{ type: 'column', value, item, from, to }`; qaytarilgan ko'chishda `null`.
115. Karta nishoni ikki qadam: avval kursor ostidagi (yoki eng yaqin) ustun, sudrash boshidagi ustun o'lchamlaridan, keyin o'sha ustun ichida SortableList'dagi `dragTarget`. Yig'ilgan ustunga karta oxiriga tushadi. Ustun doska bo'ylab gorizontal ro'yxat kabi sudraladi, tutqichidan yoki sarlavhasidan (ichidagi tugmalardan emas). Doska ham, kartalarini aylantiradigan ustun ham chetda o'zi aylanadi.
116. `limit`: to'lgan ustun boshqa ustundan karta olmaydi, o'z ichida tartib o'zgaraveradi; sudrash va klaviatura undan sakrab o'tadi (`isFull`, `data-full`, hisob "2 / 3"). `canMove(move)` karta ham, ustun ham uchun so'raladi; rad etilgan joy nishon bo'lmaydi. `disabled` karta olinmaydi; `disabled` ustun kartalarini bermaydi va olmaydi; butun doska ham `disabled`.
117. Saqlash: `onMove(move)` ko'chish ko'rsatilgandan keyin chaqiriladi. U promise qaytarsa, karta yoki ustun `data-pending` bo'ladi va promise tugaguncha qayta olinmaydi; promise yiqilsa, doska uni joyiga qaytaradi, `onValueChange`ni `move: null` bilan chaqiradi va ekran o'quvchiga "Ko'chirib bo'lmadi" deydi. Karta ko'chish qo'ygan ustunda tursa (ichida qayerda bo'lmasin) qaytadi; ustun esa ko'chish qo'ygan joyida tursa qaytadi, aks holda keyingi ko'chish qoladi. Qaytarish `limit`ga qaramaydi: u ilova saqlagan holatni tiklaydi, `limit` esa foydalanuvchi ko'chishlari uchun. Shunday qilib ilova ko'chishni darhol ko'rsatib, orqada saqlaydi.
118. Klaviatura: karta tutqichida ↑ ↓ ustun ichida, ← → qo'shni ustunga (RTL'da teskari), Home va End ustun boshi va oxiriga; ustun tutqichida ← → va Home, End. Qolgani SortableList'dagidek (Space, Enter, Escape, Tab, boshqa joyga bosish). Ekran o'quvchi ustun nomini ham aytadi ("Doing ustuni, 3 tadan 2-o'rin"); matnlar `kanban` to'plamida (uz, ru, en).
119. Yig'ish: ustun sarlavhasidagi tugma kartalarini yashiradi (`aria-expanded`, `aria-controls`), `collapsed` (`onCollapsedChange`, Vue'da `v-model:collapsed`) va `defaultCollapsed`. Qismlar: `Root`, `Label`, `Content`, `Column` (`<section>`, `role="group"`, sarlavha bilan nomlanadi, `data-over`, `data-full`, `data-collapsed`, `data-pending`), `ColumnHeader`, `ColumnHandle`, `ColumnTitle` (`<h3>`), `ColumnCount`, `ColumnToggle`, `ColumnContent` (`<ul>`), `Card` (`<li>`), `CardHandle`. Simple form: `columns`, `cards`, `label`, `renderCard`, `disabled`, `canMove`, `onMove`, `collapsed`. Virtual ustunlar, bir nechta kartani birga sudrash va karta qo'shish formasi keyingi qadamlarda.
120. Swimlane'lar: `lanes` (`{ value, label, disabled }`) doskani qatorlarga bo'ladi (jamoa, odam). Karta o'z `lane`ini aytadi, har ustunning har qatorda bo'lagi bor. Qiymat har bo'lak uchun bitta yozuv, `{ column, lane, cards }`, qator ketidan qator. Ustunlar tartibi hamma qatorda bitta: ustun ko'chsa, hamma qatorda ko'chadi. `lanes`da yo'q qatorning kartasi tashlanadi. `move.from` va `move.to`da `lane` ham bor, `onValueChange` `lanes`ni ham beradi. `limit` ustunning hamma qatordagi kartalarini sanaydi; faqat qatorini o'zgartirgan karta o'z ustunida qoladi, shuning uchun to'la ustun uni to'xtatmaydi. `disabled` qator kartalarini bermaydi va olmaydi. Pointer: ustun eni bo'yicha, qator bo'yi bo'yicha topiladi (sudrash boshidagi o'lchamlardan), bo'lak ichida `dragTarget`. Klaviatura: ↓ bo'lak oxiridan pastki qatordagi o'sha ustun boshiga, ↑ boshidan yuqori qator oxiriga o'tadi; kira olmaydigan qator o'tkazib yuboriladi. Yig'ish: qator sarlavhasidagi tugma (`collapsedLanes`, `onCollapsedLanesChange`, Vue'da `v-model:collapsedLanes`, `defaultCollapsedLanes`); yig'ilgan ustun hamma qatordagi bo'lagining kartalarini yashiradi, bo'lak qutisi esa qoladi: ustunlar sarlavhalari bilan bir chiziqda turadi va yig'ilgan ustunga har qatorda karta tashlasa bo'ladi. Qismlar: `ColumnRow` (ustun sarlavhalari qatori), `Lane` (`role="group"`, sarlavhasi bilan nomlanadi), `LaneHeader`, `LaneToggle`, `LaneTitle` (`<h3>`), `LaneCount`, `LaneContent`, `Cell` (`data-column`, `data-lane`), `CellContent` (`<ul>`, ustun va qator nomi bilan nomlanadi). Bo'laklar DOM tartibidan emas, id bo'yicha topiladi. Ekran o'quvchi qatorni ham aytadi ("To do ustuni, Design qatori"). Kit'da qator kartalari bilan o'sadi va sahifa aylanadi; doska yon tomonga aylanganda qator nomi ko'rinib turadi. Lane'siz (`lanes` yo'q yoki bo'sh) doska avvalgidek chiziladi.
121. Kanban `virtual` (`true` yoki `{ itemHeight, overscan }`, Select'dagidek): har ustun, lane'lar bilan har bo'lak, faqat ko'rinadigan kartalarni va atrofidagi bir nechtasini chizadi, qolgani bo'sh joy (`kanban-space`, `aria-hidden` `<li>`). Hisob DataTable va Select'ning `virtual.ts`idan. Kartalar bitta bo'yda (foydalanuvchi tanlovi, 2026-12-31): bo'y birinchi chizilgan ikki kartadan o'lchanadi, `itemHeight` faqat taxmin; kit'da karta matni bir qator. Ro'yxatning `gap`i bo'sh joyga ham tushadi, shuning uchun bo'sh joy shuncha qisqa. Ro'yxat o'zi aylanadi: inline `max-block-size: var(--shapeon-kanban-height, 32rem)` va `overflow-y: auto` (94-qoidadagidek, kit'siz ham ishlaydi). Ko'chirilayotgan karta va fokusdagi karta qayerda bo'lsa ham chiziladi. Kartada `aria-posinset` va `aria-setsize`. Sudrash boshida chizilmagan kartalarning o'rni chizilganlardan bitta qadam bilan hisoblanadi (`aria-posinset` bo'yicha). Klaviatura bilan ko'chganda karta silliq siljishdan (`dragSlide`) oldin ko'rinishga aylantiriladi: animatsiya uni eski joyida ko'rsatadi va `scrollIntoView` o'sha joyni ko'rardi. `KanbanColumnContent` va `KanbanCellContent` bolasiz bo'lsa kartalarni o'zi chizadi (`renderCard` / `card` slot); bolalari berilsa hammasi chiziladi.
122. Kanban `multiple`: bir nechta karta tanlanib birga ko'chadi. Tanlash (foydalanuvchi tanlovi, 2026-12-31): Ctrl yoki Command bilan bosish kartani qo'shadi yoki olib tashlaydi, Shift bilan bosish oxirgi tanlangan kartadan shu kartagacha (bir bo'lak ichida) qo'shadi, handle'da Shift+Space, board'da Escape hammasini tozalaydi. Modifikatorli bosish sudrashni boshlamaydi. Tanlov `selected` / `defaultSelected` / `onSelectedChange` (`v-model:selected`), qiymatlar board tartibida; ko'chishdan keyin tanlov qoladi. Tanlangan kartadan boshlangan sudrash hamma tanlangan va ko'chira oladigan kartalarni oladi: ular sudralayotgan karta turgan joyga yig'iladi va bitta bo'lakka ketma-ket, board tartibida (lane, ustun, yuqoridan pastga) tushadi; tanlanmagan kartadan boshlangan sudrash faqat o'sha kartani oladi. Ilovaga bitta xabar (foydalanuvchi tanlovi): `{ type: 'cards', values, items, from[], to[] }`; rad etilsa hammasi joyiga qaytadi, har karta `pending`. `canMove` esa har karta uchun alohida `'card'` sifatida so'raladi, shuning uchun bitta karta uchun yozilgan qoidalar guruhga ham ishlaydi; `limit` boshqa ustundan keladigan hamma kartalarga joy bo'lsagina qabul qiladi. Kartada `data-selected`, handle nomida "selected" (`aria-pressed` emas: Space kartani oladi, tugmani bosmaydi); nusxada `data-count`, kit uni belgi qilib ko'rsatadi.

## 5. Stil shartnomasi

```html
<button data-shapeon="button" data-variant="primary" data-size="md">Saqlash</button>
<button data-shapeon="select-trigger" data-state="open">Toshkent</button>
```

- Bitta element ikki qism bo'lishi mumkin (`data-shapeon="button dialog-trigger"`), shuning uchun CSS `[data-shapeon~="button"]` deb yozadi.
- Ochiladigan ro'yxat o'lchamlari: `--shapeon-anchor-width`, `--shapeon-available-height`.
- Kit faqat `data-shapeon`, `data-state`, `data-variant`, `data-size`ga bog'lanadi. Zag'ning `data-scope` / `data-part` atributlariga bog'lanmaydi: ilovada Ark UI bo'lsa, kit uni ham bo'yab qo'yardi.
- Shu tufayli bitta CSS fayl React, Vue va oddiy HTML'da ishlaydi.
- Hamma qoida `@layer shapeon` va `:where()` ichida, foydalanuvchi CSS'i `!important`siz ustun keladi. Tailwind 4 bilan qatlam tartibi docs'da ko'rsatiladi.
- Faqat mantiqiy xossalar (`margin-inline`, `inset-inline`): RTL keyin qayta yozishsiz qo'shiladi.
- `prefers-reduced-motion` va `forced-colors` qo'llanadi.

## 6. Tokenlar

Stilsiz komponentlarga token kerak emas: tokenlar `@shapeon/kit`da (`tokens.css`).

Prefiks `--shapeon-`. Komponent faqat ma'noli nomni ishlatadi, aniq rangni emas.

| Guruh | Nomlar |
|---|---|
| Fon | `color-bg`, `color-surface`, `color-muted`, `color-hover`, `color-selected`, `color-overlay` |
| Matn | `color-fg`, `color-fg-muted`, `color-fg-subtle` |
| Chiziq va fokus | `color-border`, `color-border-strong`, `color-focus` |
| Asosiy | `color-accent`, `color-accent-hover`, `color-accent-fg`, `color-accent-soft` |
| Holat (danger, success, warning, info) | `color-<holat>`, `color-<holat>-fg`, `color-<holat>-soft`, `color-<holat>-border` |
| Shakl | `radius-sm/md/lg`, `shadow-sm/md/lg` |
| O'lcham | `control-sm/md/lg`, `space-1…8` |
| Matn o'lchami | `font`, `text-xs…2xl` |

- Yorug' va to'q rejim bir xil nomlar bilan: rang `light-dark()` bilan yoziladi, rejimni elementning `color-scheme`i tanlaydi (`data-shapeon-mode="light|dark|system"` yoki ilovaning o'zi). Matn kontrasti 4.5:1, maydon chizig'i 3:1 dan past bo'lsa, `contrast.test.ts` o'tmaydi.
- Asosiy rang bitta: `--shapeon-accent` (yonida `-fg` va `-text`). Hover, och fon va fokus halqasi undan `color-mix()` bilan yasaladi. Tema (`data-shapeon-theme`) faqat shu uchtasini almashtiradi.
- Zichlik `data-density`: `compact` (zich jadval va panellar), `normal` (oddiy sahifalar), `touch` (sensorli ekran).
- Kit ixtiyoriy ravishda `--writeon-*`ni ham to'ldiradi, muharrir bir xil ko'rinadi.

## 7. Komponentlar navbati

Hammasini birdan yozmaymiz. 0.3 gacha hamma komponent stilsiz, ko'rinishini ishlatuvchi beradi.

| Bosqich | Komponentlar | Nega shu yerda |
|---|---|---|
| Prototip | Button, Input (Field bilan), Dialog, Select | Arxitekturani sinash: oddiysi ham, eng murakkabi ham bor |
| 0.1 Asosiylar | Checkbox, Radio, Switch, Textarea, Tabs, Menu, Tooltip, Toast, Alert, ConfirmDialog, Avatar, Pagination | Deyarli har ilovaga kerak |
| 0.2 Murakkab kiritish | CheckboxGroup (bitta Field'da bir nechta belgi), NumberInput, DatePicker (oraliq bilan), Combobox, MultiSelect, FileUpload, MaskInput (telefon, karta), OTP, Progress, Breadcrumbs | Forma ko'p bo'lgan ilovalar uchun |
| 0.3 Jadval | DataTable: saralash, qidiruv, filtr holati, tanlash, sahifalash, server rejimi, virtual qatorlar | Eng katta ish. Zag'da yo'q; TanStack o'rniga o'z yadrosi (90-qoida) |
| Kit | Yuqoridagi komponentlarning tayyor ko'rinishi va faqat ko'rinishdan iborat Card, Tag, Skeleton, EmptyState | Dizayni alohida muhokama qilinadi |
| Flagmanlar | Sudrab-tashlash va vaqt yadrolari; Calendar, resurs timeline (ish grafiklari), Kanban; keyin Gantt, slot tanlash, DataGrid, TreeGrid, Pivot | Birinchi taassurot: bozorda kam yoki pullik komponentlar (1-bo'limdagi qaror) |
| 1.0 Ommaga | Yangi komponent yo'q | API qotiriladi, kit, docs 3 tilda va MCP tayyor |

### 0.4 tahlil: katta kutubxonalar bilan solishtirish

Solishtirildi: Radix Primitives, React Aria Components, Ark UI (Zag), shadcn/ui, Mantine, Ant Design, Naive UI (Vue). Savol ikkita: ilovalarga yana nima kerak bo'ladi va hozirgi API ularga joy qoldirganmi (1.0 dan keyin buzmasdan qo'shsa bo'ladimi).

**Bor va boshqalarda ham asosiy:** Button, Input + Field, Textarea, Checkbox (+Group), RadioGroup, Switch, Select, Combobox, MultiSelect, NumberInput, MaskInput, PinInput, DatePicker (oraliq, kalendar alohida qism), FileUpload, Dialog, ConfirmDialog, Menu (kontekst menyu ham: `getContextTriggerProps`), Tooltip, Toast, Alert, Tabs (vertikal ham), Pagination, Breadcrumbs, Progress, Avatar, DataTable, Card, Tag, Skeleton, EmptyState. Bu qismda Shapeon Radix va React Aria'dan kam emas; jadval va o'zbek/rus matnlarida ulardan oldinda.

**Yo'q, lekin ko'p ilovaga kerak** (7 kutubxonaning nechtasida borligi va Zag'da mashinasi borligi bilan):

| Komponent | Nechtasida | Zag | Izoh |
|---|---|---|---|
| Popover | 7/7 | bor | Menu, Tooltip, Select bilan bir xil joylashuv (`PopupOptions`) |
| Accordion, Collapsible | 7/7 | bor | Sozlamalar, FAQ, filtr panellari |
| Slider (oraliq bilan) | 7/7 | bor | Narx filtri, ovoz, foiz |
| Drawer (yon panel) | 6/7 | Dialog | Dialog'ga `placement` yoki alohida komponent: ikkalasi ham qo'shimcha |
| TimeInput (vaqt) | 5/7 | yo'q | Biznes ilovalarda sana bilan vaqt ko'p kerak. MaskInput va `texts` ustida |
| SegmentedControl, ToggleGroup | 6/7 | bor | Ko'rinish almashtirgichlar (ro'yxat/jadval, kun/hafta) |

**Yo'q, kamroq kerak:** TagsInput (yoki Combobox/MultiSelect'da erkin qiymat), Steps, TreeView, Rating, ColorPicker, HoverCard, PasswordInput (ko'rsatish tugmasi), Spinner, Separator, ScrollArea, Splitter, buyruq palitrasi (Combobox ustida), Select'da guruhlar.

**Rejada yo'q** (2-bo'lim chegarasi): grafiklar, matn muharriri, xaritalar, ikon to'plami, forma validatsiyasi.

**API joy qoldirganmi:** ha, yuqoridagilarning birortasi ham hozirgi API'ni buzmaydi.
- Select, Combobox, MultiSelect'dagi guruhlar: elementga ixtiyoriy `group` maydoni qo'shiladi, qolgani o'zgarmaydi.
- Combobox'da erkin qiymat: yangi ixtiyoriy prop.
- DatePicker kun bilan qoladi (`2026-12-18`, vaqtsiz, mintaqasiz). Vaqt alohida TimeInput bo'ladi, sana va vaqt kerak bo'lsa ikkalasi yonma-yon. DatePicker qiymatining turini keyin o'zgartirish buzish bo'lardi, shuning uchun bu qaror hozir qotiriladi.
- Drawer: Dialog'ga qo'shimcha `placement` yoki yangi komponent, ikkalasi ham qo'shimcha.
- Popover, Slider, Accordion, SegmentedControl: yangi komponentlar, mavjud nomlar bilan to'qnashmaydi. 4-bo'limdagi qoidalar ularga ham tushadi: uch daraja (oddiy, qismlar, to'liq nazorat), `api`, `texts`, kit ko'rinishi.

**Tavsiya:** rc'dan oldin qo'shishga arziydiganlar birinchi jadvaldagi oltitasi: Popover, Accordion/Collapsible, Slider, Drawer, TimeInput, SegmentedControl. Qolganlari 1.0 dan keyin minor versiyalarda. Qaror rc oldidan qabul qilinadi.
### 0.5: API'ni qayta o'qib chiqish

`api/core.d.ts`, `api/react.d.ts`, `api/vue.d.ts` bir boshdan o'qildi: nomlar, standart qiymatlar, ortiqcha eksportlar.

**Mos kelyapti:**
- Hodisalar bir xil: `onValueChange` (15 komponent), `onOpenChange` (8), Zag'dagidek `onCheckedChange` (Checkbox, Switch), `onPageChange` (Pagination), DataTable'da `onQueryChange`, `onSearchChange`, `onSelectedChange`.
- Boshlang'ich qiymatlar `default…`: `defaultValue`, `defaultOpen`, `defaultPage`.
- Tugma va holat nomlari `…Label`: `triggerLabel`, `clearLabel`, `loadingLabel`, `emptyLabel`, `nextLabel`.

**Tuzatildi:** DatePicker'da `prevLabel` edi, Pagination'da `previousLabel`. Endi ikkalasida ham `previousLabel`. Eski nom ishlab turadi, development'da bir marta ogohlantiradi va 1.0'da olib tashlanadi ("Update from 0.x" sahifasida yozilgan).

**Qaror kerak (rc oldidan):**
1. **Core'ning ortiqcha eksportlari.** `@shapeon/core` 317 ta nom eksport qiladi. Ularning bir qismi faqat repo ichidagi adapterlar uchun (`missingRoot`, `splitProps`, `restorePinCells`, `keepOutOfForms`, `afterExit`, `attrsOver`…). Yana bir qismini hech bir adapter ishlatmaydi, ular faqat core ichida kerak (`flag`, `partsOf`, `isHotkey`, `nextValue`, `liveRole`, `idOf`, `joinIds`, `keysOf`…). Taklif: adapterga keraklilarini `@internal` deb belgilash va shartnomaga kiritmaslik; hech kim ishlatmaydiganlarini index'dan olib tashlash. Bu 0.x'da minor, hech qanday ilova kodi ularni ishlatmasligi kerak.
2. **Joylashuv tiplari.** `SelectPlacement` (6 qiymat), uning nusxalari `ComboboxPlacement` va `MultiSelectPlacement`, umumiy `Placement` (12) va `ToasterPlacement`. Ortiqcha nusxa API'ni kattalashtiradi. Taklif: qoldirish (hech narsa buzmaydi) yoki `ComboboxPlacement` va `MultiSelectPlacement`ni o'chirib, `SelectPlacement`ni qoldirish.

## 8. Sifat to'siqlari (CI)

| Tekshiruv | Shart |
|---|---|
| Frameworkdan mustaqillik | `core`da framework importi yo'q. Oddiy JS bilan sinov har safar yuradi |
| Bir xillik | Bitta Playwright to'plami React 18, React 19 va Vue'da, DOM farqi nol (id va `selected`dan tashqari) |
| Accessibility | axe, klaviatura ssenariylari, qo'lda VoiceOver va NVDA |
| Xotira | Ochib-yopish ko'p marta takrorlanadi, qolgan element va listener nol |
| Hajm | Har komponentga limit, Zag ustiga ko'pi bilan 2 KB |
| SSR | Next va Nuxt'da hydration ogohlantirishi nol, kontent server HTML'ida |
| API | Ommaviy API hisoboti, kutilmagan o'zgarish CI'dan o'tmaydi |

Qayerda yuradi: repo public, GitHub runner'larida daqiqa hisoblanmaydi. Shuning uchun CI har PR'da `pnpm check`, docs build, uchala brauzer va React 18, SSR'ni yurgizadi. Brauzer testlari bo'laklarga bo'linib (sharding), har bo'lak o'z runner'ida parallel yuradi: React va Vue sakkiz bo'lak, React 18 ikki, SSR bitta. Testlar ko'paysa, bo'lak qo'shiladi, har biri ~8 daqiqadan oshmasin. CI'da yiqilgan test bir marta qayta yuradi; faqat ikkinchisida o'tgani "flaky" bo'lib run xulosasida chiqadi va baribir `FAILURES.md`ga sababi bilan yoziladi. Push'dan oldin (`.githooks/pre-push`, `pnpm install` yoqadi) faqat tez tekshiruv: `pnpm check` va docs build; faqat docs o'zgarsa, faqat docs build. Lokalda faqat o'zgarishga tegishli spec'lar yurgiziladi, tuzatishdan keyin faqat yiqilganlari (`pnpm --filter playground e2e:failed`). Hammasini lokalda `SHAPEON_PUSH_TESTS=full git push` yurgizadi: faqat macOS'ga xos shubha bo'lsa, chunki CI'da WebKit Linux'da yuradi.

Asboblar Writeon'dagidek: pnpm, Biome, tsdown, Vitest, Playwright, Changesets, size-limit, VitePress.

## 9. Docs va AI

Docs 1.0 ni kutmaydi: `shapeon.onlibs.dev`da 0.x davomida chiqib turadi (VitePress, `docs/`). Hozircha faqat inglizcha, o'zbekcha va ruscha 1.0 da qo'shiladi: 0.x'da API o'zgarsa, uch tilni qayta yozish kerak bo'lardi.

Repo private, bepul GitHub Pages esa faqat public repo'dan ishlaydi. Shuning uchun `dev`ga har push'da `.github/workflows/docs.yml` docs'ni build qilib, tayyor saytni public `onlibs/shapeon-docs` repo'siga yuboradi, domen o'sha repo'dan ochiladi. Manba kodi private qoladi.

Docs yozish qoidalari:

1. To'liq misol (importlari bilan) `docs/snippets/` dagi fayldan olinadi, fayllar typecheck'dan o'tadi. Jonli misol o'sha `.vue` faylning o'zi, React yorlig'ida esa xuddi shu `.tsx`. DOM ikki frameworkda bir xil, buni parity testi tekshiradi. Sahifa ichida faqat bir-ikki qatorlik parcha yoki boshqa kutubxona (router, Next) bilan misol yoziladi, ular ham to'g'ri bo'lishi kerak.
2. Props jadvali qo'lda yozilmaydi: `docs/scripts/props.mjs` uni tiplardan va ulardagi izohlardan chiqaradi. Izohsiz prop bo'lsa, build yiqiladi. Izoh IDE hover'ida ham chiqadi.
3. Har komponent sahifasi bir xil tartibda: bir gapda nima, jonli misol, qachon ishlatiladi (qachon boshqasi), ko'p kerak bo'ladigan holatlar, accessibility (klaviatura jadvali), stil (qismlar va holatlar), API.
4. Qisqa gaplar, "siz", hozirgi zamon. "Shunchaki", "oson" yo'q. Misol to'liq bo'ladi: importi bilan, ko'chirib qo'yilsa ishlaydi.
5. Kutubxona faqat React va Vue uchun emas: matn "hamma framework uchun bitta yadro, hozircha React va Vue adapterlari" deb yoziladi. Frameworklar ro'yxati bitta joyda (`docs/frameworks.json`): almashtirgich, kod tablari, props jadvallari va `llms.txt` shundan o'qiydi, yangi adapter bitta qator bilan qo'shiladi. Tanlov butun saytda bitta va eslab qolinadi.
6. Sahifada faqat bor narsa yoziladi. Hali yo'q narsa faqat roadmap'da turadi.
7. Yangi komponent o'z sahifasi bilan, o'sha PR'da keladi. API o'zgarsa, sahifa ham o'sha PR'da yangilanadi. Relizlar sahifasi har versiyada nima chiqqanini yozadi.
8. Siniq havola yoki yo'q anchor bo'lsa, build yiqiladi. `llms.txt` va `llms-full.txt` har build'da sahifalardan qayta yig'iladi.
9. Ko'rinishi yoki xatti-harakati prop'lar yoki kit o'zgaruvchilari bilan sozlanadigan komponent sahifasida `Configurator` bo'ladi: jonli ko'rinish, boshqaruvlar (Shapeon'ning o'z komponentlari) va kod: o'quvchi tanlagan framework uchun va CSS, faqat asl qiymatdan farq qilgani bilan. Sxemasi `docs/configurators/<nom>.ts` da; test uning har bir prop'i API hisobotida, har bir o'zgaruvchisi kit'da borligini tekshiradi, shunda configurator komponentdan uzilib qolmaydi. Yangi komponent o'z sxemasi bilan keladi, kerak bo'lmasa, PR'da nima uchun kerak emasligi yoziladi.
10. Har sahifa qidiruv tizimlari va AI qidiruv uchun o'zini aytadi: sarlavhasi nimaligini (komponentda "Select: headless React and Vue component"), tavsifi 70–160 belgi, o'z `canonical` va OG teglari, joyi (breadcrumb) va kutubxona JSON-LD'da, matni `.md` faylda ham; sarlavha yonidagi "Copy page" tugmasi shu `.md`ni nusxalaydi, menyusi uni ochadi yoki ChatGPT va Claude'da ochadi. Hammasi `docs/.vitepress/seo.ts` da, sahifa frontmatter'idan; `docs/scripts/seo.mjs` tayyor HTML'ni tekshiradi, biror teg yo'q yoki noto'g'ri bo'lsa, build yiqiladi.
11. Theme builder (`/theme`, `docs/builder/`) kit token'larini ko'z bilan sozlab, faqat kitdan farq qilganini CSS qilib beradi. Uning standart qiymatlari kitning o'zi: `docs/builder/model.test.ts` ularni `packages/kit/src/tokens.css` bilan birma-bir solishtiradi, kit yangi token qo'shsa yoki o'zgartirsa, builder o'rganmaguncha test yiqiladi. Manzildagi tema begona kishidan kelishi mumkin: faqat tekshiruvdan o'tgan qiymat (hex rang, ro'yxatdagi nom, chegaradagi son, xavfsiz shrift nomi) temaga va CSS'ga tushadi.

12. Har komponent sahifasining frontmatter'ida `since: 0.9.0` turadi: komponent chiqqan versiya. Sarlavha ostida "Since 0.9.0" doim turadi. Sidebar'da va komponentlar ro'yxatida komponent o'z minor versiyasi davomida "New" bilan chiqadi, patch'lar buni o'zgartirmaydi; keyingi minor chiqqanda belgi o'zi yo'qoladi (`docs/.vitepress/since.ts`, muddat `newForMinors`da). Dev saytida hali chiqmagan komponent "Coming in 0.9.0" va "New" bilan turadi. Yangi komponent faqat minor versiyada chiqadi. Eski komponentga qo'shilgan katta imkoniyatning bo'limi sarlavhasiga `<New since="0.9.0" />` qo'yiladi, u ham shu qoida bilan yo'qoladi. Sahifada `since` yo'q yoki noto'g'ri bo'lsa, build yiqiladi. "New" docs'dagi yagona yashil belgi, kit'ning success rangida: oq-qora sahifada ko'zga tashlanadi. Matni o'z fonida light va dark mavzuda kamida 5.6:1.

MCP (`list_components`, `get_component`, `get_tokens`, `search_docs`) 1.0 dan oldin, `llms.txt`dan keyin.

## 10. Prototip nimani hal qildi

| Savol | Javob |
|---|---|
| Bitta yadro ikki frameworkni ko'taradimi | Ha. DOM bir xil, yadro oddiy JS'da ham ishlaydi |
| `asChild` yoki `render` | Ikkalasi ham emas, `as`: React va Vue'da bir xil yoziladi |
| 2-daraja nomlari bir xil bo'ladimi | Ha, `SelectRoot`, `SelectTrigger`… |
| Zag ustiga qancha og'irlik qo'shildi | Dialog 1,3 KB, Select 2,1 KB (brotli) |
| Next va Nuxt | Gidratatsiya ogohlantirishi yo'q |

**Hali ochiq:**

- Qat'iy CSP'da Zag yozadigan inline stillar sinalmagan.
- VoiceOver va NVDA bilan qo'lda tekshirilmagan.
- Minglab elementli ro'yxat (virtual ro'yxat) sinalmagan.
