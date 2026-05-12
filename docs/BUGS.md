# Bugs Log

Свака пронађена грешка се уписује овде да се не би понављала. Формат:

```
## YYYY-MM-DD — Кратак наслов
**Симптом:** шта је био видљив проблем
**Узрок:** прави root cause
**Поправка:** шта је промењено и где
**Превенција:** како избећи у будућности (нпр. lint правило, конвенција, тест)
```

Прочитај овај фајл пре него што радиш на сродним деловима кода.

---

## 2026-05-12 — Anthropic 5MB image limit је на base64, не на raw
**Симптом:** Слика од 4.35MB (PNG) враћа 400 „image exceeds 5 MB maximum: 5801400 bytes“. Изгледа неконзистентно.
**Узрок:** Anthropic API мери base64-кодирану величину, не raw. Base64 кодирaње раste raw за фактор 4/3. Дакле raw мора да буде ≤ ~3.75MB да би base64 био ≤ 5MB.
**Поправка:** `scripts/extract-families.ts` користи `MAX_BYTES = 3_700_000` за raw cap пре него што пошaље.
**Превенција:** Кад радиш са inline base64 sliкама на Anthropic API, увек cap raw на ~3.7MB, не на 5MB.

## 2026-05-12 — Opus 4.7 thinking не може са forced tool_choice
**Симптом:** Позив са `thinking: {type: "adaptive"}` + `tool_choice: {type: "tool", name: "..."}` враћа 400 „Thinking may not be enabled when tool_choice forces tool use.“
**Узрок:** Anthropic ограничење на Opus 4.7 — adaptive thinking ради само са `tool_choice: auto` (или без tool_choice).
**Поправка:** Опузстити thinking када форсирaш tool, или користити `tool_choice: auto` уз thinking.
**Превенција:** Ако користиш forced tool_choice на Opus 4.7, не постављaj `thinking`. Ако ти треба thinking, дозволи аутo tool selection.

## 2026-05-12 — Claude vision игнорише визуелне дијаграме стабала
**Симптом:** Page 100 PDF има 3 стабла са parent→child boxовима; Claude је извукао 46 особа у flat листи, 0 parent-child релација, 0 година рођења. Friедли наративи имају hallucинације (Хасан, Јусуф убачени где не припадају).
**Узрок:** System prompt није експлицитно тражио да модел чита визуелну hijerarhiju стабла; модел третира страну као слободан текст. „(ако је јасно)“ опционо упутство за parentName не приморава модел.
**Поправка:** Не идемо у пуну re-extraction; враćamo бекап (`wiki/families/.backup-2026-05-12/`) као structural source of truth и користимо Claude наративе само за прозни ## Опис. `scripts/enrich-descriptions.ts` повезује.
**Превенција:** Ако корисник тражи у будућности structural genealogy from PDF: morаmo да користимо Opus 4.7 + cropped half-странице + строг prompt који тражи **само** имена из видљивих box-ова стабла + validation pass који одбија особе које се не појављују на слици. То је засебан project.

## 2026-05-12 — Fallback surname dump-uje све narrative-ове
**Симптом:** Prva верзија `enrich-descriptions.ts` је користила bare surname fallback (нпр. `krstic`) кад primary key није постојаo. То је покупило 59 наратива из свих Крстић branch-ова у један фајл (Крстић-Гордана, Крстић-Злата...) — описи замаgлjени и не специфични.
**Узрок:** Bare surname fallback не разликује branch-ове.
**Поправка:** Fallback се користи само ако постоји ≤3 наратива за surname. Иначе skip и accept miss.
**Превенција:** За fuzzy matching по slug-у, увек постaви cap на број hits пре fallback-a, или fallback искључи у потпуности.

---

## 2026-05-12 — Claude API 5MB image limit
**Симптом:** Сваки позив `messages.create` са PDF страним PNG-ом враћа 400: `image exceeds 5 MB maximum: 9887328 bytes > 5242880 bytes`. Наши PNG-ови на 250 DPI су 8-10 MB.
**Узрок:** Anthropic API има hard 5MB лимит на base64 inline слике (не документовано испред у скилу).
**Поправка:** `scripts/pdf-claude-extract.ts:loadAndResize()` ресизе-ује до JPEG 85% qual ако је PNG преко 4.8MB safety margin-а. Шаље `image/jpeg` уместо `image/png` за велике слике.
**Превенција:** Кад радиш са скенираним PDF страница преко vision API-ja, увек преконвертуј у JPEG ниже квалитета пре него што пошаљеш ако PNG прелази 5MB.

## 2026-05-12 — tool_use input враћен као escaped JSON стринг
**Симптом:** 2 од 50 страница вратиле `families` као escaped JSON string (`"families": "[\n  {\n    \"name\": ...`) уместо array of objects. JSON parsing у data-to-wiki падао.
**Узрок:** Понекад LLM serializes complex nested structure као стринг unutар tool input уместо као native structure, посебно за дуге наративе са специјалним каракterima.
**Поправка:** `scripts/fix-extracted.ts` детектује `typeof data.families === 'string'`, ради `JSON.parse` и преписује фајл. За неоправљиве случајеве re-extractuje страну.
**Превенција:** Послe vision extraction-а, валидирај да су nested arrays заиста arrays, не strings. Re-extract any malformed pages.

## 2026-05-12 — Парсер деривира surname из латиничног slug-a
**Симптом:** На production-у показивано "banjkovic" уместо "Бањковић" у h1 наслову.
**Узрок:** `parseFamily.ts` је користио `filename.split(/[\-]/)` за surname, али нови wiki фајлови имају Latin lowercase slug-ове. Cyrillic surname постоји у frontmatter `title` (нпр. "Породица Бањковић") али се није користио.
**Поправка:** Парсер сада чита `title` regex-ом `/^Породица\s+(.+?)(?:\s*[—–-]\s*(.+))?$/` и користи први match group за surname, други за branch. Fallback на filename split ако нема `Породица X` формата.
**Превенција:** Кад имена иду кроз slugify, увек чувај оригинал у frontmatter title; парсер мора да преферира title pre slug-a.

## 2026-05-12 — `process` функција сенчи глобал
**Симптом:** `scripts/generate-images.ts` падао са `TypeError: Cannot read properties of undefined (reading 'GEMINI_API_KEY')` на линији `const API_KEY = process.env.GEMINI_API_KEY;`.
**Узрок:** Скрипт је имао локалну `async function process(spec)` која се hoist-ује на врх CJS wrapper-а и сенчи `globalThis.process` — па `process.env` постаје undefined.
**Поправка:** Преименован у `processImage` (`scripts/generate-images.ts:93`).
**Превенција:** Никад не именуј функцију или варијаблу `process` (или `module`, `exports`, `require`, `Buffer`) у Node скриптама.

## 2026-05-12 — `ssr: false` у Server Component
**Симптом:** Next.js dev сервер падао са „`ssr: false` is not allowed with `next/dynamic` in Server Components" када се у `app/page.tsx` хоме покушавало `dynamic(() => import('./HeroScene'), { ssr: false })`.
**Узрок:** Next 15 не дозвољава `ssr: false` директно у Server Component.
**Поправка:** Направљен танак `"use client"` wrapper компонент (`components/three/HeroSceneWrapper.tsx`) који ради dynamic import и експортује дефаулт. Server Component увози wrapper.
**Превенција:** Сваки Three.js entry point на серверским страницама мора ићи преко client wrapper-а, никад директно `dynamic({ ssr: false })` у Server Component-у.

## 2026-05-12 — Парсер бира погрешан heading
**Симптом:** 21 породица сидирана са 0 особа иако фајлови имају stabla. Слика: `Крстић-Стојан-Главни.md` има и „## Чланови породице" (са `### Јован …` подсекцијама без bullet-а) и „## Породично стабло (текстуални приказ)" (са правим bullet-има).
**Узрок:** Парсер је бирао први heading који матчује било који regex из `TREE_HEADINGS`, и `Чланови породице` је био у листи испред `Породично стабло`. Парсер је онда прекидао сакупљање на првом `### ` heading-у унутар секције.
**Поправка:** Регекс листа претворена у приоритетну (`TREE_HEADINGS_PRIORITY`) и парсер итерира кроз све матчинг headings — узима први који даје ≥1 bullet (`lib/parser/parseFamily.ts`).
**Превенција:** Кад парсер бира heading из листе кандидата, увек претражуј у приоритетном редоследу и проверавај да ли резултат празан пре одустајања.

## 2026-05-12 — Cyrillic у `drei/Text`
**Симптом:** drei `<Text>` SDF фонт не подржава ћирилицу out-of-the-box; лабеле су се рендеровале као tofu кутије без TTF фајла.
**Узрок:** Troika SDF фонт по default-у је Latin-only.
**Поправка:** Лабеле пребачене на drei `<Html>` (системски фонт, free Cyrillic) — `components/three/scene/PersonLabels.tsx`. Тренутно прихватамо blago performance hit за DOM лабеле уместо downloads Cyrillic TTF-а.
**Превенција:** За Three.js текст на овом сајту користи `<Html>`, не `<Text>` — осим ако TTF са ћирилицом није хостован у `public/fonts/`.

## 2026-05-12 — Susica.pdf блокира deploy
**Симптом:** `vercel deploy` падао са „File size limit exceeded (100 MB)" — upload је слао 200MB.
**Узрок:** Vercel CLI узима цео radни directory; `Susica.pdf` (197MB) био у root-у пројекта.
**Поправка:** Додат `.vercelignore` који искључује `Susica.pdf`, `wiki/`, `.obsidian/`, `.idea/`, `_templates/`.
**Превенција:** Сваки нови велики бинарни асет који није потребан runtime-у мора да буде у `.vercelignore`.
