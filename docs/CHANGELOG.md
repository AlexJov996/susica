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
