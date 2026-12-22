import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import type { Resource } from "../src/lib/types.ts";
import { resources as seed } from "../src/data/resources.ts";

export type Db = DatabaseSync;

/** Each entry runs once, in order; `user_version` records how far a database has got. */
const migrations = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('researcher','admin')),
    password TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    seen_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE invites (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL COLLATE NOCASE,
    role TEXT NOT NULL CHECK (role IN ('researcher','admin')),
    created_by TEXT NOT NULL REFERENCES users(id),
    expires_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE resources (
    id TEXT PRIMARY KEY,
    owner_id TEXT REFERENCES users(id),
    type TEXT NOT NULL CHECK (type IN ('report','dataset','publication','media','activity')),
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft','submitted','under_review','revision','approved','published','archived')),
    access TEXT NOT NULL CHECK (access IN ('open','restricted')),
    stratum TEXT NOT NULL CHECK (stratum IN ('air','surface','ice','sea','bed')),
    height_m REAL NOT NULL,
    date TEXT NOT NULL,
    body TEXT NOT NULL CHECK (json_valid(body)),
    views INTEGER NOT NULL DEFAULT 0,
    downloads INTEGER NOT NULL DEFAULT 0,
    file_key TEXT,
    file_name TEXT,
    file_type TEXT,
    file_size INTEGER
  ) STRICT;
  CREATE INDEX resources_status ON resources(status, date DESC);
  CREATE INDEX resources_owner ON resources(owner_id);

  CREATE VIRTUAL TABLE resources_fts USING fts5(id UNINDEXED, title, summary, authors, tags, tokenize = 'unicode61 remove_diacritics 2');

  CREATE TABLE history (
    seq INTEGER PRIMARY KEY,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    by_name TEXT NOT NULL,
    note TEXT,
    at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX history_resource ON history(resource_id, seq DESC);

  CREATE TABLE access_requests (
    id TEXT PRIMARY KEY,
    ref_hash TEXT NOT NULL UNIQUE,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    affiliation TEXT NOT NULL,
    purpose TEXT NOT NULL,
    decision TEXT NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','denied')),
    decided_at INTEGER,
    created_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX requests_decision ON access_requests(decision, created_at DESC);

  CREATE TABLE posts (
    id TEXT PRIMARY KEY,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('instagram','x','linkedin','youtube','website')),
    text TEXT NOT NULL,
    hashtags TEXT NOT NULL CHECK (json_valid(hashtags)),
    status TEXT NOT NULL CHECK (status IN ('draft','scheduled','posted','failed')),
    scheduled_for TEXT,
    created_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE audit (
    seq INTEGER PRIMARY KEY,
    at TEXT NOT NULL,
    actor TEXT,
    action TEXT NOT NULL,
    target TEXT,
    ip TEXT
  ) STRICT;
  `,
];

export function tx<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function openDb(path: string): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path, { allowExtension: false });
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA trusted_schema = OFF;
    PRAGMA busy_timeout = 3000;
  `);
  // The same few statements run all day: compile each once.
  const compile = db.prepare.bind(db);
  const compiled = new Map<string, StatementSync>();
  db.prepare = (sql: string) => {
    let s = compiled.get(sql);
    if (!s) {
      s = compile(sql);
      if (compiled.size < 500) compiled.set(sql, s);
    }
    return s;
  };

  const { user_version: at } = db.prepare("PRAGMA user_version").get() as { user_version: number };
  for (let i = at; i < migrations.length; i++) {
    tx(db, () => {
      db.exec(migrations[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
  const { n } = db.prepare("SELECT count(*) AS n FROM resources").get() as { n: number };
  if (n === 0) tx(db, () => seed.forEach((r) => insertResource(db, r, null)));
  return db;
}

/** Fields that have their own column; everything else type-specific goes into the JSON body. */
const columns = new Set(["id", "type", "title", "summary", "status", "access", "stratum", "heightM", "date", "views", "downloads", "hasFile"]);

export function insertResource(db: Db, r: Resource, ownerId: string | null) {
  const body = JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => !columns.has(k) && v !== undefined)));
  db.prepare(
    `INSERT INTO resources (id, owner_id, type, title, summary, status, access, stratum, height_m, date, body, views, downloads)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(r.id, ownerId, r.type, r.title, r.summary, r.status, r.access, r.stratum, r.heightM, r.date, body, r.views, r.downloads);
  indexResource(db, r);
}

export function updateResource(db: Db, r: Resource) {
  const body = JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => !columns.has(k) && v !== undefined)));
  db.prepare("UPDATE resources SET title = ?, summary = ?, access = ?, stratum = ?, height_m = ?, body = ? WHERE id = ?").run(
    r.title, r.summary, r.access, r.stratum, r.heightM, body, r.id,
  );
  db.prepare("DELETE FROM resources_fts WHERE id = ?").run(r.id);
  indexResource(db, r);
}

function indexResource(db: Db, r: Resource) {
  db.prepare("INSERT INTO resources_fts (id, title, summary, authors, tags) VALUES (?, ?, ?, ?, ?)").run(
    r.id, r.title, r.summary, r.authors.join(" "), r.tags.join(" "),
  );
}

export interface Row {
  id: string;
  owner_id: string | null;
  type: string;
  title: string;
  summary: string;
  status: Resource["status"];
  access: Resource["access"];
  stratum: Resource["stratum"];
  height_m: number;
  date: string;
  body: string;
  views: number;
  downloads: number;
  file_key: string | null;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
}

/** Public shape. Never includes the owner's id or where the file is stored. */
export function toResource(row: Row): Resource {
  return {
    ...JSON.parse(row.body),
    id: row.id,
    type: row.type,
    title: row.title,
    summary: row.summary,
    status: row.status,
    access: row.access,
    stratum: row.stratum,
    heightM: row.height_m,
    date: row.date,
    views: row.views,
    downloads: row.downloads,
    hasFile: row.file_key !== null,
  } as Resource;
}
