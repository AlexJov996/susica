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
