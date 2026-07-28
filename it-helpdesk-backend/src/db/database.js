/**
 * db/database.js
 * Pure-JS SQLite via sql.js — no native bindings required.
 * Persists to data/servicehub.db on disk between restarts.
 */
import initSqlJs from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR  = path.join(__dirname, '../../data')
const DB_PATH   = path.join(DATA_DIR, 'servicehub.db')

let db   = null
let SQL  = null

/* ── persist helper ─────────────────────────────────────────── */
function save() {
  const data = db.export()
  fs.writeFileSync(DB_PATH, Buffer.from(data))
}

/* ── query helpers ──────────────────────────────────────────── */
export function run(sql, params = []) {
  db.run(sql, params)
  save()
  // Return a last-insert-rowid style object
  const rows = db.exec('SELECT last_insert_rowid() as id')
  return { lastInsertRowid: rows[0]?.values[0][0] ?? null }
}

export function get(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return row
  }
  stmt.free()
  return null
}

export function all(sql, params = []) {
  const stmt   = db.prepare(sql)
  const rows   = []
  stmt.bind(params)
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

/* ── init ───────────────────────────────────────────────────── */
export async function initDB() {
  fs.mkdirSync(DATA_DIR, { recursive: true })

  SQL = await initSqlJs()

  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buf)
    console.log('📂 Loaded existing database from', DB_PATH)
  } else {
    db = new SQL.Database()
    console.log('🆕 Created new database at', DB_PATH)
  }

  createSchema()
  return db
}

/* ── schema ─────────────────────────────────────────────────── */
function createSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'employee',   -- employee | admin
      department  TEXT DEFAULT 'General',
      workspace   TEXT DEFAULT 'acme.servicehub.com',
      avatar      TEXT DEFAULT '',
      created_at  TEXT DEFAULT (datetime('now'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT NOT NULL,
      category    TEXT NOT NULL DEFAULT 'Other',
      priority    TEXT NOT NULL DEFAULT 'Medium',   -- High | Medium | Low
      status      TEXT NOT NULL DEFAULT 'Backlog',  -- Backlog | Assigned | In Review | Closed
      sla_hours   INTEGER DEFAULT 24,
      created_by  TEXT NOT NULL,
      assignee_id TEXT,
      workspace   TEXT DEFAULT 'acme.servicehub.com',
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now')),
      closed_at   TEXT,
      FOREIGN KEY (created_by)  REFERENCES users(id),
      FOREIGN KEY (assignee_id) REFERENCES users(id)
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS comments (
      id          TEXT PRIMARY KEY,
      ticket_id   TEXT NOT NULL,
      author_id   TEXT NOT NULL,
      body        TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (ticket_id)  REFERENCES tickets(id),
      FOREIGN KEY (author_id)  REFERENCES users(id)
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS activity_log (
      id          TEXT PRIMARY KEY,
      ticket_id   TEXT NOT NULL,
      actor_id    TEXT NOT NULL,
      action      TEXT NOT NULL,
      meta        TEXT DEFAULT '{}',
      created_at  TEXT DEFAULT (datetime('now'))
    )
  `)

  save()
  console.log('✅ Schema ready')
}
