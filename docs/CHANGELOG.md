# Changelog

Сваки нови feature се уписује овде. Формат:

```
## YYYY-MM-DD — Кратак наслов
**Шта:** опис у 1-2 реченице
**Зашто:** мотивација
**Фајлови:** components/foo/Bar.tsx, lib/baz.ts
**Verification:** како је тестирано
**Open:** питања/follow-up или —
```

Најновији уноси на врху.

---

## 2026-10-30 — Админ: мапа атара
**Шта:** Положај места се бира на скици разграничења уместо уписивања два броја: клик или додир поставља тачку, тачка се превлачи, стрелице је померају по пола процента, остала места се виде бледо. Нови екран „Мапа атара“ показује сва места на скици (са нацртима означеним) и отвара форму места. Уредник у захтеву види стари и нови положај на скици.
**Зашто:** Неке тачке су можда на погрешном месту; ауторима је лакше да покажу на скици него да рачунају проценте.
**Фајлови:** `lib/admin/{coords,atar}.ts`, `components/admin/{CoordsPicker,AtarOverview,CoordsDiff,DataForm,PageForm,AdminBar}.tsx`, `app/admin/{mapa/page.tsx,strane/[...path]/page.tsx,zahtevi/[id]/page.tsx}`, `app/admin/admin.css`.
**Verification:** Тестови (446), `tsc`; у прегледачу на dev грани: мапа атара, Алчин превучен и постављен кликом, сачуван и послат, захтев показује стари и нови положај; нацрт затим одбачен.
**Open:** Свако померено место је свој захтев и свој мејл; ако их буде много, „Одобри све“ за захтеве са мапе.

## 2026-10-30 — Админ: породична стабла (фаза 6г)
**Шта:** Сајт чита стабла директно из `wiki/families` (и у продукцији; `db:seed` и `prisma/seed.ts` уклоњени, табеле Family/Person остају непрочитане). Админи мењају опис куће и стабло: особе, надимке, године, супружнике, „погинуо у рату“, белешке, додају децу и померају особе; све као нацрт са прегледом и одобрењем. Уредник у захтеву види додате, уклоњене и промењене особе и адресе које нестају.
**Зашто:** Спецификација §5.8: измена стабла је измена wiki фајла као свака друга.
**Фајлови:** `lib/content/wikiFs.ts` (`perOverlay`), `lib/data/{source,people,houses}.ts`, `lib/admin/{tree,treeOps,diff,file,pages,publish}.ts`, `lib/parser/{checkFamily,parseFamily}.ts`, `app/admin/{actions.ts,stabla/,strane/[...path]/,zahtevi/[id]/}`, `components/admin/{TreeForm,TreeEditor,DescriptionEditor,useDraftFlow,PageForm,AdminBar}.tsx`, `package.json`, `CLAUDE.md`.
**Verification:** Продукцијска база (извоз 2026-10-30) и wiki: 35 кућа, 1654 особе, 0 разлика пре преласка. Свих 35 фајлова се чита и пише бајт за бајт; свака особа написана изнова чита се исто. Тестови, `tsc`, `check:links`, `check:families`; пролаз у прегледачу на dev грани.
**Open:** Нове куће (нови фајлови) и промена наслова куће нису у админу. Стара адреса преименоване особе више не постоји (нема преусмерења).

## 2026-10-30 — Админ: подаци страна, спомен, бројеви, речник (фаза 6в)
**Шта:** Админи мењају сва остала поља страна кроз форму „Подаци“: године, места, документе, особе, „Види и“, друга имена, врсту и положај места на скици, улогу и године личности, факсимиле докумената; спомен-спискове (име, особа у стаблу, напомена), речник (реч, значење, „види“), путању литија и имена у атару, основу, људе и знамења цркве; табеле бројева у мрежи (колоне, редови, збир какав књига штампа, белешке, график, истакнуте године). Све иде кроз нацрт, преглед и одобрење; уредник види промењене податке под „Подаци“.
**Зашто:** „Све“ из захтева: не само текст и слике.
**Фајлови:** `lib/admin/{schema,frontmatter,values,records,cells}.ts`, `lib/admin/{file,edit,pages,links,diff}.ts`, `components/admin/{DataForm,TargetInput,TableEditor}.tsx`, `components/admin/PageForm.tsx`, `app/admin/actions.ts`, `app/admin/strane/[...path]/page.tsx`, `app/admin/zahtevi/[id]/page.tsx`, `app/api/admin/veze/route.ts`, `lib/links/{check,checkAll}.ts`.
**Verification:** Сви подаци свих 125+ фајлова записани назад без измене дају исте бајтове; измена мења само свој ред. Провера при одобрењу одбија координате ван скице, вредност у обрисаној колони, особу које нема у стаблу, „види“ на непостојећу страну. У прегледачу на `dev` бази: место у летопису, положај Чуке (тачка на /atar се померила), име у спомен-списку са особом из стабла, значење и „види“ у речнику, ћелија и нови ред у табели (график на /brojevi).
**Open:** Нове стране/групе/табеле као нови фајлови и редослед (`order`) нису у овој фази. Фаза 6г: стабла.

## 2026-10-30 — Админ: слике (фаза 6б)
**Шта:** Аутори додају слике: „🖼 Слика“ у уређивачу (из регистра или нова, са натписом, извором и аутором) и „Главна слика“ стране. Слика се у прегледачу смањи, на серверу претвори у WebP до 2400 px без података о месту и камери, и до одобрења стоји уз нацрт, видљива само аутору и уреднику (и у прегледу стране). Нови екран „Слике“ исправља натписе, изворе, ауторе и скривање свих слика регистра као сопствени нацрт. Одобрење објављује страну, нове слике и редове регистра у једном commit-у (Git Data API); редови се додају на регистар какав је на `main` у том тренутку.
**Зашто:** Аутори треба да могу да мењају и слике, не само текст.
**Фајлови:** `lib/admin/{images,register}.ts`, `lib/admin/{github,publish,overlay-core,overlay,store,file}.ts`, `lib/content/{wikiFs,photos}.ts`, `lib/links/{check,checkAll}.ts`, `components/admin/{PhotoPicker,RegisterForm,shrink}.tsx`, `components/admin/{Editor,PageForm}.tsx`, `components/admin/editor/extensions.ts`, `components/page/Figure.tsx`, `app/admin/slike/`, `app/api/admin/{slika,slike}/`, `prisma/schema.prisma` (DraftImage), `next.config.ts` (server actions до 4,5 MB).
**Verification:** 25+ нових тестова (WebP и величина, EXIF/GPS уклоњен, оријентација, не-слика одбијена; један commit са страном, сликом и регистром; два нацрта са сликама један за другим; регистар ред по ред). Цео круг у прегледачу на Neon `dev` грани: отпремање 3000×2000 → 2400×1600, слика у тексту и као главна, преглед, слање, исправка натписа, одобрење оба захтева (GitHub stub).
**Open:** Фазе 6в (спомен, бројеви, речник, остала поља) и 6г (стабла).

## 2026-10-30 — Админ: нацрти, преглед, одобравање (фаза 6а)
**Шта:** `/admin` за Јевтиће и остале админе: пријава везом из мејла, списак свих текстуалних страна са стањем, измена наслова, кратког описа, извора и текста у уређивачу као Word (подебљано, курзив, наслов одељка, цитат са извором, веза, листа, табела). Свака измена је нацрт; „Погледај“ отвара праву страну сајта са нацртом (draft mode), „Пошаљи на одобрење“ шаље мејл уреднику. Уредник види пре/после са означеним речима и резултат провере, одобрава (фајл иде у `wiki/` на `main` преко GitHub-а, деплој прати) или враћа са коментаром. Страна са отвореним нацртом је закључана за друге; уредник додаје и уклања админе.
**Зашто:** Аутори књиге треба да могу да исправе све што им не одговара, а ништа не излази без одобрења власника.
**Фајлови:** `app/admin/**`, `app/api/admin/**`, `components/admin/**`, `lib/admin/**` (rules, store, auth, session, mail, file, doc, edit, pages, overlay, diff, github, publish, links), `lib/content/wikiFs.ts` (једини улаз за читање wiki-ја, са нацртом уместо фајла), `lib/links/checkAll.ts`, `middleware.ts`, `prisma/schema.prisma` (AdminUser, LoginToken, Draft), `components/layout/DraftStrip.tsx`, `next.config.ts`.
**Verification:** 70+ нових тестова (сви wiki текстови пролазе кроз уређивач бајт за бајт; одобравање одбија мртву везу, обрисан наслов и страну промењену на `main`). Цео круг у прегледачу на локалној бази: измена → преглед → слање → враћање са коментаром → исправка → одобравање (GitHub stub) → мејлови.
**Open:** Власник: Resend налог и домен, GitHub токен, `ADMIN_SESSION_SECRET`/`ADMIN_OWNER_EMAIL` у Vercel-у, Neon грана за развој. Фазе 6б (слике), 6в (остала поља, спомен, бројеви, речник), 6г (стабла).

## 2026-10-30 — Lighthouse на десет страна, иконица сајта
**Шта:** Lighthouse (телефон, локални production build, други пролаз) на почетној, тачки летописа, `/loze`, `/loze/krstic`, `/atar`, `/crkva`, `/galerija`, `/brojevi`, `/spomen` и документу: Accessibility 100 и SEO 100 свуда, Best practices 96 због иконице која је недостајала (сад `app/favicon.ico`), Performance 82–90 локално (LCP ~4 s без Vercel CDN-а; живи сајт на почетној 100, LCP 1,0 s). Слике које локално враћају 400 су само локална појава (оптимизатор тражи фотографију без колачића шифре).
**Фајлови:** scripts/favicon.ts, app/favicon.ico, tests/favicon.test.ts
**Open:** CLS 0,126 на страни документа (повеља) у локалном мерењу: блок текста се помера док се учитава факсимил; поновити на живом сајту.

## 2026-10-30 — Lighthouse и домен susica.rs
**Шта:** Lighthouse на телефону (susica.rs): Performance 100, Accessibility 93 → три поправке (видети BUGS), Best practices 100, SEO 100. Адреса сајта за картице, sitemap и robots је сад `https://susica.rs`.
**Зашто:** Мерење које спец тражи (≥ 80 на телефону) и домен на ком сајт живи.
**Фајлови:** components/tree/engine.ts, components/layout/FooterMark.tsx, components/home/Atar.tsx, lib/content/meta.ts, CLAUDE.md, tests/**
**Verification:** `pnpm test` 48 фајлова, 258 тестова; `tsc`; `check:links` 0 грешака; у прегледачу стабло (иницијал скривен, име изговорено), футер, мала мапа са осам места без преклапања; конзола чиста.
**Open:** Поновити Lighthouse после пуштања (Accessibility би требало да буде 100 или близу).

## 2026-10-29 — Завршна провера и ситнице
**Шта:** Картице за дељење линкова (слика стране или поглед на Сушицу са Велетина), `sitemap.xml` (све адресе: одељци, стране, куће, особе), `robots.txt`, страна 404 на српском са путевима назад. Провере веза: стране које су само сидро (`/spomen#…`, `/brojevi#…`) и „Куда даље“ иду преко `hrefFor`; документ из тачке летописа мора да постоји. Графикон пописа даје натпис истакнутим пописима (1948. уместо 1945). Факсимили из „Прилога и докумената“ у галерији засебно. Особа у стаблу коју преузима личност задржава и стране које помињу личност. Предраг Микић везан за стабло (родитељи се слажу), „Крста Г. Крстић“ води на своју страну. Корице обе књиге на „О књигама“.
**Зашто:** Ситнице из прегледа фаза 5a и 5b и завршна провера пре отварања сајта.
**Фајлови:** lib/content/{meta,gallery,types}.ts, lib/links/{check,site}.ts, app/{sitemap,robots,not-found,layout}.ts(x), app/(novi)/*/[*]/page.tsx (metadata), app/(novi)/o-knjigama/page.tsx, components/page/NotFoundBody.tsx, components/brojevi/LineChart.tsx, wiki/ljudi/{predrag-mikic,krsta-krstic}.md, wiki/letopis/2020-danas.md, wiki/o-knjigama.md, tests/**
**Verification:** `pnpm test` 48 фајлова, 256 тестова; `tsc`; `check:links` 0 грешака; production build мерен локално на 390px: свака страна око 600 KB на првом учитавању (граница 2 MB), CLS 0; `inspect.mjs` на 18 шаблона: 0 FAIL на почетној, тачки летописа, месту, чину, `/ljudi`.
**Open:** Lighthouse није покренут (није инсталиран); LCP мерен без пригушења мреже. Остају FAIL-ови „мало слика“ и „off-centre“ на текстуалним странама, „reduced-hidden“ на мапи атара (натписи се намерно појављују на додир), „eyebrow“ на `/crkva`, и наслови из књига у три реда на телефону.

## 2026-10-29 — Фаза 5b: Бројеви, Документи, Галерија, Речник, О књигама
**Шта:** `/brojevi` (8 табела из обе књиге, графикони линија и траке као SVG са сервера, на телефону табеле као картице; табела је сидро `/brojevi#slug`), `/dokumenti` и `/dokumenti/[slug]` (11 докумената са факсимилом; препис само где га књига штампа, иначе „Препис није дат у књизи.“), `/galerija` (201 фотографија по деловима књиге, лење учитавање, „Где се појављује“), `/recnik` (35 речи из Крстића, 17 са „види“), `/o-knjigama` (обе књиге, рецензије, како навести). Тачка летописа добија блок „Документ“. `/monografija` → `/o-knjigama`. Попис 1945. (Статистички преглед) у бројачу пописа. На странама докумената имена се не везују аутоматски за особе у стаблу (нико их није проверио), само за куће, места и године.
**Зашто:** Спец §2 циљ 5, §9 фаза 5 (други део). Сад постоји свака ставка навигације и футера из спеца.
**Фајлови:** lib/content/{types,load,gallery}.ts, lib/links/{site,check,autolink}.ts, components/brojevi/*, components/page/Documents.tsx, components/home/Census.tsx, app/(novi)/{brojevi,dokumenti,galerija,recnik,o-knjigama}/**, app/(novi)/letopis/[slug]/page.tsx, app/(novi)/page.tsx, lib/content/routes.ts, next.config.ts, scripts/check-links.ts, app/globals.css, wiki/brojevi/*, wiki/dokumenti/*, wiki/recnik.md, wiki/o-knjigama.md, tests/**
**Verification:** `pnpm test` 46 фајлова, 245 тестова; `tsc`; `pnpm build`; `check:links` 0 грешака; сваки број из табела нађен у текстовима књига; 64 цитата проверена дословно (један разликује се само по исправци OCR-а); у прегледачу графикони, табеле као картице, галерија (свих 201 лење), документи, речник, о књигама, `/monografija` 308; конзола чиста. Боје серија проверене dataviz валидатором на тамној основи.
**Open:** `inspect.mjs` пријављује „мало слика“ и „off-centre“ на `/brojevi`, `/recnik`, `/o-knjigama` (текстуалне стране) и три дуга наслова из књиге на 390px. Година Крстићеве књиге: 1998 на корицама, 1999 у CIP-у и рецензији; сајт наводи 1998.

## 2026-10-29 — Фаза 5a: Живот, Људи, Спомен
**Шта:** `/zivot` и `/zivot/[tema]` (14 тема народног живота), `/ljudi` и `/ljudi/[osoba]` (10 личности, свака са везом „У стаблу“ кад је стабло потврђује), `/spomen` (8 група са 59 имена из обе књиге, свака група сидро `/spomen#slug`; име води на особу у стаблу, иначе на кућу ако презиме означава тачно једну кућу). Личност преузима пуно име своје особе у тексту („Крста Крстић“ → `/ljudi/krsta-krstic`). Особа у лози види личност и спомен-групе под „Помиње се у“. Живот у навигацији, Људи и Спомен у футеру. Навигација на телефону у свом реду испод логотипа. Ситнице из фазе 4: пиластри воде на први чин, натписи на основи цркве скривени од читача екрана, `autolink` мора бити true/false, `mapPlaces` у `lib/atar/places.ts`.
**Зашто:** Спец §2 циљ 5, §9 фаза 5 (први део).
**Фајлови:** lib/content/{types,load,spomen,ljudi,routes}.ts, lib/links/{registry,site,backlinks,check}.ts, lib/atar/places.ts, app/(novi)/{zivot,ljudi,spomen}/**, components/spomen/SpomenGroup.tsx, components/layout/Nav.tsx, components/crkva/FloorPlan.tsx, app/globals.css, scripts/check-links.ts, wiki/{zivot,ljudi,spomen}/*, wiki/letopis/{1941-okupacija,1999-rat}.md, wiki/crkva/_crkva.md, tests/**
**Verification:** `pnpm test` 43 фајла, 220 тестова; `tsc`; `pnpm build` (1 799 страна); `check:links` 0 грешака (4 спомен-имена „без везе“, пријављена); свих 164 цитата нађено дословно у текстовима књига; у прегледачу на 375px и 1440px `/zivot`, теме, `/ljudi`, `/spomen` са скоком на групу, страна особе са спомен-групом и личношћу; конзола чиста.
**Open:** `inspect.mjs` и даље пријављује „мало слика“ на чланцима за које књиге немају више фотографија и на `/spomen` (намерно без слика), и „off-centre“ на `/spomen`. Ван стабла остају Трајко Стојановић Косовац, Предраг Микић, Славиша Јовановић (године се не слажу), Марко Андрејевић нема страну (премало текста). Фаза 5b: Бројеви, Документи, Галерија, Речник, О књигама.

## 2026-10-29 — Фаза 4: Црква и Атар
**Шта:** `/crkva` (увод са прозорчићем, шест чинова, основа цркве по скици из 1991, „Људи цркве“, „Знамења“), `/crkva/[cin]`; `/atar` (скица разграничења као мапа са 46 места, слојеви воде/брда/потези/објекти, пут литија, листа и 43 „још имена“), `/atar/[mesto]`; блок „Где“ на тачкама летописа и чиновима; Атар и Црква на почетној и у навигацији; `/o-selu` → `/atar`.
**Зашто:** Спец §2 циљеви 3–4, §9 фаза 4.
**Фајлови:** lib/content/{types,load}.ts, lib/links/{registry,autolink,check,site}.ts, components/atar/*, components/crkva/*, components/page/{Article,Where}.tsx, components/home/{Atar,Crkva}.tsx, app/(novi)/{atar,crkva}/**, app/(novi)/page.tsx, scripts/atar-sketch.ts, public/photos/atar/skica.webp, wiki/atar/*, wiki/crkva/*, tests/**
**Verification:** `pnpm test` 39 фајлова, 196 тестова; `tsc`; провера веза без базе (људи из wiki/families) 0 грешака; свих 146 цитата нађено дословно у текстовима књига; тачке мапе проверене на слици.
**Open:** база (Neon) је прекорачила квоту, па `pnpm build`, `check:links`, провера у прегледачу и preview deploy чекају да власник врати базу.

## 2026-10-29 — Ситнице пре спајања: претрага, приступачност, величина „Лоза“
**Шта:** Претрага у стаблу прима латиницу; стабло има везу „Прескочи стабло“, а неизрасла имена нису у Tab реду; родоначелници кућа са више родоначелника цртају се као родоначелници; „Сви чланови“ се на телефону склапају; број колена тачан и пре учитавања; сличице на `/loze` спојене у неколико путања (страна са 1,6 MB на око 0,5 MB у dev-у); преусмерења за уклоњене куће (`/loze/andrejevic`, `/loze/denic-milana`, `/loze/porodice-roma`); провера бројања тражи да свако „+N“ име постоји у стаблу; `db:export` пада гласно; seed више не пише непостојеће слике епоха.
**Зашто:** Листа преосталих ситница пре спајања `redesign/v2` у `main`.
**Фајлови:** lib/tree/search.ts, components/tree/{engine.ts,GrowingTree.tsx,TreeThumb.tsx,MembersFold.tsx}, lib/tree/layout.ts, app/(novi)/loze/[kuca]/page.tsx, app/globals.css, next.config.ts, lib/parser/checkFamily.ts, scripts/export-families.ts, prisma/seed.ts, tests/**
**Verification:** `pnpm test` 34 фајла, 168 тестова; `tsc`; `check:links` 0 грешака; у прегледачу кућа 16: „Velimir“, „srdjan“, „aleks“ налазе праве особе, свих 151 имена израсту и добију Tab, списак чланова склопљен на уском екрану, преусмерења 308.
**Open:** —

## 2026-10-29 — Стабла поново прочитана из књиге (35 кућа, 1.654 особе)
**Шта:** Сва 35 родословна стабла из Крстићеве књиге прочитана су изнова: структура из цртежа (стране окренуте усправно, 250 dpi, исечци), подаци (године, супружник, занимање, где се ко удао или одселио, страдање) из прозе поред цртежа. Кућа 16 (Јовановић и Столић) прочитана ручно као мерило, остале по једном агенту уз `docs/superpowers/stabla-uputstvo.md`. Нови алати: `pnpm tree:crops` (исецање), `pnpm tree:preview` (HTML приказ фајла без базе), `pnpm check:families` (провера бројем: кутије у цртежу = особе у фајлу, или свако одступање у „Напомене о читању“; спојени супружници; стабилни slug-ови кућа), `pnpm db:export` (JSON резерва). Парсер: белешка после супружника се више не губи, `(–1916)` је година смрти, `\Z` → `$`. Нови фајлови Јосифовић (11) и Стојиљковић (31); уклоњени „Андрејевић“ (није стабло), „Денић-Милана“ (део 33) и празне „Породице Рома“. Проза из књиге је дословно у `## Опис` сваке куће. Страна особе приказује ред „Белешка“; особа из куће са више презимена нема презиме у наслову.
**Зашто:** Ранија стабла су била погрешна (власник није нашао себе; Велимиру су недостајала два детета, два измишљена). Спец: `docs/superpowers/specs/2026-10-29-stabla-ponovno-citanje-design.md`.
**Фајлови:** `wiki/families/*.md` (свих 35), `scripts/{trees-table,tree-crops,tree-preview,check-families,export-families}.ts`, `lib/parser/{parseFamily,checkFamily,previewFamily}.ts`, `lib/data/export.ts`, `lib/tree/{types,clans}.ts`, `lib/data/houses.ts`, `components/tree/PersonFacts.tsx`, `app/(novi)/loze/[kuca]/[osoba]/page.tsx`, `wiki/letopis/{1912-oslobodjenje,1941-okupacija}.md` (slug-ови особа), `docs/superpowers/stabla-uputstvo.md`.
**Verification:** 141 тест; `check:families` 35/35 ok; резерва `pdf-extract/db-backup-2026-10-29.json` (36 кућа, 1.299 особа) пре seed-а; seed 35 кућа, 1.654 особе; `check:links` 0 грешака; `pnpm build`; власник потврдио куће 16 и 13.
**Open:** 25 упозорења `check:links` о презименима која дели више кућа; горњи део стабла 12 (Мицић) понавља корене стабала 14–18 као што књига црта (касније спајање преко веза међу кућама); особе у Летопису линковане ручно по новим slug-овима.

## 2026-10-29 — Редизајн, фаза 3: Лозе (`redesign/v2`)
**Шта:** Свака кућа из базе добила је стабло које расте (`/loze/[kuca]`): Дрво из мокапа пренето у TypeScript (canvas, једно дугме по особи, претрага, зум, увећање са два прста, светло уз лозу). `/loze` приказује 35 кућа по родовима са минијатурама стабала; свих 1299 особа има своју страну (`/loze/[kuca]/[osoba]`) са родитељем, децом, браћом и сестрама, лозом до корена и „Помиње се у“. Имена у Летопису сада воде на особе. На почетној расте стабло Крстића. Стари сајт је обрисан (`app/(staro)`, Three.js, `components/ui`, `content/sections`, AI слике), стари линкови се трајно преусмеравају, `/pristup` је у стилу Филм без навигације.
**Зашто:** Спец §9, фаза 3; услов за прелазак продукције на нови сајт (спец §5).
**Фајлови:** `lib/tree/{types,build,layout,person,clans}.ts`, `lib/data/houses.ts`, `components/tree/{engine.ts,GrowingTree,Lineage,PersonFacts,TreeThumb}.tsx`, `components/home/Loze.tsx`, `app/(novi)/loze/**`, `app/(pristup)/**`, `next.config.ts` (redirects), `package.json` (vercel-build, уклоњене зависности), `lib/links/{registry,check,site}.ts`, `app/globals.css`, `CLAUDE.md`.
**Verification:** 124 теста, `tsc`, `check:links` (0 грешака, 18 упозорења о презименима која дели више кућа), `pnpm build` (сва 1299 страна особа статички), taste inspector на `/`, `/loze`, `/loze/micic`, страни особе; Мицић (164 особе) на рачунару 120 fps без дугих задатака; после завршног прегледа гране се цртају као један обрис по пролазу, а мирно стабло се црта 30 пута у секунди (уз смањен покрет само кад се нешто промени).
**Open:** ручни пролаз на телефону; спајање у `main` и прелазак продукције (одлука власника); слике и животописи особа (доприноси); исправке података из `PREDLOG-SAJTA.md` §10 захтевају поновни seed у заједничку базу.

## 2026-10-29 — Редизајн, фазе 1–2: темељ, повезивање, Летопис и почетна (`redesign/v2`)
**Шта:** Нови сајт у `app/(novi)` у стилу „Филм“ (Playfair Display + Onest, оба са ћирилицом), стари сајт непромењен у `app/(staro)`. Садржај из `wiki/` колекција (`lib/content`), регистар ентитета и аутоматско повезивање имена, година и места (`lib/links`), „Помиње се у“, „Куда даље“ са сликама, и провера линкова која обара build (`pnpm check:links`, и за wiki текст и за линкове у компонентама). 201 фотографија и 131 проверен натпис из Јевтићеве књиге (`pnpm extract:books`, `wiki/photos.md`). 20 тачака Летописа (1321–2025) написаних из обе књиге, са изворима. Почетна: увод „прозорчић“, „Шта је Сушица“, бројач година кроз 12 тачака, пописи, две књиге. Покрет: GSAP ScrollTrigger + Lenis, тихи слој, `prefers-reduced-motion` показује завршено стање. Vitest (69 тестова).
**Зашто:** Спец `docs/superpowers/specs/2026-10-29-susica-redesign-design.md`, план `docs/superpowers/plans/2026-10-29-redesign-faza-1-2-letopis.md`.
**Фајлови:** `app/(novi)/**`, `app/(staro)/**` (премештено), `components/{layout,page,home,scenes}/**`, `lib/{content,links,motion,data}/**`, `lib/parser/personSlug.ts`, `scripts/{extract-books,check-links}.ts`, `wiki/{letopis,brojevi}/**`, `wiki/photos.md`, `public/photos/**`, `middleware.ts`, `tests/**`, `.vercelignore`.
**Verification:** `tsc` чист, `pnpm test` 69/69, `pnpm check:links` 20 страна 0 грешака, `pnpm build` пролази; taste `inspect.mjs` 0 FAIL на почетној и на тачкама 1350, 1964, 1999; `scenes.mjs` обе сцене раде на десктопу и телефону; Lighthouse (телефон, production build) перформансе 82, приступачност 100, прво учитавање 511 KB. Preview: https://susica-c97yyrqgr-aleksandarjovanovic251-1338s-projects.vercel.app (иза Vercel пријаве и шифре сајта).
**Open:** Фаза 3 (Лозе: Дрво у React-у, стране кућа и особа; тада се укључују везе ка особама и прелази се у продукцију), фазе 4–5. Ручни пролаз на правом телефону није урађен. Слуг особе се рачуна при читању (база је заједничка са живим сајтом); колона у бази тек на Neon грани. 70 фотографија нема натпис.

## 2026-10-29 — Дрво изабрано: зум, претрага и уградња у Филм
**Шта:** Корисник је изабрао стабло „Дрво“. Engine је добио сопствену камеру посетиоца: дугмад +/−/↺, двоструки клик или додир за увећање, превлачење док је увећано, и `focus(n)` која долети до особе, осветли лозу и отвори картицу. Претрага по имену („Пронађите претка“) нуди до 5 погодака са годинама и родитељем. Дрво је уграђено у `v2/e-film.html` уместо лепезе.
**Зашто:** Стабло треба да буде „вау“ и да подноси раст: са 47 особа имена се преклапају док се не увећа.
**Фајлови:** `mockups/tree/{engine.js,page.js,tree.css,1-drvo.html}`, `mockups/v2/e-film.html`, `mockups/screens/tree/film-*.jpg`.
**Verification:** `scenes.mjs` на Филм страни: свих 3 сцене раде (десктоп, телефон, reduced motion). Headless Chrome: претрага „Јор“ → Јордан, камера долети, картица се отвори; конзола без грешака. На телефону само снимак, без правог додира.
**Open:** Pinch зум са два прста није урађен (само дугмад, двоструки додир и превлачење). На телефону је стабло и даље мало пре увећања.

## 2026-10-28 — Стабло: три мокапа само за породично стабло (`mockups/tree/`)
**Шта:** Нови canvas engine (`engine.js`) црта стабло које расте уз скрол: од семена и корена до крошње, гране се сужавају према дебљини потомства, лишће и гране се благо њишу, а „сок“ светла тече од корена до гранчица. Особе су прави дугмићи изнад canvas-а; клик осветли лозу до корена и отвара картицу са местом за фотографију и животопис. Три приступа: 1 Дрво (усправно, злато), 2 Годови (пресек дебла, колено = год), 3 Хербаријум (гравура пером на табли). Пуна лоза Крстића (47 особа, 8 колена) из `wiki/families/Крстић.md` → `krstic.js`.
**Зашто:** Корисник жели „вау“ стабло које личи на дрво које расте и лепо се рачва; касније ће особе добити фотографије и животописе.
**Фајлови:** `mockups/tree/{engine.js,page.js,tree.css,krstic.js,1-drvo.html,2-godovi.html,3-herbarijum.html}`, `mockups/index.html`, `mockups/screens/tree/`.
**Verification:** `scenes.mjs` за Дрво (десктоп, телефон, reduced motion); снимци свих троје у пуној величини на 1440 px, и Дрво на 390 px.
**Open:** На телефону стабло је мало и медаљони густи: треба зум/померање прстима. Натписи унука се не виде док се не пређе мишем.

## 2026-10-28 — Друга рунда мокапа: анимације на скрол (`mockups/v2/`)
**Шта:** Два нова мокапа, Г „Папир“ и Д „Филм“, спајају оно што се кориснику допало: велика слова у футеру (А), хоризонтални летопис (Б) и стабло (В). Свака има три scroll сцене на GSAP ScrollTrigger + Lenis (`stage.js` из taste skill-а): Г улеће камером у слова имена, хоризонтални летопис клизи док скролујете, стабло расте колено по колено. Д: слика расте из прозорчића, бројач година се врти, лепеза се црта прстен по прстен. Поред тога: улазне анимације, бројачи пописа, споро кретање фотографија, слова футера излазе једно по једно, сепија тон и филмско зрно као носталгија.
**Зашто:** Корисник жели модерније, са доста анимација на скрол, а носталгичан осећај.
**Фајлови:** `mockups/v2/{stage.js,stage.css,scenes.js,d-papir.html,e-film.html}`, `mockups/index.html`, `mockups/screens/v2/`.
**Verification:** `scenes.mjs` из skill-а: свих 6 сцена раде на десктопу и телефону, reduced-motion показује завршену композицију. `inspect.mjs`: преостали FAIL су намерни: летопис сече текст на ивици, цифре бројача се мере као наслов, а празнине потичу од снимања током сцена.
**Open:** Г: натписи у стаблу местимично прелазе преко грана. Изабрати правац.

## 2026-10-28 — Редизајн од почетка: три мокапа (branch `redesign/v2`)
**Шта:** Три статична мокапа почетне стране у `mockups/` (А „Летопис“, Б „Отисци“, В „Архив“), рађена taste skill-ом (`.agents/skills/design-taste-frontend`). Свака има временску линију (10 тачака, 1321–2020) која води на засебне стране и креативни приказ стабла (штампана шема / стабло с лева на десно / лепеза). Садржај и 33 фотографије из нове књиге „Сушица код Грачанице – седам векова опстанка“ (Ђ. и Н. Јевтић, 2020, `SUSICA 1.docx`); узорак стабла из `wiki/families/Крстић.md`.
**Зашто:** Корисник је одбацио постојећи изглед и ток сајта; бира се нови правац пре имплементације.
**Фајлови:** `mockups/{index.html,base.css,base.js,tree.js}`, `mockups/{a-letopis,b-otisci,c-arhiv}/index.html`, `mockups/img/`, `mockups/screens/`.
**Verification:** `lint.mjs` и `inspect.mjs` из skill-а на 1440/768/390 px: А и В 0 FAIL; Б има 2 намерна (хоризонтална трака сече текст на ивици, наслов секције мерен пре reveal-а).
**Open:** Изабрати правац; онда страна једне тачке летописа, страна породице, и прелазак на Next.js. Проверити датуме у временској линији са ауторима.

## 2026-05-29 — `/monografija` — кинематске секције са анимираним видео-уводима
**Шта:** Нова секција `/monografija` представља монографију део по део — 12 страна (5 делова књиге + дубинске стране Дела 2 + Прилози), свака са пригушеним видео-уводом у петљи. Садржај пишу пер-секцијски агенти из OCR-а (`pdf-extract/text/`), на ћирилици. Hero медиј: Nano Banana (Gemini 2.5 Flash Image, 16:9) слика → Higgsfield `image2video/dop` петља, ffmpeg → muted h264 mp4 + vp9 webm + webp постер. Статички TypeScript модули (`content/sections/`) + динамичка рута, без измена базе. `media-manifest.json` прати присуство медија; стране се приказују и без медија (градиент/постер).
**Зашто:** Богато, на лицу места читљиво представљање књиге са визуелним идентитетом, уместо суве листе.
**Фајлови:** `content/sections/*`, `components/sections/*` (SectionHero, SectionBlocks, SectionTOC, Reveal, useReducedMotion), `app/monografija/*`, `scripts/{section-ranges,check-sections,generate-section-media}.ts`, `components/ui/SiteHeader.tsx`, `app/page.tsx`.
**Verification:** `tsc --noEmit` чист, `check:sections` ✓, `pnpm build`, Playwright прелаз (видео hero игра/петља/muted, reveal анимације, 0 console грешака, 404 за непознат slug).
**Open:** Наративни/нарацијски видео варијанта одложена. Бесшавна петља се по потреби решава ping-pong-ом. Живе DB-стране (key facts/istorija) траже re-seed да одразе исправљене демографске бројеве.

## 2026-05-29 — Исправка демографских бројева (свуда)
**Шта:** Тачни бројеви из Табеле 14 (стр. 126), верификовано против растера: 575/1948, 643/1953, 757/1961 (врхунац), 718/1971, 746/1981, 614/1991. Исправљене Табеле 13–18 у вики страни, key facts, hot/log кеш. Ранији бројеви 375→788→414 (и „-47%", „95 исељеника", Грачаница 19) били су погрешни — лош ранији vision OCR.
**Зашто:** Бројеви становништва морају бити тачни; нова `/monografija` страна и постојеће стране сада су усаглашене.
**Фајлови:** `lib/parser/keyFacts.ts`, `wiki/concepts/Demografija Sušice.md`, `wiki/concepts/Posleratna Sušica.md`, `wiki/hot.md`, `wiki/log.md`.
**Verification:** grep потврђује да нема преосталих погрешних бројева ван OCR извора; `tsc` чист.
**Open:** `pnpm db:seed` потребан да би се исправке прикaзале на живим DB-странама.

## 2026-05-12 — Per-family Opus 4.7 ekстракција са precision boundaries
**Шта:** Корисник је ручно дефинисао 35 опсега у PDF-у — свака опсег = једна породица (тree diagram + проза). Implementiran је pipeline: pdf→PNG→split halves (с ротацијом инвертовaних страница 78/79/94/95/97)→Opus 4.7 vision call per opseg→tool_use schema for tree+narrative. DB сада има 36 породица, 1299 особа, 1257 са parent линком, 18 породица са >30 чланова. Мicić стабло има 164 особе кроз 10 генерација. 19 жртви рата откривено.
**Зашто:** Претходне vision pass-eve су биле слабе јер су модели читали целе странице наративно и игнорисали визуелне дијаграме. Корисникова precizна сегментација (свака група половина страна = једна породица) даје моделу тачан опсег за extraction, и instrukcija „извуци из ВИЗУЕЛНОГ ДИЈАГРAMA" сада ради.
**Фајлови:** `scripts/split-pages.ts`, `scripts/family-ranges.ts` (35 опсега), `scripts/extract-families.ts` (Opus 4.7 + tool_use), `scripts/families-claude-to-wiki.ts`.
**Verification:** Live на susica.rs/porodice/micic → 164 чланова, 10 генерација. Spot check Тодоровић-Крсте (page 78 инвертован): 42 особе, parent-child повезано, датуми + супружнице.
**Open:** 9 OCR-corrupted backup фajлова + Albanian/Roma породице (стр. 106-109) нису у овом опсегу. Корисник може да дефинише и њих ако пожели.

## 2026-05-12 — Password гате + враćена структурирана стабла
**Шта:** Сајт је сада закључан password гатом — `/pristup` страна за унос шифре, middleware преусмерава остало. Cookie носи opaque token, plain шифра није у cookie. Wiki/families враћен из бекапа (91 курирано стабло, 623 особе) — претходна Claude vision екстракција је уништила hierarchy (single-person „породице“, 0 parent-child релација, hallucinacije). `scripts/enrich-descriptions.ts` мапира Claude наративе на бекап фајлове по slug-у surname+branch и убацује ## Опис секцију. 38/89 породица сада има описе из PDF-а; остале задржавају original story/notes.
**Зашто:** Корисник тражио закључавање за in-construction phase. Аудит показао да тренутни подаци не одговарају PDF-у (треес-ови празни, имена hallucинирана) — бекап је био структурално бољи.
**Фајлови:** `middleware.ts`, `app/pristup/page.tsx`, `app/api/auth/{login,logout}/route.ts`, `.env.example`, `scripts/enrich-descriptions.ts`, `wiki/families/*.md` (replaced from backup, then enriched).
**Verification:** Live test на susica.rs — / без cookie returns 307 to /pristup, са cookie returns 200. `pnpm db:seed` бележи 89 породица 623 особе. Spot check `/porodice/krstic-stojan-glavni` показује цело стабло (Крста → Јован/Стојан/Милан → унуци Тановски/Рота/Стрембовска) са bark/grass/leaves.
**Open:** Casualties (⚔️) сада 0 у DB — бекап фајлови немају ⚔ маркере у indented bullets (само у _index.md). Треба касније enrich pass да их повеже са person bullets. 9 OCR-corrupted бекап фајлова и даље враћа 0 особа (Малица, Маџена, etc.).

## 2026-05-12 — PDF re-ingestion via Claude vision + realistic Three.js
**Шта:** Преписана сва породична подаци свежим vision pass-ом Claude Sonnet 4.5 над PDF страницама 60–109. 106 породица, 1113 особа, 24 документоване WWII жртве (порасло од 0). Свака породица сада има 1–6 пасуса описа. Three.js сцена унапређена: bark текстура на гранама, instanced трава са wind shader-ом, процедурално семе у облику жира са капом и стабљиком, instanced листови на грaнама.
**Зашто:** Стари парсер је хватао само структуру стабла, не и наратив; визуелна сцена је била шематска (плоча + cilindar + сфера).
**Фајлови:** `scripts/pdf-to-images.ts`, `scripts/pdf-claude-extract.ts`, `scripts/data-to-wiki.ts`, `prisma/schema.prisma` (нова поља Family.description, Family.treeNumber, Person.bio), `lib/parser/parseFamily.ts` (читa ## Опис, ## Биографије, ћирилични наслов), `components/three/scene/{Grass,Leaves,Seed,Branches}.tsx`, `components/three/hooks/useDeviceTier.ts`, `app/porodice/[slug]/page.tsx`, `components/ui/PersonDetailsPanel.tsx`.
**Verification:** Сви TypeScript провере прођу; Playwright headless провера на /porodice/jovovic-gordana показује Cyrillic surname, нема console грешака; deploy на susica.rs.
**Open:** Анттропик Claude и Gemini могу враћати tool_use input као escaped JSON стринг уместо структурираног објекта — handled преко `fix-extracted.ts`. Per-person bios празни у већини породица (Claude преферира фамилијарни наратив на нивоу породице).

## 2026-05-12 — Initial release
**Шта:** Прва верзија — Next.js 15 + React Three Fiber сајт о селу Сушица. Хоме (хеоро 3D сцена), `/о-селу`, `/историја` (4 ере), `/породице` (89 лоза, 623 особе). Породично стабло расте из семена преко GSAP-driven shader uniform-а.
**Зашто:** Дигитална хроника заснована на монографији Крсте Г. Крстића (1998).
**Фајлови:** све у `app/`, `components/`, `lib/`, `prisma/`, `scripts/`.
**Verification:** TypeScript check, локални smoke test свих рута, Playwright headless провера хомепаге-а и једне породичне стране.
**Open:** 9 OCR-corrupted породица (Малица, Маџена, Максимовић-Јеврема/Ставра, Петковић-Петровић, Породице Рома, Столић-Марковчани, Трајковић-Живић-Јанковић) парсирају празно — треба ручно средити у Obsidian-у.

## 2026-05-12 — Deploy на Vercel + Neon Postgres
**Шта:** Prisma схема пребачена sa SQLite на PostgreSQL. Vercel пројект `susica` повезан sa Neon Marketplace интеграцијом. Production deploy на https://susica.vercel.app.
**Зашто:** Vercel serverless filesystem је ephemeral, SQLite не може бити persistent.
**Фајлови:** `prisma/schema.prisma`, `package.json` (vercel-build, postinstall), `.vercelignore`.
**Verification:** `pnpm db:push` + `pnpm db:seed` против Neon-а; Playwright тест production URL-а (homepage и `/porodice/krstic-stojan-glavni`) — оба HTTP 200, canvas рендерује, нема console грешака.
**Open:** GitHub auto-deploy није подешен (Vercel account нема Login Connection ка GitHub-у); Preview env vars за `GEMINI_API_KEY` нису додати.
