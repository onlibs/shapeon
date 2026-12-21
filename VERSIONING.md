# Shapeon: versiyalash qoidalari

Holat: qoralama, 2026-12-16. Asos: [semver](https://semver.org) va React, Vue, MUI, Base UI qoidalari.

**Qisqasi:** 1.0 gacha API'ni bemalol o'zgartiramiz va sinaymiz. 1.0 dan keyin ishlab turgan kod keyingi
major versiyagacha buzilmaydi.

## Raqamlar nimani bildiradi

| O'zgarish | 1.0 gacha | 1.0 dan keyin |
|---|---|---|
| Xato tuzatildi | `0.2.3` → `0.2.4` | `1.2.3` → `1.2.4` |
| Yangi imkoniyat qo'shildi | `0.2.3` → `0.2.4` yoki `0.3.0` | `1.2.3` → `1.3.0` |
| Eski kod buziladi | `0.2.3` → `0.3.0` | `1.2.3` → `2.0.0` |

`npm install` yozadigan `^0.2.3` hech qachon `0.3.0`ni olmaydi, `^1.2.3` esa `2.0.0`ni. Shuning uchun
yangilanish foydalanuvchi kodini kutilmaganda buzmaydi.

Hamma `@shapeon/*` paketi doim bitta versiyada chiqadi.

`@shapeon/core`dagi adapter shartnomasi (`…OptionKeys`, `…Machine`, `…MachineProps`, `connect…` va ularning yonidagi `Normalize`, `withTexts`, `FieldControl`…) ham ommaviy API: komponentlar bilan bir xil qoidaga bo'ysunadi. O'zgacha framework uchun yozilgan adapter 1.0 dan keyin keyingi major versiyagacha buzilmaydi. Qo'llanma: docs'dagi "Write an adapter".

## 1.0 gacha

- API istalgan minor versiyada o'zgarishi mumkin. Changelog eski va yangi kodni yonma-yon ko'rsatadi.
- Patch versiya 0.x da ham hech narsani buzmaydi.
- **Changesets'da `major` tanlanmaydi:** u 0.x dan birdan `1.0.0`ga sakratadi. Buzuvchi o'zgarish `minor` bo'ladi.

## 1.0 qachon chiqadi

Hammasi bajarilganda, sanaga qarab emas:

- [ ] 0.1, 0.2, 0.3 komponentlari va tayyor kit bitgan.
- [ ] Kamida ikkita haqiqiy ilova (bittasi React, bittasi Vue) uni kundalik ishda ishlatgan.
- [ ] Oxirgi ikki minor versiyada API buzilmagan.
- [ ] Ommaviy API bir boshdan ko'rib chiqilgan: nomlar, standart qiymatlar, ortiqcha eksportlar.
- [ ] Klaviatura, axe, SSR, xotira va hajm testlari toza. VoiceOver va NVDA qo'lda tekshirilgan.
- [ ] Docs va 0.x dan o'tish qo'llanmasi tayyor.

Undan oldin `1.0.0-rc.0`, `rc.1`… npm'ning `rc` tegi bilan chiqadi, oddiy `npm install` ularni olmaydi.
rc davrida faqat xato tuzatiladi. Oxirgi rc haqiqiy ilovalarda kamida ikki hafta muammosiz ishlasa, 1.0 bo'ladi.

## 1.0 dan keyin nima o'zgarmaydi

- Kirish nuqtalari (`@shapeon/react/select`), komponent, prop, hodisa va slot nomlari, TypeScript tiplari.
- Standart qiymatlar, masalan `modal` yoki `placement`.
- Stil uchun nomlar: `data-shapeon` qiymatlari, hujjatdagi holat atributlari (`data-state`, `data-invalid`…) va
  `--shapeon-*` o'zgaruvchilari.
- Klaviatura va fokus xatti-harakati.
- Formaga nima va qaysi ko'rinishda yuborilishi.
- React, Vue va brauzerlarning eng past versiyasi. Uni ko'tarish ham buzuvchi o'zgarish.

Minor versiya faqat qo'shadi: yangi ixtiyoriy prop, yangi komponent, yangi atribut.

## Nima kafolatga kirmaydi

- `@shapeon/core`. U faqat adapterlar uchun, ilova to'g'ridan-to'g'ri ishlatmaydi.
- Zag'ning `data-scope`, `data-part` atributlari va yaratiladigan `id`lar.
- `data-shapeon`i yo'q ichki elementlar.
- `@experimental` deb belgilangan narsalar. Ular minor versiyada o'zgarishi mumkin, changelog aytadi.
- Xato tuzatish. Xatti-harakat hujjatga mos bo'lmasa, patch uni to'g'rilaydi. Accessibility tuzatishlari ham shunday.
- Konsol xabarlarining matni.

## API'ni olib tashlash tartibi

1. Minor versiyada eskisi `@deprecated` bo'ladi, o'rniga nima ishlatish yoziladi.
2. Dasturchi rejimida konsolda bir marta ogohlantiradi. Eski kod ishlashda davom etadi.
3. Keyingi major'da olib tashlanadi, undan oldin emas.

Major versiya yiliga ko'pi bilan bir marta chiqadi va o'tish qo'llanmasi bilan keladi. Oldingi major yana 6 oy
xavfsizlik va jiddiy xato tuzatishlarini oladi.

## Buni nima ushlab turadi

| Himoya | Nimani tutadi |
|---|---|
| `api/*.d.ts` hisoboti (`pnpm api`) | Ommaviy API'dagi har o'zgarish diff'da ko'rinadi, yangilanmagan bo'lsa `pnpm check` o'tmaydi |
| React va Vue DOM'ini solishtirish testi | Ikki framework bir-biridan uzoqlashishi |
| Bitta Playwright to'plami | Klaviatura, fokus va forma o'zgarishi |
| React 18 testlari | Eng past versiya jimgina buzilishi |
| Aniq qotirilgan Zag versiyasi | Zag yangilanishi tekshiruvsiz foydalanuvchiga yetishi |

## Reliz qanday chiqadi

1. `dev`ga reliz PR'i: `pnpm changeset` bilan o'zgarish yoziladi, `pnpm changeset version` versiyani
   ko'taradi va har paketning `CHANGELOG.md`'ini yozadi. `docs/releases.md` shu PR'da yangilanadi:
   "## Next" bo'limi versiya nomini oladi (`## 0.3.0`), GitHub relizi matni shu bo'limdan olinadi.
2. PR merge bo'lgach, `Release` workflow'i (`.github/workflows/release.yml`) paketlarni yig'adi,
   `pnpm pack:smoke` bilan foydalanuvchi oladigan tarball'ni tekshiradi va npm'da yo'q versiyani
   chiqaradi, har paketga git tegi bilan. npm'da bor versiya o'tkazib yuboriladi: boshqa
   `package.json` o'zgarishi hech narsa chiqarmaydi.
3. Token yo'q: npm trusted publishing (OIDC). Har paket shu repo va `release.yml`ga ishonadi
   (`scripts/npm-trust.sh`, bir marta). Repo public, shuning uchun npm provenance qo'shadi.
4. Keyin shu workflow versiyaga bitta GitHub relizi yaratadi (`v0.3.0`, matni
   `node scripts/release-notes.mjs 0.3.0`) va `main`ni reliz commit'iga suradi (faqat oldinga). Shunday
   qilib `main` doim npm'dagi oxirgi versiya; `dev` ish branch'i. Pre-reliz (`0.3.0-rc.0`) faqat GitHub
   relizini oladi, `main` joyida qoladi. npm yangi versiyani bir necha daqiqa kechikib ko'rsatadi: bu
   qadam uni 10 daqiqagacha kutadi. Workflow'dagi push'lar `--no-verify` bilan: `pnpm install` yoqqan
   `.githooks` testlari kompyuter uchun, workflow o'z testlarini o'tkazgan.
5. Docs `main`dan chiqadi (0.3.0 dan beri): `docs.yml` `main`dan quradi, `release.yml` `main`ni
   surgach docs'ni ishga tushiradi (`gh workflow run docs.yml --ref main`, `actions: write` bilan;
   workflow push'i boshqa workflow'ni o'zi boshlamaydi). Shuning uchun sayt npm'dagi versiyani
   ko'rsatadi; `dev`ga merge bo'lgan docs keyingi reliz bilan chiqadi.
   Bu qadam yiqilsa (masalan `## 0.3.0` yo'q), npm'ga chiqqani qoladi: tuzatib, workflow'ni qayta
   ishga tushirish kifoya, bajarilgani o'tkazib yuboriladi.

Yangi paketning birinchi versiyasi qo'lda chiqadi, chunki npm ishonchni faqat bor paketga beradi
(`0.2.0` 2026-12-19 da shunday chiqdi):

1. `git switch dev && git pull`, o'zgartirilmagan holda: nashr shu nusxadan chiqadi.
2. `pnpm build && pnpm pack:smoke`, keyin har paket uchun `pnpm pack`, va oddiy terminalda
   `npm login` va har tarball uchun `npm publish <tarball> --access public`. npm har biri uchun
   brauzerda 2FA so'raydi.
3. Nashr commit'iga har paketning tegi (`@shapeon/<nom>@<versiya>`), push.
4. Oddiy terminalda `sh scripts/npm-trust.sh <nom>`: paket hali hech narsaga ishonmasa, savol bermaydi.
