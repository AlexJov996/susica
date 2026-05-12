import { PrismaClient } from "@prisma/client";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseFamilyMarkdown } from "../lib/parser/parseFamily";
import { parseClanIndex, resolveClan } from "../lib/parser/parseClanIndex";
import { parseConceptMarkdown } from "../lib/parser/parseConcept";
import { KEY_FACTS } from "../lib/parser/keyFacts";

const prisma = new PrismaClient();
const WIKI_ROOT = join(process.cwd(), "wiki");

async function seedFamilies() {
  const familiesDir = join(WIKI_ROOT, "families");
  const indexPath = join(familiesDir, "_index.md");
  const indexRaw = readFileSync(indexPath, "utf-8");
  const clanIndex = parseClanIndex(indexRaw);

  const files = readdirSync(familiesDir)
    .filter((f) => f.endsWith(".md") && f !== "_index.md")
    .sort();

  console.log(`📂 Found ${files.length} family files`);

  let totalPeople = 0;
  let totalFamilies = 0;
  let totalCasualties = 0;
  const parseErrors: string[] = [];

  await prisma.person.deleteMany({});
  await prisma.family.deleteMany({});

  for (const [idx, file] of files.entries()) {
    try {
      const raw = readFileSync(join(familiesDir, file), "utf-8");
      const parsed = parseFamilyMarkdown(file, raw);
      // Prefer clan from frontmatter (new ingestion), fall back to legacy index lookup
      const clan = parsed.clan ?? resolveClan(file, clanIndex);

      const family = await prisma.family.create({
        data: {
          slug: parsed.slug,
          surname: parsed.surname,
          branch: parsed.branch,
          clan,
          founderName: parsed.founderName,
          story: parsed.story,
          description: parsed.description,
          treeNumber: parsed.treeNumber,
          pdfPages: parsed.pdfPages,
          notes: parsed.notes,
          orderIndex: idx,
        },
      });
      totalFamilies++;

      // Insert people. We need to do it in two passes because parent IDs
      // reference Person.id (cuid) but we have parentTempId (integer index).
      const tempToId: Map<number, string> = new Map();

      // Insert root-first (sorted by generation then siblingOrder, but topology
      // is already in correct order from parser).
      for (const p of parsed.people) {
        const created = await prisma.person.create({
          data: {
            familyId: family.id,
            parentId: p.parentTempId !== null ? tempToId.get(p.parentTempId)! : null,
            name: p.name,
            nickname: p.nickname,
            spouseName: p.spouseName,
            spouseBirth: p.spouseBirth,
            spouseDeath: p.spouseDeath,
            birthYear: p.birthYear,
            deathYear: p.deathYear,
            isCasualty: p.isCasualty,
            casualtyNote: p.casualtyNote,
            generation: p.generation,
            siblingOrder: p.siblingOrder,
            notes: p.notes,
            bio: p.bio,
          },
        });
        tempToId.set(p.tempId, created.id);
        totalPeople++;
        if (p.isCasualty) totalCasualties++;
      }

      if (parsed.people.length === 0) {
        parseErrors.push(`${file}: no people parsed`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      parseErrors.push(`${file}: ${msg}`);
      console.error(`✗ ${file}: ${msg}`);
    }
  }

  console.log(`✓ Seeded ${totalFamilies} families, ${totalPeople} people, ${totalCasualties} casualties`);
  if (parseErrors.length) {
    console.warn(`⚠️  ${parseErrors.length} files had issues:`);
    parseErrors.slice(0, 10).forEach((e) => console.warn("  -", e));
  }
}

async function seedHistory() {
  const conceptsDir = join(WIKI_ROOT, "concepts");
  const eraFiles = [
    { file: "Srpska Despotovina.md", order: 1, image: "/generated/era/despotovina.webp" },
    { file: "Velika Seoba Srba.md", order: 2, image: "/generated/era/seoba.webp" },
    { file: "WWII u Sušici.md", order: 3, image: "/generated/era/wwii.webp" },
    { file: "Posleratna Sušica.md", order: 4, image: "/generated/era/posleratna.webp" },
  ];

  await prisma.historicalEra.deleteMany({});

  for (const { file, order, image } of eraFiles) {
    const path = join(conceptsDir, file);
    try {
      const raw = readFileSync(path, "utf-8");
      const parsed = parseConceptMarkdown(file, raw);
      await prisma.historicalEra.create({
        data: {
          slug: parsed.slug,
          title: parsed.title,
          era: parsed.era ?? "DESPOTOVINA",
          startYear: parsed.startYear,
          endYear: parsed.endYear,
          summary: parsed.summary,
          body: parsed.body,
          heroImage: image,
          orderIndex: order,
        },
      });
    } catch (err) {
      console.error(`✗ era ${file}:`, err);
    }
  }
  console.log(`✓ Seeded ${eraFiles.length} historical eras`);
}

async function seedKeyFacts() {
  await prisma.keyFact.deleteMany({});
  await prisma.keyFact.createMany({ data: KEY_FACTS });
  console.log(`✓ Seeded ${KEY_FACTS.length} key facts`);
}

async function main() {
  console.log("🌱 Seeding Sušica database…\n");
  await seedFamilies();
  await seedHistory();
  await seedKeyFacts();
  console.log("\n✨ Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
