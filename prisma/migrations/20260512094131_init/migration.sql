-- CreateTable
CREATE TABLE "Family" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "surname" TEXT NOT NULL,
    "branch" TEXT,
    "clan" TEXT NOT NULL,
    "founderName" TEXT,
    "story" TEXT,
    "pdfPages" TEXT,
    "heroImage" TEXT,
    "notes" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "familyId" TEXT NOT NULL,
    "parentId" TEXT,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "spouseName" TEXT,
    "spouseBirth" INTEGER,
    "spouseDeath" INTEGER,
    "birthYear" INTEGER,
    "deathYear" INTEGER,
    "isCasualty" BOOLEAN NOT NULL DEFAULT false,
    "casualtyNote" TEXT,
    "profession" TEXT,
    "location" TEXT,
    "generation" INTEGER NOT NULL DEFAULT 0,
    "siblingOrder" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    CONSTRAINT "Person_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Person_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Person" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HistoricalEra" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "era" TEXT NOT NULL,
    "startYear" INTEGER,
    "endYear" INTEGER,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "heroImage" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "KeyFact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fact" TEXT NOT NULL,
    "year" INTEGER,
    "category" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 0
);

-- CreateIndex
CREATE UNIQUE INDEX "Family_slug_key" ON "Family"("slug");

-- CreateIndex
CREATE INDEX "Person_familyId_generation_idx" ON "Person"("familyId", "generation");

-- CreateIndex
CREATE INDEX "Person_parentId_idx" ON "Person"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "HistoricalEra_slug_key" ON "HistoricalEra"("slug");
