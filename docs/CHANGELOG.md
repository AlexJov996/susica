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
