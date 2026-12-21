import {
  ensureDbReady,
  isUsingSeparateNovelsDb,
  migrateNovelsAndChaptersFromPrimaryToSecondary,
} from "../lib/lib/db/src/index";

/**
 * Standalone script to migrate ALL existing novels and chapters from the Primary DB
 * (DATABASE_URL or local PGlite) into the Secondary Prisma Postgres DB (NOVELS_DATABASE_URL).
 *
 * Usage:
 *   DATABASE_URL="postgres://..." NOVELS_DATABASE_URL="postgres://..." npx tsx scripts/migrate-novels-to-prisma.ts
 * Add --clean-primary to delete migrated novels & chapters from Primary DB AFTER exact count verification.
 */
async function main() {
  const cleanPrimary = process.argv.includes("--clean-primary");
  await ensureDbReady();

  if (!isUsingSeparateNovelsDb()) {
    console.error(
      "ERROR: NOVELS_DATABASE_URL is not set or could not connect. Please provide your Prisma Postgres Direct TCP postgres:// URL in NOVELS_DATABASE_URL."
    );
    process.exit(1);
  }

  const summary = await migrateNovelsAndChaptersFromPrimaryToSecondary({
    removeFromPrimaryAfterVerify: cleanPrimary,
  });

  console.log("=== Dual-Database Novels & Chapters Migration Report ===");
  console.log(`Primary DB Novels:      ${summary.primaryNovelsCount}`);
  console.log(`Primary DB Chapters:    ${summary.primaryChaptersCount}`);
  console.log(`Newly Copied Novels:    ${summary.migratedNovels}`);
  console.log(`Newly Copied Chapters:  ${summary.migratedChapters}`);
  console.log(`Prisma DB Novels:       ${summary.secondaryNovelsCount}`);
  console.log(`Prisma DB Chapters:     ${summary.secondaryChaptersCount}`);
  console.log(`Removed From Primary:   ${summary.removedFromPrimary}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
