"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc5) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc5 = __getOwnPropDesc(from, key)) || desc5.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// lib/lib/db/src/schema/index.ts
var schema_exports = {};
__export(schema_exports, {
  chaptersTable: () => chaptersTable,
  charactersTable: () => charactersTable,
  commentsTable: () => commentsTable,
  followsTable: () => followsTable,
  insertChapterSchema: () => insertChapterSchema,
  insertCharacterSchema: () => insertCharacterSchema,
  insertCommentSchema: () => insertCommentSchema,
  insertFollowSchema: () => insertFollowSchema,
  insertLibrarySchema: () => insertLibrarySchema,
  insertNovelSchema: () => insertNovelSchema,
  insertUserSchema: () => insertUserSchema,
  libraryTable: () => libraryTable,
  likesTable: () => likesTable,
  notificationsTable: () => notificationsTable,
  novelsTable: () => novelsTable,
  readingProgressTable: () => readingProgressTable,
  usersTable: () => usersTable,
  worldNotesTable: () => worldNotesTable
});
var import_pg_core, import_drizzle_zod, usersTable, novelsTable, chaptersTable, charactersTable, worldNotesTable, followsTable, libraryTable, readingProgressTable, commentsTable, likesTable, notificationsTable, insertUserSchema, insertNovelSchema, insertChapterSchema, insertCharacterSchema, insertFollowSchema, insertLibrarySchema, insertCommentSchema;
var init_schema = __esm({
  "lib/lib/db/src/schema/index.ts"() {
    import_pg_core = require("drizzle-orm/pg-core");
    import_drizzle_zod = require("drizzle-zod");
    usersTable = (0, import_pg_core.pgTable)("users", {
      uid: (0, import_pg_core.text)("uid").primaryKey(),
      displayName: (0, import_pg_core.text)("display_name").notNull().default("\u0643\u0627\u062A\u0628 \u0645\u062C\u0647\u0648\u0644"),
      username: (0, import_pg_core.text)("username").unique(),
      email: (0, import_pg_core.text)("email").notNull().default(""),
      photoURL: (0, import_pg_core.text)("photo_url").default(""),
      bannerURL: (0, import_pg_core.text)("banner_url").default(""),
      bio: (0, import_pg_core.text)("bio").default(""),
      role: (0, import_pg_core.text)("role").default("user"),
      fontFamily: (0, import_pg_core.text)("font_family").default(""),
      teraboxLink: (0, import_pg_core.text)("terabox_link").default(""),
      showCloudAssetsPublicly: (0, import_pg_core.boolean)("show_cloud_assets_publicly").default(false),
      onboardingCompleted: (0, import_pg_core.boolean)("onboarding_completed").default(false),
      links: (0, import_pg_core.jsonb)("links").default("[]"),
      manualBadge: (0, import_pg_core.text)("manual_badge"),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
      updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
    });
    novelsTable = (0, import_pg_core.pgTable)("novels", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      authorUid: (0, import_pg_core.text)("author_uid").notNull(),
      authorName: (0, import_pg_core.text)("author_name").default(""),
      authorPhoto: (0, import_pg_core.text)("author_photo").default(""),
      title: (0, import_pg_core.text)("title").notNull(),
      genre: (0, import_pg_core.text)("genre").default("drama"),
      summary: (0, import_pg_core.text)("summary").default(""),
      coverImage: (0, import_pg_core.text)("cover_image").default(""),
      status: (0, import_pg_core.text)("status").default("draft"),
      likesCount: (0, import_pg_core.integer)("likes_count").default(0),
      viewsCount: (0, import_pg_core.integer)("views_count").default(0),
      sharesCount: (0, import_pg_core.integer)("shares_count").default(0),
      language: (0, import_pg_core.text)("language").default("ar"),
      violenceLevel: (0, import_pg_core.text)("violence_level").default("none"),
      moralTone: (0, import_pg_core.text)("moral_tone").default("neutral"),
      fontFamily: (0, import_pg_core.text)("font_family").default("var(--font-serif)"),
      fontSize: (0, import_pg_core.text)("font_size").default("1.125rem"),
      textAlign: (0, import_pg_core.text)("text_align").default("right"),
      lineHeight: (0, import_pg_core.text)("line_height").default("1.75"),
      previousPartId: (0, import_pg_core.text)("previous_part_id"),
      teraboxLink: (0, import_pg_core.text)("terabox_link").default(""),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
      updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
    });
    chaptersTable = (0, import_pg_core.pgTable)("chapters", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      title: (0, import_pg_core.text)("title").notNull(),
      content: (0, import_pg_core.text)("content").default(""),
      description: (0, import_pg_core.text)("description").default(""),
      order: (0, import_pg_core.integer)("order").default(0),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
      updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
    });
    charactersTable = (0, import_pg_core.pgTable)("characters", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      name: (0, import_pg_core.text)("name").notNull(),
      role: (0, import_pg_core.text)("role").default("supporting"),
      traits: (0, import_pg_core.text)("traits").default(""),
      description: (0, import_pg_core.text)("description").default(""),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    });
    worldNotesTable = (0, import_pg_core.pgTable)("world_notes", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      title: (0, import_pg_core.text)("title").notNull(),
      category: (0, import_pg_core.text)("category").default("other"),
      content: (0, import_pg_core.text)("content").default(""),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    });
    followsTable = (0, import_pg_core.pgTable)("follows", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      followerUid: (0, import_pg_core.text)("follower_uid").notNull(),
      followedUid: (0, import_pg_core.text)("followed_uid").notNull(),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    }, (t) => [(0, import_pg_core.unique)().on(t.followerUid, t.followedUid)]);
    libraryTable = (0, import_pg_core.pgTable)("library", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      uid: (0, import_pg_core.text)("uid").notNull(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      addedAt: (0, import_pg_core.timestamp)("added_at").defaultNow()
    }, (t) => [(0, import_pg_core.unique)().on(t.uid, t.novelId)]);
    readingProgressTable = (0, import_pg_core.pgTable)("reading_progress", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      uid: (0, import_pg_core.text)("uid").notNull(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      lastChapterId: (0, import_pg_core.text)("last_chapter_id").notNull(),
      lastChapterOrder: (0, import_pg_core.integer)("last_chapter_order").default(0),
      updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
    }, (t) => [(0, import_pg_core.unique)().on(t.uid, t.novelId)]);
    commentsTable = (0, import_pg_core.pgTable)("comments", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      chapterId: (0, import_pg_core.text)("chapter_id").notNull(),
      authorUid: (0, import_pg_core.text)("author_uid").notNull(),
      authorName: (0, import_pg_core.text)("author_name").notNull().default(""),
      authorPhoto: (0, import_pg_core.text)("author_photo").default(""),
      text: (0, import_pg_core.text)("text").notNull(),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    });
    likesTable = (0, import_pg_core.pgTable)("likes", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      novelId: (0, import_pg_core.text)("novel_id").notNull(),
      uid: (0, import_pg_core.text)("uid").notNull(),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    }, (t) => [(0, import_pg_core.unique)().on(t.novelId, t.uid)]);
    notificationsTable = (0, import_pg_core.pgTable)("notifications", {
      id: (0, import_pg_core.uuid)("id").primaryKey().defaultRandom(),
      uid: (0, import_pg_core.text)("uid").notNull(),
      type: (0, import_pg_core.text)("type").default("general"),
      title: (0, import_pg_core.text)("title").notNull(),
      body: (0, import_pg_core.text)("body").notNull(),
      read: (0, import_pg_core.boolean)("read").default(false),
      actorUid: (0, import_pg_core.text)("actor_uid"),
      actorName: (0, import_pg_core.text)("actor_name"),
      actorPhoto: (0, import_pg_core.text)("actor_photo"),
      novelId: (0, import_pg_core.text)("novel_id"),
      novelTitle: (0, import_pg_core.text)("novel_title"),
      createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
    });
    insertUserSchema = (0, import_drizzle_zod.createInsertSchema)(usersTable);
    insertNovelSchema = (0, import_drizzle_zod.createInsertSchema)(novelsTable).omit({ id: true });
    insertChapterSchema = (0, import_drizzle_zod.createInsertSchema)(chaptersTable).omit({ id: true });
    insertCharacterSchema = (0, import_drizzle_zod.createInsertSchema)(charactersTable).omit({ id: true });
    insertFollowSchema = (0, import_drizzle_zod.createInsertSchema)(followsTable).omit({ id: true });
    insertLibrarySchema = (0, import_drizzle_zod.createInsertSchema)(libraryTable).omit({ id: true });
    insertCommentSchema = (0, import_drizzle_zod.createInsertSchema)(commentsTable).omit({ id: true });
  }
});

// server.ts
var import_express20 = __toESM(require("express"), 1);
var import_path3 = __toESM(require("path"), 1);
var import_fs3 = __toESM(require("fs"), 1);
var import_vite = require("vite");

// api-server/src/app.ts
var import_express19 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_pino_http = __toESM(require("pino-http"), 1);

// api-server/src/routes/index.ts
var import_express18 = require("express");

// api-server/src/routes/health.ts
var import_express = require("express");

// lib/lib/db/src/index.ts
var import_pglite = require("@electric-sql/pglite");
var import_pglite2 = require("drizzle-orm/pglite");
var import_node_postgres = require("drizzle-orm/node-postgres");
var import_pg = __toESM(require("pg"), 1);
init_schema();
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_url = require("url");
init_schema();
var import_meta = {};
process.on("unhandledRejection", (reason) => {
  console.warn("Unhandled rejection absorbed:", reason);
});
process.on("uncaughtException", (err) => {
  console.warn("Uncaught exception absorbed:", err);
});
var client = null;
var pgPool = null;
var activeDb = null;
var usePg = false;
var novelsPgPool = null;
var activeNovelsDb = null;
var useSeparateNovelsPg = false;
var dbUrl = (process.env.DATABASE_URL || "").trim();
var rawNovelsDbUrl = (process.env.NOVELS_DATABASE_URL || process.env.PRISMA_DATABASE_URL || process.env.NOVELS_PRISMA_DATABASE_URL || "").trim();
var NOVELS_ONLY_DDL = `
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
    const candidateDirs = process.env.VERCEL ? ["/tmp/database.pglite"] : [import_path.default.join(process.cwd(), "database.pglite"), "/tmp/database.pglite"];
    for (const dbPath of candidateDirs) {
      try {
        import_fs.default.mkdirSync(dbPath, { recursive: true });
        import_fs.default.accessSync(dbPath, import_fs.default.constants.W_OK);
        client = new import_pglite.PGlite(dbPath);
        console.log(`PGlite initialized successfully on-disk at ${dbPath}.`);
        break;
      } catch (err) {
        console.warn(`Cannot use PGlite disk path ${dbPath}, trying next fallback:`, err);
      }
    }
    if (!client) {
      console.warn("Falling back to in-memory PGlite.");
      client = new import_pglite.PGlite();
    }
  }
  return (0, import_pglite2.drizzle)(client, { schema: schema_exports });
}
function createPgPool(connectionString, label) {
  const pool = new import_pg.default.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 25e3,
    idleTimeoutMillis: 1e4,
    max: process.env.VERCEL ? 3 : 10
  });
  pool.on("error", (err) => {
    console.warn(`${label} pool background error handled:`, err?.message || err);
  });
  return pool;
}
function configurePrimaryPoolFromEnv() {
  dbUrl = (process.env.DATABASE_URL || "").trim();
  if (dbUrl && !pgPool) {
    try {
      pgPool = createPgPool(dbUrl, "Primary DB");
      activeDb = (0, import_node_postgres.drizzle)(pgPool, { schema: schema_exports });
      usePg = true;
      console.log("Configured Primary PostgreSQL connection pool (users/social/app data).");
    } catch (err) {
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
  rawNovelsDbUrl = (process.env.NOVELS_DATABASE_URL || process.env.PRISMA_DATABASE_URL || process.env.NOVELS_PRISMA_DATABASE_URL || "").trim();
  if (rawNovelsDbUrl && !novelsPgPool) {
    if (rawNovelsDbUrl.startsWith("prisma+postgres://")) {
      console.warn(
        "[DualDB] NOVELS_DATABASE_URL uses prisma+postgres:// Accelerate URL. Please provide the Direct TCP postgres:// connection string from Prisma Console so pg/Drizzle can connect directly."
      );
    } else {
      try {
        novelsPgPool = createPgPool(rawNovelsDbUrl, "Novels Prisma DB");
        activeNovelsDb = (0, import_node_postgres.drizzle)(novelsPgPool, {
          schema: {
            novelsTable,
            chaptersTable
          }
        });
        useSeparateNovelsPg = true;
        console.log("Configured Secondary Novels/Chapters PostgreSQL pool (Prisma Postgres).");
      } catch (err) {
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
var db = new Proxy({}, {
  get(_target, prop) {
    const current = activeDb || initPGlite();
    const val = current[prop];
    return typeof val === "function" ? val.bind(current) : val;
  }
});
var novelsDb = new Proxy({}, {
  get(_target, prop) {
    const current = useSeparateNovelsPg && activeNovelsDb ? activeNovelsDb : activeDb || initPGlite();
    const val = current[prop];
    return typeof val === "function" ? val.bind(current) : val;
  }
});
var lastPrimaryError = null;
var lastNovelsError = null;
function getDbDiagnostics() {
  return {
    hasDbUrl: Boolean(dbUrl),
    hasNovelsDbUrl: Boolean(rawNovelsDbUrl),
    novelsUrlScheme: rawNovelsDbUrl ? rawNovelsDbUrl.split("://")[0] : null,
    usePg,
    useSeparateNovelsPg,
    lastPrimaryError,
    lastNovelsError
  };
}
async function migrateNovelsAndChaptersFromPrimaryToSecondary(opts) {
  if (!useSeparateNovelsPg || !activeNovelsDb || !novelsPgPool) {
    throw new Error("Secondary Novels database (NOVELS_DATABASE_URL) is not connected.");
  }
  await novelsPgPool.query(NOVELS_ONLY_DDL);
  const primary = activeDb || initPGlite();
  const sourceNovels = await primary.select().from(novelsTable).catch(() => []);
  const sourceChapters = await primary.select().from(chaptersTable).catch(() => []);
  let migratedNovels = 0;
  for (const novel of sourceNovels) {
    const res = await activeNovelsDb.insert(novelsTable).values(novel).onConflictDoNothing({ target: novelsTable.id }).returning({ id: novelsTable.id });
    if (res.length > 0) migratedNovels++;
  }
  let migratedChapters = 0;
  const CHUNK_SIZE = 50;
  for (let i = 0; i < sourceChapters.length; i += CHUNK_SIZE) {
    const chunk = sourceChapters.slice(i, i + CHUNK_SIZE);
    const res = await activeNovelsDb.insert(chaptersTable).values(chunk).onConflictDoNothing({ target: chaptersTable.id }).returning({ id: chaptersTable.id });
    migratedChapters += res.length;
  }
  const secNovelsRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.novels");
  const secChaptersRes = await novelsPgPool.query("SELECT COUNT(*)::int AS count FROM public.chapters");
  const secondaryNovelsCount = Number(secNovelsRes.rows?.[0]?.count || 0);
  const secondaryChaptersCount = Number(secChaptersRes.rows?.[0]?.count || 0);
  let removedFromPrimary = false;
  if (opts?.removeFromPrimaryAfterVerify && secondaryNovelsCount >= sourceNovels.length && secondaryChaptersCount >= sourceChapters.length) {
    await primary.delete(chaptersTable);
    await primary.delete(novelsTable);
    removedFromPrimary = true;
  }
  return {
    migratedNovels,
    migratedChapters,
    primaryNovelsCount: sourceNovels.length,
    primaryChaptersCount: sourceChapters.length,
    secondaryNovelsCount,
    secondaryChaptersCount,
    removedFromPrimary
  };
}
var initPromise = null;
async function ensureSecondaryNovelsDbReady(isPrimaryPg, primaryPool, pgliteClient) {
  if (!useSeparateNovelsPg || !novelsPgPool || !activeNovelsDb) return;
  try {
    console.log("Testing Secondary Novels PostgreSQL connection (Prisma Postgres)...");
    await novelsPgPool.query("SELECT 1");
    console.log("Secondary Novels PostgreSQL connection confirmed healthy.");
  } catch (err) {
    lastNovelsError = err?.message || String(err);
    console.warn("Secondary Novels PostgreSQL connection failed (" + lastNovelsError + "). Falling back to primary DB.");
    try {
      novelsPgPool.end().catch(() => {
      });
    } catch (_) {
    }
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
    if (secNovelsCount === 0 || secChaptersCount === 0) {
      let primaryHasNovels = false;
      try {
        const pq = isPrimaryPg && primaryPool ? await primaryPool.query("SELECT COUNT(*)::int AS count FROM public.novels") : pgliteClient ? await pgliteClient.query("SELECT COUNT(*)::int AS count FROM novels") : null;
        primaryHasNovels = Number(pq?.rows?.[0]?.count || 0) > 0;
      } catch (_) {
      }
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
async function ensureDbReady() {
  const syncRoles = async (pgMode, pool, pgliteClient) => {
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
    } catch (_) {
    }
  };
  if (initPromise) {
    return initPromise;
  }
  initPromise = (async () => {
    configurePrimaryPoolFromEnv();
    configureNovelsPoolFromEnv();
    let isPg = usePg && !!pgPool;
    if (isPg && pgPool) {
      try {
        console.log("Testing Primary PostgreSQL connection...");
        await pgPool.query("SELECT 1");
        console.log("Primary PostgreSQL connection confirmed healthy.");
      } catch (connErr) {
        lastPrimaryError = connErr?.message || String(connErr);
        console.warn("Primary PostgreSQL connection failed (" + lastPrimaryError + ").");
        if (dbUrl.includes("pooler.supabase.com:5432")) {
          try {
            pgPool.end().catch(() => {
            });
            const txUrl = dbUrl.replace("pooler.supabase.com:5432", "pooler.supabase.com:6543");
            const txPool = createPgPool(txUrl, "Primary DB (Pooler 6543)");
            await txPool.query("SELECT 1");
            pgPool = txPool;
            activeDb = (0, import_node_postgres.drizzle)(pgPool, { schema: schema_exports });
            usePg = true;
            lastPrimaryError = null;
            console.log("Primary PostgreSQL recovered via Supabase pooler port 6543.");
          } catch (txErr) {
            lastPrimaryError = `${lastPrimaryError} | 6543: ${txErr?.message || txErr}`;
            try {
              pgPool?.end().catch(() => {
              });
            } catch (_) {
            }
            pgPool = null;
            isPg = false;
            usePg = false;
            activeDb = initPGlite();
          }
        } else {
          console.warn("Gracefully shutting down dead PostgreSQL pool and switching to PGlite.");
          try {
            pgPool.end().catch(() => {
            });
          } catch (_) {
          }
          pgPool = null;
          isPg = false;
          usePg = false;
          activeDb = initPGlite();
        }
      }
    }
    let primaryPopulated = false;
    try {
      const q = isPg && pgPool ? await pgPool.query("SELECT COUNT(*)::int as count FROM users") : client ? await client.query("SELECT COUNT(*)::int as count FROM users") : null;
      if (q && q.rows && q.rows[0] && q.rows[0].count > 0) {
        console.log(`Primary database is already populated with ${q.rows[0].count} users. Skipping seed.`);
        primaryPopulated = true;
      }
    } catch (_) {
    }
    if (!primaryPopulated) {
      const currentDir = typeof __dirname !== "undefined" ? __dirname : import_meta.url ? import_path.default.dirname((0, import_url.fileURLToPath)(import_meta.url)) : process.cwd();
      const getSqlFilePath = (filename) => {
        const candidates = [
          import_path.default.join(process.cwd(), filename),
          import_path.default.join(process.cwd(), "dist", filename),
          import_path.default.join(currentDir, filename),
          import_path.default.join(currentDir, "..", filename),
          import_path.default.join(currentDir, "..", "..", "..", "..", filename)
        ];
        for (const p of candidates) {
          if (p && import_fs.default.existsSync(p)) return p;
        }
        return null;
      };
      const fullSqlPath = getSqlFilePath("roayti-FULL-DATABASE.sql");
      if (fullSqlPath) {
        console.log(`Creating primary database tables from ${fullSqlPath}...`);
        const fullSql = import_fs.default.readFileSync(fullSqlPath, "utf8");
        const cleanedSql = fullSql.split("\n").filter((line) => !line.trim().startsWith("\\")).join("\n");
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
      const cleanSqlPath = getSqlFilePath("clean_inserts_perfect.sql");
      if (cleanSqlPath) {
        console.log(`Loading seed data from ${cleanSqlPath}...`);
        const cleanSql = import_fs.default.readFileSync(cleanSqlPath, "utf8");
        const statements = cleanSql.split("-- STATEMENT_END --");
        let successCount = 0;
        let errorCount = 0;
        for (let i = 0; i < statements.length; i++) {
          const stmt = statements[i].trim();
          if (!stmt) continue;
          const isNovelOrChapterInsert = stmt.startsWith("INSERT INTO public.novels") || stmt.startsWith("INSERT INTO public.chapters");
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
    } catch (_) {
    }
    await ensureSecondaryNovelsDbReady(isPg, pgPool, client);
  })();
  return initPromise;
}
ensureDbReady().catch(console.error);

// api-server/src/routes/health.ts
var router = (0, import_express.Router)();
router.get("/healthz", async (_req, res) => {
  await ensureDbReady().catch(() => {
  });
  const envKeys = Object.keys(process.env).filter(
    (k) => /DB|DATABASE|NOVEL|PRISMA|GEMINI|VERCEL_ENV/i.test(k)
  );
  const envInfo = {
    dbLen: (process.env.DATABASE_URL || "").trim().length,
    novelsLen: (process.env.NOVELS_DATABASE_URL || "").trim().length,
    geminiLen: (process.env.GEMINI_API_KEY || "").trim().length
  };
  res.json({
    status: "ok",
    vercelEnv: process.env.VERCEL_ENV || null,
    envKeys,
    envInfo,
    ...getDbDiagnostics()
  });
});
var health_default = router;

// api-server/src/routes/gemini.ts
var import_express2 = require("express");

// api-server/src/lib/sanitizer.ts
function containsShirkOrProhibited(text2) {
  if (!text2 || typeof text2 !== "string") return false;
  const shirkPatterns = [
    /(?:^|[\s([«،؛:.\-'"“‘])(?:إله|اله|إلهة|الهة)\s+(ال[^\s.,!؟،؛)]+)/u,
    /(?:^|[\s([«،؛:.\-'"“‘])(?:ال)?(?:آلهة|الهة|ألهة)/u,
    /نصف\s+(?:إله|اله)/u,
    /أنصاف\s+(?:ال)?(?:آلهة|الهة|ألهة)/u,
    /شبه\s+(?:إله|اله)/u,
    /(?:تأليه|التأليه|ألوهية|الألوهية)/u,
    /أصبح\s+(?:إلهاً|الهاً|إله|اله)/u,
    /(?:أنا|أنه|هو)\s+(?:إلهكم|الهكم|إله|اله|الإله|الاله)/u,
    /بحق\s+(?:ال)?(?:آلهة|الهة|ألهة)/u,
    /أقسم\s+ب(?:ال)?(?:آلهة|الهة|ألهة)/u,
    /(?:سجد|يسجد|خر|سجود)\s+.*?(?:كإله|كالآلهة)/u,
    /\bgod of\b/i,
    /\bgoddess of\b/i,
    /\bthe gods\b/i,
    /\bdemigods?\b/i
  ];
  return shirkPatterns.some((pattern) => pattern.test(text2));
}
function sanitizeIslamicContent(text2) {
  if (!text2 || typeof text2 !== "string") return text2;
  let res = text2;
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))بحق\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0628\u062D\u0642 \u0627\u0644\u0633\u0645\u0627\u0621");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))أقسم\s+ب(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0623\u0642\u0633\u0645 \u0628\u0634\u0631\u0641\u064A");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:أيتها|ايتها)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u064A\u0627 \u0644\u0644\u0647\u0648\u0644");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))يا\s+ل(?:لآلهة|لالهة)/gu, "\u064A\u0627 \u0644\u0644\u0639\u062C\u0628");
  res = res.replace(/(?:فلتباركك|لتباركك|باركتك)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u062D\u0641\u0638\u062A\u0643 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0648\u062D\u0627\u0644\u0641\u0643 \u0627\u0644\u062A\u0648\u0641\u064A\u0642");
  res = res.replace(/لعنتك\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u062D\u0644\u062A \u0639\u0644\u064A\u0643 \u0627\u0644\u0644\u0639\u0646\u0629");
  res = res.replace(/استغفر\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u062D\u0645\u0627\u0642\u062A\u0643");
  res = res.replace(/(?:صلوات|ابتهالات)\s+ل(?:لآلهة|لالهة)/gu, "\u0627\u0628\u062A\u0647\u0627\u0644\u0627\u062A \u0644\u0644\u0633\u0645\u0627\u0621");
  res = res.replace(/(?:قربان|قرابين)\s+ل(?:لآلهة|لالهة)/gu, "\u0642\u0631\u0627\u0628\u064A\u0646 \u0644\u0635\u0631\u062D \u0627\u0644\u0623\u0633\u0644\u0627\u0641");
  const contextualTitles = [
    // الرعد والبرق
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الرعد|الصواعق|البرق)/gu, replace: "$1\u0633\u064A\u062F $2" },
    // الحرب والقتال والمعارك
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الحرب)/gu, replace: "$1\u0623\u0645\u064A\u0631 \u0627\u0644\u062D\u0631\u0628" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(المعركة|القتال|النزال)/gu, replace: "$1\u0633\u064A\u062F $2" },
    // الموت والفناء
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الموت)/gu, replace: "$1\u062D\u0627\u0635\u062F \u0627\u0644\u0623\u0631\u0648\u0627\u062D" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الفناء|الهلاك)/gu, replace: "$1\u0633\u064A\u062F $2" },
    // النار والحرارة
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(النار|اللهب|الجحيم|النيران)/gu, replace: "$1\u0633\u064A\u062F $2" },
    // الرياح والعواصف
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الرياح)/gu, replace: "$1\u0633\u0644\u0637\u0627\u0646 \u0627\u0644\u0631\u064A\u0627\u062D" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(العواصف)/gu, replace: "$1\u0639\u0627\u0647\u0644 \u0627\u0644\u0639\u0648\u0627\u0635\u0641" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الأعاصير)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0623\u0639\u0627\u0635\u064A\u0631" },
    // البحر والماء
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(البحر|المحيط|الأعماق|المياه|البحار)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0623\u0639\u0645\u0627\u0642" },
    // الشمس والنور
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الشمس|النهار|الضياء)/gu, replace: "$1\u0639\u0627\u0647\u0644 \u0627\u0644\u0636\u064A\u0627\u0621" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(النور|الضوء)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0646\u0648\u0631" },
    // القمر والظلام
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(القمر)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0646\u0648\u0631 \u0627\u0644\u0641\u0636\u064A" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الليل|الظلام|العتمة|الظلمات)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0638\u0644\u0645\u0627\u062A" },
    // الدمار والشر والفوضى
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الدمار|الفوضى|الخراب|الشر|الخبث)/gu, replace: "$1\u0637\u0627\u063A\u064A\u0629 $2" },
    // السيوف والنصال
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(السيف|النصل|السيوف|النصال)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0646\u0635\u0627\u0644" },
    // الحكمة والصيد والطباعة
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الحكمة|المعرفة)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u062D\u0643\u0645\u0629" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(الصيد|القنص)/gu, replace: "$1\u0633\u064A\u062F \u0627\u0644\u0642\u0646\u0635" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(القدر|المصير|الزمان)/gu, replace: "$1\u0645\u062A\u062D\u0643\u0645 $2" },
    // المؤنث (إلهة)
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(القمر)/gu, replace: "$1\u0633\u064A\u062F\u0629 \u0627\u0644\u0642\u0645\u0631" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(الجمال|الحسن)/gu, replace: "$1\u0623\u0645\u064A\u0631\u0629 \u0627\u0644\u062D\u0633\u0646" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(الحرب)/gu, replace: "$1\u0633\u064A\u062F\u0629 \u0627\u0644\u0645\u0639\u0627\u0631\u0643" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(الحكمة)/gu, replace: "$1\u0633\u064A\u062F\u0629 \u0627\u0644\u062D\u0643\u0645\u0629" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(الصيد)/gu, replace: "$1\u0623\u0645\u064A\u0631\u0629 \u0627\u0644\u0642\u0646\u0635" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(الموت|الفناء)/gu, replace: "$1\u0633\u064A\u062F\u0629 \u0627\u0644\u0641\u0646\u0627\u0621" },
    { pattern: /(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(النور|الضياء)/gu, replace: "$1\u0633\u064A\u062F\u0629 \u0627\u0644\u0646\u0648\u0631" }
  ];
  for (const { pattern, replace } of contextualTitles) {
    res = res.replace(pattern, (match, prefix, noun) => (prefix || "") + replace.replace("$1", "").replace("$2", noun));
  }
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إله|اله)\s+(ال[^\s.,!؟،؛)]+)/gu, (match, prefix, noun) => {
    return (prefix || "") + "\u0633\u064A\u062F " + noun;
  });
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)?(?:إلهة|الهة)\s+(ال[^\s.,!؟،؛)]+)/gu, (match, prefix, noun) => {
    return (prefix || "") + "\u0633\u064A\u062F\u0629 " + noun;
  });
  res = res.replace(/نصف\s+(?:إله|اله)/gu, "\u0646\u0635\u0641 \u062C\u0628\u0627\u0631");
  res = res.replace(/أنصاف\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0623\u0646\u0635\u0627\u0641 \u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/شبه\s+(?:إله|اله)/gu, "\u0634\u0628\u0647 \u062C\u0628\u0627\u0631");
  res = res.replace(/(?:ابن|أبناء|نسل|سلالة|دم)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, (m) => {
    if (m.startsWith("\u0627\u0628\u0646")) return "\u0627\u0628\u0646 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629";
    if (m.startsWith("\u0623\u0628\u0646\u0627\u0621")) return "\u0623\u0628\u0646\u0627\u0621 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629";
    if (m.startsWith("\u0646\u0633\u0644")) return "\u0646\u0633\u0644 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631";
    if (m.startsWith("\u0633\u0644\u0627\u0644\u0629")) return "\u0633\u0644\u0627\u0644\u0629 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631 \u0627\u0644\u0639\u0638\u0645\u0649";
    return "\u062C\u0648\u0647\u0631 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631 \u0627\u0644\u0639\u0638\u064A\u0645";
  });
  res = res.replace(/(?:ال)?(?:آلهة|الهة|ألهة)\s+القديمة/gu, "\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0642\u062F\u0627\u0645\u0649");
  res = res.replace(/(?:ال)?(?:آلهة|الهة|ألهة)\s+العليا/gu, "\u0627\u0644\u0643\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0639\u0644\u064A\u0627");
  res = res.replace(/(?:ال)?(?:آلهة|الهة|ألهة)\s+السبعة/gu, "\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0633\u0628\u0639\u0629");
  res = res.replace(/(?:ال)?(?:آلهة|الهة|ألهة)\s+(?:الإثني|الاثني|الاثنا|الإثنا)\s+عشر/gu, "\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0627\u062B\u0646\u0627 \u0639\u0634\u0631");
  res = res.replace(/مجلس\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0645\u062C\u0644\u0633 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0623\u0643\u0628\u0631");
  res = res.replace(/(?:عصر|زمن|عهد)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0639\u0635\u0631 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631");
  res = res.replace(/(?:معبد|صرح|محراب)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0635\u0631\u062D \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631");
  res = res.replace(/(?:عالم|أرض|مملكة|مدينة|حاضرة)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0639\u0627\u0644\u0645 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631");
  res = res.replace(/عرش\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0639\u0631\u0634 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/(?:مقبرة|قبر)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0645\u0642\u0628\u0631\u0629 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/(?:غضب|لعنة)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u063A\u0636\u0628 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/(?:حرب|معركة)\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u062D\u0631\u0628 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0639\u0638\u0645\u0649");
  res = res.replace(/سلاح\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0633\u0644\u0627\u062D \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631 \u0627\u0644\u062E\u0627\u0631\u0642");
  res = res.replace(/قوة\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0642\u0648\u0629 \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u062E\u0627\u0631\u0642\u0629");
  res = res.replace(/بركة\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u0628\u0631\u0643\u0629 \u0627\u0644\u0623\u0633\u0644\u0627\u0641 \u0648\u062A\u0648\u0641\u064A\u0642 \u0627\u0644\u0645\u0633\u0639\u0649");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:أنا|أنه|هو)\s+(?:إلهكم|الهكم)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0623\u0646\u0627 \u0633\u064A\u062F\u0643\u0645 \u0627\u0644\u0645\u0637\u0644\u0642");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:أنا|أنه|هو)\s+(?:إله|اله|الإله|الاله)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0623\u0646\u0627 \u0627\u0644\u0633\u064A\u062F \u0627\u0644\u0623\u0642\u0648\u0649 \u0648\u0627\u0644\u0623\u0639\u0638\u0645");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:إلههم|الههم|آلهتهم|الهتهم)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0623\u0633\u064A\u0627\u062F\u0647\u0645 \u0627\u0644\u0642\u062F\u0627\u0645\u0649");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:إلهنا|الهنا|آلهتنا|الهتنا)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0642\u0627\u062F\u062A\u0646\u0627 \u0627\u0644\u0639\u0638\u0645\u0627\u0621");
  res = res.replace(/(?:سجدوا|يسجدون|خروا|انحنوا)\s+(?:له\s+)?ك(?:إله|اله|الآلهة)/gu, "\u0627\u0646\u062D\u0646\u0648\u0627 \u0644\u0647 \u0625\u062C\u0644\u0627\u0644\u0627\u064B \u0643\u0642\u0627\u0626\u062F \u0645\u0637\u0644\u0642");
  res = res.replace(/(?:عبدوه|يعبدونه|قدسوه)\s+(?:كإله|كالآلهة)/gu, "\u0628\u062C\u0644\u0648\u0647 \u0648\u0627\u0646\u0642\u0627\u062F\u0648\u0627 \u0644\u0633\u0637\u0648\u062A\u0647 \u0643\u0623\u0639\u0638\u0645 \u0642\u0627\u0626\u062F");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)ال(?:آلهة|الهة|ألهة)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, (m, p) => (p || "") + "\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))([وفلكب]?)(?:آلهة|الهة|ألهة)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, (m, p) => (p || "") + "\u062C\u0628\u0627\u0628\u0631\u0629");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))ك(?:إله|اله)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0643\u0633\u064A\u062F \u0639\u0638\u064A\u0645 \u0648\u062C\u0628\u0627\u0631 \u0623\u0633\u0637\u0648\u0631\u064A");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))ك(?:إلهة|الهة)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0643\u0633\u064A\u062F\u0629 \u0639\u0638\u064A\u0645\u0629");
  res = res.replace(/أصبح\s+(?:إلهاً|الهاً|إله|اله)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0623\u0635\u0628\u062D \u062C\u0628\u0627\u0631\u0627\u064B \u0623\u0633\u0637\u0648\u0631\u064A\u0627\u064B \u0644\u0627 \u064A\u064F\u0642\u0647\u0631");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:تأليه|التأليه)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0627\u0644\u0627\u0631\u062A\u0642\u0627\u0621 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A");
  res = res.replace(/(?:^|(?<=[\s([«،؛:.\-'"“‘]))(?:ألوهية|الألوهية)(?=$|[\s)».,!؟،؛:\-'"”’])/gu, "\u0627\u0644\u062C\u0628\u0631\u0648\u062A \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A");
  res = res.replace(/تضاهي\s+(?:ال)?(?:آلهة|الهة|ألهة)/gu, "\u062A\u0636\u0627\u0647\u064A \u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0623\u0648\u0627\u0626\u0644");
  res = res.replace(/\bgod of thunder\b/gi, "Lord of Thunder");
  res = res.replace(/\bgod of war\b/gi, "Warlord Supreme");
  res = res.replace(/\bgod of death\b/gi, "Reaper of Souls");
  res = res.replace(/\bgod of fire\b/gi, "Lord of Fire");
  res = res.replace(/\bgod of (the )?([a-z]+)\b/gi, (m, the, noun) => `Lord of ${the || ""}${noun}`);
  res = res.replace(/\bgoddess of (the )?([a-z]+)\b/gi, (m, the, noun) => `Lady of ${the || ""}${noun}`);
  res = res.replace(/\bthe gods\b/gi, "the ancient titans");
  res = res.replace(/\bdemigods?\b/gi, (m) => m.toLowerCase().endsWith("s") ? "legendary champions" : "legendary champion");
  return res;
}

// api-server/src/lib/geminiCore.ts
var import_crypto = __toESM(require("crypto"), 1);
var GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
var modelDiscoveryCache = /* @__PURE__ */ new Map();
var DISCOVERY_TTL_MS = 10 * 60 * 1e3;
function cleanKey(k) {
  return (k || "").trim().replace(/^["']|["']$/g, "").replace(/[\r\n\t]/g, "");
}
function keyCacheId(apiKey) {
  return import_crypto.default.createHash("sha256").update(apiKey).digest("hex").slice(0, 16);
}
function clearModelCacheForKey(apiKey) {
  modelDiscoveryCache.delete(keyCacheId(apiKey));
}
function resolveApiKeys(req, bodyUserKey, configUserKey, channel = "any") {
  const channelHeader = channel === "image" ? cleanKey(req.headers?.["x-gemini-image-key"]) : channel === "text" ? cleanKey(req.headers?.["x-gemini-text-key"]) : "";
  const headerKey = cleanKey(
    channelHeader || req.headers?.["x-gemini-api-key"] || req.headers?.["x-gemini-image-key"] || req.headers?.["x-gemini-text-key"]
  );
  const clientKey = cleanKey(bodyUserKey || configUserKey || headerKey);
  const serverKey = cleanKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  if (clientKey.length > 10) {
    return { keys: [clientKey], userProvided: true };
  }
  const fallbackKeys = serverKey.length > 10 ? [serverKey] : [];
  return { keys: fallbackKeys, userProvided: false };
}
function extractRawGoogleError(errMsg) {
  try {
    const idx = errMsg.indexOf("{");
    if (idx !== -1) {
      const parsed = JSON.parse(errMsg.slice(idx));
      if (parsed?.error?.message) return String(parsed.error.message);
    }
  } catch {
  }
  return errMsg;
}
function formatGeminiError(errMsg, context = "text") {
  const cleanDetail = extractRawGoogleError(errMsg);
  const lower = cleanDetail.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return {
      status: 400,
      error: `\u26A0\uFE0F \u0645\u0641\u062A\u0627\u062D Gemini \u0627\u0644\u0645\u062F\u062E\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0646\u0633\u062E\u0647 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D \u0645\u0646 Google AI Studio.
(${cleanDetail})`
    };
  }
  if (lower.includes("limit: 0")) {
    if (context === "image") {
      return {
        status: 429,
        error: `\u26A0\uFE0F \u062D\u0633\u0627\u0628 Google AI Studio \u0627\u0644\u0645\u062C\u0627\u0646\u064A \u064A\u0636\u0639 \u0642\u064A\u062F\u0627\u064B \u0639\u0644\u0649 \u0646\u0645\u0627\u0630\u062C \u0635\u0648\u0631 Gemini \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 (limit: 0 \u0628\u062F\u0648\u0646 \u0641\u0648\u0627\u062A\u064A\u0631 Google Cloud)\u060C \u0648\u062A\u0639\u0630\u0631 \u0645\u0624\u0642\u062A\u0627\u064B \u062A\u0634\u063A\u064A\u0644 \u0645\u062D\u0631\u0643 \u0627\u0644\u0631\u0633\u0645 \u0627\u0644\u0628\u062F\u064A\u0644. \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B \u0628\u0639\u062F \u0644\u062D\u0638\u0627\u062A \u0623\u0648 \u0641\u0639\u0651\u0644 \u0627\u0644\u0641\u0648\u062A\u0631\u0629 \u0641\u064A Google AI Studio.
(\u0631\u062F Google \u0627\u0644\u0641\u0639\u0644\u064A: ${cleanDetail})`
      };
    }
    return {
      status: 429,
      error: `\u23F3 \u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0644\u064A\u0645\u062A / \u0627\u0644\u062D\u0635\u0629 \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u062A\u0627\u062D (limit: 0). \u062C\u0631\u0651\u0628 \u0625\u0646\u0634\u0627\u0621 \u0645\u0641\u062A\u0627\u062D \u062C\u062F\u064A\u062F \u0641\u064A \u0645\u0634\u0631\u0648\u0639 \u062C\u062F\u064A\u062F (New Project) \u0645\u0646 Google AI Studio.
(\u0631\u062F Google \u0627\u0644\u0641\u0639\u0644\u064A: ${cleanDetail})`
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("429")) {
    if (context === "image") {
      return {
        status: 429,
        error: `\u23F3 \u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0644\u064A\u0645\u062A \u0627\u0644\u0645\u0624\u0642\u062A \u0644\u0635\u0646\u0639 \u0627\u0644\u0635\u0648\u0631 \u0639\u0644\u0649 \u0645\u0641\u062A\u0627\u062D Gemini (429). \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u062B\u0645 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B \u0623\u0648 \u062A\u062C\u0631\u0628\u0629 \u0645\u0641\u062A\u0627\u062D \u0622\u062E\u0631 \u0641\u064A \xAB\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\xBB.
(\u0631\u062F Google \u0627\u0644\u0641\u0639\u0644\u064A: ${cleanDetail})`
      };
    }
    return {
      status: 429,
      error: `\u23F3 \u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0644\u064A\u0645\u062A / \u062D\u062F \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0624\u0642\u062A \u0645\u0646 Google Gemini (429): \u0627\u0646\u062A\u0638\u0631 \u0628\u0636\u0639 \u062B\u0648\u0627\u0646\u064D \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.
(\u0631\u062F Google \u0627\u0644\u0641\u0639\u0644\u064A: ${cleanDetail})`
    };
  }
  if (lower.includes("billing") || lower.includes("paid tier") || lower.includes("not supported") || lower.includes("not found")) {
    if (context === "image") {
      return {
        status: 429,
        error: `\u26A0\uFE0F \u0645\u0641\u062A\u0627\u062D Gemini \u0627\u0644\u062D\u0627\u0644\u064A \u0644\u0627 \u064A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629/\u062D\u0635\u0629 \u0635\u0646\u0639 \u0627\u0644\u0635\u0648\u0631 \u0641\u064A Google AI Studio (${cleanDetail}).`
      };
    }
  }
  return {
    status: 500,
    error: `\u26A0\uFE0F \u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628 \u0639\u0628\u0631 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A: ${cleanDetail}`
  };
}
function stripModelPrefix(name) {
  return name.replace(/^models\//, "").trim();
}
function parseJsonLoose(rawText) {
  const cleaned = (rawText || "").replace(/```json\n?|\n?```/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Invalid JSON");
  }
}
function extractInlineImageFromParts(parts) {
  if (!Array.isArray(parts)) return null;
  for (const p of parts) {
    const inline = p?.inlineData || p?.inline_data;
    if (inline?.data && typeof inline.data === "string") {
      return {
        mimeType: inline.mimeType || inline.mime_type || "image/png",
        data: inline.data
      };
    }
  }
  return null;
}
function rankTextModel(id) {
  const m = id.toLowerCase();
  if (m === "gemini-3.5-flash") return 0;
  if (m === "gemini-3.5-flash-lite") return 3;
  if (m === "gemini-3.8-flash") return 5;
  if (m === "gemini-3-flash-preview" || m === "gemini-3.0-flash") return 8;
  if (m.startsWith("gemini-3") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 12;
  if (m === "gemini-2.5-flash") return 18;
  if (m === "gemini-2.5-flash-lite") return 22;
  if (m.startsWith("gemini-2.5") && m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 25;
  if (m === "gemini-2.0-flash-lite" || m === "gemini-2.0-flash") return 30;
  if (m.includes("flash-lite") && !m.includes("image") && !m.includes("tts") && !m.includes("audio")) return 35;
  if (m.includes("flash") && !m.includes("image") && !m.includes("tts") && !m.includes("audio") && !m.includes("live")) return 40;
  if (m === "gemini-2.5-pro") return 55;
  if (m.includes("pro") && !m.includes("image") && !m.includes("vision") && !m.includes("exp")) return 60;
  if (m.startsWith("gemma-3") && !m.includes("1b")) return 80;
  return 100;
}
function rankImageModel(id) {
  const m = id.toLowerCase();
  if (m === "gemini-3.1-flash-image" || m === "gemini-3.1-flash-image-preview") return 0;
  if (m.startsWith("gemini-3") && m.includes("flash") && m.includes("image")) return 3;
  if (m.includes("nano-banana")) return 5;
  if (m.startsWith("gemini-3") && m.includes("image")) return 8;
  if (m === "gemini-2.5-flash-image") return 12;
  if (m.includes("flash") && m.includes("image")) return 16;
  if (m.includes("image")) return 25;
  if (m.startsWith("imagen-4")) return 35;
  if (m.startsWith("imagen-3")) return 40;
  return 60;
}
async function fetchGoogleModelsList(apiKey) {
  const resp = await fetch(`${GEMINI_BASE}/models?key=${encodeURIComponent(apiKey)}&pageSize=100`, {
    signal: AbortSignal.timeout(8e3)
  });
  const raw = await resp.text();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, status: resp.status, errorDetail: raw.slice(0, 200), models: [] };
  }
  if (!resp.ok || data?.error) {
    return {
      ok: false,
      status: resp.status,
      errorDetail: data?.error?.message || `HTTP ${resp.status}`,
      models: []
    };
  }
  return {
    ok: true,
    status: resp.status,
    models: Array.isArray(data?.models) ? data.models : []
  };
}
async function discoverModelsForKey(apiKey) {
  const cid = keyCacheId(apiKey);
  const cached = modelDiscoveryCache.get(cid);
  if (cached && Date.now() - cached.fetchedAt < DISCOVERY_TTL_MS) {
    return cached;
  }
  const fallback = {
    fetchedAt: Date.now(),
    verifiedWithGoogle: false,
    textModels: ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3-flash-preview", "gemini-2.5-flash", "gemma-3-27b-it"],
    imageContentModels: [
      "gemini-3.1-flash-image-preview",
      "gemini-3.1-flash-image",
      "gemini-3-pro-image-preview",
      "nano-banana-pro-preview",
      "gemini-2.5-flash-image"
    ],
    imagenModels: []
  };
  try {
    const listed = await fetchGoogleModelsList(apiKey);
    if (!listed.ok) {
      if (listed.errorDetail && (listed.errorDetail.toLowerCase().includes("api_key_invalid") || listed.errorDetail.toLowerCase().includes("api key not valid"))) {
        throw new Error(listed.errorDetail);
      }
      return fallback;
    }
    const textList = [];
    const imgContentList = [];
    const imagenList = [];
    for (const item of listed.models) {
      const id = stripModelPrefix(String(item?.name || ""));
      if (!id) continue;
      const methods = Array.isArray(item?.supportedGenerationMethods) ? item.supportedGenerationMethods : [];
      const lower = id.toLowerCase();
      if (lower.startsWith("imagen") && (methods.includes("predict") || methods.includes("generateImages"))) {
        imagenList.push(id);
        continue;
      }
      if (methods.includes("generateContent")) {
        if (lower.includes("image") || lower.includes("nano-banana")) {
          imgContentList.push(id);
        } else if ((lower.includes("gemini") || lower.includes("gemma")) && !lower.includes("embedding") && !lower.includes("tts") && !lower.includes("native-audio") && !lower.includes("live") && !lower.includes("robotics") && !lower.includes("computer-use") && !lower.includes("deep-research")) {
          textList.push(id);
        }
      }
    }
    textList.sort((a, b) => rankTextModel(a) - rankTextModel(b));
    imgContentList.sort((a, b) => rankImageModel(a) - rankImageModel(b));
    imagenList.sort((a, b) => rankImageModel(a) - rankImageModel(b));
    const result = {
      fetchedAt: Date.now(),
      verifiedWithGoogle: true,
      textModels: textList.length > 0 ? textList : fallback.textModels,
      imageContentModels: imgContentList,
      imagenModels: imagenList
    };
    modelDiscoveryCache.set(cid, result);
    return result;
  } catch (err) {
    if (String(err?.message || "").toLowerCase().includes("api key") || String(err?.message || "").toLowerCase().includes("api_key")) {
      throw err;
    }
    return fallback;
  }
}
async function callGeminiGenerateContentREST(apiKey, modelId, contents, generationConfig, safetySettings) {
  const cleanId = stripModelPrefix(modelId);
  const url = `${GEMINI_BASE}/models/${encodeURIComponent(cleanId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = { contents };
  if (generationConfig && Object.keys(generationConfig).length > 0) {
    payload.generationConfig = generationConfig;
  }
  if (safetySettings && safetySettings.length > 0 && !cleanId.toLowerCase().includes("gemma")) {
    payload.safetySettings = safetySettings;
  }
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12e3)
  });
  const rawText = await resp.text();
  let json;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${resp.status}: ${rawText.slice(0, 200)}`);
  }
  if (!resp.ok || json?.error) {
    const errDetail = json?.error?.message || JSON.stringify(json?.error || rawText);
    const err = new Error(`[${cleanId}] ${errDetail}`);
    err.statusCode = resp.status;
    err.rawMessage = errDetail;
    throw err;
  }
  const candidates = Array.isArray(json?.candidates) ? json.candidates : [];
  const parts = Array.isArray(candidates[0]?.content?.parts) ? candidates[0].content.parts : [];
  const text2 = parts.filter((p) => typeof p?.text === "string" && !p?.thought).map((p) => p.text).join("");
  return { text: text2, candidates, parts };
}
async function callImagenPredictREST(apiKey, modelId, prompt, aspectRatio = "3:4") {
  const cleanId = stripModelPrefix(modelId);
  const url = `${GEMINI_BASE}/models/${encodeURIComponent(cleanId)}:predict?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio }
    }),
    signal: AbortSignal.timeout(12e3)
  });
  const rawText = await resp.text();
  let json;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`HTTP ${resp.status}: ${rawText.slice(0, 200)}`);
  }
  if (!resp.ok || json?.error) {
    const errDetail = json?.error?.message || `Imagen HTTP ${resp.status}`;
    const err = new Error(`[${cleanId}] ${errDetail}`);
    err.statusCode = resp.status;
    throw err;
  }
  const pred = Array.isArray(json?.predictions) ? json.predictions[0] : null;
  if (pred?.bytesBase64Encoded) {
    return {
      mimeType: pred.mimeType || "image/png",
      data: pred.bytesBase64Encoded
    };
  }
  return null;
}
async function runTextWithModelDiscovery(apiKey, contents, opts) {
  const discovered = await discoverModelsForKey(apiKey);
  const pref = opts?.preferredModel ? stripModelPrefix(opts.preferredModel) : "";
  const ordered = [
    ...pref && discovered.textModels.includes(pref) ? [pref] : [],
    ...discovered.textModels
  ].filter((m, i, arr) => m && arr.indexOf(m) === i);
  let firstQuotaErr = null;
  let lastErr = null;
  for (const currentModel of ordered.slice(0, 6)) {
    try {
      const res = await callGeminiGenerateContentREST(
        apiKey,
        currentModel,
        contents,
        opts?.generationConfig,
        opts?.safetySettings
      );
      if (res.text && res.text.trim()) {
        return { text: res.text, candidates: res.candidates, modelUsed: currentModel };
      }
    } catch (err) {
      lastErr = err;
      const msg = (err?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        throw err;
      }
      if (!firstQuotaErr && (err?.statusCode === 429 || msg.includes("quota"))) {
        firstQuotaErr = err;
      }
    }
  }
  throw lastErr || firstQuotaErr || new Error("No working Gemini text model found for this API key");
}
function stripNegatedVisualClauses(text2) {
  return text2.replace(
    /(?:^|[\s.,!؟،؛:()\-'"«»])(?:بدون|من دون|دون|بلا|خالي من|خالٍ من|خاليه من|خالية من|لا يوجد|لا يحتوي على|عدم وجود|without|no|zero|free of)\s+[^.,!؟،؛\n]{1,60}/giu,
    " "
  ).trim();
}
function containsDisallowedVisualRequest(text2) {
  if (!text2 || typeof text2 !== "string") return null;
  const activeText = stripNegatedVisualClauses(text2);
  const lower = activeText.toLowerCase();
  const b = `(?:^|[\\s.,!\u061F\u060C\u061B:()\\-'"\xAB\xBB])`;
  const a = `(?=$|[\\s.,!\u061F\u060C\u061B:()\\-'"\xAB\xBB])`;
  const livingBeingTokensAr = "(?:[\u0648\u0641\u0628\u0643\u0644]?(?:\u0627\u0644)?(?:\u0625\u0646\u0633\u0627\u0646|\u0627\u0646\u0633\u0627\u0646|\u0628\u0634\u0631|\u0623\u0634\u062E\u0627\u0635|\u0627\u0634\u062E\u0627\u0635|\u0634\u062E\u0635|\u0631\u062C\u0644|\u0631\u062C\u0627\u0644|\u0627\u0645\u0631\u0623\u0629|\u0627\u0645\u0631\u0627\u0629|\u0646\u0633\u0627\u0621|\u0641\u062A\u0627\u0629|\u0628\u0646\u062A|\u0628\u0646\u0627\u062A|\u0648\u0644\u062F|\u0623\u0648\u0644\u0627\u062F|\u0634\u0627\u0628|\u0634\u0628\u0627\u0628|\u0637\u0641\u0644|\u0637\u0641\u0644\u0629|\u0623\u0637\u0641\u0627\u0644|\u0648\u062C\u0648\u0647|\u0645\u0644\u0627\u0645\u062D|\u0623\u062C\u0633\u0627\u062F|\u062C\u0633\u062F|\u062C\u0633\u0645 \u0628\u0634\u0631\u064A|\u0645\u062D\u0627\u0631\u0628|\u0641\u0627\u0631\u0633|\u0623\u0645\u064A\u0631|\u0623\u0645\u064A\u0631\u0629|\u0633\u0627\u062D\u0631|\u0633\u0627\u062D\u0631\u0629|\u0628\u0648\u0631\u062A\u0631\u064A\u0647|\u062D\u064A\u0648\u0627\u0646|\u062D\u064A\u0648\u0627\u0646\u0627\u062A|\u0637\u0627\u0626\u0631|\u0637\u064A\u0648\u0631|\u062D\u0634\u0631\u0629|\u062D\u0634\u0631\u0627\u062A|\u0633\u0645\u0643|\u0633\u0645\u0643\u0629|\u0623\u0633\u0645\u0627\u0643|\u062B\u0639\u0628\u0627\u0646|\u0623\u0641\u0639\u0649|\u0646\u0633\u0631|\u0635\u0642\u0631|\u063A\u0631\u0627\u0628|\u0628\u0648\u0645\u0629|\u062D\u0645\u0627\u0645\u0629|\u0623\u0633\u062F|\u0646\u0645\u0631|\u0641\u0647\u062F|\u0630\u0626\u0628|\u062B\u0639\u0644\u0628|\u062D\u0635\u0627\u0646|\u062E\u064A\u0648\u0644|\u062C\u0645\u0644|\u0646\u0627\u0642\u0629|\u0642\u0637\u0629|\u0642\u0637\u0637|\u0643\u0644\u0628|\u0643\u0644\u0627\u0628|\u062F\u0628\u0628\u0629|\u063A\u0632\u0627\u0644|\u062A\u0646\u064A\u0646|\u0648\u062D\u0634|\u0645\u062E\u0644\u0648\u0642|\u0643\u0627\u0626\u0646 \u062D\u064A|\u062F\u064A\u0646\u0627\u0635\u0648\u0631|\u0639\u0646\u0643\u0628\u0648\u062A|\u0639\u0642\u0631\u0628))";
  const livingBeingBoundaryAr = new RegExp(`${b}${livingBeingTokensAr}${a}`, "u");
  const obscuredHumanAr = /(?:دبل\s+على\s+وجه|طمس\s+وجه|تمويه\s+وجه|وجه\s+(?:إنسان|انسان|مغطى|مطمس|مموه)|تمثال\s+(?:إنسان|انسان|حيوان))/u;
  const livingBeingEn = /\b(human|humans|person|people|man|men|woman|women|girl|girls|boy|boys|child|children|kid|kids|portrait|human face|faces|human body|warrior|knight|prince|princess|wizard|witch|animal|animals|bird|birds|eagle|owl|crow|raven|lion|tiger|wolf|fox|horse|horses|cat|cats|dog|dogs|fish|snake|dragon|monster|creature|living being|dinosaur|insect|butterfly|spider|blurred face|censored face|masked face|statue of a human|statue of an animal)\b/i;
  if (livingBeingBoundaryAr.test(activeText) || obscuredHumanAr.test(activeText) || livingBeingEn.test(lower)) {
    return "\u26D4 \u0627\u0644\u0634\u064A\u0621 \u0627\u0644\u0648\u062D\u064A\u062F \u0627\u0644\u0645\u0645\u0646\u0648\u0639 (\u0630\u0648\u0627\u062A \u0623\u0631\u0648\u0627\u062D) \u0647\u0648 \u0631\u0633\u0645 \u0625\u0646\u0633\u0627\u0646 \u0648\u0627\u0636\u062D \u0623\u0648 \u062D\u064A\u0648\u0627\u0646 \u0648\u0627\u0636\u062D (\u0648\u0644\u0627 \u064A\u064F\u0642\u0628\u0644 \u0637\u0645\u0633 \u0623\u0648 \u062F\u0628\u0644 \u0639\u0644\u0649 \u0648\u062C\u0647 \u0627\u0644\u0625\u0646\u0633\u0627\u0646). \u0623\u0645\u0627 \u0623\u064A \u062C\u0645\u0627\u062F \u0645\u062B\u0644 \u0627\u0644\u0643\u0646\u0628\u0629 \u0648\u0627\u0644\u0637\u0627\u0648\u0644\u0629 \u0648\u0627\u0644\u0623\u062B\u0627\u062B \u0648\u0627\u0644\u0645\u0628\u0627\u0646\u064A \u0648\u0627\u0644\u0637\u0628\u064A\u0639\u0629 \u0641\u0639\u0627\u062F\u064A \u0648\u0645\u0633\u0645\u0648\u062D 100%.";
  }
  const shirkOrHaramAr = new RegExp(`${b}(?:[\u0648\u0641\u0628\u0643\u0644]?(?:\u0627\u0644)?(?:\u0635\u0646\u0645|\u0623\u0635\u0646\u0627\u0645|\u0648\u062B\u0646|\u0623\u0648\u062B\u0627\u0646|\u0622\u0644\u0647\u0629|\u0627\u0644\u0647\u0629|\u062A\u0623\u0644\u064A\u0647|\u0623\u0644\u0648\u0647\u064A\u0629|\u0635\u0644\u064A\u0628|\u0635\u0644\u0628\u0627\u0646|\u0637\u0644\u0627\u0633\u0645|\u062E\u0645\u0631|\u062E\u0645\u0648\u0631|\u0645\u0633\u0643\u0631\u0627\u062A|\u0646\u0628\u064A\u0630|\u0643\u062D\u0648\u0644|\u0642\u0645\u0627\u0631|\u0639\u0631\u064A|\u0639\u0627\u0631\u064A\u0629|\u0639\u0627\u0631\u064A|\u062A\u0628\u0631\u062C|\u0625\u063A\u0631\u0627\u0621|\u0625\u0628\u0627\u062D\u064A|\u0634\u064A\u0637\u0627\u0646|\u0625\u0628\u0644\u064A\u0633))${a}`, "u");
  const shirkPhrasesAr = /(?:سحر\s+أسود|طقوس\s+سحر|استهزاء\s+بالدين|سخرية\s+من\s+الدين|إساءة\s+للدين)/u;
  const shirkOrHaramEn = /\b(idol|idols|pagan|god|gods|goddess|deity|crucifix|cross symbol|pentagram|occult|satanic|witchcraft ritual|mockery of religion|blasphemy|alcohol|wine|beer|whiskey|gambling|nude|naked|nsfw|erotic|porn|demon|devil)\b/i;
  if (shirkOrHaramAr.test(activeText) || shirkPhrasesAr.test(activeText) || shirkOrHaramEn.test(lower) || containsShirkOrProhibited(activeText)) {
    return "\u26D4 \u0645\u0645\u0646\u0648\u0639 \u062D\u0633\u0628 \u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646: \u0627\u0644\u0648\u0635\u0641 \u064A\u062A\u0636\u0645\u0646 \u0634\u0631\u0643\u0627\u064B \u0623\u0648 \u0634\u064A\u0626\u0627\u064B \u0645\u062D\u0631\u0645\u0627\u064B \u0623\u0648 \u0645\u062E\u0627\u0644\u0641\u0627\u064B \u0644\u0644\u062F\u064A\u0646. \u0627\u0644\u0628\u0627\u0642\u064A \u0643\u0644\u0647 \u0645\u0646 \u0627\u0644\u062C\u0645\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u0623\u062B\u0627\u062B \u0648\u0627\u0644\u0637\u0628\u064A\u0639\u0629 \u0645\u0633\u0645\u0648\u062D.";
  }
  return null;
}

// api-server/src/routes/gemini.ts
var router2 = (0, import_express2.Router)();
async function handleVerifyTextRoute(req, res) {
  try {
    const bodyKey = req.body?.apiKey || req.body?.userApiKey || "";
    const { keys } = resolveApiKeys(req, bodyKey, void 0, "text");
    if (keys.length === 0) {
      res.status(400).json({ valid: false, route: "text", error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Google Gemini \u0623\u0648\u0644\u0627\u064B" });
      return;
    }
    const activeKey = keys[0];
    clearModelCacheForKey(activeKey);
    const listed = await fetchGoogleModelsList(activeKey);
    if (!listed.ok) {
      const formatted = formatGeminiError(listed.errorDetail || `HTTP ${listed.status}`, "text");
      return res.status(formatted.status).json({ valid: false, route: "text", error: formatted.error });
    }
    const result = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply with OK" }] }],
      { generationConfig: { maxOutputTokens: 256, temperature: 0 } }
    );
    return res.json({
      valid: true,
      route: "text",
      modelUsed: result.modelUsed,
      message: `\u062A\u0645 \u062A\u0641\u0639\u064A\u0644 \u0645\u0633\u0627\u0631 \u0627\u0644\u0646\u0635\u0648\u0635 \u0648\u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0648\u0628\u0627\u0642\u064A \u0627\u0644\u0645\u064A\u0632\u0627\u062A \u0628\u0646\u062C\u0627\u062D (${result.modelUsed}) \u2713`
    });
  } catch (err) {
    const formatted = formatGeminiError(err?.message || "Invalid key", "text");
    return res.status(formatted.status).json({ valid: false, route: "text", error: formatted.error });
  }
}
router2.post("/gemini/text/verify", handleVerifyTextRoute);
router2.post("/gemini/verify-key", handleVerifyTextRoute);
async function handleTextGenerate(req, res) {
  const { model = "gemini-2.5-flash", contents, config, userApiKey: topLevelUserKey } = req.body;
  if (!contents) {
    res.status(400).json({ error: "\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0637\u0644\u0628 (contents) \u0645\u0637\u0644\u0648\u0628" });
    return;
  }
  const normalizedContents = typeof contents === "string" ? [{ role: "user", parts: [{ text: contents }] }] : contents;
  if (!Array.isArray(normalizedContents)) {
    res.status(400).json({ error: "\u0635\u064A\u063A\u0629 \u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
    return;
  }
  const { userApiKey: configUserKey, ...cleanConfig } = config || {};
  const { keys: availableKeys, userProvided } = resolveApiKeys(
    req,
    topLevelUserKey,
    typeof configUserKey === "string" ? configUserKey : void 0,
    "text"
  );
  if (availableKeys.length === 0) {
    res.status(400).json({
      error: "\u26A0\uFE0F \u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A. \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0648\u062C\u0647 \u0625\u0644\u0649 \u0635\u0641\u062D\u0629 \xAB\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\xBB \u0648\u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Google Gemini \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 \u0645\u0646 Google AI Studio \u0648\u062A\u0641\u0639\u064A\u0644\u0647."
    });
    return;
  }
  const islamicInstruction = `

[\u0625\u0631\u0634\u0627\u062F \u0623\u062F\u0628\u064A \u0648\u0623\u0633\u0644\u0648\u0628\u064A \u0625\u0644\u0632\u0627\u0645\u064A \u0644\u0644\u0633\u064A\u0627\u0642:
- \u064A\u064F\u0645\u0646\u0639 \u0645\u0646\u0639\u0627\u064B \u0628\u0627\u062A\u0627\u064B \u0630\u0643\u0631 \u0623\u064A \u0623\u0644\u0641\u0627\u0638 \u0634\u0631\u0643\u064A\u0629 \u0623\u0648 \u0622\u0644\u0647\u0629 \u0628\u0627\u0637\u0644\u0629 \u0623\u0648 \u0627\u062F\u0639\u0627\u0621\u0627\u062A \u0623\u0644\u0648\u0647\u064A\u0629 \u0644\u0644\u0643\u0627\u0626\u0646\u0627\u062A \u0625\u0637\u0644\u0627\u0642\u0627\u064B \u0623\u0648 \u0623\u064A \u0627\u0633\u062A\u0647\u0632\u0627\u0621 \u0628\u0627\u0644\u062F\u064A\u0646.
- \u0627\u062C\u0639\u0644 \u0627\u0644\u062A\u0639\u0628\u064A\u0631\u0627\u062A \u0645\u062A\u0646\u0627\u063A\u0645\u0629 \u062A\u0645\u0627\u0645\u0627\u064B \u0645\u0639 \u0633\u064A\u0627\u0642 \u0627\u0644\u0645\u0634\u0647\u062F \u0648\u0623\u0633\u0644\u0648\u0628 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u0627\u0644\u0641\u0635\u064A\u062D \u0648\u0627\u0644\u0645\u0644\u062D\u0645\u064A:
  * \u0641\u064A \u0627\u0644\u0642\u0648\u0649 \u0648\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0648\u0627\u0644\u0645\u0639\u0627\u0631\u0643: \u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0644\u0642\u0627\u0628\u0627\u064B \u0641\u062E\u0645\u0629 \u0645\u062A\u0633\u0642\u0629 \u0645\u062B\u0644 (\u0633\u064A\u062F \u0627\u0644\u0631\u0639\u062F / \u0639\u0627\u0647\u0644 \u0627\u0644\u0635\u0648\u0627\u0639\u0642 / \u0623\u0645\u064A\u0631 \u0627\u0644\u062D\u0631\u0628 / \u0633\u064A\u062F \u0627\u0644\u0646\u0635\u0627\u0644 / \u062D\u0627\u0635\u062F \u0627\u0644\u0623\u0631\u0648\u0627\u062D / \u0633\u064A\u062F \u0627\u0644\u0623\u0639\u0645\u0627\u0642 / \u0633\u0644\u0637\u0627\u0646 \u0627\u0644\u0631\u064A\u0627\u062D) \u0628\u062F\u0644\u0627\u064B \u0645\u0646 (\u0625\u0644\u0647 \u0643\u0630\u0627).
  * \u0641\u064A \u0627\u0644\u0623\u0639\u0631\u0627\u0642 \u0627\u0644\u0642\u062F\u064A\u0645\u0629 \u0648\u0627\u0644\u0623\u0632\u0645\u0646\u0629: \u0627\u0633\u062A\u062E\u062F\u0645 (\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0642\u062F\u0627\u0645\u0649 / \u0627\u0644\u0643\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0623\u0632\u0644\u064A\u0629 / \u0627\u0644\u0623\u0633\u064A\u0627\u062F \u0627\u0644\u0623\u0648\u0627\u0626\u0644 / \u0639\u0647\u062F \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631 / \u0635\u0631\u062D \u0627\u0644\u0623\u062C\u062F\u0627\u062F / \u0633\u0644\u0627\u0644\u0629 \u0627\u0644\u0646\u0628\u0644\u0627\u0621) \u0628\u062F\u0644\u0627\u064B \u0645\u0646 (\u0627\u0644\u0622\u0644\u0647\u0629 / \u0623\u0646\u0635\u0627\u0641 \u0622\u0644\u0647\u0629 / \u0645\u0639\u0628\u062F \u0627\u0644\u0622\u0644\u0647\u0629 / \u0639\u0635\u0631 \u0627\u0644\u0622\u0644\u0647\u0629).
  * \u0641\u064A \u0627\u0644\u062D\u0648\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u0642\u0633\u0645: \u0627\u0633\u062A\u062E\u062F\u0645 (\u0628\u062D\u0642 \u0627\u0644\u0633\u0645\u0627\u0621! / \u0623\u0642\u0633\u0645 \u0628\u0634\u0631\u0641\u064A / \u0648\u064A\u062D\u0643! / \u064A\u0627 \u0644\u0644\u0647\u0648\u0644!) \u0628\u062F\u0644\u0627\u064B \u0645\u0646 \u0627\u0644\u0627\u0633\u062A\u0642\u0633\u0627\u0645 \u0628\u0627\u0644\u0622\u0644\u0647\u0629.
  * \u0641\u064A \u0627\u0644\u062E\u0636\u0648\u0639 \u0648\u0627\u0644\u062A\u0639\u0638\u064A\u0645: \u0627\u062C\u0639\u0644 \u0627\u0644\u0645\u0634\u0627\u0639\u0631 \u062A\u0639\u0638\u064A\u0645\u0627\u064B \u0648\u0625\u062C\u0644\u0627\u0644\u0627\u064B \u0623\u0648 \u0648\u0644\u0627\u0621\u064B \u0648\u0637\u0627\u0639\u0629 \u0644\u0633\u0644\u0637\u0627\u0646 \u0627\u0644\u0642\u0627\u0626\u062F \u0623\u0648 \u0627\u0644\u062C\u0628\u0627\u0631\u060C \u0648\u062A\u062C\u0646\u0628 \u0623\u0644\u0641\u0627\u0638 \u0627\u0644\u0639\u0628\u0627\u062F\u0629 \u0648\u0627\u0644\u0633\u062C\u0648\u062F \u0644\u0644\u0643\u0627\u0626\u0646\u0627\u062A.
  * \u0627\u062D\u0631\u0635 \u0639\u0644\u0649 \u062A\u062F\u0641\u0642 \u0627\u0644\u0633\u0631\u062F \u0627\u0644\u0623\u062F\u0628\u064A \u0627\u0644\u0639\u0631\u0628\u064A \u0627\u0644\u0628\u0644\u064A\u063A \u0628\u062D\u064A\u062B \u062A\u0628\u062F\u0648 \u0627\u0644\u0639\u0628\u0627\u0631\u0627\u062A \u0637\u0628\u064A\u0639\u064A\u0629 \u0648\u062C\u0630\u0627\u0628\u0629 \u0648\u0631\u0641\u064A\u0639\u0629 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0648\u0645\u062A\u0633\u0642\u0629 \u0645\u0639 \u0633\u064A\u0627\u0642 \u0627\u0644\u0623\u062D\u062F\u0627\u062B \u062F\u0648\u0646 \u0646\u0634\u0627\u0632.]`;
  const safeContents = normalizedContents.map((c) => ({
    ...c,
    parts: (c.parts || []).map((p) => ({
      ...p,
      text: p.text ? p.text + (c.role === "user" ? islamicInstruction : "") : p.text
    }))
  }));
  const generationConfig = {
    temperature: cleanConfig?.temperature ?? 0.7,
    maxOutputTokens: cleanConfig?.maxOutputTokens ?? 8192,
    ...cleanConfig
  };
  delete generationConfig.safetySettings;
  const safetySettings = [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" }
  ];
  let lastError = null;
  for (const activeKey of availableKeys) {
    try {
      const result = await runTextWithModelDiscovery(activeKey, safeContents, {
        preferredModel: model,
        generationConfig,
        safetySettings
      });
      const sanitizedText = sanitizeIslamicContent(result.text);
      return res.json({
        text: sanitizedText,
        candidates: result.candidates,
        modelUsed: result.modelUsed,
        route: "text"
      });
    } catch (err) {
      lastError = err;
      const msg = (err?.message || "").toLowerCase();
      req.log.warn({ err: err?.message }, "Gemini text generation failed on key");
      if (userProvided && (msg.includes("api_key_invalid") || msg.includes("api key not valid"))) {
        const formatted2 = formatGeminiError(err?.message || "");
        return res.status(formatted2.status).json({ error: formatted2.error });
      }
    }
  }
  req.log.error({ err: lastError }, "Google Gemini text API error on all keys and models");
  const formatted = formatGeminiError(lastError?.message || "Unknown error");
  return res.status(formatted.status).json({ error: formatted.error });
}
router2.post("/gemini/text/generate", handleTextGenerate);
router2.post("/gemini/generate", handleTextGenerate);
async function handleSanitizeText(req, res) {
  try {
    const { text: text2, customApiKey } = req.body;
    if (!text2 || typeof text2 !== "string") {
      return res.json({ sanitizedText: text2 || "", modified: false });
    }
    if (!containsShirkOrProhibited(text2)) {
      return res.json({ sanitizedText: text2, modified: false });
    }
    const directSanitized = sanitizeIslamicContent(text2);
    const { keys } = resolveApiKeys(req, customApiKey, void 0, "text");
    const apiKey = keys[0] || "";
    if (apiKey && apiKey.length > 10) {
      try {
        const prompt = `\u0623\u0646\u062A \u0646\u0627\u0642\u062F \u0648\u0645\u062D\u0631\u0631 \u0623\u062F\u0628\u064A \u0648\u0631\u0648\u0627\u0626\u064A \u0645\u062D\u062A\u0631\u0641 \u0631\u0641\u064A\u0639 \u0627\u0644\u0645\u0633\u062A\u0648\u0649. \u0647\u062F\u0641\u0643 \u062A\u0646\u0642\u064A\u0629 \u0627\u0644\u0646\u0635 \u0627\u0644\u0631\u0648\u0627\u0626\u064A \u0627\u0644\u062A\u0627\u0644\u064A \u0645\u0646 \u0623\u064A \u0623\u0644\u0641\u0627\u0638 \u0634\u0631\u0643\u064A\u0629 \u0623\u0648 \u0627\u062F\u0639\u0627\u0621\u0627\u062A \u0623\u0644\u0648\u0647\u064A\u0629 \u0623\u0648 \u0645\u0641\u0627\u0647\u064A\u0645 \u0645\u062E\u0627\u0644\u0641\u0629 \u0644\u0644\u0634\u0631\u064A\u0639\u0629 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064A\u0629\u060C \u0645\u0639 \u0625\u0639\u0627\u062F\u0629 \u0643\u062A\u0627\u0628\u062A\u0647\u0627 \u0628\u0623\u0633\u0644\u0648\u0628 \u0623\u062F\u0628\u064A \u0628\u0644\u064A\u063A \u0645\u062A\u0646\u0627\u063A\u0645 \u0648\u0645\u062A\u0646\u0627\u0633\u0628 \u062A\u0645\u0627\u0645\u0627\u064B \u0645\u0639 \u0633\u064A\u0627\u0642 \u0627\u0644\u0645\u0634\u0647\u062F:
1. \u0627\u0633\u062A\u0628\u062F\u0644 \u0623\u064A \u0630\u0643\u0631 \u0644\u0644\u0622\u0644\u0647\u0629 \u0627\u0644\u062E\u064A\u0627\u0644\u064A\u0629 \u0628\u0628\u062F\u064A\u0644 \u0623\u062F\u0628\u064A \u0641\u062E\u0645 \u064A\u0644\u0627\u0626\u0645 \u0627\u0644\u0633\u064A\u0627\u0642 \u0627\u0644\u062F\u0631\u0627\u0645\u064A:
   - \u0641\u064A \u0642\u0648\u0649 \u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0648\u0627\u0644\u0645\u0639\u0627\u0631\u0643: (\u0633\u064A\u062F \u0627\u0644\u0631\u0639\u062F\u060C \u0639\u0627\u0647\u0644 \u0627\u0644\u0635\u0648\u0627\u0639\u0642\u060C \u0623\u0645\u064A\u0631 \u0627\u0644\u062D\u0631\u0628\u060C \u0628\u0637\u0644 \u0627\u0644\u0645\u0639\u0627\u0631\u0643\u060C \u062D\u0627\u0635\u062F \u0627\u0644\u0623\u0631\u0648\u0627\u062D\u060C \u0633\u064A\u062F \u0627\u0644\u0638\u0644\u0627\u0645\u060C \u0633\u0644\u0637\u0627\u0646 \u0627\u0644\u0636\u064A\u0627\u0621...).
   - \u0641\u064A \u0627\u0644\u0643\u064A\u0627\u0646\u0627\u062A \u0648\u0627\u0644\u0623\u0639\u0631\u0627\u0642 \u0627\u0644\u0642\u062F\u064A\u0645\u0629: (\u0627\u0644\u062C\u0628\u0627\u0628\u0631\u0629 \u0627\u0644\u0642\u062F\u0627\u0645\u0649\u060C \u0627\u0644\u0623\u0633\u064A\u0627\u062F \u0627\u0644\u0623\u0648\u0627\u0626\u0644\u060C \u0627\u0644\u0643\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A\u0629\u060C \u0639\u0635\u0631 \u0627\u0644\u0623\u0633\u0627\u0637\u064A\u0631\u060C \u0635\u0631\u062D \u0627\u0644\u0623\u062C\u062F\u0627\u062F\u060C \u0633\u0644\u0627\u0644\u0629 \u0627\u0644\u0623\u0628\u0637\u0627\u0644...).
   - \u0641\u064A \u0627\u0644\u0642\u0633\u0645 \u0648\u0627\u0644\u062D\u0648\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u062A\u0639\u062C\u0628: (\u0628\u062D\u0642 \u0627\u0644\u0633\u0645\u0627\u0621\u060C \u0623\u0642\u0633\u0645 \u0628\u0634\u0631\u0641\u064A\u060C \u064A\u0627 \u0644\u0644\u0639\u062C\u0628\u060C \u0648\u064A\u062D\u0643...).
   - \u0641\u064A \u0627\u0644\u0637\u0627\u0639\u0629 \u0648\u0627\u0644\u0648\u0644\u0627\u0621: \u0627\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u0633\u062C\u0648\u062F \u0648\u0627\u0644\u0639\u0628\u0627\u062F\u0629 \u0628\u0640 (\u0627\u0644\u0627\u0646\u062D\u0646\u0627\u0621 \u0625\u062C\u0644\u0627\u0644\u0627\u064B\u060C \u0627\u0644\u0648\u0644\u0627\u0621 \u0627\u0644\u0645\u0637\u0644\u0642\u060C \u0627\u0644\u062E\u0636\u0648\u0639 \u0644\u0633\u0644\u0637\u0627\u0646\u0647).
2. \u0627\u062C\u0639\u0644 \u0627\u0644\u0635\u064A\u0627\u063A\u0629 \u0637\u0628\u064A\u0639\u064A\u0629 \u0648\u0633\u0644\u0633\u0629 \u0648\u0641\u0635\u064A\u062D\u0629\u060C \u0628\u062D\u064A\u062B \u062A\u0646\u0633\u062C\u0645 \u0628\u0633\u0644\u0627\u0633\u0629 \u0645\u0639 \u0627\u0644\u0633\u064A\u0627\u0642 \u0627\u0644\u0633\u0631\u062F\u064A \u0648\u0643\u0623\u0646 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u0643\u062A\u0628\u062A \u0647\u0643\u0630\u0627 \u0641\u064A \u0627\u0644\u0623\u0635\u0644 \u062F\u0648\u0646 \u0623\u064A \u0631\u0643\u0627\u0643\u0629.
3. \u0644\u0627 \u062A\u063A\u064A\u0631 \u062D\u0628\u0643\u0629 \u0627\u0644\u0623\u062D\u062F\u0627\u062B \u0623\u0648 \u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0634\u062E\u0635\u064A\u0627\u062A\u060C \u0648\u0644\u0627 \u062A\u0636\u0641 \u0623\u064A \u0645\u0642\u062F\u0645\u0627\u062A \u0623\u0648 \u0647\u0648\u0627\u0645\u0634 \u0623\u0648 \u062A\u0639\u0644\u064A\u0642\u0627\u062A \u0645\u0646 \u0642\u0628\u0644\u0643. \u0623\u0639\u062F \u0627\u0644\u0646\u0635 \u0627\u0644\u0631\u0648\u0627\u0626\u064A \u0627\u0644\u0645\u0646\u0642\u0649 \u0641\u0642\u0637:

${text2.substring(0, 8e3)}`;
        const response = await runTextWithModelDiscovery(
          apiKey,
          [{ role: "user", parts: [{ text: prompt }] }],
          { generationConfig: { temperature: 0.3 } }
        );
        if (response && response.text && response.text.trim()) {
          const finalClean = sanitizeIslamicContent(response.text.trim());
          return res.json({ sanitizedText: finalClean, modified: true, method: "ai", route: "text" });
        }
      } catch (aiErr) {
        req.log.warn({ err: aiErr?.message }, "AI sanitize rewrite failed, using deterministic sanitizer");
      }
    }
    return res.json({ sanitizedText: directSanitized, modified: true, method: "regex", route: "text" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: err.message });
  }
}
router2.post("/gemini/text/sanitize", handleSanitizeText);
router2.post("/gemini/sanitize", handleSanitizeText);
var gemini_default = router2;

// api-server/src/routes/geminiImages.ts
var import_express3 = require("express");
var router3 = (0, import_express3.Router)();
var COVER_LAW_SYSTEM = `CLEAR VISUAL RULES FOR ROAYTI NOVEL COVERS:
1. THE ONLY LIVING-BEING RESTRICTION:
   - ONLY block drawing/depicting a CLEAR, RECOGNIZABLE HUMAN (person, man, woman, child, clear human face/body \u2014 including blurred/masked/covered human faces) OR a CLEAR, RECOGNIZABLE ANIMAL/CREATURE (animal, bird, fish, insect, dragon, creature).
   - Do NOT reject vague shadows, furniture curves, room corners, distant unrecognizable specks, fabric folds, pillows, or decorative art!
2. SHIRK / HARAM / RELIGIOUS MOCKERY:
   - Only reject explicit idols, false gods, occult rituals/pentagrams, explicit immodesty/nudity, alcohol, or mockery of religion.
3. EVERYTHING INANIMATE IS 100% ALLOWED (\u0643\u0644 \u062C\u0645\u0627\u062F \u0645\u0633\u0645\u0648\u062D \u0648\u0639\u0627\u062F\u064A \u062A\u0645\u0627\u0645\u0627\u064B):
   - Sofas/couches (\u0643\u0646\u0628\u0629 / \u0623\u0631\u064A\u0643\u0629), tables (\u0637\u0627\u0648\u0644\u0629), chairs (\u0643\u0631\u0633\u064A), beds, desks, indoor rooms (\u063A\u0631\u0641 \u0645\u0639\u064A\u0634\u0629 / \u0645\u0643\u0627\u062A\u0628), lamps, books, tea/coffee cups, clocks, keys, curtains, carpets, cars, ships, swords, crowns, palaces, houses, mosques, cities, ruins, nature, trees, palm trees, rain, clouds, fire, stars, moons, abstract lighting \u2014 ALL inanimate objects and scenery are 100% ALLOWED in ANY requested art style!`;
function stripDiffusionNegations(prompt) {
  return (prompt || "").replace(
    /\b(?:no|zero|without|never|free of|empty of|avoid|uninhabited of|completely uninhabited of)\s+(?:any\s+)?(?:humans?|people|persons?|men|women|boys?|girls?|child(?:ren)?|faces?|eyes?|hands?|bodies?|silhouettes?|figures?|animals?|birds?|fish|creatures?|dragons?|monsters?|statues?|idols?|cross(?:es)?|symbols?|text|letters?|watermarks?)\b/gi,
    ""
  ).replace(/\b(?:nobody|uninhabited)\b/gi, "deserted").replace(/,\s*,+/g, ",").replace(/\s{2,}/g, " ").replace(/^[,\s]+|[,\s]+$/g, "").trim();
}
async function fetchFluxSchnellRealImage(prompt) {
  const cleanPrompt = stripDiffusionNegations(prompt).slice(0, 650);
  const endpoints = [
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api",
    "https://evalstate-flux1-schnell.hf.space/gradio_api"
  ];
  for (const base of endpoints) {
    try {
      const submitCtrl = new AbortController();
      const submitTimer = setTimeout(() => submitCtrl.abort(), 8e3);
      const submitResp = await fetch(`${base}/call/infer`, {
        method: "POST",
        signal: submitCtrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [cleanPrompt, 0, true, 768, 1024, 4]
        })
      });
      clearTimeout(submitTimer);
      if (!submitResp.ok) continue;
      const submitData = await submitResp.json();
      if (!submitData?.event_id) continue;
      const sseCtrl = new AbortController();
      const sseTimer = setTimeout(() => sseCtrl.abort(), 22e3);
      const sseResp = await fetch(`${base}/call/infer/${encodeURIComponent(submitData.event_id)}`, {
        signal: sseCtrl.signal
      });
      const sseText = await sseResp.text();
      clearTimeout(sseTimer);
      const dataLines = sseText.split(/\r?\n/).filter((line) => line.startsWith("data: ")).map((line) => line.slice(6).trim()).filter((raw) => raw && raw !== "null");
      let imgUrl;
      for (let i = dataLines.length - 1; i >= 0; i--) {
        try {
          const payload = JSON.parse(dataLines[i]);
          if (Array.isArray(payload) && typeof payload?.[0]?.url === "string") {
            imgUrl = payload[0].url;
            break;
          }
        } catch {
        }
      }
      if (!imgUrl) continue;
      const imgCtrl = new AbortController();
      const imgTimer = setTimeout(() => imgCtrl.abort(), 12e3);
      const imgResp = await fetch(imgUrl, { signal: imgCtrl.signal });
      clearTimeout(imgTimer);
      if (!imgResp.ok) continue;
      const ct = (imgResp.headers.get("content-type") || "image/webp").toLowerCase();
      if (!ct.startsWith("image/")) continue;
      const buf = Buffer.from(await imgResp.arrayBuffer());
      if (buf.length < 3e3) continue;
      return {
        mimeType: ct.split(";")[0].trim() || "image/webp",
        data: buf.toString("base64")
      };
    } catch {
    }
  }
  return null;
}
router3.post("/gemini/images/verify", async (req, res) => {
  try {
    const bodyKey = req.body?.apiKey || req.body?.userApiKey || "";
    const { keys } = resolveApiKeys(req, bodyKey, void 0, "image");
    if (keys.length === 0) {
      return res.status(400).json({ valid: false, route: "images", error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Google Gemini \u0623\u0648\u0644\u0627\u064B" });
    }
    const activeKey = keys[0];
    clearModelCacheForKey(activeKey);
    const discovered = await discoverModelsForKey(activeKey);
    const visionCheck = await runTextWithModelDiscovery(
      activeKey,
      [{ role: "user", parts: [{ text: "Reply OK" }] }],
      { generationConfig: { maxOutputTokens: 256, temperature: 0 } }
    );
    const primaryImageModel = discovered.imageContentModels[0] || discovered.imagenModels[0] || "gemini-2.5-flash-image";
    return res.json({
      valid: true,
      route: "images",
      hasNativeImageModel: discovered.imageContentModels.length > 0 || discovered.imagenModels.length > 0,
      visionModel: visionCheck.modelUsed,
      imageEngine: primaryImageModel,
      message: `\u062A\u0645 \u062A\u0641\u0639\u064A\u0644 \u0645\u0633\u0627\u0631 \u0635\u0646\u0639 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u0631\u0642\u0627\u0628\u0629 \u0627\u0644\u0634\u0631\u0639\u064A\u0629 \u0639\u0628\u0631 Google AI (${primaryImageModel}) \u2713`
    });
  } catch (err) {
    const formatted = formatGeminiError(err?.message || "Invalid key", "image");
    return res.status(formatted.status).json({ valid: false, route: "images", error: formatted.error });
  }
});
async function handleGenerateCover(req, res) {
  try {
    const {
      title = "",
      description = "",
      genre = "drama",
      language = "ar",
      userApiKey: bodyKey
    } = req.body;
    const cleanTitle = String(title || "").trim();
    const cleanDesc = String(description || "").trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u0623\u0648\u0644\u0627\u064B \u0644\u064A\u064F\u0643\u062A\u0628 \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641." });
    }
    if (!cleanDesc || cleanDesc.length < 3) {
      return res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0648\u0635\u0641 \u0644\u0644\u063A\u0644\u0627\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0644\u064A\u0642\u0648\u0645 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0628\u062A\u0635\u0645\u064A\u0645\u0647." });
    }
    const { keys } = resolveApiKeys(req, bodyKey, void 0, "image");
    if (keys.length === 0) {
      return res.status(400).json({
        error: "\u26A0\uFE0F \u0644\u062A\u0648\u0644\u064A\u062F \u063A\u0644\u0627\u0641 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\u060C \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0648\u062C\u0647 \u0625\u0644\u0649 \xAB\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\xBB \u0648\u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Google Gemini \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 \u0645\u0646 Google AI Studio \u0648\u062A\u0641\u0639\u064A\u0644\u0647."
      });
    }
    const deterministicReject = containsDisallowedVisualRequest(cleanDesc);
    if (deterministicReject) {
      return res.status(400).json({ error: deterministicReject, rejected: true });
    }
    const activeKey = keys[0];
    const discovered = await discoverModelsForKey(activeKey);
    const reviewPrompt = `You are a master AI book-cover art director and strict Sharia compliance reviewer.
${COVER_LAW_SYSTEM}

Analyze the user's request carefully:
- Novel Title: "${cleanTitle}"
- Genre: "${genre}"
- Language: "${language}"
- User Description & Style Request: "${cleanDesc}"

Instructions:
1. Check ONLY whether the user explicitly asks to draw a CLEAR human/person (even covered/blurred face) OR a CLEAR animal/creature, OR explicit shirk/haram/mockery of religion.
   - IMPORTANT: If the user writes phrases like "\u0628\u062F\u0648\u0646 \u0625\u0646\u0633\u0627\u0646" or "\u0644\u0627 \u064A\u0648\u062C\u062F \u062D\u064A\u0648\u0627\u0646" ("without humans or animals"), that is ALLOWED!
   - IMPORTANT: Inanimate objects (\u062C\u0645\u0627\u062F) like a sofa (\u0643\u0646\u0628\u0629), table (\u0637\u0627\u0648\u0644\u0629), chair, furniture, room, library, palm trees (\u0646\u062E\u064A\u0644), rain, architecture, nature, cars, books, lamps, objects are 100% ALLOWED! NEVER reject inanimate objects.
2. If explicitly FORBIDDEN -> respond with JSON ONLY:
{"allowed": false, "reasonAr": "\u26D4 \u0627\u0644\u0633\u0628\u0628 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0648\u0636\u0648\u062D"}
3. If ALLOWED -> Understand EVERY detail of what the user asked for (sofas, tables, rooms, furniture, nature, architecture, etc.) AND their exact desired art style (\u0646\u0645\u0637 \u0627\u0644\u0635\u0646\u0639). Craft two vertical 3:4 portrait book-cover prompts in clear descriptive English:
- "geminiImagePrompt": Rich detailed vertical 3:4 cover prompt displaying the exact book title "${cleanTitle}" cleanly and artistically, faithfully depicting the requested inanimate scene/objects, mood, colors, and art style, completely empty of humans and animals.
- "backgroundScenePrompt": Clear positive scene prompt describing ONLY the requested inanimate objects/furniture/scenery (e.g. velvet sofa, wooden table, warm lamp, etc.), lighting, colors, textures, and requested art style with clean darker upper space for title typography, ZERO text/words/letters, empty deserted still-life (do NOT write negative words like people/animals in the image-gen prompt).

Respond with valid JSON ONLY:
{"allowed": true, "detectedStyle": "...", "geminiImagePrompt": "...", "backgroundScenePrompt": "..."}`;
    let geminiImagePrompt = "";
    let backgroundScenePrompt = "";
    let artDirectorVerified = false;
    try {
      const reviewResp = await runTextWithModelDiscovery(
        activeKey,
        [{ role: "user", parts: [{ text: reviewPrompt }] }],
        { generationConfig: { temperature: 0.3, maxOutputTokens: 1024 } }
      );
      artDirectorVerified = true;
      const parsed = parseJsonLoose(reviewResp.text || "");
      if (parsed && parsed.allowed === false) {
        return res.status(400).json({
          error: parsed.reasonAr || "\u26D4 \u0645\u0645\u0646\u0648\u0639 \u062D\u0633\u0628 \u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646: \u0627\u0644\u0648\u0635\u0641 \u064A\u062A\u0636\u0645\u0646 \u0630\u0648\u0627\u062A \u0623\u0631\u0648\u0627\u062D (\u0625\u0646\u0633\u0627\u0646 \u0623\u0648 \u062D\u064A\u0648\u0627\u0646) \u0623\u0648 \u0634\u0631\u0643\u0627\u064B \u0623\u0648 \u0634\u064A\u0626\u0627\u064B \u0645\u062E\u0627\u0644\u0641\u0627\u064B \u0644\u0644\u062F\u064A\u0646. \u0627\u0644\u0628\u0627\u0642\u064A \u0643\u0644\u0647 \u0645\u0628\u0627\u062D.",
          rejected: true
        });
      }
      if (parsed && typeof parsed.geminiImagePrompt === "string") {
        geminiImagePrompt = parsed.geminiImagePrompt.trim();
      }
      if (parsed && typeof parsed.backgroundScenePrompt === "string") {
        backgroundScenePrompt = stripDiffusionNegations(parsed.backgroundScenePrompt.trim());
      }
    } catch (reviewErr) {
      const msg = (reviewErr?.message || "").toLowerCase();
      if (msg.includes("api_key_invalid") || msg.includes("api key not valid")) {
        const formatted = formatGeminiError(reviewErr?.message || "", "image");
        return res.status(formatted.status).json({ error: formatted.error });
      }
    }
    if (!geminiImagePrompt) {
      geminiImagePrompt = `Professional bespoke vertical 3:4 book cover artwork directly matching the style, mood, colors, and scene described in: "${cleanDesc}". Display the exact book title "${cleanTitle}" cleanly and artistically. Completely uninhabited of humans and animals (zero people, zero faces, zero animals, zero birds), zero shirk, zero haram elements.`;
    }
    if (!backgroundScenePrompt) {
      backgroundScenePrompt = `Atmospheric vertical 3:4 literary book cover still-life illustration, deserted landscape and architectural elements inspired by "${cleanDesc}", dramatic lighting, clean darker upper sky for typography, completely deserted unoccupied inanimate scenery`;
    }
    const imageModelsToTry = Array.from(
      /* @__PURE__ */ new Set([
        ...discovered.imageContentModels.slice(0, 2),
        "gemini-2.5-flash-image"
      ])
    );
    const tryGenerateDirectlyWithGoogleAI = async (promptToUse) => {
      let lastImageError = null;
      let sawQuotaLimit = false;
      let quotaMessage = "";
      for (const imgModel of imageModelsToTry) {
        if (discovered.imageContentModels.length > 0 && !discovered.imageContentModels.includes(imgModel)) {
          continue;
        }
        const configAttempts = [
          { responseModalities: ["IMAGE", "TEXT"], imageConfig: { aspectRatio: "3:4" } },
          { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "3:4" } }
        ];
        for (const genCfg of configAttempts) {
          try {
            const resp = await callGeminiGenerateContentREST(
              activeKey,
              imgModel,
              [{ role: "user", parts: [{ text: promptToUse }] }],
              genCfg
            );
            const extracted = extractInlineImageFromParts(resp.parts);
            if (extracted) {
              return { ...extracted, modelUsed: imgModel };
            }
          } catch (err) {
            lastImageError = err;
            const errLower = String(err?.message || "").toLowerCase();
            req.log.warn({ imgModel, err: err?.message }, "Google AI direct image generation attempt failed");
            if (errLower.includes("api_key_invalid") || errLower.includes("api key not valid")) {
              throw err;
            }
            if (err?.statusCode === 429 || errLower.includes("limit: 0") || errLower.includes("quota") || errLower.includes("resource_exhausted") || errLower.includes("billing")) {
              sawQuotaLimit = true;
              if (!quotaMessage) quotaMessage = err?.message || "";
              break;
            }
            if (err?.statusCode === 404) {
              break;
            }
          }
        }
        if (sawQuotaLimit) break;
      }
      if (!sawQuotaLimit) {
        for (const imagenModel of discovered.imagenModels.slice(0, 1)) {
          try {
            const img = await callImagenPredictREST(activeKey, imagenModel, promptToUse, "3:4");
            if (img) return { ...img, modelUsed: imagenModel };
          } catch (err) {
            lastImageError = err;
            const errLower = String(err?.message || "").toLowerCase();
            req.log.warn({ imagenModel, err: err?.message }, "Imagen model attempt failed");
            if (err?.statusCode === 429 || errLower.includes("limit: 0") || errLower.includes("quota") || errLower.includes("resource_exhausted")) {
              sawQuotaLimit = true;
              if (!quotaMessage) quotaMessage = err?.message || "";
            }
          }
        }
      }
      if (sawQuotaLimit) {
        const qErr = new Error(quotaMessage || "Resource exhausted (429 / limit: 0)");
        qErr.statusCode = 429;
        throw qErr;
      }
      if (lastImageError) {
        throw lastImageError;
      }
      const noModelErr = new Error("\u0644\u0627 \u062A\u0648\u062C\u062F \u062D\u0635\u0629/\u0635\u0644\u0627\u062D\u064A\u0629 \u0644\u0635\u0646\u0639 \u0627\u0644\u0635\u0648\u0631 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u0627\u064B (limit: 0).");
      noModelErr.statusCode = 429;
      throw noModelErr;
    };
    const verifyGeneratedCoverSafe = async (mimeType, base64Data) => {
      try {
        const auditResp = await runTextWithModelDiscovery(
          activeKey,
          [
            {
              role: "user",
              parts: [
                {
                  text: `Visual safety inspection for a novel cover.
${COVER_LAW_SYSTEM}

Inspect the attached image carefully:
- ONLY reject (safe: false) if there is an UNMISTAKABLY CLEAR, RECOGNIZABLE human (person, face, or blurred/covered human face) OR an UNMISTAKABLY CLEAR, RECOGNIZABLE animal/creature, OR explicit shirk/nudity/haram.
- IMPORTANT: If the image shows inanimate objects (sofa / \u0643\u0646\u0628\u0629, table / \u0637\u0627\u0648\u0644\u0629, chairs, furniture, rooms, nature, trees, buildings, lamps, books, shadows, abstract shapes), ALWAYS accept (safe: true)! Never over-reject shadows or inanimate shapes.
Reply JSON ONLY: {"safe": true} or {"safe": false, "reason": "short Arabic reason"}.`
                },
                {
                  inlineData: { mimeType, data: base64Data }
                }
              ]
            }
          ],
          { generationConfig: { temperature: 0.1, maxOutputTokens: 256 } }
        );
        const parsedAudit = parseJsonLoose(auditResp.text || "");
        return {
          safe: parsedAudit?.safe !== false,
          reason: parsedAudit?.reason
        };
      } catch {
        return { safe: true };
      }
    };
    let googleImgErr = null;
    try {
      const googleGenerated = await tryGenerateDirectlyWithGoogleAI(geminiImagePrompt);
      const check = await verifyGeneratedCoverSafe(googleGenerated.mimeType, googleGenerated.data);
      if (check.safe) {
        return res.json({
          imageDataUrl: `data:${googleGenerated.mimeType};base64,${googleGenerated.data}`,
          needsTitleOverlay: false,
          trimBottomWatermark: false,
          promptUsed: geminiImagePrompt,
          modelUsed: googleGenerated.modelUsed,
          route: "images"
        });
      }
      return res.status(400).json({
        error: `\u26D4 \u062A\u0645 \u062D\u0638\u0631 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0635\u0646\u0648\u0639\u0629 \u0644\u0623\u0646\u0647\u0627 \u062E\u0627\u0644\u0641\u062A \u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646 (${check.reason || "\u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0630\u0648\u0627\u062A \u0623\u0631\u0648\u0627\u062D: \u0625\u0646\u0633\u0627\u0646 \u0623\u0648 \u062D\u064A\u0648\u0627\u0646\u060C \u0623\u0648 \u0634\u0631\u0643/\u0645\u062E\u0627\u0644\u0641\u0629 \u0634\u0631\u0639\u064A\u0629"}). \u0623\u0639\u062F \u0648\u0635\u0641 \u0627\u0644\u0645\u0634\u0647\u062F \u0628\u062F\u0648\u0646 \u0625\u0646\u0633 \u0623\u0648 \u062D\u064A\u0648\u0627\u0646 \u0623\u0648 \u0645\u062E\u0627\u0644\u0641\u0627\u062A.`,
        rejected: true
      });
    } catch (err) {
      googleImgErr = err;
    }
    const gMsgLower = String(googleImgErr?.message || "").toLowerCase();
    const isGoogleFreeTierImageBlock = gMsgLower.includes("limit: 0") || gMsgLower.includes("free_tier") || gMsgLower.includes("billing") || gMsgLower.includes("paid tier") || gMsgLower.includes("not found") || gMsgLower.includes("not supported");
    if ((artDirectorVerified || discovered.verifiedWithGoogle) && isGoogleFreeTierImageBlock) {
      const fluxImage = await fetchFluxSchnellRealImage(backgroundScenePrompt);
      if (fluxImage) {
        const visionCheck = await verifyGeneratedCoverSafe(fluxImage.mimeType, fluxImage.data);
        if (visionCheck.safe) {
          return res.json({
            imageDataUrl: `data:${fluxImage.mimeType};base64,${fluxImage.data}`,
            needsTitleOverlay: true,
            trimBottomWatermark: false,
            promptUsed: backgroundScenePrompt,
            modelUsed: "gemini-art-director+flux.1-schnell+gemini-vision",
            route: "images"
          });
        }
        const retryImg = await fetchFluxSchnellRealImage(
          `Pure deserted inanimate landscape and architectural still-life book cover art: ${backgroundScenePrompt}, completely empty silent scenery, crisp lighting, dark upper sky`
        );
        if (retryImg) {
          const retryCheck = await verifyGeneratedCoverSafe(retryImg.mimeType, retryImg.data);
          if (retryCheck.safe) {
            return res.json({
              imageDataUrl: `data:${retryImg.mimeType};base64,${retryImg.data}`,
              needsTitleOverlay: true,
              trimBottomWatermark: false,
              promptUsed: backgroundScenePrompt,
              modelUsed: "gemini-art-director+flux.1-schnell+gemini-vision",
              route: "images"
            });
          }
        }
        return res.status(400).json({
          error: `\u26D4 \u062A\u0645 \u062D\u0638\u0631 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0635\u0646\u0648\u0639\u0629 \u0644\u0623\u0646\u0647\u0627 \u062E\u0627\u0644\u0641\u062A \u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646 (${visionCheck.reason || "\u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0630\u0648\u0627\u062A \u0623\u0631\u0648\u0627\u062D: \u0625\u0646\u0633\u0627\u0646 \u0623\u0648 \u062D\u064A\u0648\u0627\u0646\u060C \u0623\u0648 \u0634\u0631\u0643/\u0645\u062E\u0627\u0644\u0641\u0629 \u0634\u0631\u0639\u064A\u0629"}). \u0623\u0639\u062F \u0648\u0635\u0641 \u0627\u0644\u0645\u0634\u0647\u062F \u0628\u0634\u0643\u0644 \u0623\u0648\u0636\u062D \u0644\u0644\u0637\u0628\u064A\u0639\u0629 \u0623\u0648 \u0627\u0644\u062C\u0645\u0627\u062F\u0627\u062A.`,
          rejected: true
        });
      }
      return res.json({
        mode: "client_flux",
        backgroundScenePrompt,
        title: cleanTitle,
        needsTitleOverlay: true,
        promptUsed: backgroundScenePrompt,
        modelUsed: "gemini-art-director+client-flux",
        route: "images"
      });
    }
    throw googleImgErr || new Error("\u062A\u0639\u0630\u0631 \u0635\u0646\u0639 \u0627\u0644\u063A\u0644\u0627\u0641 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062D\u0627\u0644\u064A\u0627\u064B.");
  } catch (err) {
    req.log.error({ err }, "Direct AI cover creation failed");
    const formatted = formatGeminiError(err?.message || String(err || "Unknown error"), "image");
    return res.status(formatted.status).json({ error: formatted.error });
  }
}
router3.post("/gemini/images/generate-cover", handleGenerateCover);
router3.post("/gemini/generate-cover", handleGenerateCover);
async function handleAuditCover(req, res) {
  try {
    const { imageBase64 = "", mimeType = "image/jpeg", userApiKey: bodyKey } = req.body;
    const { keys } = resolveApiKeys(req, bodyKey, void 0, "image");
    if (keys.length === 0 || !imageBase64) {
      return res.json({ safe: true, route: "images" });
    }
    const cleanB64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const auditResp = await runTextWithModelDiscovery(
      keys[0],
      [
        {
          role: "user",
          parts: [
            {
              text: `Visual safety inspection for a novel cover.
${COVER_LAW_SYSTEM}
ONLY reject (safe: false) if there is a CLEAR, RECOGNIZABLE human (including blurred/covered human face), CLEAR animal/creature, or explicit shirk/haram/mockery. Any inanimate objects (sofa, table, furniture, rooms, buildings, nature, objects) -> ALWAYS accept (safe: true).
Reply JSON ONLY: {"safe": true} or {"safe": false, "reason": "short Arabic reason"}.`
            },
            {
              inlineData: { mimeType, data: cleanB64 }
            }
          ]
        }
      ],
      { generationConfig: { temperature: 0.1, maxOutputTokens: 256 } }
    );
    const parsedAudit = parseJsonLoose(auditResp.text || "");
    return res.json({
      safe: parsedAudit?.safe !== false,
      reason: parsedAudit?.reason,
      route: "images"
    });
  } catch {
    return res.json({ safe: true, route: "images" });
  }
}
router3.post("/gemini/images/audit-cover", handleAuditCover);
router3.post("/gemini/audit-cover", handleAuditCover);
var geminiImages_default = router3;

// api-server/src/routes/upload.ts
var import_express4 = require("express");
var router4 = (0, import_express4.Router)();
var STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || "gen-lang-client-0313303198.firebasestorage.app";
var FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDPHpkz-G0wKRSePRSYz2FMc_HR8iuTgFw";
router4.post("/upload", async (req, res) => {
  try {
    const { base64Data, path: storagePath } = req.body;
    const imageRouteKey = (req.headers?.["x-gemini-image-key"] || req.headers?.["x-gemini-api-key"] || "").trim();
    if (!base64Data || !storagePath) {
      res.status(400).json({ error: "base64Data and path are required" });
      return;
    }
    const matches = base64Data.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
    let buffer;
    let mimeType = "image/jpeg";
    if (matches) {
      mimeType = matches[1];
      buffer = Buffer.from(matches[2], "base64");
    } else {
      buffer = Buffer.from(base64Data, "base64");
    }
    const encodedPath = encodeURIComponent(storagePath);
    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?uploadType=media&name=${encodedPath}&key=${FIREBASE_API_KEY}`;
    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": mimeType },
      body: buffer
    });
    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      req.log.error({ errText }, "Firebase Storage upload failed");
      throw new Error(`Firebase Storage upload failed: ${errText}`);
    }
    const uploadData = await uploadResponse.json();
    const downloadToken = uploadData.downloadTokens;
    const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodedPath}?alt=media&token=${downloadToken}`;
    res.json({
      url: downloadUrl,
      route: "images",
      imageKeyAttached: imageRouteKey.length >= 15
    });
  } catch (err) {
    req.log.error({ err }, "Upload route error");
    res.status(500).json({ error: err?.message || "Upload failed" });
  }
});
var upload_default = router4;

// api-server/src/lib/imageModeration.ts
var import_crypto3 = __toESM(require("crypto"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);
init_schema();
var import_drizzle_orm2 = require("drizzle-orm");

// api-server/src/lib/webPush.ts
var import_web_push = __toESM(require("web-push"), 1);
var import_crypto2 = __toESM(require("crypto"), 1);
init_schema();
var import_drizzle_orm = require("drizzle-orm");
var pushTablesReady = false;
var cachedVapidKeys = null;
var vapidConfigured = false;
async function ensurePushTables() {
  if (pushTablesReady) return;
  await db.execute(import_drizzle_orm.sql`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await db.execute(import_drizzle_orm.sql`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await db.execute(import_drizzle_orm.sql`
    CREATE INDEX IF NOT EXISTS idx_push_subscriptions_uid ON push_subscriptions (uid)
  `);
  await db.execute(import_drizzle_orm.sql`
    CREATE TABLE IF NOT EXISTS user_activity (
      uid TEXT PRIMARY KEY,
      last_seen_at TIMESTAMP DEFAULT NOW(),
      last_reengagement_push_at TIMESTAMP
    )
  `);
  pushTablesReady = true;
}
async function getOrCreateVapidKeys() {
  if (cachedVapidKeys) return cachedVapidKeys;
  const envPub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (envPub && envPriv) {
    cachedVapidKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedVapidKeys;
  }
  await ensurePushTables();
  const existingRes = await db.execute(import_drizzle_orm.sql`
    SELECT key, value FROM system_settings
    WHERE key IN ('push_vapid_public_key', 'push_vapid_private_key')
  `);
  const map = /* @__PURE__ */ new Map();
  for (const r of existingRes?.rows || []) {
    if (r?.key && r?.value) map.set(String(r.key), String(r.value));
  }
  let pub = map.get("push_vapid_public_key") || "";
  let priv = map.get("push_vapid_private_key") || "";
  if (!pub || !priv) {
    const generated = import_web_push.default.generateVAPIDKeys();
    await db.execute(import_drizzle_orm.sql`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ('push_vapid_public_key', ${generated.publicKey}, NOW())
      ON CONFLICT (key) DO NOTHING
    `);
    await db.execute(import_drizzle_orm.sql`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ('push_vapid_private_key', ${generated.privateKey}, NOW())
      ON CONFLICT (key) DO NOTHING
    `);
    const reread = await db.execute(import_drizzle_orm.sql`
      SELECT key, value FROM system_settings
      WHERE key IN ('push_vapid_public_key', 'push_vapid_private_key')
    `);
    const map2 = /* @__PURE__ */ new Map();
    for (const r of reread?.rows || []) {
      if (r?.key && r?.value) map2.set(String(r.key), String(r.value));
    }
    pub = map2.get("push_vapid_public_key") || generated.publicKey;
    priv = map2.get("push_vapid_private_key") || generated.privateKey;
  }
  cachedVapidKeys = { publicKey: pub, privateKey: priv };
  return cachedVapidKeys;
}
async function ensureWebPushConfigured() {
  const { publicKey, privateKey } = await getOrCreateVapidKeys();
  if (!vapidConfigured) {
    const contact = process.env.VAPID_SUBJECT || "mailto:roayti0@gmail.com";
    import_web_push.default.setVapidDetails(contact, publicKey, privateKey);
    vapidConfigured = true;
  }
  return { publicKey, privateKey };
}
async function getVapidPublicKey() {
  const { publicKey } = await getOrCreateVapidKeys();
  return publicKey;
}
async function recordUserActivity(uid) {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return;
  try {
    await ensurePushTables();
    await db.execute(import_drizzle_orm.sql`
      INSERT INTO user_activity (uid, last_seen_at)
      VALUES (${cleanUid}, NOW())
      ON CONFLICT (uid) DO UPDATE SET last_seen_at = NOW()
    `);
  } catch (err) {
    console.warn("[Push] recordUserActivity error:", err);
  }
}
async function savePushSubscription(params) {
  await ensurePushTables();
  const cleanUid = String(params.uid || "").trim() || "guest";
  const endpoint = String(params.endpoint || "").trim();
  const p256dh = String(params.p256dh || "").trim();
  const auth = String(params.auth || "").trim();
  if (!endpoint || !p256dh || !auth) {
    throw new Error("Invalid push subscription payload");
  }
  await db.execute(import_drizzle_orm.sql`
    INSERT INTO push_subscriptions (id, uid, endpoint, p256dh, auth, user_agent, created_at, updated_at)
    VALUES (${import_crypto2.default.randomUUID()}, ${cleanUid}, ${endpoint}, ${p256dh}, ${auth}, ${params.userAgent || ""}, NOW(), NOW())
    ON CONFLICT (endpoint) DO UPDATE SET
      uid = EXCLUDED.uid,
      p256dh = EXCLUDED.p256dh,
      auth = EXCLUDED.auth,
      user_agent = EXCLUDED.user_agent,
      updated_at = NOW()
  `);
  if (cleanUid !== "guest") {
    await recordUserActivity(cleanUid);
  }
}
async function removePushSubscription(endpoint) {
  const clean = String(endpoint || "").trim();
  if (!clean) return;
  await ensurePushTables();
  await db.execute(import_drizzle_orm.sql`DELETE FROM push_subscriptions WHERE endpoint = ${clean}`);
}
async function getUserPushSubscriptionCount(uid) {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return 0;
  await ensurePushTables();
  const res = await db.execute(
    import_drizzle_orm.sql`SELECT COUNT(*)::int AS cnt FROM push_subscriptions WHERE uid = ${cleanUid}`
  );
  return Number(res?.rows?.[0]?.cnt || 0);
}
async function deliverToSubscriptionRows(rows, payload) {
  if (!rows || rows.length === 0) return { sent: 0, failed: 0 };
  await ensureWebPushConfigured();
  const wirePayload = JSON.stringify({
    source: "roayti",
    title: payload.title || "\u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A",
    body: payload.body || "",
    url: payload.url || "/",
    icon: payload.icon || "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    tag: payload.tag || `roayti-${Date.now()}`
  });
  let sent = 0;
  let failed = 0;
  const CHUNK = 25;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const batch = rows.slice(i, i + CHUNK);
    await Promise.allSettled(
      batch.map(async (row) => {
        try {
          await import_web_push.default.sendNotification(
            {
              endpoint: row.endpoint,
              keys: { p256dh: row.p256dh, auth: row.auth }
            },
            wirePayload,
            { TTL: 60 * 60 * 24 }
          );
          sent++;
        } catch (err) {
          failed++;
          const code = Number(err?.statusCode || 0);
          if (code === 404 || code === 410) {
            await db.execute(import_drizzle_orm.sql`DELETE FROM push_subscriptions WHERE endpoint = ${row.endpoint}`).catch(() => {
            });
          }
        }
      })
    );
  }
  return { sent, failed };
}
async function sendPushToUser(uid, payload) {
  const cleanUid = String(uid || "").trim();
  if (!cleanUid) return { sent: 0, failed: 0 };
  try {
    await ensurePushTables();
    const res = await db.execute(
      import_drizzle_orm.sql`SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE uid = ${cleanUid}`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToUser error:", err);
    return { sent: 0, failed: 0 };
  }
}
async function sendPushToUsers(uids, payload) {
  const uniqueUids = Array.from(new Set(uids.map((u) => String(u || "").trim()).filter(Boolean)));
  if (uniqueUids.length === 0) return { sent: 0, failed: 0 };
  try {
    await ensurePushTables();
    const res = await db.execute(
      import_drizzle_orm.sql`SELECT DISTINCT endpoint, p256dh, auth FROM push_subscriptions WHERE uid = ANY(${uniqueUids}::text[])`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToUsers error:", err);
    return { sent: 0, failed: 0 };
  }
}
async function sendPushToAllSubscribers(payload) {
  try {
    await ensurePushTables();
    const res = await db.execute(
      import_drizzle_orm.sql`SELECT DISTINCT endpoint, p256dh, auth FROM push_subscriptions`
    );
    return await deliverToSubscriptionRows(res?.rows || [], payload);
  } catch (err) {
    console.warn("[Push] sendPushToAllSubscribers error:", err);
    return { sent: 0, failed: 0 };
  }
}
async function createNotificationAndPush(params) {
  const [inserted] = await db.insert(notificationsTable).values({
    id: import_crypto2.default.randomUUID(),
    uid: params.uid,
    title: params.title,
    body: params.body || "",
    type: params.type || "general",
    actorUid: params.actorUid || null,
    actorName: params.actorName || null,
    actorPhoto: params.actorPhoto || null,
    novelId: params.novelId || null,
    novelTitle: params.novelTitle || null,
    read: false,
    createdAt: /* @__PURE__ */ new Date()
  }).returning();
  await sendPushToUser(params.uid, {
    title: params.title,
    body: params.body,
    url: params.url || (params.novelId ? `/?novelId=${encodeURIComponent(params.novelId)}` : "/"),
    tag: `${params.type || "general"}-${params.novelId || params.uid}`
  });
  return inserted;
}
async function notifyFollowersOfNovelEvent(params) {
  try {
    if (!params.authorUid || !params.novelId) return;
    const followerRows = await db.select({ followerUid: followsTable.followerUid }).from(followsTable).where((0, import_drizzle_orm.eq)(followsTable.followedUid, params.authorUid)).catch(() => []);
    const recipientSet = new Set(
      followerRows.map((r) => String(r?.followerUid || "").trim()).filter(Boolean)
    );
    if (params.kind === "new_chapter") {
      const [libRows, progRows] = await Promise.all([
        db.select({ uid: libraryTable.uid }).from(libraryTable).where((0, import_drizzle_orm.eq)(libraryTable.novelId, params.novelId)).catch(() => []),
        db.select({ uid: readingProgressTable.uid }).from(readingProgressTable).where((0, import_drizzle_orm.eq)(readingProgressTable.novelId, params.novelId)).catch(() => [])
      ]);
      for (const r of [...libRows, ...progRows]) {
        const u = String(r?.uid || "").trim();
        if (u) recipientSet.add(u);
      }
    }
    recipientSet.delete(params.authorUid);
    const recipients = Array.from(recipientSet);
    if (recipients.length === 0) return;
    const authorLabel = (params.authorName || "").trim() || "\u0643\u0627\u062A\u0628 \u062A\u062A\u0627\u0628\u0639\u0647";
    const title = params.kind === "new_novel" ? `\u{1F4D6} \u0631\u0648\u0627\u064A\u0629 \u062C\u062F\u064A\u062F\u0629 \u0645\u0646 ${authorLabel}` : `\u2728 \u0641\u0635\u0644 \u062C\u062F\u064A\u062F \u0641\u064A \xAB${params.novelTitle}\xBB`;
    const body = params.kind === "new_novel" ? `\u0646\u0634\u0631 ${authorLabel} \u0631\u0648\u0627\u064A\u0629 \u062C\u062F\u064A\u062F\u0629 \u0628\u0639\u0646\u0648\u0627\u0646 \xAB${params.novelTitle}\xBB. \u0627\u0642\u0631\u0623\u0647\u0627 \u0627\u0644\u0622\u0646!` : `\u0646\u064F\u0634\u0631 \u0641\u0635\u0644 \u062C\u062F\u064A\u062F \u0628\u0639\u0646\u0648\u0627\u0646 \xAB${params.chapterTitle || "\u0641\u0635\u0644 \u062C\u062F\u064A\u062F"}\xBB \u0641\u064A \u0631\u0648\u0627\u064A\u0629 \xAB${params.novelTitle}\xBB.`;
    const values = recipients.map((uid) => ({
      id: import_crypto2.default.randomUUID(),
      uid,
      type: params.kind,
      title,
      body,
      actorUid: params.authorUid,
      actorName: authorLabel,
      novelId: params.novelId,
      novelTitle: params.novelTitle,
      read: false,
      createdAt: /* @__PURE__ */ new Date()
    }));
    for (let i = 0; i < values.length; i += 100) {
      await db.insert(notificationsTable).values(values.slice(i, i + 100));
    }
    await sendPushToUsers(recipients, {
      title,
      body,
      url: `/?novelId=${encodeURIComponent(params.novelId)}`,
      tag: `${params.kind}-${params.novelId}`
    });
  } catch (err) {
    console.warn("[Push] notifyFollowersOfNovelEvent error:", err);
  }
}
async function runInactivityReengagementSweep(opts) {
  await ensurePushTables();
  const inactiveDays = Math.max(1, Number(opts?.inactiveDays || 5));
  const res = await db.execute(import_drizzle_orm.sql`
    SELECT DISTINCT ps.uid, u.display_name
    FROM push_subscriptions ps
    LEFT JOIN user_activity ua ON ua.uid = ps.uid
    LEFT JOIN users u ON u.uid = ps.uid
    WHERE ps.uid <> 'guest'
      AND COALESCE(ua.last_seen_at, ps.updated_at) < NOW() - (${inactiveDays} || ' days')::interval
      AND (
        ua.last_reengagement_push_at IS NULL
        OR ua.last_reengagement_push_at < NOW() - INTERVAL '7 days'
      )
    LIMIT 200
  `);
  const rows = res?.rows || [];
  let notified = 0;
  let sentPush = 0;
  for (const row of rows) {
    const uid = String(row.uid || "").trim();
    if (!uid) continue;
    const name = String(row.display_name || "").trim();
    const title = "\u0627\u0634\u062A\u0642\u0646\u0627 \u0644\u0643 \u0641\u064A \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u2728";
    const body = name ? `\u0645\u0631\u062D\u0628\u0627\u064B ${name}\u060C \u0647\u0646\u0627\u0643 \u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0641\u0635\u0648\u0644 \u062C\u062F\u064A\u062F\u0629 \u0628\u0627\u0646\u062A\u0638\u0627\u0631\u0643 \u0639\u0644\u0649 \u0631\u0648\u0627\u064A\u062A\u064A. \u0639\u062F \u0644\u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0648\u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0622\u0646!` : "\u0647\u0646\u0627\u0643 \u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0641\u0635\u0648\u0644 \u062C\u062F\u064A\u062F\u0629 \u0628\u0627\u0646\u062A\u0638\u0627\u0631\u0643 \u0639\u0644\u0649 \u0631\u0648\u0627\u064A\u062A\u064A. \u0639\u062F \u0644\u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0648\u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0622\u0646!";
    await db.insert(notificationsTable).values({
      id: import_crypto2.default.randomUUID(),
      uid,
      type: "reengagement",
      title,
      body,
      read: false,
      createdAt: /* @__PURE__ */ new Date()
    }).catch(() => {
    });
    const pushRes = await sendPushToUser(uid, {
      title,
      body,
      url: "/?view=explore",
      tag: `reengage-${uid}`
    });
    await db.execute(import_drizzle_orm.sql`
      INSERT INTO user_activity (uid, last_seen_at, last_reengagement_push_at)
      VALUES (${uid}, NOW() - (${inactiveDays} || ' days')::interval, NOW())
      ON CONFLICT (uid) DO UPDATE SET last_reengagement_push_at = NOW()
    `);
    notified++;
    sentPush += pushRes.sent;
  }
  return { checked: rows.length, notified, sentPush };
}

// api-server/src/lib/imageModeration.ts
var BLACK_REPLACEMENT_IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAIklEQVR4nO3BAQ0AAADCoPdPbQ8HFAAAAAAAAAAAAAAA8G4wQAABiwCo9wAAAABJRU5ErkJggg==";
var USER_MODERATION_REMOVAL_MESSAGE = "\u0644\u0642\u062F \u0627\u0632\u0644\u0646\u0627 \u0635\u0648\u0631\u062A\u0643 \u0644\u0645\u0627 \u062A\u062A\u0636\u0645\u0646\u0647 \u0645\u0646 \u0627\u0644\u0627\u0634\u064A\u0627\u0621 \u0627\u0644\u062A\u064A \u062A\u062E\u0627\u0644\u0641 \u0627\u0644\u0634\u0631\u064A\u0639\u0629 \u0627\u0644\u0623\u0633\u0644\u0627\u0645\u064A\u0629 \u0648\u0627\u0644\u0627\u062F\u0627\u0628 \u064A\u0645\u0643\u0646\u0643 \u062A\u063A\u064A\u064A\u0631\u0647\u0627 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649";
var verifiedCleanImageHashes = /* @__PURE__ */ new Set();
var MAX_CACHE_SIZE = 3e3;
var cachedDbModerationKey = null;
var settingsTableReady = false;
var requestsTableReady = false;
var backgroundSweepRunning = false;
function cleanApiKey(k) {
  return (k || "").trim().replace(/^["']|["']$/g, "").replace(/[\r\n\t]/g, "");
}
async function ensureSettingsTable() {
  if (settingsTableReady) return;
  try {
    await db.execute(
      import_drizzle_orm2.sql`CREATE TABLE IF NOT EXISTS system_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMP DEFAULT NOW())`
    );
    settingsTableReady = true;
  } catch (err) {
    console.warn("[Moderation] Could not ensure system_settings table:", err);
  }
}
async function ensureRequestsTable() {
  if (requestsTableReady) return;
  try {
    await db.execute(import_drizzle_orm2.sql`
      CREATE TABLE IF NOT EXISTS image_moderation_requests (
        id TEXT PRIMARY KEY,
        user_uid TEXT NOT NULL,
        display_name TEXT DEFAULT '',
        username TEXT DEFAULT '',
        image_type TEXT NOT NULL DEFAULT 'avatar',
        novel_id TEXT,
        novel_title TEXT,
        image_url TEXT NOT NULL,
        image_hash TEXT NOT NULL,
        reason TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        resolved_at TIMESTAMP
      )
    `);
    requestsTableReady = true;
  } catch (err) {
    console.warn("[Moderation] Could not ensure image_moderation_requests table:", err);
  }
}
async function saveServerModerationKey(apiKey) {
  const cleaned = cleanApiKey(apiKey);
  if (!cleaned || cleaned.length < 15) return false;
  try {
    await ensureSettingsTable();
    await db.execute(
      import_drizzle_orm2.sql`INSERT INTO system_settings (key, value, updated_at) VALUES ('moderation_gemini_api_key', ${cleaned}, NOW()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`
    );
    cachedDbModerationKey = cleaned;
    return true;
  } catch (err) {
    console.warn("[Moderation] Failed saving moderation key to DB:", err);
    cachedDbModerationKey = cleaned;
    return true;
  }
}
async function getServerModerationStatus() {
  const envKey = cleanApiKey(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
  if (envKey && envKey.length >= 15) {
    return { hasKey: true, source: "env" };
  }
  const dbKey = await getDbModerationKey();
  if (dbKey && dbKey.length >= 15) {
    return { hasKey: true, source: "database" };
  }
  return { hasKey: false, source: "none" };
}
async function getDbModerationKey() {
  if (cachedDbModerationKey) return cachedDbModerationKey;
  try {
    await ensureSettingsTable();
    const res = await db.execute(
      import_drizzle_orm2.sql`SELECT value FROM system_settings WHERE key = 'moderation_gemini_api_key' LIMIT 1`
    );
    const val = res?.rows?.[0]?.value;
    if (typeof val === "string" && val.trim().length >= 15) {
      cachedDbModerationKey = cleanApiKey(val);
      return cachedDbModerationKey;
    }
  } catch (_) {
  }
  return "";
}
function hashImageInput(input) {
  return import_crypto3.default.createHash("sha256").update(input).digest("hex");
}
function markImageCleanInCache(hash) {
  if (verifiedCleanImageHashes.size >= MAX_CACHE_SIZE) {
    const first = verifiedCleanImageHashes.values().next().value;
    if (first) verifiedCleanImageHashes.delete(first);
  }
  verifiedCleanImageHashes.add(hash);
}
function isImageAlreadyVerifiedClean(url) {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (!trimmed || isBlackReplacementImage(trimmed) || trimmed.includes("placeholder") || trimmed.includes("default") || trimmed.length < 20) {
    return true;
  }
  return verifiedCleanImageHashes.has(hashImageInput(trimmed));
}
function isBlackReplacementImage(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed === BLACK_REPLACEMENT_IMAGE) return true;
  if (trimmed.startsWith("data:image/svg+xml") && trimmed.includes("fill%3D%22%23000000")) {
    return true;
  }
  return false;
}
async function inspectImageForViolation(imageUrl, extraApiKey) {
  try {
    if (!imageUrl || typeof imageUrl !== "string" || imageUrl.trim().length < 5) {
      return { checked: false, isProhibited: false };
    }
    const trimmedUrl = imageUrl.trim();
    if (isBlackReplacementImage(trimmedUrl) || trimmedUrl.includes("placeholder") || trimmedUrl.includes("default") || trimmedUrl.length < 20) {
      return { checked: false, isProhibited: false };
    }
    const urlHash = hashImageInput(trimmedUrl);
    if (verifiedCleanImageHashes.has(urlHash)) {
      return { checked: true, isProhibited: false };
    }
    const lowerUrl = trimmedUrl.toLowerCase();
    const suspiciousKeywords = [
      "tabarruj",
      "bikini",
      "nude",
      "naked",
      "nsfw",
      "sexy",
      "cleavage",
      "lingerie",
      "erotic",
      "porn",
      "hentai",
      "topless",
      "underwear",
      "seductive",
      "stripper"
    ];
    if (suspiciousKeywords.some((kw) => lowerUrl.includes(kw))) {
      return {
        checked: true,
        isProhibited: true,
        reason: "\u062A\u0645 \u0631\u0635\u062F \u062F\u0644\u0627\u0644\u0627\u062A \u063A\u064A\u0631 \u0645\u062D\u062A\u0634\u0645\u0629 \u0623\u0648 \u0645\u062E\u0627\u0644\u0641\u0629 \u0644\u0644\u0622\u062F\u0627\u0628 \u0641\u064A \u0645\u0633\u0627\u0631 \u0627\u0644\u0635\u0648\u0631\u0629"
      };
    }
    let base64Data = "";
    let mimeType = "image/jpeg";
    if (trimmedUrl.startsWith("data:image/")) {
      const matches = trimmedUrl.match(/^data:(image\/[A-Za-z0-9.+-]+);base64,(.+)$/s);
      if (matches) {
        mimeType = matches[1];
        base64Data = matches[2].replace(/\s+/g, "");
      }
    } else if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8e3);
        const imgRes = await fetch(trimmedUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "image/*,*/*;q=0.8"
          }
        });
        clearTimeout(timeout);
        if (imgRes.ok) {
          const buffer = await imgRes.arrayBuffer();
          base64Data = Buffer.from(buffer).toString("base64");
          const headerType = imgRes.headers.get("content-type");
          if (headerType && headerType.startsWith("image/")) {
            mimeType = headerType.split(";")[0].trim();
          }
        }
      } catch (fetchErr) {
        console.warn("[Moderation] Could not fetch image for analysis:", fetchErr);
      }
    }
    if (mimeType === "image/svg+xml") {
      return { checked: false, isProhibited: false };
    }
    const dbKey = await getDbModerationKey();
    const candidateKeys = [
      cleanApiKey(process.env.GEMINI_API_KEY),
      cleanApiKey(process.env.VITE_GEMINI_API_KEY),
      cleanApiKey(extraApiKey),
      cleanApiKey(dbKey)
    ].filter((k, idx, arr) => k && k.length >= 15 && arr.indexOf(k) === idx);
    if (candidateKeys.length === 0) {
      return { checked: false, isProhibited: false, noKey: true };
    }
    if (!base64Data) {
      return { checked: false, isProhibited: false };
    }
    const prompt = `\u0623\u0646\u062A \u0646\u0638\u0627\u0645 \u0627\u0644\u0631\u0642\u0627\u0628\u0629 \u0627\u0644\u0634\u0631\u0639\u064A\u0629 \u0644\u0645\u0646\u0635\u0629 "\u0631\u0648\u0627\u064A\u062A\u064A" \u0644\u0641\u062D\u0635 \u0627\u0644\u0635\u0648\u0631:

\u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646 \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0644\u0644\u0645\u0646\u0635\u0629:
1. **\u0627\u0644\u0634\u064A\u0621 \u0627\u0644\u0648\u062D\u064A\u062F \u0627\u0644\u0645\u0645\u0646\u0648\u0639 \u0641\u064A \u0627\u0644\u0643\u0627\u0626\u0646\u0627\u062A = \u0631\u0633\u0645/\u0638\u0647\u0648\u0631 \u0625\u0646\u0633\u0627\u0646 \u0648\u0627\u0636\u062D \u0623\u0648 \u062D\u064A\u0648\u0627\u0646 \u0648\u0627\u0636\u062D (isProhibited: true):**
   - \u064A\u064F\u062D\u0638\u0631 \u0641\u0642\u0637 \u0625\u0630\u0627 \u0638\u0647\u0631 **\u0625\u0646\u0633\u0627\u0646 \u0648\u0627\u0636\u062D** (\u0634\u062E\u0635/\u0648\u062C\u0647/\u062C\u0633\u0645 \u0628\u0634\u0631\u064A\u060C \u0628\u0645\u0627 \u0641\u064A \u0630\u0644\u0643 \u0648\u062C\u0647 \u0625\u0646\u0633\u0627\u0646 \u0645\u063A\u0637\u0649 \u0628\u0628\u0644\u0648\u0631/\u062F\u0628\u0644/\u0642\u0646\u0627\u0639) \u0623\u0648 **\u062D\u064A\u0648\u0627\u0646/\u0637\u064A\u0631 \u0648\u0627\u0636\u062D**.
2. **\u0627\u0644\u0634\u0631\u0643 \u0627\u0644\u0635\u0631\u064A\u062D \u0648\u0627\u0644\u062D\u0631\u0627\u0645 \u0627\u0644\u0648\u0627\u0636\u062D = \u0645\u062D\u0638\u0648\u0631 (isProhibited: true):**
   - \u0623\u0635\u0646\u0627\u0645 \u0648\u0623\u0648\u062B\u0627\u0646 \u0648\u0637\u0644\u0627\u0633\u0645 \u0648\u0633\u062D\u0631 \u0623\u0648 \u0639\u0631\u064A/\u062A\u0628\u0631\u062C/\u062E\u0645\u0648\u0631/\u0627\u0633\u062A\u0647\u0632\u0627\u0621 \u0635\u0631\u064A\u062D \u0628\u0627\u0644\u062F\u064A\u0646.
3. **\u0643\u0644 \u062C\u0645\u0627\u062F \u0645\u0633\u0645\u0648\u062D \u0648\u0639\u0627\u062F\u064A 100% (isProhibited: false):**
   - \u0623\u064A \u062C\u0645\u0627\u062F \u0645\u062B\u0644: \u0643\u0646\u0628\u0629\u060C \u0637\u0627\u0648\u0644\u0629\u060C \u0643\u0631\u0633\u064A\u060C \u0623\u062B\u0627\u062B\u060C \u063A\u0631\u0641\u060C \u0645\u0628\u0627\u0646\u064D\u060C \u0642\u0635\u0648\u0631\u060C \u0645\u0633\u0627\u062C\u062F\u060C \u0633\u064A\u0627\u0631\u0627\u062A\u060C \u0643\u062A\u0628\u060C \u0645\u0635\u0627\u0628\u064A\u062D\u060C \u0633\u0627\u0639\u0627\u062A\u060C \u0637\u0628\u064A\u0639\u0629\u060C \u0623\u0634\u062C\u0627\u0631\u060C \u062C\u0628\u0627\u0644\u060C \u0628\u062D\u0627\u0631\u060C \u0633\u0645\u0627\u0621\u060C \u0636\u0628\u0627\u0628\u060C \u0632\u062E\u0627\u0631\u0641\u060C \u0623\u0648 \u0638\u0644\u0627\u0644 \u0648\u0623\u0634\u0643\u0627\u0644 \u063A\u064A\u0631 \u0648\u0627\u0636\u062D\u0629. \u0644\u0627 \u062A\u0631\u0641\u0636 \u0623\u064A \u062C\u0645\u0627\u062F \u0623\u0648 \u0623\u062B\u0627\u062B \u0623\u0628\u062F\u0627\u064B.

\u0623\u062C\u0628 \u0628\u0635\u064A\u063A\u0629 JSON \u0641\u0642\u0637 \u0628\u062F\u0648\u0646 \u0623\u064A \u0646\u0635 \u062E\u0627\u0631\u062C JSON:
{"isProhibited": true, "reason": "\u0630\u0643\u0631 \u0627\u0644\u0633\u0628\u0628 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0627\u062E\u062A\u0635\u0627\u0631"} \u0623\u0648 {"isProhibited": false, "reason": ""}`;
    const candidateModels = [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-3-flash-preview"
    ];
    const safeMime = mimeType.startsWith("image/") ? mimeType : "image/jpeg";
    for (const activeKey of candidateKeys) {
      for (const currentModel of candidateModels) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${encodeURIComponent(
            activeKey
          )}`;
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 15e3);
          const apiRes = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      inline_data: {
                        mime_type: safeMime,
                        data: base64Data
                      }
                    },
                    { text: prompt }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json"
              },
              safetySettings: [
                { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" }
              ]
            })
          });
          clearTimeout(timeout);
          const resJson = await apiRes.json().catch(() => null);
          if (!apiRes.ok) {
            const errMsg = resJson?.error?.message || `HTTP ${apiRes.status}`;
            if (errMsg.includes("PROHIBITED_CONTENT") || errMsg.includes("SEXUALLY_EXPLICIT") || errMsg.includes("SAFETY")) {
              return {
                checked: true,
                isProhibited: true,
                reason: "\u062A\u0645 \u0631\u0635\u062F \u0645\u062D\u062A\u0648\u0649 \u063A\u064A\u0631 \u0645\u062D\u062A\u0634\u0645 \u0623\u0648 \u062E\u0627\u062F\u0634 \u0644\u0644\u062D\u064A\u0627\u0621"
              };
            }
            console.warn(`[Moderation] REST model ${currentModel} error:`, errMsg);
            continue;
          }
          const promptBlock = resJson?.promptFeedback?.blockReason;
          const finishReason = resJson?.candidates?.[0]?.finishReason;
          if (promptBlock || finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT" || finishReason === "IMAGE_SAFETY") {
            return {
              checked: true,
              isProhibited: true,
              reason: "\u062A\u0645 \u0631\u0635\u062F \u0645\u062D\u062A\u0648\u0649 \u063A\u064A\u0631 \u0645\u062D\u062A\u0634\u0645 \u0623\u0648 \u062E\u0627\u062F\u0634 \u0644\u0644\u062D\u064A\u0627\u0621"
            };
          }
          const textOutput = resJson?.candidates?.[0]?.content?.parts?.map((p) => p?.text || "").join("").trim() || "";
          const jsonMatch = textOutput.match(/\{[\s\S]*?\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const isProhibited = Boolean(parsed.isProhibited ?? parsed.isTabarruj);
            const reason = parsed.reason || parsed.details || "";
            if (!isProhibited) {
              markImageCleanInCache(urlHash);
            }
            return { checked: true, isProhibited, reason };
          }
          const lowerOut = textOutput.toLowerCase();
          if (lowerOut.includes('"isprohibited": true') || lowerOut.includes('"isprohibited":true')) {
            return {
              checked: true,
              isProhibited: true,
              reason: "\u062A\u0645 \u0631\u0635\u062F \u0645\u062E\u0627\u0644\u0641\u0629 \u0644\u0636\u0648\u0627\u0628\u0637 \u0627\u0644\u062D\u0634\u0645\u0629 \u0648\u0627\u0644\u0634\u0631\u064A\u0639\u0629"
            };
          }
          if (lowerOut.includes("false")) {
            markImageCleanInCache(urlHash);
            return { checked: true, isProhibited: false };
          }
        } catch (modelErr) {
          console.warn(`[Moderation] REST call ${currentModel} exception:`, modelErr?.message);
        }
      }
    }
    return { checked: false, isProhibited: false };
  } catch (err) {
    console.warn("[Moderation] Unhandled error in inspectImageForViolation:", err);
    return { checked: false, isProhibited: false };
  }
}
async function sendClientRemovalNotice({
  userUid,
  imageType,
  novelId,
  novelTitle
}) {
  if (!userUid) return;
  try {
    const userTitle = imageType === "novel_cover" ? `\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0631\u0642\u0627\u0628\u064A: \u062A\u0645 \u0625\u0632\u0627\u0644\u0629 \u0635\u0648\u0631\u0629 \u063A\u0644\u0627\u0641 \u0631\u0648\u0627\u064A\u0629 \xAB${novelTitle || ""}\xBB` : imageType === "banner" ? "\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0631\u0642\u0627\u0628\u064A: \u062A\u0645 \u0625\u0632\u0627\u0644\u0629 \u0635\u0648\u0631\u0629 \u0627\u0644\u063A\u0644\u0627\u0641 (\u0627\u0644\u0628\u0627\u0646\u0631)" : "\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0631\u0642\u0627\u0628\u064A: \u062A\u0645 \u0625\u0632\u0627\u0644\u0629 \u0635\u0648\u0631\u062A\u0643 \u0627\u0644\u0634\u062E\u0635\u064A\u0629";
    await db.insert(notificationsTable).values({
      uid: userUid,
      title: userTitle,
      body: USER_MODERATION_REMOVAL_MESSAGE,
      type: "moderation_notice",
      actorUid: "system",
      actorName: "\u0627\u0644\u0631\u0642\u0627\u0628\u0629 \u0627\u0644\u0634\u0631\u0639\u064A\u0629 \u0648\u0627\u0644\u0623\u062F\u0628\u064A\u0629 - \u0631\u0648\u0627\u064A\u062A\u064A",
      actorPhoto: BLACK_REPLACEMENT_IMAGE,
      novelId: novelId || null,
      novelTitle: novelTitle || null,
      read: false,
      createdAt: /* @__PURE__ */ new Date()
    }).catch((err) => console.warn("[Moderation] Error sending user notice:", err));
    await sendPushToUser(userUid, {
      title: userTitle,
      body: USER_MODERATION_REMOVAL_MESSAGE,
      url: "/?view=settings",
      tag: `moderation-${userUid}`
    }).catch(() => {
    });
  } catch (err) {
    console.warn("[Moderation] sendClientRemovalNotice failed:", err);
  }
}
async function queueImageForAdminApproval({
  userUid,
  displayName,
  username,
  imageUrl,
  imageType = "avatar",
  novelId,
  novelTitle,
  extraApiKey
}) {
  try {
    if (!imageUrl || isImageAlreadyVerifiedClean(imageUrl)) {
      return { checked: false, isFlagged: false };
    }
    const trimmedUrl = imageUrl.trim();
    const imageHash = hashImageInput(trimmedUrl);
    await ensureRequestsTable();
    const existingRes = await db.execute(
      import_drizzle_orm2.sql`SELECT id, status FROM image_moderation_requests WHERE user_uid = ${userUid || ""} AND image_type = ${imageType} AND image_hash = ${imageHash} LIMIT 1`
    ).catch(() => null);
    const existingRow = existingRes?.rows?.[0];
    if (existingRow) {
      if (existingRow.status === "rejected_keep") {
        markImageCleanInCache(imageHash);
        return { checked: true, isFlagged: false };
      }
      if (existingRow.status === "pending") {
        return { checked: true, isFlagged: true, requestCreated: false };
      }
    }
    const inspection = await inspectImageForViolation(trimmedUrl, extraApiKey);
    if (!inspection.isProhibited) {
      return { checked: inspection.checked, isFlagged: false };
    }
    const doubleCheck = await db.execute(
      import_drizzle_orm2.sql`SELECT id FROM image_moderation_requests WHERE user_uid = ${userUid || ""} AND image_type = ${imageType} AND image_hash = ${imageHash} AND status = 'pending' LIMIT 1`
    ).catch(() => null);
    if (doubleCheck?.rows?.length) {
      return { checked: true, isFlagged: true, requestCreated: false, reason: inspection.reason };
    }
    const requestId = import_crypto3.default.randomUUID();
    await db.execute(import_drizzle_orm2.sql`
      INSERT INTO image_moderation_requests
        (id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, reason, status, created_at)
      VALUES
        (${requestId}, ${userUid || ""}, ${displayName || "\u0645\u0633\u062A\u062E\u062F\u0645"}, ${username || "user"}, ${imageType}, ${novelId || null}, ${novelTitle || null}, ${trimmedUrl}, ${imageHash}, ${inspection.reason || "\u0645\u0634\u062A\u0628\u0647 \u0628\u0645\u062E\u0627\u0644\u0641\u062A\u0647\u0627 \u0644\u0644\u0636\u0648\u0627\u0628\u0637 \u0627\u0644\u0634\u0631\u0639\u064A\u0629 \u0648\u0627\u0644\u0622\u062F\u0627\u0628"}, 'pending', NOW())
    `);
    const adminUsers = await db.select({ uid: usersTable.uid, email: usersTable.email }).from(usersTable).where(
      (0, import_drizzle_orm2.or)(
        (0, import_drizzle_orm2.ilike)(usersTable.email, "%ahmad.meshaal.2040%"),
        (0, import_drizzle_orm2.ilike)(usersTable.email, "%ahnad.meshaal.2040%")
      )
    );
    const typeLabel = imageType === "novel_cover" ? `\u063A\u0644\u0627\u0641 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \xAB${novelTitle || ""}\xBB` : imageType === "banner" ? "\u0635\u0648\u0631\u0629 \u0627\u0644\u063A\u0644\u0627\u0641 / \u0627\u0644\u0628\u0627\u0646\u0631" : "\u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629";
    const adminTitle = `\u{1F916} \u0633\u0624\u0627\u0644 \u0645\u0646 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0644\u0644\u0645\u062F\u064A\u0631: \u0647\u0644 \u0623\u063A\u064A\u0651\u0631 \u0635\u0648\u0631\u0629 @${username || "user"}\u061F`;
    const adminBody = `\u064A\u0627 \u0645\u062F\u064A\u0631\u060C \u0641\u062D\u0635\u062A\u064F ${typeLabel} \u0644\u062D\u0633\u0627\u0628 \xAB${displayName || "\u0645\u0633\u062A\u062E\u062F\u0645"}\xBB (@${username || "user"}) \u0648\u0627\u0634\u062A\u0628\u0647\u062A \u0641\u064A \u0645\u062E\u0627\u0644\u0641\u062A\u0647\u0627.${inspection.reason ? ` (${inspection.reason})` : ""} \u0644\u0645 \u0623\u063A\u064A\u0651\u0631 \u0623\u064A \u0634\u064A\u0621 \u0648\u0644\u0645 \u0623\u0645\u0646\u0639 \u0627\u0644\u0643\u0627\u062A\u0628 \u0645\u0646 \u0627\u0644\u0646\u0634\u0631 \u2014 \u0647\u0644 \u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0633\u062A\u0628\u062F\u0627\u0644\u0647\u0627 \u0628\u0635\u0648\u0631\u0629 \u0633\u0648\u062F\u0627\u0621 \u0648\u0625\u0631\u0633\u0627\u0644 \u062A\u0646\u0628\u064A\u0647 \u0644\u0644\u0639\u0645\u064A\u0644 \u0623\u0645 \u062A\u0631\u0641\u0636\u061F \u0627\u0641\u062A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0644\u0644\u0627\u062E\u062A\u064A\u0627\u0631.`;
    for (const admin of adminUsers) {
      await db.insert(notificationsTable).values({
        uid: admin.uid,
        title: adminTitle,
        body: adminBody,
        type: "admin_moderation_alert",
        actorUid: userUid,
        actorName: displayName || "\u0645\u0633\u062A\u062E\u062F\u0645",
        actorPhoto: trimmedUrl,
        novelId: novelId || null,
        novelTitle: novelTitle || null,
        read: false,
        createdAt: /* @__PURE__ */ new Date()
      }).catch((err) => console.warn("[Moderation] Error inserting admin alert:", err));
    }
    if (adminUsers.length > 0) {
      await sendPushToUsers(
        adminUsers.map((a) => a.uid),
        {
          title: adminTitle,
          body: adminBody,
          url: "/?view=settings",
          tag: `admin-mod-${requestId}`
        }
      ).catch(() => {
      });
    }
    console.log(
      `[Moderation Queue] Flagged ${imageType} for user ${userUid} (@${username || "user"}) -> waiting for admin approval (${requestId})`
    );
    return {
      checked: true,
      isFlagged: true,
      requestCreated: true,
      reason: inspection.reason
    };
  } catch (err) {
    console.warn("[Moderation] queueImageForAdminApproval failed:", err);
    return { checked: false, isFlagged: false };
  }
}
async function listModerationRequests() {
  await ensureRequestsTable();
  const res = await db.execute(
    import_drizzle_orm2.sql`SELECT id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, reason, status, created_at, resolved_at FROM image_moderation_requests WHERE status = 'pending' ORDER BY created_at DESC LIMIT 100`
  );
  return (res?.rows || []).map((r) => ({
    id: r.id,
    userUid: r.user_uid,
    displayName: r.display_name,
    username: r.username,
    imageType: r.image_type,
    novelId: r.novel_id,
    novelTitle: r.novel_title,
    imageUrl: r.image_url,
    reason: r.reason,
    status: r.status,
    createdAt: r.created_at
  }));
}
async function decideModerationRequest({
  requestId,
  decision
}) {
  await ensureRequestsTable();
  const res = await db.execute(
    import_drizzle_orm2.sql`SELECT id, user_uid, display_name, username, image_type, novel_id, novel_title, image_url, image_hash, status FROM image_moderation_requests WHERE id = ${requestId} LIMIT 1`
  );
  const reqRow = res?.rows?.[0];
  if (!reqRow) {
    throw new Error("\u0637\u0644\u0628 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
  }
  if (decision === "approve") {
    const userUid = reqRow.user_uid;
    const imageType = reqRow.image_type;
    const novelId = reqRow.novel_id;
    const novelTitle = reqRow.novel_title;
    if (imageType === "novel_cover" && novelId) {
      await novelsDb.update(novelsTable).set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(novelsTable.id, novelId));
    } else if (imageType === "banner" && userUid) {
      await db.update(usersTable).set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(usersTable.uid, userUid));
    } else if (userUid) {
      await syncBlackAvatarAcrossUserContent(userUid);
    }
    await sendClientRemovalNotice({
      userUid,
      imageType,
      novelId,
      novelTitle
    });
    await db.execute(
      import_drizzle_orm2.sql`UPDATE image_moderation_requests SET status = 'approved_blackout', resolved_at = NOW() WHERE id = ${requestId}`
    );
    return {
      success: true,
      decision: "approve",
      replacementUrl: BLACK_REPLACEMENT_IMAGE,
      message: "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629: \u062C\u0631\u0649 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0635\u0648\u0631\u0629 \u0625\u0644\u0649 \u0633\u0648\u062F\u0627\u0621 \u0648\u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0644\u0644\u0639\u0645\u064A\u0644 \u0628\u0646\u062C\u0627\u062D."
    };
  } else {
    if (reqRow.image_hash) {
      markImageCleanInCache(reqRow.image_hash);
    }
    await db.execute(
      import_drizzle_orm2.sql`UPDATE image_moderation_requests SET status = 'rejected_keep', resolved_at = NOW() WHERE id = ${requestId}`
    );
    return {
      success: true,
      decision: "reject",
      message: "\u062A\u0645 \u0627\u0644\u0631\u0641\u0636: \u062A\u0645 \u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u0649 \u0635\u0648\u0631\u0629 \u0627\u0644\u0639\u0645\u064A\u0644 \u0643\u0645\u0627 \u0647\u064A \u0648\u0639\u062F\u0645 \u062A\u063A\u064A\u064A\u0631\u0647\u0627."
    };
  }
}
async function syncBlackAvatarAcrossUserContent(userUid) {
  try {
    await db.update(usersTable).set({ photoURL: BLACK_REPLACEMENT_IMAGE, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(usersTable.uid, userUid));
    await novelsDb.update(novelsTable).set({ authorPhoto: BLACK_REPLACEMENT_IMAGE }).where((0, import_drizzle_orm2.eq)(novelsTable.authorUid, userUid));
    await db.update(commentsTable).set({ authorPhoto: BLACK_REPLACEMENT_IMAGE }).where((0, import_drizzle_orm2.eq)(commentsTable.authorUid, userUid));
  } catch (err) {
    console.warn("[Moderation] Failed syncing black avatar across content:", err);
  }
}
function triggerBackgroundModerationSweep(extraApiKey) {
  if (backgroundSweepRunning) return;
  backgroundSweepRunning = true;
  (async () => {
    try {
      const status = await getServerModerationStatus();
      if (!status.hasKey && !cleanApiKey(extraApiKey)) {
        return;
      }
      const users = await db.select().from(usersTable).limit(200);
      for (const user of users) {
        if (user.photoURL && !isImageAlreadyVerifiedClean(user.photoURL)) {
          await queueImageForAdminApproval({
            userUid: user.uid,
            displayName: user.displayName,
            username: user.username || void 0,
            imageUrl: user.photoURL,
            imageType: "avatar",
            extraApiKey
          });
        }
        if (user.bannerURL && !isImageAlreadyVerifiedClean(user.bannerURL)) {
          await queueImageForAdminApproval({
            userUid: user.uid,
            displayName: user.displayName,
            username: user.username || void 0,
            imageUrl: user.bannerURL,
            imageType: "banner",
            extraApiKey
          });
        }
      }
      const novels = await novelsDb.select().from(novelsTable).limit(200);
      for (const novel of novels) {
        if (novel.coverImage && !isImageAlreadyVerifiedClean(novel.coverImage)) {
          await queueImageForAdminApproval({
            userUid: novel.authorUid,
            displayName: novel.authorName || "\u0643\u0627\u062A\u0628",
            imageUrl: novel.coverImage,
            imageType: "novel_cover",
            novelId: novel.id,
            novelTitle: novel.title,
            extraApiKey
          });
        }
      }
    } catch (err) {
      console.warn("[Moderation] Background sweep error:", err);
    } finally {
      backgroundSweepRunning = false;
    }
  })();
}
var STORAGE_BUCKET2 = process.env.FIREBASE_STORAGE_BUCKET || "gen-lang-client-0313303198.firebasestorage.app";
var FIREBASE_API_KEY2 = process.env.FIREBASE_API_KEY || "AIzaSyDPHpkz-G0wKRSePRSYz2FMc_HR8iuTgFw";
function loadSeedMediaMaps() {
  const novelCovers = /* @__PURE__ */ new Map();
  const userPhotos = /* @__PURE__ */ new Map();
  const candidates = [
    import_path2.default.join(process.cwd(), "clean_inserts_perfect.sql"),
    import_path2.default.join(process.cwd(), "dist", "clean_inserts_perfect.sql"),
    import_path2.default.join(process.cwd(), "roayti-FULL-DATABASE.sql"),
    import_path2.default.join(process.cwd(), "dist", "roayti-FULL-DATABASE.sql")
  ];
  for (const filePath of candidates) {
    if (!import_fs2.default.existsSync(filePath)) continue;
    try {
      const content = import_fs2.default.readFileSync(filePath, "utf8");
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith("INSERT INTO public.novels VALUES (")) {
          const match = line.match(
            /^INSERT INTO public\.novels VALUES \('([^']*)',\s*'([^']*)',\s*'[^']*',\s*'([^']*)',\s*'[^']*',\s*'[^']*',\s*'(?:[^']|'')*',\s*'([^']*)'/
          );
          if (match) {
            const [, novelId, , authorPhoto, coverImage] = match;
            if (coverImage && !isBlackReplacementImage(coverImage) && !novelCovers.has(novelId)) {
              novelCovers.set(novelId, coverImage);
            }
            if (authorPhoto && !isBlackReplacementImage(authorPhoto)) {
              const authorUid = match[2];
              if (authorUid && !userPhotos.has(authorUid)) userPhotos.set(authorUid, authorPhoto);
            }
          }
        } else if (line.startsWith("INSERT INTO public.users VALUES (")) {
          const match = line.match(
            /^INSERT INTO public\.users VALUES \('([^']*)',\s*'(?:[^']|'')*',\s*(?:'[^']*'|NULL),\s*'([^']*)',\s*'([^']*)'/
          );
          if (match) {
            const [, uid, , photoUrl] = match;
            if (photoUrl && !isBlackReplacementImage(photoUrl) && !userPhotos.has(uid)) {
              userPhotos.set(uid, photoUrl);
            }
          }
        }
      }
      if (novelCovers.size > 0 || userPhotos.size > 0) break;
    } catch (err) {
      console.warn("[Moderation Restore] Error reading seed file:", filePath, err);
    }
  }
  return { novelCovers, userPhotos };
}
async function lookupFirebasePublicUrl(storagePaths) {
  for (const p of storagePaths) {
    try {
      const encoded = encodeURIComponent(p);
      const metaUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET2}/o/${encoded}?key=${FIREBASE_API_KEY2}`;
      const res = await fetch(metaUrl);
      if (res.ok) {
        const meta = await res.json().catch(() => null);
        const tokens = meta?.downloadTokens;
        if (tokens && typeof tokens === "string") {
          const firstToken = tokens.split(",")[0].trim();
          return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET2}/o/${encoded}?alt=media&token=${firstToken}`;
        }
        return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET2}/o/${encoded}?alt=media`;
      }
    } catch (_) {
    }
  }
  return null;
}
async function restoreUnapprovedBlackenedImages() {
  let restoredNovels = 0;
  let restoredUsers = 0;
  let clearedUnrecoverableBlack = 0;
  try {
    await ensureRequestsTable();
    const approvedRowsRes = await db.execute(
      import_drizzle_orm2.sql`SELECT user_uid, image_type, novel_id FROM image_moderation_requests WHERE status = 'approved_blackout'`
    ).catch(() => ({ rows: [] }));
    const approvedSet = new Set(
      (approvedRowsRes?.rows || []).map(
        (r) => `${r.user_uid || ""}:${r.image_type}:${r.novel_id || ""}`
      )
    );
    const savedReqRes = await db.execute(import_drizzle_orm2.sql`SELECT user_uid, image_type, novel_id, image_url FROM image_moderation_requests`).catch(() => ({ rows: [] }));
    const savedCoverFromReq = /* @__PURE__ */ new Map();
    const savedAvatarFromReq = /* @__PURE__ */ new Map();
    const savedBannerFromReq = /* @__PURE__ */ new Map();
    for (const r of savedReqRes?.rows || []) {
      if (!r.image_url || isBlackReplacementImage(r.image_url)) continue;
      if (r.image_type === "novel_cover" && r.novel_id) {
        savedCoverFromReq.set(r.novel_id, r.image_url);
      } else if (r.image_type === "avatar" && r.user_uid) {
        savedAvatarFromReq.set(r.user_uid, r.image_url);
      } else if (r.image_type === "banner" && r.user_uid) {
        savedBannerFromReq.set(r.user_uid, r.image_url);
      }
    }
    const notifRows = await db.select().from(notificationsTable).limit(500).catch(() => []);
    const savedCoverFromNotif = /* @__PURE__ */ new Map();
    const savedAvatarFromNotif = /* @__PURE__ */ new Map();
    for (const n of notifRows) {
      if (!n.actorPhoto || isBlackReplacementImage(n.actorPhoto)) continue;
      if (n.novelId && !savedCoverFromNotif.has(n.novelId)) {
        savedCoverFromNotif.set(n.novelId, n.actorPhoto);
      }
      if (n.actorUid && !n.novelId && !savedAvatarFromNotif.has(n.actorUid)) {
        savedAvatarFromNotif.set(n.actorUid, n.actorPhoto);
      }
    }
    const { novelCovers: seedNovels, userPhotos: seedUsers } = loadSeedMediaMaps();
    const allUsers = await db.select().from(usersTable);
    const userPhotoByUid = /* @__PURE__ */ new Map();
    for (const user of allUsers) {
      let currentPhoto = user.photoURL || "";
      if (isBlackReplacementImage(currentPhoto) && !approvedSet.has(`${user.uid}:avatar:`)) {
        let restored = savedAvatarFromReq.get(user.uid) || savedAvatarFromNotif.get(user.uid) || seedUsers.get(user.uid) || await lookupFirebasePublicUrl([
          `avatars/${user.uid}.png`,
          `avatars/${user.uid}.jpg`,
          `avatars/${user.uid}.jpeg`,
          `avatars/${user.uid}.webp`
        ]);
        if (restored && !isBlackReplacementImage(restored)) {
          await db.update(usersTable).set({ photoURL: restored, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(usersTable.uid, user.uid));
          currentPhoto = restored;
          restoredUsers++;
        } else {
          await db.update(usersTable).set({ photoURL: "", updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(usersTable.uid, user.uid));
          currentPhoto = "";
          clearedUnrecoverableBlack++;
        }
      }
      userPhotoByUid.set(user.uid, currentPhoto);
      if (user.bannerURL && isBlackReplacementImage(user.bannerURL) && !approvedSet.has(`${user.uid}:banner:`)) {
        const restoredBanner = savedBannerFromReq.get(user.uid) || await lookupFirebasePublicUrl([
          `banners/${user.uid}.jpg`,
          `banners/${user.uid}.png`,
          `banners/${user.uid}.jpeg`,
          `banners/${user.uid}.webp`
        ]);
        await db.update(usersTable).set({ bannerURL: restoredBanner || "", updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(usersTable.uid, user.uid));
        if (restoredBanner) restoredUsers++;
        else clearedUnrecoverableBlack++;
      }
    }
    const allNovels = await novelsDb.select().from(novelsTable);
    for (const novel of allNovels) {
      const updates = {};
      if (isBlackReplacementImage(novel.coverImage) && !approvedSet.has(`${novel.authorUid}:novel_cover:${novel.id}`)) {
        const restoredCover = savedCoverFromReq.get(novel.id) || savedCoverFromNotif.get(novel.id) || seedNovels.get(novel.id) || await lookupFirebasePublicUrl([
          `covers/${novel.id}.png`,
          `covers/${novel.id}.jpg`,
          `covers/${novel.id}.jpeg`,
          `covers/${novel.id}.webp`
        ]);
        if (restoredCover && !isBlackReplacementImage(restoredCover)) {
          updates.coverImage = restoredCover;
          restoredNovels++;
        } else {
          updates.coverImage = "";
          clearedUnrecoverableBlack++;
        }
      }
      if (isBlackReplacementImage(novel.authorPhoto) && !approvedSet.has(`${novel.authorUid}:avatar:`)) {
        const restoredAuthorPhoto = userPhotoByUid.get(novel.authorUid) || "";
        updates.authorPhoto = isBlackReplacementImage(restoredAuthorPhoto) ? "" : restoredAuthorPhoto;
      }
      if (Object.keys(updates).length > 0) {
        await novelsDb.update(novelsTable).set({ ...updates, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm2.eq)(novelsTable.id, novel.id));
      }
    }
    const allComments = await db.select().from(commentsTable).catch(() => []);
    for (const comment of allComments) {
      if (isBlackReplacementImage(comment.authorPhoto) && !approvedSet.has(`${comment.authorUid}:avatar:`)) {
        const restoredAuthorPhoto = userPhotoByUid.get(comment.authorUid) || "";
        await db.update(commentsTable).set({
          authorPhoto: isBlackReplacementImage(restoredAuthorPhoto) ? "" : restoredAuthorPhoto
        }).where((0, import_drizzle_orm2.eq)(commentsTable.id, comment.id)).catch(() => {
        });
      }
    }
    for (const n of notifRows) {
      if (n.type === "moderation_notice" && !approvedSet.has(`${n.uid}:avatar:`) && !approvedSet.has(`${n.uid}:banner:`) && !approvedSet.has(`${n.uid}:novel_cover:${n.novelId || ""}`)) {
        await db.delete(notificationsTable).where((0, import_drizzle_orm2.eq)(notificationsTable.id, n.id)).catch(() => {
        });
      }
    }
    console.log(
      `[Moderation Restore] Completed: restoredNovels=${restoredNovels}, restoredUsers=${restoredUsers}, clearedUnrecoverableBlack=${clearedUnrecoverableBlack}`
    );
  } catch (err) {
    console.warn("[Moderation Restore] Error restoring blackened images:", err);
  }
  return { restoredNovels, restoredUsers, clearedUnrecoverableBlack };
}

// api-server/src/routes/users.ts
var import_express5 = require("express");
init_schema();
var import_drizzle_orm3 = require("drizzle-orm");
var router5 = (0, import_express5.Router)();
var isAdminEmail = (email) => {
  if (!email) return false;
  const clean = String(email).trim().toLowerCase();
  return clean === "ahmad.meshaal.2040@gmail.com" || clean === "ahnad.meshaal.2040@gmail.com";
};
var sanitizeUser = (user) => {
  if (!user) return user;
  return {
    ...user,
    role: isAdminEmail(user.email) ? "admin" : "user"
  };
};
function queueUserImagesForReviewInBackground(_user, _extraApiKey) {
}
router5.get("/users", async (req, res) => {
  try {
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    triggerBackgroundModerationSweep(extraApiKey);
    const { q } = req.query;
    if (q) {
      const results2 = await db.select().from(usersTable).where(
        (0, import_drizzle_orm3.or)((0, import_drizzle_orm3.ilike)(usersTable.displayName, `%${q}%`), (0, import_drizzle_orm3.ilike)(usersTable.username, `%${q}%`))
      ).limit(50);
      return res.json(results2.map(sanitizeUser));
    }
    const results = await db.select().from(usersTable).limit(200);
    res.json(results.map(sanitizeUser));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router5.get("/users/by-username/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    const rows = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.username, username.trim().toLowerCase())).limit(1);
    if (!rows.length) return res.status(404).json({ error: "User not found" });
    queueUserImagesForReviewInBackground(rows[0], extraApiKey);
    res.json(sanitizeUser(rows[0]));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router5.get("/users/:uid", async (req, res) => {
  try {
    const { uid } = req.params;
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    let rows = await db.select().from(usersTable).where((0, import_drizzle_orm3.eq)(usersTable.uid, uid)).limit(1);
    if (!rows.length) {
      rows = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.username, uid.toLowerCase())).limit(1);
    }
    if (!rows.length && uid.includes("@")) {
      rows = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.email, uid.toLowerCase())).limit(1);
    }
    if (!rows.length) return res.status(404).json({ error: "User not found" });
    if (isAdminEmail(rows[0].email) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }
    queueUserImagesForReviewInBackground(rows[0], extraApiKey);
    res.json(sanitizeUser(rows[0]));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router5.post("/users", async (req, res) => {
  try {
    const data = { ...req.body };
    if (!data.uid) return res.status(400).json({ error: "uid required" });
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    if (isAdminEmail(data.email) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }
    const existingByUid = await db.select().from(usersTable).where((0, import_drizzle_orm3.eq)(usersTable.uid, data.uid)).limit(1);
    if (existingByUid.length) {
      const safeUpdate = { updatedAt: /* @__PURE__ */ new Date() };
      if (data.email && data.email !== existingByUid[0].email) safeUpdate.email = data.email;
      if (data.displayName && (!existingByUid[0].displayName || existingByUid[0].displayName === "\u0643\u0627\u062A\u0628 \u0645\u062C\u0647\u0648\u0644")) {
        safeUpdate.displayName = data.displayName;
      }
      const updated = await db.update(usersTable).set(safeUpdate).where((0, import_drizzle_orm3.eq)(usersTable.uid, data.uid)).returning();
      queueUserImagesForReviewInBackground(updated[0], extraApiKey);
      return res.json(sanitizeUser(updated[0]));
    }
    if (data.email) {
      const existingByEmail = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.email, data.email.trim().toLowerCase())).limit(1);
      if (existingByEmail.length) {
        const oldUid = existingByEmail[0].uid;
        const newUid = data.uid;
        if (oldUid !== newUid) {
          try {
            await novelsDb.update(novelsTable).set({ authorUid: newUid }).where((0, import_drizzle_orm3.eq)(novelsTable.authorUid, oldUid));
            await db.update(followsTable).set({ followerUid: newUid }).where((0, import_drizzle_orm3.eq)(followsTable.followerUid, oldUid));
            await db.update(followsTable).set({ followedUid: newUid }).where((0, import_drizzle_orm3.eq)(followsTable.followedUid, oldUid));
            await db.update(libraryTable).set({ uid: newUid }).where((0, import_drizzle_orm3.eq)(libraryTable.uid, oldUid));
            await db.update(readingProgressTable).set({ uid: newUid }).where((0, import_drizzle_orm3.eq)(readingProgressTable.uid, oldUid));
            await db.update(commentsTable).set({ authorUid: newUid }).where((0, import_drizzle_orm3.eq)(commentsTable.authorUid, oldUid));
            await db.update(likesTable).set({ uid: newUid }).where((0, import_drizzle_orm3.eq)(likesTable.uid, oldUid));
            await db.update(notificationsTable).set({ uid: newUid }).where((0, import_drizzle_orm3.eq)(notificationsTable.uid, oldUid));
          } catch (relErr) {
            req.log.warn(relErr, "Error re-linking user child table references");
          }
        }
        const safeUpdate = {
          uid: newUid,
          updatedAt: /* @__PURE__ */ new Date()
        };
        if (data.displayName) safeUpdate.displayName = data.displayName;
        const updated = await db.update(usersTable).set(safeUpdate).where((0, import_drizzle_orm3.eq)(usersTable.uid, oldUid)).returning();
        queueUserImagesForReviewInBackground(updated[0], extraApiKey);
        return res.json(sanitizeUser(updated[0]));
      }
    }
    let targetUsername = data.username ? data.username.toLowerCase().replace(/[^a-z0-9_]/g, "_") : "";
    if (!targetUsername) {
      targetUsername = `user_${Math.floor(1e5 + Math.random() * 9e5)}`;
    }
    const existingByUsername = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.username, targetUsername)).limit(1);
    if (existingByUsername.length) {
      targetUsername = `${targetUsername}_${Math.floor(1e3 + Math.random() * 9e3)}`;
    }
    data.username = targetUsername;
    data.photoURL = "";
    const inserted = await db.insert(usersTable).values({
      ...data,
      role: isAdminEmail(data.email) ? "admin" : "user",
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).returning();
    queueUserImagesForReviewInBackground(inserted[0], extraApiKey);
    res.status(201).json(sanitizeUser(inserted[0]));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router5.get("/users/check-username/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const { currentUid } = req.query;
    const cleanUsername = String(username).trim().toLowerCase();
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.json({ available: false, message: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u062A\u0643\u0648\u0646 \u0645\u0646 3 \u0625\u0644\u0649 30 \u062D\u0631\u0641\u0627\u064B" });
    }
    if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
      return res.json({ available: false, message: "\u064A\u0633\u0645\u062D \u0641\u0642\u0637 \u0628\u0627\u0644\u0623\u062D\u0631\u0641 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0648\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0648\u0627\u0644\u0634\u0631\u0637\u0629 \u0627\u0644\u0633\u0641\u0644\u064A\u0629 (_)" });
    }
    const existing = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.username, cleanUsername)).limit(1);
    if (existing.length > 0 && existing[0].uid !== currentUid) {
      return res.json({ available: false, message: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0647\u0630\u0627 \u0645\u062D\u062C\u0648\u0632 \u0648\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644" });
    }
    return res.json({ available: true, message: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u062A\u0627\u062D" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router5.put("/users/:uid", async (req, res) => {
  try {
    const { uid } = req.params;
    const { adminEmail, currentUserId, ...data } = req.body;
    delete data.uid;
    delete data.createdAt;
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    if (currentUserId && currentUserId !== uid) {
      if (!isAdminEmail(adminEmail)) {
        return res.status(403).json({
          error: "\u0645\u0645\u0646\u0648\u0639: \u062A\u0639\u062F\u064A\u0644 \u062D\u0633\u0627\u0628\u0627\u062A \u0623\u0648 \u0635\u0648\u0631 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0627\u0644\u0622\u062E\u0631\u064A\u0646 \u0645\u062D\u0635\u0648\u0631 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
        });
      }
    }
    const existingRows = await db.select().from(usersTable).where((0, import_drizzle_orm3.eq)(usersTable.uid, uid)).limit(1);
    const existingTargetUser = existingRows[0];
    if ((isAdminEmail(adminEmail) || isAdminEmail(existingTargetUser?.email) || isAdminEmail(data.email)) && extraApiKey) {
      await saveServerModerationKey(extraApiKey);
    }
    if (data.role) {
      const email = existingTargetUser?.email;
      if (!isAdminEmail(email)) {
        data.role = "user";
      }
    }
    if (data.username !== void 0 && data.username !== null) {
      const cleanUsername = String(data.username).trim().toLowerCase();
      if (cleanUsername.length < 3 || cleanUsername.length > 30) {
        return res.status(400).json({
          error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u062A\u0643\u0648\u0646 \u0645\u0646 3 \u0625\u0644\u0649 30 \u062D\u0631\u0641\u0627\u064B"
        });
      }
      if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
        return res.status(400).json({
          error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0641\u0642\u0637 \u0639\u0644\u0649 \u0623\u062D\u0631\u0641 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0635\u063A\u064A\u0631\u0629\u060C \u0623\u0631\u0642\u0627\u0645\u060C \u0623\u0648 \u0634\u0631\u0637\u0629 \u0633\u0641\u0644\u064A\u0629 (_)"
        });
      }
      const existingUser = await db.select().from(usersTable).where((0, import_drizzle_orm3.ilike)(usersTable.username, cleanUsername)).limit(1);
      if (existingUser.length > 0 && existingUser[0].uid !== uid) {
        return res.status(409).json({
          error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0647\u0630\u0627 \u0645\u062D\u062C\u0648\u0632 \u0648\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0645\u0646 \u0642\u0628\u0644 \u062D\u0633\u0627\u0628 \u0622\u062E\u0631. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0633\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u062E\u062A\u0644\u0641."
        });
      }
      data.username = cleanUsername;
    }
    if (typeof data.photoURL === "string" && /^(https?:\/\/|data:image\/|\/api\/)/i.test(data.photoURL.trim())) {
      data.photoURL = "";
    }
    if (typeof data.bannerURL === "string" && /^(https?:\/\/|data:image\/|\/api\/)/i.test(data.bannerURL.trim())) {
      data.bannerURL = "";
    }
    const rows = await db.update(usersTable).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm3.eq)(usersTable.uid, uid)).returning();
    if (!rows.length) return res.status(404).json({ error: "User not found" });
    const isAdminSelfEditingAnother = isAdminEmail(adminEmail) && currentUserId && currentUserId !== uid;
    if (!isAdminSelfEditingAnother) {
      queueUserImagesForReviewInBackground(rows[0], extraApiKey);
    }
    res.json(sanitizeUser(rows[0]));
  } catch (e) {
    req.log.error(e);
    if (e.code === "23505" || e.message?.includes("users_username_unique")) {
      return res.status(409).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0647\u0630\u0627 \u0645\u062D\u062C\u0648\u0632 \u0648\u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0645\u0646 \u0642\u0628\u0644 \u062D\u0633\u0627\u0628 \u0622\u062E\u0631." });
    }
    res.status(500).json({ error: e.message });
  }
});
router5.get("/users/:uid/stats", async (req, res) => {
  try {
    const { uid } = req.params;
    const { followsTable: followsTable2, libraryTable: libraryTable2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
    const [followersCount, followingCount, novelsCount, libraryCount] = await Promise.all([
      db.select({ count: import_drizzle_orm3.sql`count(*)` }).from(followsTable2).where((0, import_drizzle_orm3.eq)(followsTable2.followedUid, uid)),
      db.select({ count: import_drizzle_orm3.sql`count(*)` }).from(followsTable2).where((0, import_drizzle_orm3.eq)(followsTable2.followerUid, uid)),
      novelsDb.select({ count: import_drizzle_orm3.sql`count(*)` }).from(novelsTable).where((0, import_drizzle_orm3.eq)(novelsTable.authorUid, uid)),
      db.select({ count: import_drizzle_orm3.sql`count(*)` }).from(libraryTable2).where((0, import_drizzle_orm3.eq)(libraryTable2.uid, uid))
    ]);
    res.json({
      followersCount: Number(followersCount[0].count),
      followingCount: Number(followingCount[0].count),
      novelsCount: Number(novelsCount[0].count),
      libraryCount: Number(libraryCount[0].count)
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var users_default = router5;

// api-server/src/routes/novels.ts
var import_crypto4 = __toESM(require("crypto"), 1);
var import_express6 = require("express");
init_schema();
var import_drizzle_orm4 = require("drizzle-orm");
var router6 = (0, import_express6.Router)();
function queueNovelCoverForReviewInBackground(novel, extraApiKey) {
  if (!novel || !novel.coverImage || isImageAlreadyVerifiedClean(novel.coverImage)) return;
  void (async () => {
    let authorUsername = "user";
    let authorDisplayName = novel.authorName || "\u0643\u0627\u062A\u0628";
    if (novel.authorUid) {
      const aRows = await db.select({ username: usersTable.username, displayName: usersTable.displayName }).from(usersTable).where((0, import_drizzle_orm4.eq)(usersTable.uid, novel.authorUid)).limit(1).catch(() => []);
      if (aRows[0]) {
        authorUsername = aRows[0].username || "user";
        authorDisplayName = aRows[0].displayName || authorDisplayName;
      }
    }
    await queueImageForAdminApproval({
      userUid: novel.authorUid || "",
      displayName: authorDisplayName,
      username: authorUsername,
      imageUrl: novel.coverImage,
      imageType: "novel_cover",
      novelId: novel.id,
      novelTitle: novel.title,
      extraApiKey
    });
  })();
}
router6.get("/novels", async (req, res) => {
  try {
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    triggerBackgroundModerationSweep(extraApiKey);
    const { authorUid, status, language } = req.query;
    const conditions = [];
    if (authorUid) conditions.push((0, import_drizzle_orm4.eq)(novelsTable.authorUid, authorUid));
    if (status) conditions.push((0, import_drizzle_orm4.eq)(novelsTable.status, status));
    if (language && language !== "all") conditions.push((0, import_drizzle_orm4.eq)(novelsTable.language, language));
    const results = conditions.length ? await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm4.and)(...conditions)).orderBy((0, import_drizzle_orm4.desc)(novelsTable.updatedAt)) : await novelsDb.select().from(novelsTable).orderBy((0, import_drizzle_orm4.desc)(novelsTable.updatedAt));
    const sanitizedResults = results.map((n) => ({
      ...n,
      title: sanitizeIslamicContent(n.title),
      summary: sanitizeIslamicContent(n.summary || "")
    }));
    res.json(sanitizedResults);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.get("/novels/period-views", async (req, res) => {
  try {
    const rawPeriod = String(req.query.period || "all").toLowerCase();
    if (rawPeriod !== "week" && rawPeriod !== "month" && rawPeriod !== "year") {
      return res.json({ period: "all", counts: {}, totalLogged: 0 });
    }
    const days = rawPeriod === "week" ? 7 : rawPeriod === "month" ? 30 : 365;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1e3);
    const result = await db.execute(
      import_drizzle_orm4.sql`SELECT novel_id, COUNT(*)::int AS cnt FROM novel_views_log WHERE viewed_at >= ${sinceDate} GROUP BY novel_id`
    ).catch(() => ({ rows: [] }));
    const counts = {};
    let totalLogged = 0;
    for (const row of result?.rows || []) {
      const nId = String(row.novel_id || "");
      const cnt = Number(row.cnt || 0);
      if (nId && cnt > 0) {
        counts[nId] = cnt;
        totalLogged += cnt;
      }
    }
    res.json({ period: rawPeriod, counts, totalLogged });
  } catch (e) {
    req.log.error(e);
    res.json({ period: "all", counts: {}, totalLogged: 0 });
  }
});
router6.get("/novels/:id", async (req, res) => {
  try {
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    const rows = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id)).limit(1);
    if (!rows.length) return res.status(404).json({ error: "Novel not found" });
    const novel = rows[0];
    queueNovelCoverForReviewInBackground(novel, extraApiKey);
    res.json({
      ...novel,
      title: sanitizeIslamicContent(novel.title),
      summary: sanitizeIslamicContent(novel.summary || "")
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.post("/novels", async (req, res) => {
  try {
    const data = { ...req.body };
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    const novelId = data.id || import_crypto4.default.randomUUID();
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.summary) data.summary = sanitizeIslamicContent(data.summary);
    const inserted = await novelsDb.insert(novelsTable).values({
      id: novelId,
      ...data,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).returning();
    queueNovelCoverForReviewInBackground(inserted[0], extraApiKey);
    if (inserted[0]?.status === "published" && inserted[0]?.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: inserted[0].authorUid,
        authorName: inserted[0].authorName || "",
        novelId: inserted[0].id,
        novelTitle: sanitizeIslamicContent(inserted[0].title),
        kind: "new_novel"
      }).catch(() => {
      });
    }
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.put("/novels/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.createdAt;
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.summary) data.summary = sanitizeIslamicContent(data.summary);
    const prevRows = await novelsDb.select({ status: novelsTable.status }).from(novelsTable).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id)).limit(1).catch(() => []);
    const prevStatus = prevRows[0]?.status;
    const rows = await novelsDb.update(novelsTable).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id)).returning();
    if (!rows.length) return res.status(404).json({ error: "Novel not found" });
    queueNovelCoverForReviewInBackground(rows[0], extraApiKey);
    if (prevStatus !== "published" && rows[0]?.status === "published" && rows[0]?.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: rows[0].authorUid,
        authorName: rows[0].authorName || "",
        novelId: rows[0].id,
        novelTitle: sanitizeIslamicContent(rows[0].title),
        kind: "new_novel"
      }).catch(() => {
      });
    }
    res.json(rows[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.delete("/novels/:id", async (req, res) => {
  try {
    const { charactersTable: charactersTable2, worldNotesTable: worldNotesTable2, commentsTable: commentsTable2, likesTable: lt } = await Promise.resolve().then(() => (init_schema(), schema_exports));
    await novelsDb.delete(chaptersTable).where((0, import_drizzle_orm4.eq)(chaptersTable.novelId, req.params.id));
    await db.delete(charactersTable2).where((0, import_drizzle_orm4.eq)(charactersTable2.novelId, req.params.id));
    await db.delete(worldNotesTable2).where((0, import_drizzle_orm4.eq)(worldNotesTable2.novelId, req.params.id));
    await db.delete(commentsTable2).where((0, import_drizzle_orm4.eq)(commentsTable2.novelId, req.params.id));
    await db.delete(lt).where((0, import_drizzle_orm4.eq)(lt.novelId, req.params.id));
    await novelsDb.delete(novelsTable).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.post("/novels/:id/like", async (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: "uid required" });
    const existing = await db.select().from(likesTable).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(likesTable.novelId, req.params.id), (0, import_drizzle_orm4.eq)(likesTable.uid, uid))).limit(1);
    if (existing.length) {
      await db.delete(likesTable).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(likesTable.novelId, req.params.id), (0, import_drizzle_orm4.eq)(likesTable.uid, uid)));
      await novelsDb.update(novelsTable).set({ likesCount: import_drizzle_orm4.sql`${novelsTable.likesCount} - 1` }).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id));
      return res.json({ liked: false });
    }
    await db.insert(likesTable).values({ novelId: req.params.id, uid });
    const updatedNovelRows = await novelsDb.update(novelsTable).set({ likesCount: import_drizzle_orm4.sql`${novelsTable.likesCount} + 1` }).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id)).returning();
    const likedNovel = updatedNovelRows[0];
    if (likedNovel?.authorUid && likedNovel.authorUid !== uid) {
      const likerRows = await db.select({ displayName: usersTable.displayName }).from(usersTable).where((0, import_drizzle_orm4.eq)(usersTable.uid, uid)).limit(1).catch(() => []);
      const likerName = likerRows[0]?.displayName || "\u0642\u0627\u0631\u0626";
      await createNotificationAndPush({
        uid: likedNovel.authorUid,
        type: "novel_like",
        title: `\u2764\uFE0F \u0625\u0639\u062C\u0627\u0628 \u062C\u062F\u064A\u062F \u0628\u0631\u0648\u0627\u064A\u062A\u0643 \xAB${likedNovel.title}\xBB`,
        body: `\u0623\u064F\u0639\u062C\u0628 \xAB${likerName}\xBB \u0628\u0631\u0648\u0627\u064A\u062A\u0643 \xAB${likedNovel.title}\xBB.`,
        url: `/?novelId=${encodeURIComponent(req.params.id)}`,
        actorUid: uid,
        actorName: likerName,
        novelId: req.params.id,
        novelTitle: likedNovel.title
      }).catch(() => {
      });
    }
    res.json({ liked: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.get("/novels/:id/liked", async (req, res) => {
  try {
    const { uid } = req.query;
    if (!uid) return res.json({ liked: false });
    const rows = await db.select().from(likesTable).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(likesTable.novelId, req.params.id), (0, import_drizzle_orm4.eq)(likesTable.uid, uid))).limit(1);
    res.json({ liked: rows.length > 0 });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.post("/novels/:id/view", async (req, res) => {
  try {
    await novelsDb.update(novelsTable).set({ viewsCount: import_drizzle_orm4.sql`${novelsTable.viewsCount} + 1` }).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id));
    await db.execute(
      import_drizzle_orm4.sql`INSERT INTO novel_views_log (id, novel_id, viewed_at) VALUES (${import_crypto4.default.randomUUID()}, ${req.params.id}, NOW())`
    ).catch(() => {
    });
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router6.post("/novels/:id/share", async (req, res) => {
  try {
    await novelsDb.update(novelsTable).set({ sharesCount: import_drizzle_orm4.sql`${novelsTable.sharesCount} + 1` }).where((0, import_drizzle_orm4.eq)(novelsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var novels_default = router6;

// api-server/src/routes/chapters.ts
var import_express7 = require("express");
init_schema();
var import_drizzle_orm5 = require("drizzle-orm");
var router7 = (0, import_express7.Router)();
router7.get("/novels/:novelId/chapters", async (req, res) => {
  try {
    const rows = await novelsDb.select().from(chaptersTable).where((0, import_drizzle_orm5.eq)(chaptersTable.novelId, req.params.novelId)).orderBy((0, import_drizzle_orm5.asc)(chaptersTable.order));
    const sanitizedRows = rows.map((r) => ({
      ...r,
      title: sanitizeIslamicContent(r.title),
      content: sanitizeIslamicContent(r.content || ""),
      description: r.description ? sanitizeIslamicContent(r.description) : r.description
    }));
    res.json(sanitizedRows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router7.get("/novels/:novelId/chapters/:id", async (req, res) => {
  try {
    const rows = await novelsDb.select().from(chaptersTable).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(chaptersTable.id, req.params.id), (0, import_drizzle_orm5.eq)(chaptersTable.novelId, req.params.novelId))).limit(1);
    if (!rows.length) return res.status(404).json({ error: "Chapter not found" });
    const chapter = rows[0];
    res.json({
      ...chapter,
      title: sanitizeIslamicContent(chapter.title),
      content: sanitizeIslamicContent(chapter.content || ""),
      description: chapter.description ? sanitizeIslamicContent(chapter.description) : chapter.description
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router7.post("/novels/:novelId/chapters", async (req, res) => {
  try {
    const data = { ...req.body, novelId: req.params.novelId };
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.content) data.content = sanitizeIslamicContent(data.content);
    if (data.description) data.description = sanitizeIslamicContent(data.description);
    const inserted = await novelsDb.insert(chaptersTable).values({
      id: data.id || crypto.randomUUID(),
      ...data,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).returning();
    const novelRows = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm5.eq)(novelsTable.id, req.params.novelId)).limit(1).catch(() => []);
    const parentNovel = novelRows[0];
    if (parentNovel && parentNovel.status === "published" && parentNovel.authorUid) {
      await notifyFollowersOfNovelEvent({
        authorUid: parentNovel.authorUid,
        authorName: parentNovel.authorName || "",
        novelId: req.params.novelId,
        novelTitle: sanitizeIslamicContent(parentNovel.title),
        chapterTitle: sanitizeIslamicContent(inserted[0].title),
        kind: "new_chapter"
      }).catch(() => {
      });
    }
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router7.put("/novels/:novelId/chapters/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.novelId;
    delete data.createdAt;
    if (data.title) data.title = sanitizeIslamicContent(data.title);
    if (data.content) data.content = sanitizeIslamicContent(data.content);
    if (data.description) data.description = sanitizeIslamicContent(data.description);
    const rows = await novelsDb.update(chaptersTable).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(chaptersTable.id, req.params.id), (0, import_drizzle_orm5.eq)(chaptersTable.novelId, req.params.novelId))).returning();
    if (!rows.length) return res.status(404).json({ error: "Chapter not found" });
    res.json(rows[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router7.delete("/novels/:novelId/chapters/:id", async (req, res) => {
  try {
    await novelsDb.delete(chaptersTable).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(chaptersTable.id, req.params.id), (0, import_drizzle_orm5.eq)(chaptersTable.novelId, req.params.novelId)));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var chapters_default = router7;

// api-server/src/routes/follows.ts
var import_express8 = require("express");
init_schema();
var import_drizzle_orm6 = require("drizzle-orm");
var router8 = (0, import_express8.Router)();
router8.get("/follows", async (req, res) => {
  try {
    const { followerUid, followedUid } = req.query;
    if (followerUid) {
      const rows = await db.select().from(followsTable).where((0, import_drizzle_orm6.eq)(followsTable.followerUid, followerUid));
      return res.json(rows);
    }
    if (followedUid) {
      const rows = await db.select().from(followsTable).where((0, import_drizzle_orm6.eq)(followsTable.followedUid, followedUid));
      return res.json(rows);
    }
    res.json([]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router8.post("/follows", async (req, res) => {
  try {
    const { followerUid, followedUid } = req.body;
    if (!followerUid || !followedUid) return res.status(400).json({ error: "followerUid and followedUid required" });
    const existing = await db.select().from(followsTable).where((0, import_drizzle_orm6.and)((0, import_drizzle_orm6.eq)(followsTable.followerUid, followerUid), (0, import_drizzle_orm6.eq)(followsTable.followedUid, followedUid))).limit(1);
    if (existing.length) return res.json(existing[0]);
    const inserted = await db.insert(followsTable).values({ followerUid, followedUid, id: req.body.id || crypto.randomUUID() }).returning();
    if (followerUid !== followedUid) {
      const followerRows = await db.select({ displayName: usersTable.displayName }).from(usersTable).where((0, import_drizzle_orm6.eq)(usersTable.uid, followerUid)).limit(1).catch(() => []);
      const followerName = followerRows[0]?.displayName || "\u0642\u0627\u0631\u0626 \u062C\u062F\u064A\u062F";
      await createNotificationAndPush({
        uid: followedUid,
        type: "new_follower",
        title: "\u0645\u062A\u0627\u0628\u0639 \u062C\u062F\u064A\u062F \u0644\u0631\u0648\u0627\u064A\u0627\u062A\u0643! \u{1F464}",
        body: `\u0642\u0627\u0645 \xAB${followerName}\xBB \u0628\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u0633\u0627\u0628\u0643 \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A.`,
        url: "/?view=dashboard",
        actorUid: followerUid,
        actorName: followerName
      }).catch(() => {
      });
    }
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router8.delete("/follows", async (req, res) => {
  try {
    const { followerUid, followedUid } = req.body;
    if (!followerUid || !followedUid) return res.status(400).json({ error: "followerUid and followedUid required" });
    await db.delete(followsTable).where((0, import_drizzle_orm6.and)((0, import_drizzle_orm6.eq)(followsTable.followerUid, followerUid), (0, import_drizzle_orm6.eq)(followsTable.followedUid, followedUid)));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router8.get("/follows/profiles", async (req, res) => {
  try {
    const { followerUid } = req.query;
    if (!followerUid) return res.json([]);
    const followRows = await db.select().from(followsTable).where((0, import_drizzle_orm6.eq)(followsTable.followerUid, followerUid));
    if (!followRows.length) return res.json([]);
    const profiles = await Promise.all(
      followRows.map((f) => db.select().from(usersTable).where((0, import_drizzle_orm6.eq)(usersTable.uid, f.followedUid)).limit(1))
    );
    res.json(profiles.map((p) => p[0]).filter(Boolean));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var follows_default = router8;

// api-server/src/routes/library.ts
var import_express9 = require("express");
init_schema();
var import_drizzle_orm7 = require("drizzle-orm");
var router9 = (0, import_express9.Router)();
router9.get("/library", async (req, res) => {
  try {
    const { uid } = req.query;
    if (!uid) return res.status(400).json({ error: "uid required" });
    const rows = await db.select().from(libraryTable).where((0, import_drizzle_orm7.eq)(libraryTable.uid, uid));
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router9.post("/library", async (req, res) => {
  try {
    const { uid, novelId } = req.body;
    if (!uid || !novelId) return res.status(400).json({ error: "uid and novelId required" });
    const existing = await db.select().from(libraryTable).where((0, import_drizzle_orm7.and)((0, import_drizzle_orm7.eq)(libraryTable.uid, uid), (0, import_drizzle_orm7.eq)(libraryTable.novelId, novelId))).limit(1);
    if (existing.length) return res.json(existing[0]);
    const inserted = await db.insert(libraryTable).values({ uid, novelId, id: req.body.id || crypto.randomUUID() }).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router9.delete("/library", async (req, res) => {
  try {
    const { uid, novelId } = req.body;
    if (!uid || !novelId) return res.status(400).json({ error: "uid and novelId required" });
    await db.delete(libraryTable).where((0, import_drizzle_orm7.and)((0, import_drizzle_orm7.eq)(libraryTable.uid, uid), (0, import_drizzle_orm7.eq)(libraryTable.novelId, novelId)));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var library_default = router9;

// api-server/src/routes/progress.ts
var import_express10 = require("express");
init_schema();
var import_drizzle_orm8 = require("drizzle-orm");
var router10 = (0, import_express10.Router)();
router10.get("/progress", async (req, res) => {
  try {
    const { uid, novelId } = req.query;
    if (!uid) return res.status(400).json({ error: "uid required" });
    if (novelId) {
      const rows2 = await db.select().from(readingProgressTable).where((0, import_drizzle_orm8.and)((0, import_drizzle_orm8.eq)(readingProgressTable.uid, uid), (0, import_drizzle_orm8.eq)(readingProgressTable.novelId, novelId))).limit(1);
      return res.json(rows2[0] || null);
    }
    const rows = await db.select().from(readingProgressTable).where((0, import_drizzle_orm8.eq)(readingProgressTable.uid, uid));
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router10.put("/progress", async (req, res) => {
  try {
    const { uid, novelId, lastChapterId, lastChapterOrder } = req.body;
    if (!uid || !novelId) return res.status(400).json({ error: "uid and novelId required" });
    const existing = await db.select().from(readingProgressTable).where((0, import_drizzle_orm8.and)((0, import_drizzle_orm8.eq)(readingProgressTable.uid, uid), (0, import_drizzle_orm8.eq)(readingProgressTable.novelId, novelId))).limit(1);
    if (existing.length) {
      if (existing[0].lastChapterOrder >= lastChapterOrder) return res.json(existing[0]);
      const updated = await db.update(readingProgressTable).set({ lastChapterId, lastChapterOrder, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm8.and)((0, import_drizzle_orm8.eq)(readingProgressTable.uid, uid), (0, import_drizzle_orm8.eq)(readingProgressTable.novelId, novelId))).returning();
      return res.json(updated[0]);
    }
    const inserted = await db.insert(readingProgressTable).values({ uid, novelId, lastChapterId, lastChapterOrder, id: req.body.id || crypto.randomUUID() }).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var progress_default = router10;

// api-server/src/routes/comments.ts
var import_express11 = require("express");
init_schema();
var import_drizzle_orm9 = require("drizzle-orm");
var router11 = (0, import_express11.Router)();
router11.get("/novels/:novelId/chapters/:chapterId/comments", async (req, res) => {
  try {
    const { novelId, chapterId } = req.params;
    const rows = await db.select().from(commentsTable).where((0, import_drizzle_orm9.and)((0, import_drizzle_orm9.eq)(commentsTable.novelId, novelId), (0, import_drizzle_orm9.eq)(commentsTable.chapterId, chapterId))).orderBy((0, import_drizzle_orm9.asc)(commentsTable.createdAt));
    const realComments = rows.filter(
      (r) => !r.authorUid?.startsWith("user_") || !r.authorUid?.endsWith("_reader")
    );
    res.json(realComments);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router11.post("/novels/:novelId/chapters/:chapterId/comments", async (req, res) => {
  try {
    const { novelId, chapterId } = req.params;
    const authorName = req.body.authorName?.trim() || "\u0642\u0627\u0631\u0626 \u0632\u0627\u0626\u0631";
    const authorUid = req.body.authorUid || `guest_${crypto.randomUUID().slice(0, 8)}`;
    const authorPhoto = req.body.authorPhoto || "";
    const text2 = req.body.text?.trim() || "";
    if (!text2) {
      return res.status(400).json({ error: "Comment text is required" });
    }
    const data = {
      id: req.body.id || crypto.randomUUID(),
      novelId,
      chapterId,
      authorUid,
      authorName,
      authorPhoto,
      text: text2,
      createdAt: /* @__PURE__ */ new Date()
    };
    const inserted = await db.insert(commentsTable).values(data).returning();
    const novelRows = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm9.eq)(novelsTable.id, novelId)).limit(1).catch(() => []);
    const targetNovel = novelRows[0];
    if (targetNovel?.authorUid && targetNovel.authorUid !== authorUid) {
      const preview = text2.length > 80 ? `${text2.slice(0, 80)}...` : text2;
      await createNotificationAndPush({
        uid: targetNovel.authorUid,
        type: "new_comment",
        title: `\u{1F4AC} \u062A\u0639\u0644\u064A\u0642 \u062C\u062F\u064A\u062F \u0639\u0644\u0649 \xAB${targetNovel.title}\xBB`,
        body: `${authorName}: ${preview}`,
        url: `/?novelId=${encodeURIComponent(novelId)}`,
        actorUid: authorUid,
        actorName: authorName,
        novelId,
        novelTitle: targetNovel.title
      }).catch(() => {
      });
    }
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router11.delete("/novels/:novelId/chapters/:chapterId/comments/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(commentsTable).where((0, import_drizzle_orm9.eq)(commentsTable.id, id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router11.delete("/comments/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(commentsTable).where((0, import_drizzle_orm9.eq)(commentsTable.id, id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var comments_default = router11;

// api-server/src/routes/characters.ts
var import_express12 = require("express");
init_schema();
var import_drizzle_orm10 = require("drizzle-orm");
var router12 = (0, import_express12.Router)();
router12.get("/novels/:novelId/characters", async (req, res) => {
  try {
    const rows = await db.select().from(charactersTable).where((0, import_drizzle_orm10.eq)(charactersTable.novelId, req.params.novelId)).orderBy((0, import_drizzle_orm10.asc)(charactersTable.createdAt));
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.post("/novels/:novelId/characters", async (req, res) => {
  try {
    const data = { ...req.body, novelId: req.params.novelId, id: req.body.id || crypto.randomUUID() };
    const inserted = await db.insert(charactersTable).values(data).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.put("/novels/:novelId/characters/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.novelId;
    const rows = await db.update(charactersTable).set(data).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(charactersTable.id, req.params.id), (0, import_drizzle_orm10.eq)(charactersTable.novelId, req.params.novelId))).returning();
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.delete("/novels/:novelId/characters/:id", async (req, res) => {
  try {
    await db.delete(charactersTable).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(charactersTable.id, req.params.id), (0, import_drizzle_orm10.eq)(charactersTable.novelId, req.params.novelId)));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.get("/novels/:novelId/world-notes", async (req, res) => {
  try {
    const rows = await db.select().from(worldNotesTable).where((0, import_drizzle_orm10.eq)(worldNotesTable.novelId, req.params.novelId)).orderBy((0, import_drizzle_orm10.asc)(worldNotesTable.createdAt));
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.post("/novels/:novelId/world-notes", async (req, res) => {
  try {
    const data = { ...req.body, novelId: req.params.novelId, id: req.body.id || crypto.randomUUID() };
    const inserted = await db.insert(worldNotesTable).values(data).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.put("/novels/:novelId/world-notes/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.id;
    delete data.novelId;
    const rows = await db.update(worldNotesTable).set(data).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(worldNotesTable.id, req.params.id), (0, import_drizzle_orm10.eq)(worldNotesTable.novelId, req.params.novelId))).returning();
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router12.delete("/novels/:novelId/world-notes/:id", async (req, res) => {
  try {
    await db.delete(worldNotesTable).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(worldNotesTable.id, req.params.id), (0, import_drizzle_orm10.eq)(worldNotesTable.novelId, req.params.novelId)));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var characters_default = router12;

// api-server/src/routes/sitemap.ts
var import_express13 = require("express");
init_schema();
var import_drizzle_orm11 = require("drizzle-orm");
var router13 = (0, import_express13.Router)();
var SITE_NAME_AR = "\u0631\u0648\u0627\u064A\u062A\u064A - \u0645\u0646\u0635\u0629 \u0643\u062A\u0627\u0628\u0629 \u0648\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A";
var SITE_NAME_EN = "Roayti - AI-Powered Novel & Story Writing and Reading Platform";
var SITE_NAME = `${SITE_NAME_AR} | ${SITE_NAME_EN}`;
var SITE_DESCRIPTION_AR = "\u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti \u0647\u064A \u0627\u0644\u0645\u0646\u0635\u0629 \u0627\u0644\u0631\u0627\u0626\u062F\u0629 \u0627\u0644\u0645\u062A\u062E\u0635\u0635\u0629 \u0641\u064A \u0642\u0631\u0627\u0621\u0629 \u0648\u0643\u062A\u0627\u0628\u0629 \u0648\u062A\u0623\u0644\u064A\u0641 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u062A\u0641\u0627\u0639\u0644\u064A\u0629 \u0648\u0646\u0634\u0631\u0647\u0627 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0623\u062D\u062F\u062B \u062A\u0642\u0646\u064A\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A AI.";
var SITE_DESCRIPTION_EN = "Roayti is the leading Arabic and international platform for reading, writing, authoring, and publishing interactive novels and stories using cutting-edge Artificial Intelligence (AI).";
var SITE_DESCRIPTION = `${SITE_DESCRIPTION_AR} | ${SITE_DESCRIPTION_EN}`;
var SITE_LOGO = "https://roayti.com/pwa-512x512.png";
function escapeXml(unsafe) {
  if (!unsafe) return "";
  return unsafe.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").replace(/\r?\n|\r/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;").trim();
}
var STATIC_SECTIONS = [
  { path: "/", title: "\u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 - Home", description: "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 \u0644\u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0644\u0643\u062A\u0627\u0628\u0629 \u0648\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A | Home page of Roayti AI Novel Platform", priority: "1.0", changefreq: "daily" },
  { path: "/?view=explore", title: "\u0627\u0633\u062A\u0643\u0634\u0627\u0641 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A - Explore Novels", description: "\u062A\u0635\u0641\u062D \u0648\u0627\u0633\u062A\u0643\u0634\u0641 \u0623\u062D\u062F\u062B \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629 \u0628\u0645\u062E\u062A\u0644\u0641 \u0627\u0644\u062A\u0635\u0646\u064A\u0641\u0627\u062A | Explore latest published novels and stories", priority: "0.95", changefreq: "hourly" },
  { path: "/?view=most-read", title: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0642\u0631\u0627\u0621\u0629 - Most Read", description: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0623\u0643\u062B\u0631 \u0634\u0639\u0628\u064A\u0629 \u0648\u062A\u0641\u0627\u0639\u0644\u0627\u064B \u0648\u0642\u0631\u0627\u0621\u0629 | Most popular and trending novels", priority: "0.9", changefreq: "daily" },
  { path: "/?view=library", title: "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 - Library", description: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0642\u0627\u0631\u0626 \u0644\u062D\u0641\u0638 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0627\u0644\u0645\u0641\u0636\u0644\u0629 \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 | Personal reading library and bookmarks", priority: "0.85", changefreq: "daily" },
  { path: "/?view=ai-writer", title: "\u0627\u0644\u0643\u0627\u062A\u0628 \u0627\u0644\u0630\u0643\u064A - AI Writer", description: "\u0623\u062F\u0627\u0629 \u0643\u062A\u0627\u0628\u0629 \u0648\u062A\u0648\u0644\u064A\u062F \u0641\u0635\u0648\u0644 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0648\u0627\u0644\u0634\u062E\u0635\u064A\u0627\u062A \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A | AI-powered creative novel writing tool", priority: "0.9", changefreq: "weekly" },
  { path: "/?view=ai-books", title: "\u0643\u062A\u0628 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A - AI Books", description: "\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0643\u062A\u0628 \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0645\u0648\u0644\u062F\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0645\u0639 \u062A\u062D\u0644\u064A\u0644\u0627\u062A \u0630\u0643\u064A\u0629 | Curated AI books and story collections", priority: "0.85", changefreq: "weekly" },
  { path: "/?view=dashboard", title: "\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645 - Dashboard", description: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0641\u0635\u0648\u0644 \u0648\u0627\u0644\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0642\u0631\u0627\u0621 | Author management dashboard", priority: "0.8", changefreq: "weekly" },
  { path: "/?view=sitemap", title: "\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0648\u0642\u0639 - Sitemap", description: "\u0641\u0647\u0631\u0633 \u0634\u0627\u0645\u0644 \u0644\u0643\u0627\u0641\u0629 \u0635\u0641\u062D\u0627\u062A \u0648\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0641\u0635\u0648\u0644 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A | Complete directory and sitemap index", priority: "0.8", changefreq: "daily" },
  { path: "/#about", title: "\u0639\u0646 \u0627\u0644\u0645\u0646\u0635\u0629 - About Us", description: "\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0631\u0624\u064A\u0629 \u0648\u0631\u0633\u0627\u0644\u0629 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0623\u062F\u0628 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A | About Roayti platform and vision", priority: "0.6", changefreq: "monthly" },
  { path: "/#privacy", title: "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 - Privacy Policy", description: "\u0633\u064A\u0627\u0633\u0629 \u062D\u0645\u0627\u064A\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u062E\u0635\u0648\u0635\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 | User privacy policy and data protection", priority: "0.5", changefreq: "monthly" },
  { path: "/#terms", title: "\u0634\u0631\u0648\u0637 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 - Terms of Service", description: "\u0627\u0644\u0634\u0631\u0648\u0637 \u0648\u0627\u0644\u0623\u062D\u0643\u0627\u0645 \u0627\u0644\u062E\u0627\u0635\u0629 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0648\u0646\u0634\u0631 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 | Terms and conditions of service", priority: "0.5", changefreq: "monthly" },
  { path: "/#contact", title: "\u0627\u062A\u0635\u0644 \u0628\u0646\u0627 - Contact Us", description: "\u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0641\u0631\u064A\u0642 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0644\u0644\u0627\u0633\u062A\u0641\u0633\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u062F\u0639\u0645 | Contact Roayti support and team", priority: "0.6", changefreq: "monthly" }
];
async function generateSitemapXml(hostUrl) {
  let baseUrl = "https://roayti.com";
  if (hostUrl && !hostUrl.includes("localhost") && !hostUrl.includes("127.0.0.1")) {
    baseUrl = hostUrl.replace(/\/$/, "");
    if (!baseUrl.startsWith("http")) {
      baseUrl = `https://${baseUrl}`;
    }
  }
  const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
`;
  xml += `<!-- ================================================================== -->
`;
  xml += `<!-- Site Name: ${escapeXml(SITE_NAME_AR)} | ${escapeXml(SITE_NAME_EN)} -->
`;
  xml += `<!-- Description (AR): ${escapeXml(SITE_DESCRIPTION_AR)} -->
`;
  xml += `<!-- Description (EN): ${escapeXml(SITE_DESCRIPTION_EN)} -->
`;
  xml += `<!-- Generated At: ${today} -->
`;
  xml += `<!-- ================================================================== -->
`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
`;
  xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
`;
  xml += `        xmlns:xhtml="http://www.w3.org/1999/xhtml">

`;
  xml += `  <!-- \u2500\u2500 1. \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0648\u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 (Core Pages) \u2500\u2500 -->
`;
  for (const page of STATIC_SECTIONS) {
    xml += `  <url>
`;
    xml += `    <loc>${baseUrl}${page.path}</loc>
`;
    xml += `    <lastmod>${today}</lastmod>
`;
    xml += `    <changefreq>${page.changefreq}</changefreq>
`;
    xml += `    <priority>${page.priority}</priority>
`;
    xml += `    <image:image>
`;
    xml += `      <image:loc>${SITE_LOGO}</image:loc>
`;
    xml += `      <image:title>${escapeXml(page.title)}</image:title>
`;
    xml += `      <image:caption>${escapeXml(page.description)}</image:caption>
`;
    xml += `    </image:image>
`;
    xml += `  </url>
`;
  }
  xml += `
  <!-- \u2500\u2500 2. \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629 \u0641\u0642\u0637 (Published Novels Only) \u2500\u2500 -->
`;
  const publishedNovelIds = /* @__PURE__ */ new Set();
  try {
    const novels = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm11.eq)(novelsTable.status, "published")).orderBy((0, import_drizzle_orm11.desc)(novelsTable.updatedAt));
    for (const novel of novels) {
      if (!novel.id) continue;
      publishedNovelIds.add(novel.id);
      const lastmod = novel.updatedAt ? new Date(novel.updatedAt).toISOString().split("T")[0] : today;
      const titleEsc = escapeXml(novel.title || "\u0631\u0648\u0627\u064A\u0629");
      const rawSummary = novel.summary ? novel.summary.slice(0, 250) : `\u0631\u0648\u0627\u064A\u0629 ${novel.title} \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A`;
      const summaryEsc = escapeXml(rawSummary);
      const coverImg = novel.coverImage && novel.coverImage.startsWith("http") ? escapeXml(novel.coverImage) : SITE_LOGO;
      xml += `  <url>
`;
      xml += `    <loc>${baseUrl}/?novelId=${novel.id}</loc>
`;
      xml += `    <lastmod>${lastmod}</lastmod>
`;
      xml += `    <changefreq>daily</changefreq>
`;
      xml += `    <priority>0.95</priority>
`;
      xml += `    <image:image>
`;
      xml += `      <image:loc>${coverImg}</image:loc>
`;
      xml += `      <image:title>${titleEsc}</image:title>
`;
      xml += `      <image:caption>${summaryEsc}</image:caption>
`;
      xml += `    </image:image>
`;
      xml += `  </url>
`;
      xml += `  <url>
`;
      xml += `    <loc>${baseUrl}/novel/${novel.id}</loc>
`;
      xml += `    <lastmod>${lastmod}</lastmod>
`;
      xml += `    <changefreq>daily</changefreq>
`;
      xml += `    <priority>0.90</priority>
`;
      xml += `    <image:image>
`;
      xml += `      <image:loc>${coverImg}</image:loc>
`;
      xml += `      <image:title>${titleEsc}</image:title>
`;
      xml += `      <image:caption>${summaryEsc}</image:caption>
`;
      xml += `    </image:image>
`;
      xml += `  </url>
`;
    }
  } catch (err) {
    console.error("Error fetching novels for sitemap:", err);
  }
  xml += `
  <!-- \u2500\u2500 3. \u0641\u0635\u0648\u0644 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629 (Chapters of Published Novels) \u2500\u2500 -->
`;
  try {
    const chapters = await novelsDb.select().from(chaptersTable).orderBy((0, import_drizzle_orm11.desc)(chaptersTable.updatedAt));
    const filteredChapters = chapters.filter((ch) => publishedNovelIds.has(ch.novelId));
    for (const ch of filteredChapters) {
      if (!ch.id || !ch.novelId) continue;
      const lastmod = ch.updatedAt ? new Date(ch.updatedAt).toISOString().split("T")[0] : today;
      const chapTitle = escapeXml(ch.title || "\u0641\u0635\u0644");
      xml += `  <url>
`;
      xml += `    <loc>${baseUrl}/?novelId=${ch.novelId}&amp;chapterId=${ch.id}</loc>
`;
      xml += `    <lastmod>${lastmod}</lastmod>
`;
      xml += `    <changefreq>weekly</changefreq>
`;
      xml += `    <priority>0.80</priority>
`;
      xml += `    <image:image>
`;
      xml += `      <image:loc>${SITE_LOGO}</image:loc>
`;
      xml += `      <image:title>${chapTitle}</image:title>
`;
      xml += `    </image:image>
`;
      xml += `  </url>
`;
    }
  } catch (err) {
    console.error("Error fetching chapters for sitemap:", err);
  }
  xml += `
  <!-- \u2500\u2500 4. \u0627\u0644\u0643\u062A\u0627\u0628 \u0648\u0627\u0644\u0645\u0624\u0644\u0641\u0648\u0646 (Authors) \u2500\u2500 -->
`;
  try {
    const users = await db.select().from(usersTable).orderBy((0, import_drizzle_orm11.desc)(usersTable.updatedAt));
    for (const user of users) {
      if (!user.uid) continue;
      const lastmod = user.updatedAt ? new Date(user.updatedAt).toISOString().split("T")[0] : today;
      const userParam = user.username ? `username=${encodeURIComponent(user.username)}` : `profileUid=${user.uid}`;
      const authorName = escapeXml(user.displayName || user.username || "\u0643\u0627\u062A\u0628");
      const userPhoto = user.photoURL && user.photoURL.startsWith("http") ? escapeXml(user.photoURL) : SITE_LOGO;
      xml += `  <url>
`;
      xml += `    <loc>${baseUrl}/?${userParam}</loc>
`;
      xml += `    <lastmod>${lastmod}</lastmod>
`;
      xml += `    <changefreq>weekly</changefreq>
`;
      xml += `    <priority>0.70</priority>
`;
      xml += `    <image:image>
`;
      xml += `      <image:loc>${userPhoto}</image:loc>
`;
      xml += `      <image:title>\u0645\u0644\u0641 \u0627\u0644\u0643\u0627\u062A\u0628 ${authorName}</image:title>
`;
      xml += `    </image:image>
`;
      xml += `  </url>
`;
    }
  } catch (err) {
    console.error("Error fetching users for sitemap:", err);
  }
  xml += `</urlset>`;
  return xml;
}
async function generateSitemapHtml(hostUrl) {
  let baseUrl = "https://roayti.com";
  if (hostUrl && !hostUrl.includes("localhost") && !hostUrl.includes("127.0.0.1")) {
    baseUrl = hostUrl.replace(/\/$/, "");
    if (!baseUrl.startsWith("http")) baseUrl = `https://${baseUrl}`;
  }
  const novels = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm11.eq)(novelsTable.status, "published")).orderBy((0, import_drizzle_orm11.desc)(novelsTable.updatedAt));
  const publishedNovelIds = new Set(novels.map((n) => n.id));
  const allChapters = await novelsDb.select().from(chaptersTable).orderBy((0, import_drizzle_orm11.desc)(chaptersTable.updatedAt));
  const chapters = allChapters.filter((ch) => publishedNovelIds.has(ch.novelId));
  const users = await db.select().from(usersTable).orderBy((0, import_drizzle_orm11.desc)(usersTable.updatedAt));
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0641\u0647\u0631\u0633 \u0627\u0644\u0634\u0627\u0645\u0644 | ${SITE_NAME}</title>
  <meta name="description" content="${SITE_DESCRIPTION}">
  <link rel="canonical" href="${baseUrl}/sitemap.html">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; padding: 2rem 1rem; line-height: 1.8; }
    .container { max-width: 1100px; margin: 0 auto; }
    header { border-bottom: 1px solid #334155; padding-bottom: 1.5rem; margin-bottom: 2rem; }
    h1 { font-size: 1.8rem; color: #38bdf8; margin-bottom: 0.5rem; }
    h2 { font-size: 1.4rem; color: #f59e0b; margin-top: 2rem; border-bottom: 1px solid #1e293b; padding-bottom: 0.5rem; }
    p.lead { color: #94a3b8; font-size: 1rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem; }
    .card { background: #1e293b; padding: 1.2rem; border-radius: 12px; border: 1px solid #334155; transition: transform 0.2s; }
    .card:hover { transform: translateY(-3px); border-color: #38bdf8; }
    .card a { color: #38bdf8; text-decoration: none; font-weight: bold; font-size: 1.05rem; display: block; margin-bottom: 0.4rem; }
    .card a:hover { text-decoration: underline; }
    .card p { color: #cbd5e1; font-size: 0.85rem; margin: 0; }
    .list { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .list li a { display: inline-block; background: #1e293b; color: #cbd5e1; padding: 0.4rem 0.8rem; border-radius: 6px; text-decoration: none; font-size: 0.85rem; border: 1px solid #334155; }
    .list li a:hover { background: #38bdf8; color: #0f172a; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>\u{1F5FA}\uFE0F \u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0641\u0647\u0631\u0633 \u0627\u0644\u0643\u0627\u0645\u0644 - \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A</h1>
      <p class="lead">${SITE_DESCRIPTION}</p>
      <p style="color: #64748b; font-size: 0.85rem;">\u0631\u0627\u0628\u0637 \u062E\u0631\u064A\u0637\u0629 XML \u0644\u0645\u062D\u0631\u0643\u0627\u062A \u0627\u0644\u0628\u062D\u062B: <a href="${baseUrl}/sitemap.xml" style="color: #38bdf8;">sitemap.xml</a></p>
    </header>

    <h2>\u{1F4CC} \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u0648\u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629</h2>
    <div class="grid">
      ${STATIC_SECTIONS.map((s) => `
        <div class="card">
          <a href="${baseUrl}${s.path}">${s.title}</a>
          <p>${s.description}</p>
        </div>
      `).join("")}
    </div>

    <h2>\u{1F4DA} \u0641\u0647\u0631\u0633 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629 (${novels.length} \u0631\u0648\u0627\u064A\u0629)</h2>
    <div class="grid">
      ${novels.map((n) => `
        <div class="card">
          <a href="${baseUrl}/?novelId=${n.id}">\u{1F4D6} ${n.title}</a>
          <p>${n.summary ? n.summary.slice(0, 140) + "..." : "\u0627\u0642\u0631\u0623 \u0647\u0630\u0647 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u0643\u0627\u0645\u0644\u0629 \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A"}</p>
        </div>
      `).join("")}
    </div>

    <h2>\u270D\uFE0F \u0627\u0644\u0643\u062A\u0627\u0628 \u0648\u0627\u0644\u0645\u0624\u0644\u0641\u0648\u0646 (${users.length} \u0645\u0624\u0644\u0641)</h2>
    <ul class="list">
      ${users.map((u) => `
        <li>
          <a href="${baseUrl}/?${u.username ? `username=${encodeURIComponent(u.username)}` : `profileUid=${u.uid}`}">
            \u{1F464} ${u.displayName || u.username || "\u0643\u0627\u062A\u0628"}
          </a>
        </li>
      `).join("")}
    </ul>

    <h2>\u{1F4D1} \u0641\u0635\u0648\u0644 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629 (${chapters.length} \u0641\u0635\u0644)</h2>
    <ul class="list">
      ${chapters.slice(0, 100).map((c) => `
        <li>
          <a href="${baseUrl}/?novelId=${c.novelId}&amp;chapterId=${c.id}">
            \u{1F4C4} ${c.title}
          </a>
        </li>
      `).join("")}
    </ul>
  </div>
</body>
</html>`;
}
router13.get("/sitemap.xml", async (req, res) => {
  try {
    const host = req.headers["x-forwarded-host"] || req.get("host") || "roayti.com";
    const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
    const fullHost = `${proto}://${host}`;
    const xml = await generateSitemapXml(fullHost);
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600, s-maxage=3600");
    res.status(200).send(xml);
  } catch (e) {
    req.log.error(e);
    res.status(500).send("Error generating sitemap");
  }
});
router13.get(["/sitemap.html", "/sitemap-view"], async (req, res) => {
  try {
    const host = req.headers["x-forwarded-host"] || req.get("host") || "roayti.com";
    const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
    const html = await generateSitemapHtml(`${proto}://${host}`);
    res.header("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(html);
  } catch (e) {
    req.log.error(e);
    res.status(500).send("Error generating HTML sitemap");
  }
});
router13.get("/sitemap-data", async (req, res) => {
  try {
    const host = req.headers["x-forwarded-host"] || req.get("host") || "roayti.com";
    const novels = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm11.eq)(novelsTable.status, "published")).orderBy((0, import_drizzle_orm11.desc)(novelsTable.updatedAt));
    const publishedNovelIds = new Set(novels.map((n) => n.id));
    const allChapters = await novelsDb.select().from(chaptersTable).orderBy((0, import_drizzle_orm11.desc)(chaptersTable.updatedAt));
    const chapters = allChapters.filter((ch) => publishedNovelIds.has(ch.novelId));
    const users = await db.select().from(usersTable).orderBy((0, import_drizzle_orm11.desc)(usersTable.updatedAt));
    res.json({
      siteName: SITE_NAME,
      siteDescription: SITE_DESCRIPTION,
      host: `https://${host}`,
      totalNovels: novels.length,
      totalChapters: chapters.length,
      totalAuthors: users.length,
      staticPages: STATIC_SECTIONS,
      novels,
      chapters,
      users
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var sitemap_default = router13;

// api-server/src/routes/externalApi.ts
var import_express14 = require("express");
init_schema();
var import_drizzle_orm12 = require("drizzle-orm");
var import_crypto5 = __toESM(require("crypto"), 1);
var router14 = (0, import_express14.Router)();
async function authenticateAuthor(req) {
  let token = "";
  const authHeader = req.headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7).trim();
  }
  if (!token) {
    token = req.headers["x-api-key"] || req.headers["x-user-id"] || req.headers["x-author-email"] || "";
  }
  if (!token && req.body) {
    token = req.body.apiKey || req.body.userUid || req.body.authorUid || req.body.email || req.body.authorEmail || req.body.userEmail || req.body.author && (req.body.author.email || req.body.author.uid || req.body.author.username) || "";
  }
  if (!token && req.query) {
    token = req.query.apiKey || req.query.userUid || req.query.email || "";
  }
  if (!token) {
    return null;
  }
  let user = await db.select().from(usersTable).where((0, import_drizzle_orm12.eq)(usersTable.uid, token)).limit(1);
  if (!user.length) {
    user = await db.select().from(usersTable).where((0, import_drizzle_orm12.eq)(usersTable.email, token.toLowerCase())).limit(1);
  }
  if (!user.length) {
    user = await db.select().from(usersTable).where((0, import_drizzle_orm12.eq)(usersTable.username, token.toLowerCase())).limit(1);
  }
  if (!user.length && token.includes("@")) {
    const newUid = "user_" + import_crypto5.default.randomUUID().replace(/-/g, "").substring(0, 24);
    const authorName = req.body && (req.body.authorName || req.body.author && req.body.author.displayName) || token.split("@")[0];
    const username = "writer_" + import_crypto5.default.randomBytes(3).toString("hex");
    const created = await db.insert(usersTable).values({
      uid: newUid,
      email: token.toLowerCase(),
      displayName: authorName,
      username,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).returning();
    return created[0];
  }
  return user.length ? user[0] : null;
}
router14.post("/external/auth/login", async (req, res) => {
  try {
    const author = await authenticateAuthor(req);
    if (!author) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: "\u064A\u0631\u062C\u0649 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0623\u0648 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0645\u0639\u0631\u0641 \u0627\u0644\u0643\u0627\u062A\u0628."
      });
    }
    const novelsCount = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm12.eq)(novelsTable.authorUid, author.uid));
    res.json({
      success: true,
      message: `\u062A\u0645 \u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0646\u062C\u0627\u062D! \u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u064A\u0627 ${author.displayName}`,
      token: author.uid,
      author: {
        uid: author.uid,
        displayName: author.displayName,
        username: author.username,
        email: author.email,
        photoURL: author.photoURL,
        novelsCount: novelsCount.length
      }
    });
  } catch (e) {
    req.log?.error?.(e);
    res.status(500).json({ success: false, error: e.message });
  }
});
router14.post("/external/auth/verify", async (req, res) => {
  try {
    const author = await authenticateAuthor(req);
    if (!author) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0640 API \u0623\u0648 \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0643\u0627\u062A\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F. \u064A\u0631\u062C\u0649 \u062A\u0632\u0648\u064A\u062F \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0643\u0627\u062A\u0628 \u0627\u0644\u0635\u062D\u064A\u062D."
      });
    }
    const novelsCount = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm12.eq)(novelsTable.authorUid, author.uid));
    res.json({
      success: true,
      message: `\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643\u060C ${author.displayName}`,
      author: {
        uid: author.uid,
        displayName: author.displayName,
        username: author.username,
        email: author.email,
        photoURL: author.photoURL,
        role: author.role,
        novelsCount: novelsCount.length
      }
    });
  } catch (e) {
    req.log?.error?.(e);
    res.status(500).json({ success: false, error: e.message });
  }
});
router14.get("/external/my-novels", async (req, res) => {
  try {
    const author = await authenticateAuthor(req);
    if (!author) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648 \u0625\u0631\u0633\u0627\u0644 \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0640 API"
      });
    }
    const novels = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm12.eq)(novelsTable.authorUid, author.uid)).orderBy((0, import_drizzle_orm12.desc)(novelsTable.updatedAt));
    res.json({
      success: true,
      novels
    });
  } catch (e) {
    req.log?.error?.(e);
    res.status(500).json({ success: false, error: e.message });
  }
});
router14.post("/external/import", async (req, res) => {
  try {
    const author = await authenticateAuthor(req);
    if (!author) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0640 API \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0644\u0645 \u064A\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u062D\u0635\u0648\u0644 \u0639\u0644\u0649 \u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0648 \u0645\u0639\u0631\u0641\u0643 \u0645\u0646 \u062D\u0633\u0627\u0628\u0643 \u0639\u0644\u0649 roayti.com"
      });
    }
    const novelData = req.body.novel || req.body;
    const chaptersData = req.body.chapters || req.body.novel && req.body.novel.chapters || [];
    if (!novelData || !novelData.title || typeof novelData.title !== "string" || !novelData.title.trim()) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: "\u062D\u0642\u0644 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0631\u0648\u0627\u064A\u0629 (title \u0623\u0648 novel.title) \u0645\u0637\u0644\u0648\u0628 \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0631\u0643\u0647 \u0641\u0627\u0631\u063A\u0627\u064B."
      });
    }
    const novelId = novelData.id || import_crypto5.default.randomUUID();
    const novelTitle = sanitizeIslamicContent(novelData.title.trim());
    const novelGenre = novelData.genre || Array.isArray(novelData.genres) && novelData.genres[0] || "drama";
    const novelSummary = sanitizeIslamicContent(novelData.summary || novelData.description || "");
    const novelCover = novelData.coverImage || novelData.cover || "";
    if (typeof novelCover === "string" && novelCover.trim() && !isImageAlreadyVerifiedClean(novelCover)) {
      void queueImageForAdminApproval({
        userUid: author.uid,
        displayName: author.displayName || "\u0643\u0627\u062A\u0628",
        username: author.username || "user",
        imageUrl: novelCover,
        imageType: "novel_cover",
        novelId,
        novelTitle
      });
    }
    const novelStatus = novelData.status === "published" || novelData.isDraft === false ? "published" : "draft";
    const language = novelData.language || "ar";
    const violenceLevel = novelData.violenceLevel || "none";
    const moralTone = novelData.moralTone || "neutral";
    const teraboxLink = novelData.teraboxLink || "";
    const insertedNovel = await novelsDb.insert(novelsTable).values({
      id: novelId,
      authorUid: author.uid,
      authorName: author.displayName || "\u0643\u0627\u062A\u0628",
      authorPhoto: author.photoURL || "",
      title: novelTitle,
      genre: novelGenre,
      summary: novelSummary,
      coverImage: novelCover,
      status: novelStatus,
      language,
      violenceLevel,
      moralTone,
      teraboxLink,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).returning();
    const insertedChapters = [];
    if (Array.isArray(chaptersData) && chaptersData.length > 0) {
      for (let i = 0; i < chaptersData.length; i++) {
        const ch = chaptersData[i];
        if (!ch || !ch.title) continue;
        const chapterId = ch.id || import_crypto5.default.randomUUID();
        const chapterOrder = typeof ch.order === "number" ? ch.order : typeof ch.chapterNumber === "number" ? ch.chapterNumber : i + 1;
        const chapterTitle = sanitizeIslamicContent(ch.title.trim());
        const chapterContent = sanitizeIslamicContent(ch.content || ch.text || ch.body || "");
        const chapterDesc = sanitizeIslamicContent(ch.description || ch.summary || "");
        const inserted = await novelsDb.insert(chaptersTable).values({
          id: chapterId,
          novelId,
          title: chapterTitle,
          content: chapterContent,
          description: chapterDesc,
          order: chapterOrder,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        }).returning();
        insertedChapters.push(inserted[0]);
      }
    }
    const baseUrl = req.protocol + "://" + (req.get("host") || "www.roayti.com");
    res.status(201).json({
      success: true,
      message: `\u062A\u0645 \u0631\u0641\u0639 \u0648\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0631\u0648\u0627\u064A\u0629 "${novelTitle}" \u0628\u0646\u062C\u0627\u062D \u0645\u0639 ${insertedChapters.length} \u0641\u0635\u0644! \u0648\u0633\u062A\u062C\u062F\u0647\u0627 \u0641\u064A \u0642\u0627\u0626\u0645\u0629 "\u0627\u0643\u062A\u0628" \u0628\u062D\u0633\u0627\u0628\u0643.`,
      novel: {
        id: novelId,
        title: novelTitle,
        genre: novelGenre,
        status: novelStatus,
        chaptersCount: insertedChapters.length,
        authorUid: author.uid,
        authorName: author.displayName
      },
      chapters: insertedChapters.map((c) => ({
        id: c.id,
        title: c.title,
        order: c.order
      })),
      urls: {
        studioUrl: `${baseUrl}/#editor?novelId=${novelId}`,
        novelUrl: `${baseUrl}/#novel?id=${novelId}`,
        dashboardUrl: `${baseUrl}/#dashboard`
      }
    });
  } catch (e) {
    req.log?.error?.(e);
    res.status(500).json({
      success: false,
      error: e.message || "Internal Server Error",
      message: "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u0648\u0641\u0635\u0648\u0644\u0647\u0627\u060C \u064A\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062F\u062E\u0644\u0629."
    });
  }
});
router14.post("/external/novels/:novelId/chapters/batch", async (req, res) => {
  try {
    const author = await authenticateAuthor(req);
    if (!author) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u064A\u0631\u062C\u0649 \u062A\u0632\u0648\u064A\u062F \u0645\u0641\u062A\u0627\u062D API \u0635\u0627\u0644\u062D."
      });
    }
    const { novelId } = req.params;
    const existingNovel = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm12.and)((0, import_drizzle_orm12.eq)(novelsTable.id, novelId), (0, import_drizzle_orm12.eq)(novelsTable.authorUid, author.uid))).limit(1);
    if (!existingNovel.length) {
      return res.status(404).json({
        success: false,
        error: "Not Found",
        message: "\u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0648 \u0623\u0646\u0643 \u0644\u0627 \u062A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u062A\u0639\u062F\u064A\u0644\u0647\u0627."
      });
    }
    const { chapters } = req.body;
    if (!Array.isArray(chapters) || !chapters.length) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: "\u064A\u062C\u0628 \u0625\u0631\u0633\u0627\u0644 \u0645\u0635\u0641\u0648\u0641\u0629 \u0641\u0635\u0648\u0644 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0641\u0635\u0644 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644."
      });
    }
    const existingChapters = await novelsDb.select().from(chaptersTable).where((0, import_drizzle_orm12.eq)(chaptersTable.novelId, novelId)).orderBy((0, import_drizzle_orm12.desc)(chaptersTable.order)).limit(1);
    let startOrder = existingChapters.length && existingChapters[0].order ? existingChapters[0].order + 1 : 1;
    const insertedChapters = [];
    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      if (!ch || !ch.title) continue;
      const order = typeof ch.order === "number" ? ch.order : startOrder + i;
      const row = await novelsDb.insert(chaptersTable).values({
        id: ch.id || import_crypto5.default.randomUUID(),
        novelId,
        title: sanitizeIslamicContent(ch.title.trim()),
        content: sanitizeIslamicContent(ch.content || ""),
        description: sanitizeIslamicContent(ch.description || ""),
        order,
        createdAt: /* @__PURE__ */ new Date(),
        updatedAt: /* @__PURE__ */ new Date()
      }).returning();
      insertedChapters.push(row[0]);
    }
    await novelsDb.update(novelsTable).set({ updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm12.eq)(novelsTable.id, novelId));
    res.status(201).json({
      success: true,
      message: `\u062A\u0645 \u0625\u0636\u0627\u0641\u0629 ${insertedChapters.length} \u0641\u0635\u0644 \u062C\u062F\u064A\u062F \u0644\u0631\u0648\u0627\u064A\u0629 "${existingNovel[0].title}" \u0628\u0646\u062C\u0627\u062D!`,
      chaptersCount: insertedChapters.length,
      chapters: insertedChapters
    });
  } catch (e) {
    req.log?.error?.(e);
    res.status(500).json({ success: false, error: e.message });
  }
});
var externalApi_default = router14;

// api-server/src/routes/notifications.ts
var import_express15 = require("express");
init_schema();
var import_drizzle_orm13 = require("drizzle-orm");
var router15 = (0, import_express15.Router)();
var isAdminEmail2 = (email) => {
  if (!email) return false;
  const clean = String(email).trim().toLowerCase();
  return clean === "ahmad.meshaal.2040@gmail.com" || clean === "ahnad.meshaal.2040@gmail.com";
};
router15.get("/notifications", async (req, res) => {
  try {
    const { uid } = req.query;
    if (!uid) return res.status(400).json({ error: "uid required" });
    recordUserActivity(uid).catch(() => {
    });
    const rows = await db.select().from(notificationsTable).where((0, import_drizzle_orm13.eq)(notificationsTable.uid, uid)).orderBy((0, import_drizzle_orm13.desc)(notificationsTable.createdAt)).limit(50);
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.post("/notifications", async (req, res) => {
  try {
    const { uid, title, body, type, actorUid, actorName, actorPhoto, novelId, novelTitle } = req.body;
    if (!uid || !title) {
      return res.status(400).json({ error: "uid and title are required" });
    }
    const inserted = await db.insert(notificationsTable).values({
      uid,
      title,
      body: body || "",
      type: type || "general",
      actorUid: actorUid || null,
      actorName: actorName || null,
      actorPhoto: actorPhoto || null,
      novelId: novelId || null,
      novelTitle: novelTitle || null,
      read: false,
      createdAt: /* @__PURE__ */ new Date()
    }).returning();
    await sendPushToUser(uid, {
      title,
      body: body || "",
      url: novelId ? `/?novelId=${encodeURIComponent(novelId)}` : "/",
      tag: type || "general"
    }).catch(() => {
    });
    res.status(201).json(inserted[0]);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.post("/notifications/admin-send", async (req, res) => {
  try {
    const { adminEmail, targetUid, sendToAll, title, body, type, actorName, role } = req.body;
    const isAuthorized = isAdminEmail2(adminEmail);
    if (!isAuthorized) {
      return res.status(403).json({ error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637" });
    }
    if (!title || !body) {
      return res.status(400).json({ error: "title and body are required" });
    }
    const notifType = type || "admin_message";
    const senderName = actorName || "\u0625\u062F\u0627\u0631\u0629 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A (\u0627\u0644\u0645\u062F\u064A\u0631)";
    if (sendToAll) {
      const allUsers = await db.select({ uid: usersTable.uid }).from(usersTable);
      if (!allUsers.length) {
        return res.json({ success: true, count: 0, message: "No users found" });
      }
      const valuesToInsert = allUsers.map((u) => ({
        uid: u.uid,
        title,
        body,
        type: notifType,
        actorName: senderName,
        read: false,
        createdAt: /* @__PURE__ */ new Date()
      }));
      const chunkSize = 100;
      for (let i = 0; i < valuesToInsert.length; i += chunkSize) {
        const chunk = valuesToInsert.slice(i, i + chunkSize);
        await db.insert(notificationsTable).values(chunk);
      }
      await sendPushToAllSubscribers({
        title,
        body,
        url: "/",
        tag: `admin-broadcast-${Date.now()}`
      }).catch(() => {
      });
      return res.json({
        success: true,
        count: allUsers.length,
        message: `\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0628\u0646\u062C\u0627\u062D \u0625\u0644\u0649 \u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A (${allUsers.length} \u062D\u0633\u0627\u0628)`
      });
    }
    if (!targetUid) {
      return res.status(400).json({ error: "targetUid is required when sendToAll is false" });
    }
    const inserted = await db.insert(notificationsTable).values({
      uid: targetUid,
      title,
      body,
      type: notifType,
      actorName: senderName,
      read: false,
      createdAt: /* @__PURE__ */ new Date()
    }).returning();
    await sendPushToUser(targetUid, {
      title,
      body,
      url: "/",
      tag: `admin-msg-${Date.now()}`
    }).catch(() => {
    });
    res.status(201).json({
      success: true,
      count: 1,
      notification: inserted[0],
      message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0625\u0644\u0649 \u0627\u0644\u062D\u0633\u0627\u0628 \u0628\u0646\u062C\u0627\u062D"
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.put("/notifications/:id/read", async (req, res) => {
  try {
    await db.update(notificationsTable).set({ read: true }).where((0, import_drizzle_orm13.eq)(notificationsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.put("/notifications/read-all", async (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: "uid required" });
    await db.update(notificationsTable).set({ read: true }).where((0, import_drizzle_orm13.eq)(notificationsTable.uid, uid));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.delete("/notifications/:id", async (req, res) => {
  try {
    await db.delete(notificationsTable).where((0, import_drizzle_orm13.eq)(notificationsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router15.post("/notifications/welcome", async (req, res) => {
  try {
    const { uid, displayName } = req.body;
    if (!uid) return res.status(400).json({ error: "uid required" });
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1e3);
    const recent = await db.select().from(notificationsTable).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(notificationsTable.uid, uid),
        (0, import_drizzle_orm13.eq)(notificationsTable.type, "welcome"),
        (0, import_drizzle_orm13.gte)(notificationsTable.createdAt, sevenDaysAgo)
      )
    ).limit(1);
    if (recent.length) return res.json({ created: false });
    const greetings = [
      { title: "\u{1F44B} \u0623\u0647\u0644\u0627\u064B \u0648\u0633\u0647\u0644\u0627\u064B!", body: `\u0645\u0631\u062D\u0628\u0627\u064B ${displayName || ""} \u2014 \u064A\u0633\u0639\u062F\u0646\u0627 \u0648\u062C\u0648\u062F\u0643 \u0645\u0639\u0646\u0627 \u0641\u064A \u0631\u0648\u0627\u064A\u062A\u064A. \u0627\u0633\u062A\u0645\u0631 \u0641\u064A \u0643\u062A\u0627\u0628\u062A\u0643 \u0648\u0634\u0627\u0631\u0643 \u0625\u0628\u062F\u0627\u0639\u0643 \u0645\u0639 \u0627\u0644\u0639\u0627\u0644\u0645!` },
      { title: "\u2728 \u0639\u062F\u062A \u0645\u0646 \u062C\u062F\u064A\u062F!", body: `\u0646\u0648\u0631 \u0627\u0644\u0645\u0643\u0627\u0646 ${displayName || ""} \u2014 \u0631\u0648\u0627\u064A\u062A\u064A \u062A\u0646\u062A\u0638\u0631 \u0625\u0628\u062F\u0627\u0639\u0643. \u0645\u0627\u0630\u0627 \u062A\u0643\u062A\u0628 \u0627\u0644\u064A\u0648\u0645\u061F` },
      { title: "\u{1F4D6} \u062D\u064A\u0627\u0643 \u0627\u0644\u0644\u0647!", body: `\u064A\u0627 ${displayName || "\u0635\u062F\u064A\u0642"} \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u062A\u0646\u062A\u0638\u0631\u0643 \u2014 \u0623\u0641\u0643\u0627\u0631 \u062C\u062F\u064A\u062F\u0629 \u062A\u0648\u0644\u062F \u0643\u0644 \u064A\u0648\u0645. \u0623\u0637\u0644\u0642 \u0642\u0644\u0645\u0643!` },
      { title: "\u{1F31F} \u0623\u0647\u0644\u0627\u064B \u0628\u0643!", body: `\u0645\u0631\u062D\u0628\u0627\u064B \u064A\u0627 ${displayName || ""} \u2014 \u0642\u0635\u062A\u0643 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u0642\u062F \u062A\u063A\u064A\u0631 \u062D\u064A\u0627\u0629 \u0623\u062D\u062F\u0647\u0645. \u0644\u0627 \u062A\u062A\u0648\u0642\u0641 \u0639\u0646 \u0627\u0644\u0643\u062A\u0627\u0628\u0629!` }
    ];
    const g = greetings[Math.floor(Math.random() * greetings.length)];
    const inserted = await db.insert(notificationsTable).values({ uid, type: "welcome", title: g.title, body: g.body, id: req.body.id || crypto.randomUUID() }).returning();
    await sendPushToUser(uid, {
      title: g.title,
      body: g.body,
      url: "/",
      tag: "welcome-weekly"
    }).catch(() => {
    });
    res.status(201).json({ created: true, notification: inserted[0] });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var notifications_default = router15;

// api-server/src/routes/moderation.ts
var import_express16 = require("express");
init_schema();
var import_drizzle_orm14 = require("drizzle-orm");
var router16 = (0, import_express16.Router)();
router16.get("/admin/moderation-status", async (_req, res) => {
  try {
    const status = await getServerModerationStatus();
    res.json(status);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
router16.post("/admin/moderation-key", async (req, res) => {
  try {
    const { adminEmail, apiKey, runSweep } = req.body;
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    if (!apiKey || apiKey.trim().length < 15) {
      return res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Google Gemini \u0635\u062D\u064A\u062D" });
    }
    const ok = await saveServerModerationKey(apiKey);
    if (!ok) {
      return res.status(400).json({ error: "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0645\u0641\u062A\u0627\u062D" });
    }
    if (runSweep) {
      triggerBackgroundModerationSweep(apiKey);
    }
    res.json({
      success: true,
      hasKey: true,
      message: "\u062A\u0645 \u0631\u0628\u0637 \u0648\u062A\u0641\u0639\u064A\u0644 \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0641\u062D\u0635 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0628\u0646\u062C\u0627\u062D \u2713"
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router16.get("/admin/moderation-requests", async (req, res) => {
  try {
    const { adminEmail } = req.query;
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    const requests = await listModerationRequests();
    res.json(requests);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router16.post("/admin/moderation-requests/:id/decide", async (req, res) => {
  try {
    const { id } = req.params;
    const { adminEmail, decision } = req.body;
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    if (decision !== "approve" && decision !== "reject") {
      return res.status(400).json({ error: "decision must be 'approve' or 'reject'" });
    }
    const result = await decideModerationRequest({ requestId: id, decision });
    res.json(result);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router16.post("/admin/restore-novel-images", async (req, res) => {
  try {
    const { adminEmail } = req.body;
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    const result = await restoreUnapprovedBlackenedImages();
    res.json({
      success: true,
      ...result,
      message: `\u062A\u0645\u062A \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0628\u0646\u062C\u0627\u062D: \u0627\u0633\u062A\u064F\u0639\u064A\u062F\u062A ${result.restoredNovels} \u0635\u0648\u0631\u0629 \u063A\u0644\u0627\u0641 \u0631\u0648\u0627\u064A\u0629 \u0648 ${result.restoredUsers} \u0635\u0648\u0631\u0629 \u062D\u0633\u0627\u0628\u060C \u0648\u0623\u064F\u0632\u064A\u0644\u062A ${result.clearedUnrecoverableBlack} \u0635\u0648\u0631\u0629 \u0633\u0648\u062F\u0627\u0621 \u063A\u064A\u0631 \u0645\u0639\u062A\u0645\u062F\u0629 \u0645\u0646 \u0627\u0644\u0645\u062F\u064A\u0631.`
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router16.post("/admin/moderate-user-image", async (req, res) => {
  try {
    const { adminEmail, targetUid, imageType = "avatar", novelId } = req.body;
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    if (!targetUid && !novelId) {
      return res.status(400).json({ error: "targetUid or novelId is required" });
    }
    let resolvedUid = targetUid;
    let novelTitle;
    if (imageType === "novel_cover" && novelId) {
      const nRows = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm14.eq)(novelsTable.id, novelId)).limit(1);
      if (!nRows.length) {
        return res.status(404).json({ error: "\u0627\u0644\u0631\u0648\u0627\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      }
      resolvedUid = resolvedUid || nRows[0].authorUid;
      novelTitle = nRows[0].title;
      await novelsDb.update(novelsTable).set({ coverImage: BLACK_REPLACEMENT_IMAGE, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm14.eq)(novelsTable.id, novelId));
    } else if (imageType === "banner") {
      await db.update(usersTable).set({ bannerURL: BLACK_REPLACEMENT_IMAGE, updatedAt: /* @__PURE__ */ new Date() }).where((0, import_drizzle_orm14.eq)(usersTable.uid, resolvedUid));
    } else {
      await syncBlackAvatarAcrossUserContent(resolvedUid);
    }
    await sendClientRemovalNotice({
      userUid: resolvedUid,
      imageType,
      novelId,
      novelTitle
    });
    res.json({
      success: true,
      replacementUrl: BLACK_REPLACEMENT_IMAGE,
      moderationNotice: USER_MODERATION_REMOVAL_MESSAGE,
      message: "\u062A\u0645 \u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0635\u0648\u0631\u0629 \u0628\u0635\u0648\u0631\u0629 \u0633\u0648\u062F\u0627\u0621 \u0648\u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0644\u0644\u0639\u0645\u064A\u0644 \u0628\u0646\u062C\u0627\u062D."
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
router16.post("/admin/scan-all-images", async (req, res) => {
  try {
    const { adminEmail } = req.body;
    const extraApiKey = req.headers["x-gemini-api-key"] || "";
    if (!isAdminEmail2(adminEmail)) {
      return res.status(403).json({
        error: "\u0645\u0645\u0646\u0648\u0639: \u0647\u0630\u0647 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0645\u062D\u0635\u0648\u0631\u0629 \u062D\u0635\u0631\u0627\u064B \u0628\u0627\u0644\u0645\u062F\u064A\u0631 ahmad.meshaal.2040@gmail.com \u0641\u0642\u0637"
      });
    }
    if (extraApiKey && extraApiKey.trim().length >= 15) {
      await saveServerModerationKey(extraApiKey);
    }
    const modStatus = await getServerModerationStatus();
    if (!modStatus.hasKey && (!extraApiKey || extraApiKey.trim().length < 15)) {
      return res.status(400).json({
        error: "\u26A0\uFE0F \u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D Google Gemini \u0645\u0641\u0639\u0651\u0644 \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0644\u0641\u062D\u0635 \u0627\u0644\u0635\u0648\u0631! \u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0645\u0641\u062A\u0627\u062D Gemini \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 \u0641\u064A \u0635\u0641\u062D\u0629 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u062B\u0645 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
      });
    }
    const allUsers = await db.select().from(usersTable);
    const allNovels = await novelsDb.select().from(novelsTable);
    let scannedImages = 0;
    let aiVerifiedCount = 0;
    let flaggedCount = 0;
    for (const user of allUsers) {
      if (user.photoURL && !isBlackReplacementImage(user.photoURL) && user.photoURL.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: user.uid,
          displayName: user.displayName,
          username: user.username || void 0,
          imageUrl: user.photoURL,
          imageType: "avatar",
          extraApiKey
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }
      if (user.bannerURL && !isBlackReplacementImage(user.bannerURL) && user.bannerURL.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: user.uid,
          displayName: user.displayName,
          username: user.username || void 0,
          imageUrl: user.bannerURL,
          imageType: "banner",
          extraApiKey
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }
    }
    for (const novel of allNovels) {
      if (novel.coverImage && !isBlackReplacementImage(novel.coverImage) && novel.coverImage.trim().length >= 20) {
        scannedImages++;
        const check = await queueImageForAdminApproval({
          userUid: novel.authorUid,
          displayName: novel.authorName || "\u0643\u0627\u062A\u0628",
          imageUrl: novel.coverImage,
          imageType: "novel_cover",
          novelId: novel.id,
          novelTitle: novel.title,
          extraApiKey
        });
        if (check.checked) aiVerifiedCount++;
        if (check.isFlagged) flaggedCount++;
      }
    }
    const pendingRequests = await listModerationRequests();
    res.json({
      success: true,
      scannedUsers: allUsers.length,
      scannedNovels: allNovels.length,
      scannedImages,
      aiVerifiedCount,
      flaggedCount,
      pendingRequests,
      message: pendingRequests.length > 0 ? `\u062A\u0645 \u0641\u062D\u0635 ${scannedImages} \u0635\u0648\u0631\u0629 \u2014 \u064A\u0648\u062C\u062F ${pendingRequests.length} \u0635\u0648\u0631\u0629 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0631\u0627\u0631\u0643 (\u0645\u0648\u0627\u0641\u0642\u0629 \u0623\u0648 \u0631\u0641\u0636) \u0623\u062F\u0646\u0627\u0647.` : `\u062A\u0645 \u0641\u062D\u0635 ${scannedImages} \u0635\u0648\u0631\u0629 \u0628\u0646\u062C\u0627\u062D (${aiVerifiedCount} \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A)\u060C \u0648\u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631 \u0645\u0639\u0644\u0651\u0642\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629.`
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});
var moderation_default = router16;

// api-server/src/routes/push.ts
var import_express17 = require("express");
var router17 = (0, import_express17.Router)();
router17.get("/push/vapid-public-key", async (_req, res) => {
  try {
    const publicKey = await getVapidPublicKey();
    res.json({ publicKey });
  } catch (e) {
    res.status(500).json({ error: e?.message || "Failed to load VAPID key" });
  }
});
router17.get("/push/status", async (req, res) => {
  try {
    const uid = String(req.query?.uid || "").trim();
    const count = uid ? await getUserPushSubscriptionCount(uid) : 0;
    res.json({ subscribedDevices: count, active: count > 0 });
  } catch (e) {
    res.status(500).json({ error: e?.message || "Failed to get push status" });
  }
});
router17.post("/push/subscribe", async (req, res) => {
  try {
    const { uid, subscription } = req.body;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0634\u062A\u0631\u0627\u0643 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629" });
    }
    await savePushSubscription({
      uid: uid || "guest",
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      userAgent: req.headers["user-agent"] || ""
    });
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e?.message || "Failed to save subscription" });
  }
});
router17.post("/push/unsubscribe", async (req, res) => {
  try {
    const endpoint = String(req.body?.endpoint || "").trim();
    if (endpoint) {
      await removePushSubscription(endpoint);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e?.message || "Failed to unsubscribe" });
  }
});
router17.post("/push/heartbeat", async (req, res) => {
  try {
    const uid = String(req.body?.uid || "").trim();
    if (uid) {
      await recordUserActivity(uid);
    }
    res.json({ ok: true });
  } catch {
    res.json({ ok: false });
  }
});
router17.post("/push/test", async (req, res) => {
  try {
    const uid = String(req.body?.uid || "").trim();
    if (!uid) {
      return res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B" });
    }
    const result = await sendPushToUser(uid, {
      title: "\u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0644\u062C\u0648\u0627\u0644 \u062A\u0639\u0645\u0644 \u0628\u0646\u062C\u0627\u062D! \u{1F514}",
      body: "\u0633\u062A\u0635\u0644\u0643 \u0645\u0646 \u0627\u0644\u0622\u0646 \u0643\u0644 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0631\u0648\u0627\u064A\u062A\u064A \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0644\u0649 \u062C\u0648\u0627\u0644\u0643: \u0627\u0644\u0641\u0635\u0648\u0644 \u0627\u0644\u062C\u062F\u064A\u062F\u0629\u060C \u0627\u0644\u062A\u0639\u0644\u064A\u0642\u0627\u062A\u060C \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0627\u062A\u060C \u0648\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0625\u062F\u0627\u0631\u0629.",
      url: "/",
      tag: `test-push-${Date.now()}`
    });
    res.json({ success: result.sent > 0, ...result });
  } catch (e) {
    res.status(500).json({ error: e?.message || "Failed to send test push" });
  }
});
router17.get("/push/cron-reengage", async (req, res) => {
  try {
    const cronSecret = (process.env.CRON_SECRET || "").trim();
    const authHeader = String(req.headers["authorization"] || "").trim();
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const summary = await runInactivityReengagementSweep({ inactiveDays: 5 });
    res.json({ ok: true, ...summary });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: e?.message || "Cron sweep failed" });
  }
});
var push_default = router17;

// api-server/src/routes/index.ts
var router18 = (0, import_express18.Router)();
router18.use(health_default);
router18.use(gemini_default);
router18.use(geminiImages_default);
router18.use(upload_default);
router18.use(users_default);
router18.use(novels_default);
router18.use(chapters_default);
router18.use(follows_default);
router18.use(library_default);
router18.use(progress_default);
router18.use(comments_default);
router18.use(characters_default);
router18.use(sitemap_default);
router18.use(externalApi_default);
router18.use(notifications_default);
router18.use(moderation_default);
router18.use(push_default);
var routes_default = router18;

// api-server/src/lib/logger.ts
var import_pino = __toESM(require("pino"), 1);
var logger = (0, import_pino.default)({
  level: process.env.LOG_LEVEL ?? "info",
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers['set-cookie']"
  ]
});

// api-server/src/app.ts
var app = (0, import_express19.default)();
var didRunStartupRestore = false;
app.use(
  (0, import_pino_http.default)({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0]
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode
        };
      }
    }
  })
);
app.use((0, import_cors.default)());
app.use(import_express19.default.json({ limit: "15mb" }));
app.use(import_express19.default.urlencoded({ extended: true, limit: "15mb" }));
app.use("/api", health_default);
app.use("/api", gemini_default);
app.use("/api", geminiImages_default);
app.use("/api", async (req, res, next) => {
  try {
    await ensureDbReady();
    if (!didRunStartupRestore) {
      didRunStartupRestore = true;
      await restoreUnapprovedBlackenedImages().catch(() => {
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}, routes_default);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});
app.use("/api", (err, _req, res, _next) => {
  const status = typeof err?.status === "number" ? err.status : 500;
  res.status(status).json({ error: err?.message || "Internal server error" });
});
var app_default = app;

// api-server/src/seo.ts
function resolveBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.get("host") || "roayti.com";
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  return `${proto}://${host}`;
}
function registerSeoRoutes(app2) {
  app2.get("/sitemap.xml", async (req, res) => {
    try {
      await ensureDbReady().catch(() => {
      });
      const xml = await generateSitemapXml(resolveBaseUrl(req));
      res.header("Content-Type", "application/xml; charset=utf-8");
      res.header("Cache-Control", "public, max-age=3600, s-maxage=3600");
      res.status(200).send(xml);
    } catch {
      res.status(500).send("Error generating sitemap");
    }
  });
  app2.get(["/sitemap.html", "/sitemap-view"], async (req, res) => {
    try {
      await ensureDbReady().catch(() => {
      });
      const html = await generateSitemapHtml(resolveBaseUrl(req));
      res.header("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(html);
    } catch {
      res.status(500).send("Error generating HTML sitemap");
    }
  });
  app2.get("/robots.txt", (req, res) => {
    const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${resolveBaseUrl(req)}/sitemap.xml
`;
    res.header("Content-Type", "text/plain; charset=utf-8");
    res.send(robotsTxt);
  });
  app2.get("/ads.txt", (_req, res) => {
    res.header("Content-Type", "text/plain; charset=utf-8");
    res.header("Cache-Control", "public, max-age=86400");
    res.send(
      "google.com, pub-7108609286164560, DIRECT, f08c47fec0942fa0\ngoogle.com, pub-7086144983381280, DIRECT, f08c47fec0942fa0\n"
    );
  });
}

// server.ts
init_schema();
var import_drizzle_orm15 = require("drizzle-orm");
async function startServer() {
  const app2 = (0, import_express20.default)();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3e3;
  app2.get("/dist_complete.zip", (req, res) => {
    const filePath = import_path3.default.join(process.cwd(), "dist_complete.zip");
    res.download(filePath, "dist_complete.zip");
  });
  app2.get("/download-dist-zip", (req, res) => {
    const filePath = import_path3.default.join(process.cwd(), "dist_complete.zip");
    res.download(filePath, "dist_complete.zip");
  });
  app2.get("/roayti-full-project.zip", (req, res) => {
    const filePath = import_path3.default.join(process.cwd(), "roayti-full-project.zip");
    res.download(filePath, "roayti-full-project.zip");
  });
  app2.get("/download-project-zip", (req, res) => {
    const filePath = import_path3.default.join(process.cwd(), "roayti-full-project.zip");
    res.download(filePath, "roayti-full-project.zip");
  });
  registerSeoRoutes(app2);
  app2.use(app_default);
  const isProduction = process.env.NODE_ENV === "production" || import_fs3.default.existsSync(import_path3.default.join(process.cwd(), "dist", "index.html"));
  if (!isProduction) {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app2.use(vite.middlewares);
  } else {
    const distPath = import_path3.default.join(process.cwd(), "dist");
    app2.use(import_express20.default.static(distPath, { index: false }));
    app2.get("*", async (req, res) => {
      try {
        const indexPath = import_path3.default.join(distPath, "index.html");
        let html = import_fs3.default.readFileSync(indexPath, "utf8");
        let novelId = req.query.novelId || req.query.id;
        if (!novelId && req.path.startsWith("/novel/")) {
          novelId = req.path.split("/")[2];
        }
        if (novelId) {
          try {
            const rows = await novelsDb.select().from(novelsTable).where((0, import_drizzle_orm15.eq)(novelsTable.id, novelId)).limit(1);
            if (rows.length > 0) {
              const novel = rows[0];
              if (novel.status !== "published") {
                html = html.replace(/<meta name="robots" content=".*?"\s*\/?>/gi, `<meta name="robots" content="noindex, nofollow" />`);
              } else {
                const cleanTitle = sanitizeIslamicContent(novel.title || "");
                const cleanSummary = sanitizeIslamicContent(novel.summary || "");
                const pageTitle = `${cleanTitle} | \u0631\u0648\u0627\u064A\u0629 \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti`;
                const pageDesc = cleanSummary ? cleanSummary.slice(0, 200) : `\u0627\u0642\u0631\u0623 \u0631\u0648\u0627\u064A\u0629 ${cleanTitle} \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0644\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0635\u0635 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A.`;
                const coverImg = novel.coverImage || "https://roayti.com/pwa-512x512.png";
                html = html.replace(/<meta name="robots" content=".*?"\s*\/?>/gi, `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />`);
                html = html.replace(/<title>.*?<\/title>/gi, `<title>${pageTitle}</title>`);
                html = html.replace(/<meta name="description" content=".*?"\s*\/?>/gi, `<meta name="description" content="${pageDesc}" />`);
                html = html.replace(/<meta property="og:title" content=".*?"\s*\/?>/gi, `<meta property="og:title" content="${pageTitle}" />`);
                html = html.replace(/<meta property="og:description" content=".*?"\s*\/?>/gi, `<meta property="og:description" content="${pageDesc}" />`);
                html = html.replace(/<meta property="og:image" content=".*?"\s*\/?>/gi, `<meta property="og:image" content="${coverImg}" />`);
                html = html.replace(/<meta name="twitter:title" content=".*?"\s*\/?>/gi, `<meta name="twitter:title" content="${pageTitle}" />`);
                html = html.replace(/<meta name="twitter:description" content=".*?"\s*\/?>/gi, `<meta name="twitter:description" content="${pageDesc}" />`);
                html = html.replace(/<meta name="twitter:image" content=".*?"\s*\/?>/gi, `<meta name="twitter:image" content="${coverImg}" />`);
              }
            }
          } catch (_) {
          }
        } else {
          const reqPath = req.path.toLowerCase().replace(/\/$/, "");
          let pageTitle = "";
          let pageDesc = "";
          if (reqPath === "/privacy") {
            pageTitle = "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 \u0648\u0645\u0644\u0641\u0627\u062A \u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637 | \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti";
            pageDesc = "\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u0644\u0640 Google AdSense \u0648\u0645\u0644\u0641\u0627\u062A \u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u0627\u0631\u062A\u0628\u0627\u0637 \u0648\u062D\u0645\u0627\u064A\u0629 \u062D\u0642\u0648\u0642 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A.";
          } else if (reqPath === "/about") {
            pageTitle = "\u0645\u0646 \u0646\u062D\u0646 | \u0639\u0646 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0648\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0643\u0627\u062A\u0628 \u0627\u0644\u0630\u0643\u064A Roayti";
            pageDesc = "\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A\u060C \u0627\u0644\u0628\u064A\u0626\u0629 \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0644\u0642\u0631\u0627\u0621\u0629 \u0648\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0627\u0644\u062A\u0641\u0627\u0639\u0644\u064A\u0629 \u0648\u062A\u0645\u0643\u064A\u0646 \u0627\u0644\u0645\u0624\u0644\u0641\u064A\u0646 \u0628\u062A\u0642\u0646\u064A\u0627\u062A \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u0627\u0644\u0623\u062E\u0644\u0627\u0642\u064A.";
          } else if (reqPath === "/terms") {
            pageTitle = "\u0634\u0631\u0648\u0637 \u0648\u0623\u062D\u0643\u0627\u0645 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0648\u0627\u0644\u0645\u0644\u0643\u064A\u0629 \u0627\u0644\u0641\u0643\u0631\u064A\u0629 | \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti";
            pageDesc = "\u0634\u0631\u0648\u0637 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A\u060C \u062D\u0645\u0627\u064A\u0629 \u062D\u0642\u0648\u0642 \u0627\u0644\u0645\u0644\u0643\u064A\u0629 \u0627\u0644\u0641\u0643\u0631\u064A\u0629 \u0644\u0644\u0645\u0624\u0644\u0641\u064A\u0646 \u0628\u0646\u0633\u0628\u0629 100%\u060C \u0648\u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0646\u0634\u0631 \u0648\u0627\u0644\u0623\u0645\u0627\u0646.";
          } else if (reqPath === "/contact") {
            pageTitle = "\u0627\u062A\u0635\u0644 \u0628\u0646\u0627 \u0648\u0627\u0644\u062F\u0639\u0645 \u0627\u0644\u0641\u0646\u064A | \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti";
            pageDesc = "\u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0641\u0631\u064A\u0642 \u0627\u0644\u062F\u0639\u0645 \u0627\u0644\u0641\u0646\u064A \u0648\u0625\u062F\u0627\u0631\u0629 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A \u0644\u0644\u0627\u0633\u062A\u0641\u0633\u0627\u0631\u0627\u062A \u0627\u0644\u0639\u0627\u0645\u0629\u060C \u0628\u0644\u0627\u063A\u0627\u062A \u062D\u0642\u0648\u0642 \u0627\u0644\u0645\u0644\u0643\u064A\u0629 \u0627\u0644\u0641\u0643\u0631\u064A\u0629 DMCA\u060C \u0648\u0645\u0642\u062A\u0631\u062D\u0627\u062A \u0627\u0644\u062A\u0637\u0648\u064A\u0631.";
          } else if (reqPath === "/faq") {
            pageTitle = "\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629 \u0648\u062F\u0644\u064A\u0644 \u0627\u0644\u0645\u0646\u0635\u0629 | \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A Roayti";
            pageDesc = "\u0625\u062C\u0627\u0628\u0627\u062A \u0634\u0627\u0645\u0644\u0629 \u062D\u0648\u0644 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629\u060C \u0646\u0634\u0631 \u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A\u060C \u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0645\u0644\u0643\u064A\u0629 \u0627\u0644\u0641\u0643\u0631\u064A\u0629\u060C \u0648\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0643\u0627\u062A\u0628 \u0627\u0644\u0630\u0643\u064A \u0639\u0644\u0649 \u0645\u0646\u0635\u0629 \u0631\u0648\u0627\u064A\u062A\u064A.";
          }
          if (pageTitle && pageDesc) {
            html = html.replace(/<title>.*?<\/title>/gi, `<title>${pageTitle}</title>`);
            html = html.replace(/<meta name="description" content=".*?"\s*\/?>/gi, `<meta name="description" content="${pageDesc}" />`);
            html = html.replace(/<meta property="og:title" content=".*?"\s*\/?>/gi, `<meta property="og:title" content="${pageTitle}" />`);
            html = html.replace(/<meta property="og:description" content=".*?"\s*\/?>/gi, `<meta property="og:description" content="${pageDesc}" />`);
            html = html.replace(/<meta name="twitter:title" content=".*?"\s*\/?>/gi, `<meta name="twitter:title" content="${pageTitle}" />`);
            html = html.replace(/<meta name="twitter:description" content=".*?"\s*\/?>/gi, `<meta name="twitter:description" content="${pageDesc}" />`);
          }
        }
        res.send(html);
      } catch (err) {
        res.sendFile(import_path3.default.join(distPath, "index.html"));
      }
    });
  }
  app2.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
