import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema/index";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// Prevent unhandled errors from terminating the Node process
process.on('unhandledRejection', (reason) => {
  console.warn('Unhandled rejection absorbed:', reason);
});
process.on('uncaughtException', (err) => {
  console.warn('Uncaught exception absorbed:', err);
});

let client: PGlite | null = null;
let pgPool: pg.Pool | null = null;
let activeDb: any = null;
let usePg = false;

let novelsPgPool: pg.Pool | null = null;
let activeNovelsDb: any = null;
let useSeparateNovelsPg = false;

let dbUrl = (process.env.DATABASE_URL || "").trim();
let rawNovelsDbUrl = (
  process.env.NOVELS_DATABASE_URL ||
  process.env.PRISMA_DATABASE_URL ||
  process.env.NOVELS_PRISMA_DATABASE_URL ||
  ""
).trim();

const NOVELS_ONLY_DDL = `
CREATE TABLE IF NOT EXISTS public.novels (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    author_uid text NOT NULL,
    author_name text DEFAULT ''::text,
    author_photo text DEFAULT ''::text,
    title text NOT NULL,
    genre text DEFAULT 'drama'::text,
    summary text DEFAULT ''::text,
    cover_image text DEFAULT ''::text,
    status text DEFAULT 'draft'::text,
    likes_count integer DEFAULT 0,
    views_count integer DEFAULT 0,
    shares_count integer DEFAULT 0,
    language text DEFAULT 'ar'::text,
    violence_level text DEFAULT 'none'::text,
    moral_tone text DEFAULT 'neutral'::text,
    font_family text DEFAULT 'var(--font-serif)'::text,
    font_size text DEFAULT '1.125rem'::text,
    text_align text DEFAULT 'right'::text,
    line_height text DEFAULT '1.75'::text,
    previous_part_id text,
    terabox_link text DEFAULT ''::text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chapters (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    novel_id text NOT NULL,
    title text NOT NULL,
    content text DEFAULT ''::text,
    description text DEFAULT ''::text,
    "order" integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_novels_author_uid ON public.novels (author_uid);
CREATE INDEX IF NOT EXISTS idx_novels_status_updated ON public.novels (status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chapters_novel_id_order ON public.chapters (novel_id, "order");
`;

function initPGlite() {
  if (!client) {
    const candidateDirs = process.env.VERCEL
      ? ["/tmp/database.pglite"]
      : [path.join(process.cwd(), "database.pglite"), "/tmp/database.pglite"];
    for (const dbPath of candidateDirs) {
      try {
        fs.mkdirSync(dbPath, { recursive: true });
        fs.accessSync(dbPath, fs.constants.W_OK);
        client = new PGlite(dbPath);
        console.log(`PGlite initialized successfully on-disk at ${dbPath}.`);
        break;
      } catch (err) {
        console.warn(`Cannot use PGlite disk path ${dbPath}, trying next fallback:`, err);
      }
    }
    if (!client) {
      console.warn("Falling back to in-memory PGlite.");
      client = new PGlite();
    }
  }
  return drizzlePglite(client, { schema });
}

function createPgPool(connectionString: string, label: string): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 25000,
    idleTimeoutMillis: 10000,
    max: process.env.VERCEL ? 3 : 10,
  });
  pool.on('error', (err) => {
    console.warn(`${label} pool background error handled:`, err?.message || err);
  });
  return pool;
}

function configurePrimaryPoolFromEnv() {
  dbUrl = (process.env.DATABASE_URL || "").trim();
  if (dbUrl && !pgPool) {
    try {
      pgPool = createPgPool(dbUrl, "Primary DB");
      activeDb = drizzlePg(pgPool, { schema });
      usePg = true;
      console.log("Configured Primary PostgreSQL connection pool (users/social/app data).");
    } catch (err: any) {
      lastPrimaryError = err?.message || String(err);
      console.error("Failed to create Primary PostgreSQL pool, falling back to PGlite:", err);
      activeDb = initPGlite();
      usePg = false;
    }
  } else if (!dbUrl && !activeDb) {
    activeDb = initPGlite();
    usePg = false;
  }
}

function configureNovelsPoolFromEnv() {
  rawNovelsDbUrl = (
    process.env.NOVELS_DATABASE_URL ||
    process.env.PRISMA_DATABASE_URL ||
    process.env.NOVELS_PRISMA_DATABASE_URL ||
    ""
  ).trim();
  if (rawNovelsDbUrl && !novelsPgPool) {
    if (rawNovelsDbUrl.startsWith("prisma+postgres://")) {
      console.warn(
        "[DualDB] NOVELS_DATABASE_URL uses prisma+postgres:// Accelerate URL. Please provide the Direct TCP postgres:// connection string from Prisma Console so pg/Drizzle can connect directly."
      );
    } else {
      try {
        novelsPgPool = createPgPool(rawNovelsDbUrl, "Novels Prisma DB");
        activeNovelsDb = drizzlePg(novelsPgPool, {
          schema: {
            novelsTable: schema.novelsTable,
            chaptersTable: schema.chaptersTable,
          },
        });
        useSeparateNovelsPg = true;
        console.log("Configured Secondary Novels/Chapters PostgreSQL pool (Prisma Postgres).");
      } catch (err: any) {
        lastNovelsError = err?.message || String(err);
        console.error("Failed to create Secondary Novels PostgreSQL pool, falling back to primary DB:", err);
        activeNovelsDb = null;
        useSeparateNovelsPg = false;
      }
    }
  }
}

configurePrimaryPoolFromEnv();
configureNovelsPoolFromEnv();

// Primary database: everything EXCEPT novels & chapters
export const db: any = new Proxy({} as any, {
  get(_target, prop) {
    const current = activeDb || initPGlite();
    const val = current[prop];
    return typeof val === "function" ? val.bind(current) : val;
  }
});

// Secondary database: ONLY novels & chapters (falls back to primary DB only when NOVELS_DATABASE_URL is not configured)
export const novelsDb: any = new Proxy({} as any, {
  get(_target, prop) {
    const current = (useSeparateNovelsPg && activeNovelsDb) ? activeNovelsDb : (activeDb || initPGlite());
    const val = current[prop];
    return typeof val === "function" ? val.bind(current) : val;
  }
});

export function setNovelsDbForTesting(customDb: any) {
  activeNovelsDb = customDb;
  useSeparateNovelsPg = Boolean(customDb);
}

export function setPrimaryAndNovelsDbForTesting(primaryCustomDb: any, novelsCustomDb: any) {
  activeDb = primaryCustomDb;
  activeNovelsDb = novelsCustomDb;
  useSeparateNovelsPg = Boolean(novelsCustomDb);
}

export function isUsingSeparateNovelsDb(): boolean {
  return Boolean(useSeparateNovelsPg && activeNovelsDb);
}

let lastPrimaryError: string | null = null;
let lastNovelsError: string | null = null;

export function getDbDiagnostics() {
  return {
    hasDbUrl: Boolean(dbUrl),
    hasNovelsDbUrl: Boolean(rawNovelsDbUrl),
    novelsUrlScheme: rawNovelsDbUrl ? rawNovelsDbUrl.split("://")[0] : null,
    usePg,
    useSeparateNovelsPg,
    lastPrimaryError,
    lastNovelsError,
  };
}

export async function migrateNovelsAndChaptersFromPrimaryToSecondary(opts?: {
  removeFromPrimaryAfterVerify?: boolean;
}): Promise<{
  migratedNovels: number;
  migratedChapters: number;
  primaryNovelsCount: number;
  primaryChaptersCount: number;
  secondaryNovelsCount: number;
  secondaryChaptersCount: number;
  removedFromPrimary: boolean;
}> {
  if (!useSeparateNovelsPg || !activeNovelsDb || !novelsPgPool) {
    throw new Error("Secondary Novels database (NOVELS_DATABASE_URL) is not connected.");
  }

  // Ensure schema exists on secondary database
  await novelsPgPool.query(NOVELS_ONLY_DDL);

  const primary = activeDb || initPGlite();
  const sourceNovels = await primary.select().from(schema.novelsTable).catch(() => []);
  const sourceChapters = await primary.select().from(schema.chaptersTable).catch(() => []);

  let migratedNovels = 0;
  for (const novel of sourceNovels) {
    const res = await activeNovelsDb
      .insert(schema.novelsTable)
      .values(novel)
      .onConflictDoNothing({ target: schema.novelsTable.id })
      .returning({ id: schema.novelsTable.id });
    if (res.length > 0) migratedNovels++;
  }

  let migratedChapters = 0;
  // Insert chapters in chunks to remain memory- and latency-friendly
  const CHUNK_SIZE = 50;
  for (let i = 0; i < sourceChapters.length; i += CHUNK_SIZE) {
    const chunk = sourceChapters.slice(i, i + CHUNK_SIZE);
    const res = await activeNovelsDb
      .insert(schema.chaptersTable)
      .values(chunk)
      .onConflictDoNothing({ target: schema.chaptersTable.id })
      .returning({ id: schema.chaptersTable.id });
    migratedChapters += res.length;
  }

  const secNovelsRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.novels");
  const secChaptersRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.chapters");
  const secondaryNovelsCount = Number(secNovelsRes.rows?.[0]?.count || 0);
  const secondaryChaptersCount = Number(secChaptersRes.rows?.[0]?.count || 0);

  let removedFromPrimary = false;
  if (
    opts?.removeFromPrimaryAfterVerify &&
    secondaryNovelsCount >= sourceNovels.length &&
    secondaryChaptersCount >= sourceChapters.length
  ) {
    await primary.delete(schema.chaptersTable);
    await primary.delete(schema.novelsTable);
    removedFromPrimary = true;
  }

  return {
    migratedNovels,
    migratedChapters,
    primaryNovelsCount: sourceNovels.length,
    primaryChaptersCount: sourceChapters.length,
    secondaryNovelsCount,
    secondaryChaptersCount,
    removedFromPrimary,
  };
}

let initPromise: Promise<void> | null = null;

async function ensureSecondaryNovelsDbReady(isPrimaryPg: boolean, primaryPool: pg.Pool | null, pgliteClient: PGlite | null) {
  if (!useSeparateNovelsPg || !novelsPgPool || !activeNovelsDb) return;

  try {
    console.log("Testing Secondary Novels PostgreSQL connection (Prisma Postgres)...");
    await novelsPgPool.query("SELECT 1");
    console.log("Secondary Novels PostgreSQL connection confirmed healthy.");
  } catch (err: any) {
    lastNovelsError = err?.message || String(err);
    console.warn("Secondary Novels PostgreSQL connection failed (" + lastNovelsError + "). Falling back to primary DB.");
    try {
      novelsPgPool.end().catch(() => {});
    } catch (_) {}
    novelsPgPool = null;
    activeNovelsDb = null;
    useSeparateNovelsPg = false;
    return;
  }

  try {
    await novelsPgPool.query(NOVELS_ONLY_DDL);
    const secNovelsCountRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.novels");
    const secChaptersCountRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.chapters");
    const secNovelsCount = Number(secNovelsCountRes.rows?.[0]?.count || 0);
    const secChaptersCount = Number(secChaptersCountRes.rows?.[0]?.count || 0);

    // If secondary DB is empty, automatically copy all novels & chapters from primary DB (if present)
    if (secNovelsCount === 0 || secChaptersCount === 0) {
      let primaryHasNovels = false;
      try {
        const pq = isPrimaryPg && primaryPool
          ? await primaryPool.query("SELECT COUNT(*)::int AS count FROM public.novels")
          : (pgliteClient ? await pgliteClient.query("SELECT COUNT(*)::int AS count FROM novels") : null);
        primaryHasNovels = Number(pq?.rows?.[0]?.count || 0) > 0;
      } catch (_) {}

      if (primaryHasNovels) {
        const result = await migrateNovelsAndChaptersFromPrimaryToSecondary({ removeFromPrimaryAfterVerify: false });
        console.log(
          `[DualDB] Auto-migrated novels & chapters from Primary DB -> Prisma DB: +${result.migratedNovels} novels, +${result.migratedChapters} chapters (total in Prisma DB: ${result.secondaryNovelsCount} novels, ${result.secondaryChaptersCount} chapters).`
        );
      }
    } else {
      console.log(`Secondary Novels DB ready (${secNovelsCount} novels, ${secChaptersCount} chapters).`);
    }
  } catch (err) {
    console.error("[DualDB] Error initializing secondary Novels PostgreSQL schema/migration:", err);
  }
}

export async function ensureDbReady() {
  const syncRoles = async (pgMode: boolean, pool: any, pgliteClient: any) => {
    try {
      const demoteOthersSql = "UPDATE users SET role = 'user' WHERE email NOT ILIKE '%ahmad.meshaal.2040%' AND email NOT ILIKE '%ahnad.meshaal.2040%';";
      const updateAdminSql = "UPDATE users SET role = 'admin' WHERE email ILIKE '%ahmad.meshaal.2040%' OR email ILIKE '%ahnad.meshaal.2040%';";
      if (pgMode && pool) {
        await pool.query(demoteOthersSql);
        await pool.query(updateAdminSql);
      } else if (pgliteClient) {
        await pgliteClient.exec(demoteOthersSql);
        await pgliteClient.exec(updateAdminSql);
      }
    } catch (_) {}
  };

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    configurePrimaryPoolFromEnv();
    configureNovelsPoolFromEnv();
    let isPg = usePg && !!pgPool;

    // Verify Primary PostgreSQL connection if configured (with Supabase :5432 -> :6543 pooler fallback)
    if (isPg && pgPool) {
      try {
        console.log("Testing Primary PostgreSQL connection...");
        await pgPool.query("SELECT 1");
        console.log("Primary PostgreSQL connection confirmed healthy.");
      } catch (connErr: any) {
        lastPrimaryError = connErr?.message || String(connErr);
        console.warn("Primary PostgreSQL connection failed (" + lastPrimaryError + ").");
        if (dbUrl.includes("pooler.supabase.com:5432")) {
          try {
            pgPool.end().catch(() => {});
            const txUrl = dbUrl.replace("pooler.supabase.com:5432", "pooler.supabase.com:6543");
            const txPool = createPgPool(txUrl, "Primary DB (Pooler 6543)");
            await txPool.query("SELECT 1");
            pgPool = txPool;
            activeDb = drizzlePg(pgPool, { schema });
            usePg = true;
            lastPrimaryError = null;
            console.log("Primary PostgreSQL recovered via Supabase pooler port 6543.");
          } catch (txErr: any) {
            lastPrimaryError = `${lastPrimaryError} | 6543: ${txErr?.message || txErr}`;
            try { pgPool?.end().catch(() => {}); } catch (_) {}
            pgPool = null;
            isPg = false;
            usePg = false;
            activeDb = initPGlite();
          }
        } else {
          console.warn("Gracefully shutting down dead PostgreSQL pool and switching to PGlite.");
          try {
            pgPool.end().catch(() => {});
          } catch (_) {}
          pgPool = null;
          isPg = false;
          usePg = false;
          activeDb = initPGlite();
        }
      }
    }

    // Check if primary DB already has users (primary DB owns users & app data; novels may live only in secondary DB)
    let primaryPopulated = false;
    try {
      const q = isPg && pgPool
        ? await pgPool.query("SELECT COUNT(*)::int as count FROM users")
        : (client ? await client.query("SELECT COUNT(*)::int as count FROM users") : null);
      if (q && q.rows && q.rows[0] && q.rows[0].count > 0) {
        console.log(`Primary database is already populated with ${q.rows[0].count} users. Skipping seed.`);
        primaryPopulated = true;
      }
    } catch (_) {
      // Table doesn't exist yet, proceed with DDL and seeding
    }

    if (!primaryPopulated) {
      const currentDir = typeof __dirname !== "undefined"
        ? __dirname
        : (import.meta.url ? path.dirname(fileURLToPath(import.meta.url)) : process.cwd());

      const getSqlFilePath = (filename: string) => {
        const candidates = [
          path.join(process.cwd(), filename),
          path.join(process.cwd(), "dist", filename),
          path.join(currentDir, filename),
          path.join(currentDir, "..", filename),
          path.join(currentDir, "..", "..", "..", "..", filename),
        ];
        for (const p of candidates) {
          if (p && fs.existsSync(p)) return p;
        }
        return null;
      };

      // 1. Create tables using DDL from roayti-FULL-DATABASE.sql
      const fullSqlPath = getSqlFilePath("roayti-FULL-DATABASE.sql");
      if (fullSqlPath) {
        console.log(`Creating primary database tables from ${fullSqlPath}...`);
        const fullSql = fs.readFileSync(fullSqlPath, "utf8");

        const cleanedSql = fullSql
          .split("\n")
          .filter(line => !line.trim().startsWith("\\"))
          .join("\n");

        if (isPg && pgPool) {
          try {
            await pgPool.query(cleanedSql);
            console.log("Primary PostgreSQL schema created successfully.");
          } catch (err) {
            console.error("Error running DDL on Primary PostgreSQL:", err);
          }
        } else if (client) {
          const createTableRegex = /CREATE TABLE public\.[^;]+;/gs;
          const createTables = cleanedSql.match(createTableRegex) || [];
          for (const ddl of createTables) {
            try {
              await client.exec(ddl);
            } catch (err) {
              console.error("Error creating table in PGlite:", err);
            }
          }
          console.log("PGlite schema created successfully.");
        }
      }

      // 2. Insert seed data from clean_inserts_perfect.sql (skip novels/chapters on primary if secondary DB handles them? No, insert first or route appropriately)
      const cleanSqlPath = getSqlFilePath("clean_inserts_perfect.sql");
      if (cleanSqlPath) {
        console.log(`Loading seed data from ${cleanSqlPath}...`);
        const cleanSql = fs.readFileSync(cleanSqlPath, "utf8");
        const statements = cleanSql.split("-- STATEMENT_END --");
        let successCount = 0;
        let errorCount = 0;

        for (let i = 0; i < statements.length; i++) {
          const stmt = statements[i].trim();
          if (!stmt) continue;

          const isNovelOrChapterInsert =
            stmt.startsWith("INSERT INTO public.novels") ||
            stmt.startsWith("INSERT INTO public.chapters");

          try {
            if (isNovelOrChapterInsert && useSeparateNovelsPg && novelsPgPool) {
              await novelsPgPool.query(NOVELS_ONLY_DDL);
              await novelsPgPool.query(stmt);
            } else if (isPg && pgPool) {
              await pgPool.query(stmt);
            } else if (client) {
              await client.exec(stmt);
            }
            successCount++;
          } catch (err) {
            errorCount++;
          }

          if (i % 20 === 0) {
            await new Promise((resolve) => setTimeout(resolve, 5));
          }
        }
        console.log(`Database populated successfully! Success: ${successCount}, Errors: ${errorCount}`);
      }
    }

    await syncRoles(isPg, pgPool, client);

    // Ensure view analytics table exists on Primary DB (for weekly/monthly/yearly Most Read rankings)
    const VIEWS_LOG_DDL = `
      CREATE TABLE IF NOT EXISTS public.novel_views_log (
        id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
        novel_id text NOT NULL,
        viewed_at timestamp without time zone DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_novel_views_log_period ON public.novel_views_log (viewed_at DESC, novel_id);
    `;
    try {
      if (isPg && pgPool) {
        await pgPool.query(VIEWS_LOG_DDL);
      } else if (client) {
        await client.exec(VIEWS_LOG_DDL);
      }
    } catch (_) {}

    await ensureSecondaryNovelsDbReady(isPg, pgPool, client);
  })();

  return initPromise;
}

ensureDbReady().catch(console.error);

export * from "./schema";
