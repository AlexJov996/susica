// pnpm db:export → pdf-extract/db-backup-<YYYY-MM-DD>.json (read-only snapshot of Family + Person)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../lib/db";
import { serializeFamilies } from "../lib/data/export";

(async () => {
  try {
    const families = await prisma.family.findMany({
      orderBy: { slug: "asc" },
      select: {
        slug: true, surname: true, branch: true, clan: true, founderName: true, description: true, treeNumber: true, pdfPages: true,
        people: {
          select: {
            id: true, name: true, nickname: true, spouseName: true, spouseBirth: true, spouseDeath: true, birthYear: true, deathYear: true,
            parentId: true, generation: true, siblingOrder: true, isCasualty: true, casualtyNote: true, notes: true,
          },
        },
      },
    });
    const dir = join(process.cwd(), "pdf-extract");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `db-backup-${new Date().toISOString().slice(0, 10)}.json`);
    writeFileSync(file, serializeFamilies(families));
    console.log(`${file}: ${families.length} families, ${families.reduce((a, f) => a + f.people.length, 0)} people`);
  } catch (err) {
    // no backup means no seed: fail loudly so `pnpm db:export && pnpm db:seed` stops here
    console.error("✗ export failed:", err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
