# Редизајн, фазе 1–2: темељ, повезивање, Летопис и почетна — план имплементације

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Нови сајт на грани `redesign/v2` добија темељ (токени, ћирилични фонтови, шаблони, регистар и правила повезивања, провера линкова), скрипту за вађење књига, 20 страна Летописа са садржајем из књига и нову почетну страну у стилу „Филм“ са scroll сценама; стари сајт остаје нетакнут у продукцији.

**Architecture:** Наративни садржај је Markdown у `wiki/<колекција>/` са frontmatter-ом; `lib/content` га чита при build-у, `lib/links` гради регистар ентитета (особе из Prisma + стране из wiki-ја), аутоматски линкује имена/године/топониме у HTML-у и рачуна повратне везе; `scripts/check-links.ts` обара build на мртве линкове. Странице су Server Components са статичким параметрима; покрет је GSAP + ScrollTrigger + Lenis кроз хук `useScene`, пренет из `mockups/v2/stage.js` и `scenes.js`.

**Tech Stack:** Next.js 15 App Router, TypeScript, Prisma 6 + Neon Postgres, Tailwind 3, `gray-matter`, `marked`, GSAP 3.13, Lenis, `next/font/google`, Vitest (нов), `sharp`, pnpm.

**Spec:** `docs/superpowers/specs/2026-10-29-susica-redesign-design.md` (и `docs/PREDLOG-SAJTA.md` за садржај тачака).

## Global Constraints

- Сав UI текст српска ћирилица; дијакритика се чува; никад ауто-романизација.
- Фонтови морају имати потпуну ћирилицу; Erode се не користи.
- Токени стила „Филм“: основа `#0c0a08`, површина `#181512`, текст `#f2ede6`, пригушено `#aaa39b`, злато `#c9a45a`.
- Текст 18px (телефон) / 19–20px (десктоп), проред 1.55, мера 62–68 знакова; текст пун бели, сиво само за мета-податке и ≥ 4.5:1; наслови највише два реда.
- Нема AI-генерисаних слика на новим странама; `public/generated/` се не користи.
- Свака страна: мрвице, претходна/следећа у колекцији, „Помиње се у“, „Извор“, „Куда даље“; ниједан линк у празно.
- Све анимације: transform/opacity, `prefers-reduced-motion` показује завршено стање, читање никад није блокирано.
- Стари сајт (`app/istorija`, `app/porodice`, `app/monografija`, `app/o-selu`, `components/three`, `content/sections`) се у овом плану **не брише** и не мења; редиректи се још не укључују (спец §5, прелазак у продукцију).
- Шифра за приступ (`middleware.ts`) остаје.
- Сваки пасус садржаја има извор у frontmatter-у `sources`; нејасноће из књига остају са напоменом „према књизи“.
- Commit после сваког задатка; `pnpm exec tsc --noEmit` и `pnpm test` чисти пре commit-а; унос у `docs/CHANGELOG.md` на крају плана.

## Review Focus

1. Wikilink на непостојећи циљ (`[[Непостојећи]]`) — build мора да падне са путањом фајла и текстом линка, не да тихо остави текст. (Task 8)
2. Име које у истој кући носе две особе (Крстић: два „Јован“) — не сме се аутоматски линковати на погрешну особу; остаје текст и пријављује се као двосмислено. (Task 6)
3. `prefers-reduced-motion: reduce` — почетна показује целу слику увода и сву копију, бројач показује први запис читко, ниједан елемент није сакривен. (Task 12, 13)
4. Текст са ћириличним наводницима „…“, знаком `×`, годинама у опсегу „1690–1737“ и већ постојећим `<a>` — аутолинк не сме да линкује унутар постојећег линка нити да разбије ентитете; године у опсегу се линкују на тачку чији `year` је тај опсег. (Task 6)
5. Тачка без `hero` или са hero-ом који не постоји на диску — страна се рендерује без сломљене слике, а `check-links` пријављује недостајућу датотеку. (Task 9)

---

## Структура фајлова

```
lib/content/types.ts          типови frontmatter-а по колекцији
lib/content/load.ts           loadCollection, loadPage, markdown → HTML
lib/content/photos.ts         регистар фотографија из wiki/photos.md
lib/links/registry.ts         buildRegistry, Entity, href
lib/links/autolink.ts         wikilink превод + аутолинк имена/година/топонима
lib/links/backlinks.ts        computeBacklinks
lib/links/site.ts             једна функција која састави све (getSite) и кешира у build-у
lib/parser/personSlug.ts      детерминистички slug особе
lib/motion/stage.ts           Stage (порт из mockups/v2/stage.js)
lib/motion/useScene.ts        React хук
components/layout/{Nav,Footer,Grain}.tsx
components/page/{Breadcrumbs,Article,Sources,NextPrev,MentionedIn,KudaDalje,Figure}.tsx
components/home/{Hero,WhatIs,Letopis,Atlas,Church,Census,FromBooks}.tsx
components/scenes/{WindowGrow,Odometer}.tsx
app/(novi)/layout.tsx         нови shell (токени, фонтови, Nav, Footer, Lenis)
app/(novi)/page.tsx           почетна (замењује стару app/page.tsx)
app/(novi)/letopis/page.tsx
app/(novi)/letopis/[slug]/page.tsx
scripts/extract-books.ts      DOCX → текст + слике + натписи
scripts/check-links.ts        провера линкова и слика
wiki/letopis/*.md             20 тачака
wiki/photos.md                регистар фотографија
tests/**                      Vitest
```

Напомена: `app/page.tsx` (стара почетна) се премешта у `app/(staro)/stara/page.tsx` да би нова почетна заузела `/`; остале старе руте остају где јесу. Route group `(novi)` има свој `layout.tsx`; постојећи `app/layout.tsx` остаје за старе руте са њиховим header/footer-ом. Пошто Next дозвољава само један root layout, `app/layout.tsx` се своди на `<html><body>{children}</body></html>` са оба сета фонт-променљивих, а стари `SiteHeader/SiteFooter` се селе у `app/(staro)/layout.tsx`.

---

### Task 1: Vitest и темељ тестирања

**Files:**
- Modify: `package.json` (скрипта `test`, devDeps `vitest`)
- Create: `vitest.config.ts`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: `pnpm test` покреће Vitest над `tests/**/*.test.ts` и `lib/**/*.test.ts`; alias `@/` ради у тестовима.

- [ ] **Step 1:** `pnpm add -D vitest` и у `package.json` додати `"test": "vitest run"`.
- [ ] **Step 2:** Направити `vitest.config.ts` са `resolve.alias['@'] = __dirname` и `test.include = ['tests/**/*.test.ts','lib/**/*.test.ts']`.
- [ ] **Step 3:** `tests/smoke.test.ts`: `expect(1+1).toBe(2)`.
- [ ] **Step 4:** Run `pnpm test`. Expected: 1 passed.
- [ ] **Step 5:** Commit `chore: add vitest`.

### Task 2: Токени, фонтови и нови shell

**Files:**
- Modify: `app/layout.tsx` (root layout сведен на html/body + фонт-променљиве), `app/globals.css`, `tailwind.config.ts`
- Create: `app/(staro)/layout.tsx` (стари SiteHeader/SiteFooter), `app/(novi)/layout.tsx`, `components/layout/Nav.tsx`, `components/layout/Footer.tsx`, `components/layout/Grain.tsx`
- Move: `app/page.tsx` → `app/(staro)/stara/page.tsx`; `app/istorija`, `app/o-selu`, `app/porodice`, `app/monografija`, `app/pristup` → под `app/(staro)/` (само премештање, без измена)

**Interfaces:**
- Produces: CSS променљиве `--bg --surface --ink --muted --accent --font-display --font-text`; Tailwind боје `film.bg film.surface film.ink film.muted film.gold`; класе `.prose-film` (мера 64ch, 18/19.5px, проред 1.55, пун `--ink`); `<Nav />` са пет ставки (Летопис · Лозе · Атар · Црква · Живот) где је ставка приказана само ако је њена рута у листи `ENABLED_ROUTES` из `lib/content/routes.ts` (у овом плану: само `/letopis` и `/`); `<Footer />` са великим словима „Сушица“ и позивом за фотографије (mailto `SITE_CONTACT_EMAIL` из env-а, подразумевано празно → без линка).

- [ ] **Step 1:** У `app/layout.tsx` учитати `Playfair_Display` (subsets `["cyrillic","latin"]`, weight 500/600) као `--font-display` и `Hanken_Grotesk` (subsets `["cyrillic","latin"]`, 400/500) као `--font-text`; задржати постојеће `Cormorant_Garamond`/`Inter` променљиве за старе руте. `<html lang="sr-Cyrl">`.
- [ ] **Step 2:** Преместити старе руте под `app/(staro)/` и направити `app/(staro)/layout.tsx` који рендерује `SiteHeader`, `{children}`, `SiteFooter` (садржај старог root layout-а). Run `pnpm exec tsc --noEmit` и `curl -s -o /dev/null -w '%{http_code}' localhost:3000/pristup` → 200.
- [ ] **Step 3:** `app/globals.css`: додати блок `:root[data-theme="film"]` са токенима из спец §8 и `.prose-film`; `tailwind.config.ts`: `colors.film`.
- [ ] **Step 4:** `components/layout/Grain.tsx`: фиксирани слој зрна (SVG `feTurbulence` као у `mockups/v2/e-film.html`), искључен при `prefers-reduced-motion`.
- [ ] **Step 5:** `Nav.tsx`, `Footer.tsx` по спец §5 и мокапу; `app/(novi)/layout.tsx` поставља `data-theme="film"` на омотач, рендерује Nav, children, Footer, Grain.
- [ ] **Step 6:** Привремена `app/(novi)/page.tsx` са `<h1>Сушица</h1>` и пасусом у `.prose-film`.
- [ ] **Step 7:** Провера фонтова: `node .agents/skills/design-taste-frontend/scripts/inspect.mjs http://localhost:3000/ --out .taste-skill/f1` и у `report.json` потврдити да `font` за h1 садржи „Playfair“ а за p „Hanken“ (не Georgia/Times). Ако Hanken нема ћирилицу (пада на фолбек), заменити са `Inter` и забележити у CHANGELOG.
- [ ] **Step 8:** Commit `feat(shell): film tokens, cyrillic fonts, new layout group`.

### Task 3: Учитавање садржаја из wiki-ја

**Files:**
- Create: `lib/content/types.ts`, `lib/content/load.ts`, `lib/content/routes.ts`, `tests/content/load.test.ts`, `tests/fixtures/wiki/letopis/1455-defter.md`, `tests/fixtures/wiki/letopis/1690-seoba.md`
- Modify: `package.json` (`marked` из devDependencies у dependencies; `gray-matter` већ постоји)

**Interfaces:**
- Produces:
  ```ts
  type Collection = 'letopis'|'atar'|'crkva'|'zivot'|'ljudi'|'spomen'|'dokumenti'|'brojevi';
  interface BasePage { type: string; title: string; slug: string; summary: string; hero?: string; sources: string[]; related?: string[]; created?: string; updated?: string; bodyMd: string; bodyHtml: string; file: string; }
  interface Tacka extends BasePage { type:'tacka'; year: number|string; yearLabel: string; order: number; onHome: boolean; persons?: string[]; places?: string[]; documents?: string[]; }
  loadCollection<T extends BasePage>(name: Collection, root?: string): Promise<T[]>   // сортирано по order, па по slug
  loadPage<T extends BasePage>(name: Collection, slug: string, root?: string): Promise<T|null>
  renderMarkdown(md: string): string   // marked, GFM, без sanitize (садржај је наш)
  hrefFor(collection: Collection, slug: string): string   // '/letopis/1455-defter'
  ENABLED_ROUTES: string[]
  ```
  `root` подразумевано `path.join(process.cwd(),'wiki')`; тестови прослеђују `tests/fixtures/wiki`.

- [ ] **Step 1:** Тест `loads tacke sorted by order and renders body`: `loadCollection<Tacka>('letopis', FIX)` враћа 2 ставке, прва `slug==='1455-defter'`, `order===3`, `bodyHtml` садржи `<p>`, `yearLabel==='1455'`.
- [ ] **Step 2:** Тест `missing page returns null`: `loadPage('letopis','nema',FIX)` → `null`.
- [ ] **Step 3:** Тест `frontmatter without sources throws`: фикстура без `sources` → `rejects.toThrow(/sources/)`.
- [ ] **Step 4:** Run `pnpm test tests/content` → FAIL (модул не постоји).
- [ ] **Step 5:** Имплементирати `load.ts` (fs + gray-matter + marked), `types.ts`, `routes.ts`.
- [ ] **Step 6:** Run `pnpm test tests/content` → PASS.
- [ ] **Step 7:** Commit `feat(content): wiki collection loader`.

### Task 4: Стабилан slug особе у бази

**Files:**
- Create: `lib/parser/personSlug.ts`, `tests/parser/personSlug.test.ts`
- Modify: `prisma/schema.prisma` (`Person.slug String`, `@@unique([familyId, slug])`), `prisma/seed.ts` (уписује slug), `lib/parser/slugify.ts` (користи се)

**Interfaces:**
- Produces:
  ```ts
  interface SlugInput { tempId: number; name: string; birthYear?: number|null; parentTempId?: number|null; }
  assignPersonSlugs(people: SlugInput[]): Map<number,string>  // tempId → slug, јединствен у низу
  ```
  Правило (спец 4.4): `slugify(name)`; ако није јединствен → додај `-${birthYear}`; ако и даље није → додај `-${slugify(parentName)}`; ако и даље није → додај `-2`, `-3`… по редоследу у низу.

- [ ] **Step 1:** Тестови: `unique names get bare slug` (`Ивко`→`ivko`); `duplicates get birth year` (два „Јован“ 1860 и 1912 → `jovan-1860`, `jovan-1912`); `duplicates without year get parent` (две „Злата“ без године, родитељи Станимир и Александар → `zlata-stanimir`, `zlata-aleksandar`); `fully identical get counter` (→ `zlata`, `zlata-2`).
- [ ] **Step 2:** Run `pnpm test tests/parser` → FAIL.
- [ ] **Step 3:** Имплементирати `assignPersonSlugs`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Схема: додати `slug String` и `@@unique([familyId, slug])` на `Person`; у `seed.ts` позвати `assignPersonSlugs` над парсираним особама породице и уписати `slug`. `pnpm db:push` (локална/дев база) и `pnpm db:seed`; очекивано у логу: исти број особа као пре, 0 грешака јединствености.
- [ ] **Step 6:** Commit `feat(db): deterministic person slug`.

### Task 5: Регистар ентитета

**Files:**
- Create: `lib/links/registry.ts`, `tests/links/registry.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type EntityKind = 'person'|'family'|'place'|'tacka'|'licnost'|'dokument';
  interface Entity { kind: EntityKind; key: string; title: string; href: string; aliases: string[]; familySlug?: string; year?: number|string; }
  interface RegistryInput { families: {slug:string; surname:string; branch?:string|null}[]; people: {slug:string; name:string; familySlug:string; birthYear?:number|null}[]; pages: BasePage[] /* све учитане колекције */; }
  buildRegistry(input: RegistryInput): Registry
  class Registry { entities: Entity[]; byKey(key:string): Entity|undefined; lookupAlias(alias:string, scope?:{familySlug?:string}): Entity[]; years(): Map<string, Entity> /* yearLabel и year → тачка */; }
  ```
  Кључеви: особа `person:${familySlug}/${slug}`, кућа `family:${slug}`, страна `${collection}:${slug}`. Алијаси: особа → име (и име + година); кућа → презиме и `branch`; место → `title` и `aliases` из frontmatter-а; тачка → `year`, `yearLabel`, и бројеви из опсега („1690–1737“ → „1690“, „1737“, „1690–1737“).

- [ ] **Step 1:** Тестови: `person href is /loze/<kuca>/<slug>`; `tacka year range yields three aliases`; `lookupAlias('Јован',{familySlug:'krstic'}) returns both Jovans`; `place aliases from frontmatter are indexed`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Имплементирати. **Step 4:** Run → PASS. **Step 5:** Commit `feat(links): entity registry`.

### Task 6: Wikilinks и аутолинк

**Files:**
- Create: `lib/links/autolink.ts`, `tests/links/autolink.test.ts`

**Interfaces:**
- Consumes: `Registry` (Task 5).
- Produces:
  ```ts
  interface AutolinkOptions { registry: Registry; scope?: {familySlug?: string}; selfKey?: string; }
  interface AutolinkResult { html: string; links: string[] /* кључеви ентитета на које страна линкује */; unresolved: {text:string}[]; ambiguous: {text:string; candidates:string[]}[]; }
  translateWikilinks(md: string, registry: Registry): { md: string; unresolved: {text:string}[] }   // пре markdown-а
  autolink(html: string, opts: AutolinkOptions): AutolinkResult                                   // после markdown-а
  ```
  Правила (спец 6.2): wikilink `[[Циљ]]`, `[[Циљ|Текст]]`, `[[!Текст]]` (без линка, остаје „Текст“), циљ `kuca/slug` за особе; аутолинк само прво појављивање по `<p>`; не линкује унутар постојећих `<a>`, `<h1-3>`, `<blockquote>`; не линкује ентитет чији је кључ `selfKey`; двосмислено (`lookupAlias` врати > 1) → не линкује, пријави.

- [ ] **Step 1:** Тестови: `wikilink to person becomes anchor` (`[[krstic/jordan-1912]]` → `<a href="/loze/krstic/jordan-1912">Јордан</a>`); `wikilink with label`; `opt-out keeps text`; `unknown wikilink reported`; `first occurrence per paragraph only`; `no link inside existing anchor`; `ambiguous name not linked and reported` (Review Focus 2); `year range links to tacka` („1690–1737“ → `/letopis/1690-seoba`) (Review Focus 4); `self key not linked`; `cyrillic quotes and × survive` (HTML еквивалентан осим додатих `<a>`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Имплементирати (обрада HTML-а: регуларним изразима над текстуалним чворовима ван забрањених тагова, или `node-html-parser`; градитељ бира). **Step 4:** Run → PASS. **Step 5:** Commit `feat(links): wikilinks and autolink`.

### Task 7: Повратне везе и састављање сајта

**Files:**
- Create: `lib/links/backlinks.ts`, `lib/links/site.ts`, `tests/links/backlinks.test.ts`

**Interfaces:**
- Consumes: Task 3, 5, 6; Prisma (`lib/db.ts`).
- Produces:
  ```ts
  interface RenderedPage extends BasePage { html: string; links: string[]; key: string; }
  computeBacklinks(pages: RenderedPage[]): Map<string /*кључ ентитета*/, {href:string; title:string; collection:string}[]>
  getSite(): Promise<{ registry: Registry; pages: Map<string, RenderedPage>; backlinks: ReturnType<typeof computeBacklinks>; }>   // React cache() у build-у; чита све колекције + Prisma
  kudaDalje(page: RenderedPage, site): {href:string; title:string; why:'prethodna'|'sledeca'|'iz-teksta'|'vidi-i'}[]  // до 3, по спец 6.4
  ```

- [ ] **Step 1:** Тестови: `backlinks list every page linking to entity`; `related adds vidi-i to kudaDalje`; `kudaDalje returns at most 3 and prefers next in collection`.
- [ ] **Step 2:** FAIL → **Step 3:** имплементирати → **Step 4:** PASS → **Step 5:** Commit `feat(links): backlinks and site graph`.

### Task 8: `check-links` скрипта

**Files:**
- Create: `scripts/check-links.ts`, `tests/links/check.test.ts`
- Modify: `package.json` (`"check:links": "tsx scripts/check-links.ts"`, `"build": "prisma generate && pnpm check:links && next build"`)

**Interfaces:**
- Produces: `checkSite(site, {photosDir}): { errors: string[]; warnings: string[] }`; CLI излази са кодом 1 ако има `errors`. Грешке: неразрешен wikilink (`fajl: [[текст]]`), страна без иједног одлазног линка, `hero`/`image` датотека не постоји (Review Focus 5). Упозорења: двосмислена имена, имена из `spomen` без везе.

- [ ] **Step 1:** Тестови на фикстурама: `unresolved wikilink is an error with file path` (Review Focus 1); `page with no outgoing links is an error`; `missing hero file is an error`; `ambiguous name is a warning`.
- [ ] **Step 2:** FAIL → **Step 3:** имплементирати → **Step 4:** PASS; `pnpm check:links` над правим `wiki/` → излаз 0 (у овом тренутку колекције су празне). **Step 5:** Commit `feat(links): check-links gate`.

### Task 9: Шаблони чланка и колекције; руте Летописа

**Files:**
- Create: `components/page/Breadcrumbs.tsx`, `Article.tsx`, `Figure.tsx`, `Sources.tsx`, `NextPrev.tsx`, `MentionedIn.tsx`, `KudaDalje.tsx`; `app/(novi)/letopis/page.tsx`, `app/(novi)/letopis/[slug]/page.tsx`; две пробне тачке `wiki/letopis/1455-defter.md`, `wiki/letopis/1690-seoba.md` (садржај по PREDLOG §4, са извором)
- Modify: `lib/content/routes.ts` (`ENABLED_ROUTES` += `/letopis`)

**Interfaces:**
- Consumes: `getSite`, `kudaDalje`, `Tacka`.
- Produces: `<Article page hero children/>` (сажетак, hero `Figure` са натписом и извором из `wiki/photos.md`, тело у `.prose-film`, `Sources`, `MentionedIn`, `KudaDalje`, `NextPrev`); `generateStaticParams` за `[slug]`; `generateMetadata` (title, description = summary).

- [ ] **Step 1:** Написати две пробне тачке (≥ 300 речи свака, `hero` из `mockups/img` привремено копиран у `public/photos/jevtic/`).
- [ ] **Step 2:** Имплементирати компоненте и руте; `/letopis` групише по веку (XIV, XV–XVIII, XIX, XX, XXI) и за сваку тачку приказује годину, наслов, сажетак, hero.
- [ ] **Step 3:** Verify: `curl` `/letopis` и `/letopis/1455-defter` → 200; на страни тачке постоје мрвице, „Извор“, „Куда даље“ са „Следећа: 1690“, и бар један аутолинк у телу (нпр. „1690“ → тачка). `pnpm check:links` → 0 грешака.
- [ ] **Step 4:** Taste gate: `inspect.mjs http://localhost:3000/letopis/1455-defter` → 0 FAIL; измерени `p` 18–20px, `fontSize` h1 у два реда.
- [ ] **Step 5:** Тест Review Focus 5: тачка без hero-а рендерује се без `<img>` и без грешке (`tests/pages/article.test.tsx` са `@testing-library/react` или ручно: curl + grep да нема `src=""`). Градитељ бира; ручна провера је прихватљива ако је забележена у commit поруци.
- [ ] **Step 6:** Commit `feat(letopis): article and collection templates`.

### Task 10: Вађење књига: текст, слике, натписи

**Files:**
- Create: `scripts/extract-books.ts`, `wiki/photos.md`, `lib/content/photos.ts`, `tests/content/photos.test.ts`
- Modify: `package.json` (`"extract:books": "tsx scripts/extract-books.ts"`), `.gitignore` (`pdf-extract/jevtic/` остаје у git-у? → **да**, текст је мали; слике иду у `public/photos/jevtic/` и у git)

**Interfaces:**
- Produces: `pdf-extract/jevtic/susica-{1..5}.txt` (преко `textutil -convert txt`); `public/photos/jevtic/{deo}-{nn}.webp` (sharp, max 1600px, quality 78); `wiki/photos.md` са табелом `| file | caption | source | author |` где је `caption` кратак ред испод позиције слике у тексту (хеуристика из извештаја: ред без тачке на крају, ≤ 90 знакова) или празно; `loadPhotos(): Map<file, PhotoMeta>`; `PhotoMeta { file; caption; source; author }`.

- [ ] **Step 1:** Тест `loadPhotos parses table` на фикстури.
- [ ] **Step 2:** FAIL → имплементирати `photos.ts` → PASS.
- [ ] **Step 3:** Имплементирати скрипту; `pnpm extract:books`. Expected: 33 + 47 + 41 + 49 + 34 = 204 слике (EMF прескочен), 5 текстова, `wiki/photos.md` са 204 реда, од тога ≥ 100 са натписом.
- [ ] **Step 4:** Ручно прегледати `wiki/photos.md` и исправити натписе где хеуристика промаши (контролни лист из извештаја читача: Ј1 33 натписа, Ј3 21, Ј4 25); слику „Марков манастир код Скопља“ означити `skip: true`.
- [ ] **Step 5:** Commit `feat(content): extract Jevtić text, photos and captions`.

### Task 11: Садржај Летописа, 20 тачака

**Files:**
- Create: `wiki/letopis/*.md` (20 фајлова по табели PREDLOG §4; slug-ови: `1321-povelja`, `1350-crkva`, `1455-defter`, `1628-florini`, `1690-seoba`, `1830-jasar-pasa`, `1878-berlinski-kongres`, `1912-oslobodjenje`, `1939-prva-skola`, `1941-okupacija`, `1948-zadruga`, `1961-vrhunac`, `1964-avion`, `1987-voda`, `1991-otkrice`, `1998-skola`, `1999-rat`, `2015-osvecenje`, `2019-manastir`, `2020-danas`)

**Interfaces:**
- Consumes: типови `Tacka`; текст књига из `pdf-extract/jevtic/*.txt` и `pdf-extract/text/` (Крстић); фотографије из `wiki/photos.md`.

- [ ] **Step 1:** За сваку тачку: 300–900 речи, `summary` 2 реченице, `hero` из регистра, `sources` (књига, део, потпоглавље), `onHome` за 12 из PREDLOG §4, `persons` (slug-ови из базе; `pnpm exec tsx -e` упит или Prisma Studio), `places` (slug-ови будућег атара — за сада само у frontmatter-у, не линкују се), wikilinks ка особама и другим тачкама. Дуги одломци као `>` цитат са навођењем. Осетљиве тачке (`1999-rat`, `1878-berlinski-kongres`, `1941-okupacija`) држе тон књиге.
- [ ] **Step 2:** После сваких 5 тачака: `pnpm check:links` → 0 грешака; прегледати упозорења о двосмисленим именима и заменити голо име wikilink-ом `kuca/slug`.
- [ ] **Step 3:** Commit после сваких 5 тачака: `content(letopis): tačke 1–5` итд.
- [ ] **Step 4:** Verify: `/letopis` показује 20 тачака у 5 векова; свака страна има бар 2 одлазна линка и „Куда даље“; `inspect.mjs` на три насумичне тачке → 0 FAIL.

### Task 12: Покрет: Stage, useScene, Lenis, две сцене

**Files:**
- Create: `lib/motion/stage.ts` (порт `mockups/v2/stage.js` у TS, без глобалног `window.Stage`), `lib/motion/useScene.ts`, `lib/motion/Smooth.tsx` (Lenis provider, искључен за touch/reduced), `components/scenes/WindowGrow.tsx`, `components/scenes/Odometer.tsx`, `tests/motion/stage.test.ts`
- Modify: `package.json` (`lenis`)

**Interfaces:**
- Produces:
  ```ts
  useScene(ref: RefObject<HTMLElement>, opts: { hold: number; build: (tl: gsap.core.Timeline, ctx: {q:(sel:string)=>HTMLElement[]; phone:boolean}) => void; phone?: 'same'|'rest'; }): { live: boolean }
  <WindowGrow image alt title lead cta />           // увод, по scenes.js 'window-grow'
  <Odometer items={{year:string; title:string; summary:string; href:string; hero:string}[]} />  // по 'odometer', 12 ставки; у стању мировања листа са свим ставкама
  ```
  Правила: секција `.scene` висока `(hold+1)*100svh` само кад је `live`; `prefers-reduced-motion` → `live=false` и рендерује се завршена композиција; сва копија постоји у DOM-у без скрипте.

- [ ] **Step 1:** Тест (jsdom): `useScene reports live=false under reduced motion` (mock `matchMedia`); `Odometer renders all items without script` (сва 12 наслова у HTML-у) (Review Focus 3).
- [ ] **Step 2:** FAIL → имплементирати → PASS.
- [ ] **Step 3:** Ручно: `node .agents/skills/design-taste-frontend/scripts/scenes.mjs http://localhost:3000/ --out .taste-skill/home` → обе сцене `running` на десктопу, reduced лист показује цео садржај.
- [ ] **Step 4:** Commit `feat(motion): stage, useScene, window-grow and odometer scenes`.

### Task 13: Почетна страна

**Files:**
- Create: `components/home/{Hero,WhatIs,LetopisTeaser,Census,FromBooks}.tsx`
- Modify: `app/(novi)/page.tsx`, `wiki/brojevi/popisi.md` (табела пописа 1455–2001 из PREDLOG §9 / извештаја), `lib/content/routes.ts`

**Interfaces:**
- Consumes: Task 12 сцене, `getSite`, `loadCollection<Tacka>` филтрирано `onHome`.
- Секције (спец §5): Увод (`WindowGrow`, слика „Сушица пред олују“ `jevtic/1-05`), Шта је Сушица (4 кратка одговора: где, ко, шта је остало, одакле знамо), Летопис (`Odometer`, 12 тачака, свака линк), Пописи (бројачи 575 → 757 → 614 → ~600 из `wiki/brojevi/popisi.md`), Из књига (цитат + две корице), футер. Секције Дрво, Атар и Црква се **не** рендерују док њихове руте нису у `ENABLED_ROUTES` (фазе 3–4), да нема линкова у празно.

- [ ] **Step 1:** Имплементирати секције и страну.
- [ ] **Step 2:** `inspect.mjs http://localhost:3000/ --out .taste-skill/home` → 0 FAIL (дозвољени WARN: `scene-heavy`, `no-footage`); `scenes.mjs` → све сцене раде; телефон 390px: наслов ≤ 2 реда, бројач читак.
- [ ] **Step 3:** Lighthouse mobile (Chrome DevTools или `npx lighthouse`) performance ≥ 80; пренос првог учитавања < 2 MB (Network панел).
- [ ] **Step 4:** Commit `feat(home): new homepage with letopis odometer`.

### Task 14: Затварање фазе

**Files:**
- Modify: `docs/CHANGELOG.md`, `docs/BUGS.md` (ако је било), `README`/CLAUDE.md одељак „Routing“ (нове руте и `(staro)` група)

- [ ] **Step 1:** `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm check:links`, `pnpm build` → сви чисти.
- [ ] **Step 2:** `pnpm exec vercel deploy --yes` (preview, не prod) из корена; забележити URL у CHANGELOG.
- [ ] **Step 3:** Ручни пролаз на телефону кроз preview: `/` → тачка 1455 → „Куда даље“ → 1690 → мрвице → `/letopis`. Забележити шта шкрипи у `docs/BUGS.md` ако је баг, или у CHANGELOG „Open“.
- [ ] **Step 4:** CHANGELOG унос: шта, зашто, фајлови, verification, open (међу open: фазе 3–5, прелазак у продукцију по спец §5).
- [ ] **Step 5:** Commit `docs: changelog for redesign phase 1–2`; push.

---

## Следећи планови (нису у овом документу)

- **Фаза 3, Лозе:** React омотач око `mockups/tree/engine.js`, `/loze`, `/loze/[kuca]`, `/loze/[kuca]/[osoba]`, секција Дрво на почетној, брисање `components/three` и `(staro)`, редиректи, прелазак у продукцију.
- **Фаза 4, Црква и Атар.** **Фаза 5, остало.**
