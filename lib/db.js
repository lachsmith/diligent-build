const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { generateSeed } = require('./seed');

// Bump when the schema changes. On start, a different stored version drops all tables and reseeds.
const SCHEMA_VERSION = 2;

const SCHEMA = `
  CREATE TABLE meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE people (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    team TEXT NOT NULL,
    title TEXT NOT NULL,
    seniority TEXT NOT NULL CHECK (seniority IN ('exec', 'senior', 'staff')),
    status TEXT NOT NULL CHECK (status IN ('active', 'left')),
    left_on TEXT,
    edge_case TEXT
  );
  CREATE TABLE seats (
    id INTEGER PRIMARY KEY,
    person_id INTEGER NOT NULL REFERENCES people(id),
    tool TEXT NOT NULL,
    has_data INTEGER NOT NULL,
    logins_30d INTEGER NOT NULL,
    uses_1 INTEGER NOT NULL,
    uses_2 INTEGER NOT NULL,
    uses_3 INTEGER NOT NULL,
    uses_4 INTEGER NOT NULL,
    flagged INTEGER NOT NULL DEFAULT 0,
    flagged_at TEXT,
    UNIQUE (person_id, tool)
  );
`;

function storedVersion(db) {
  const hasMeta = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'").get();
  if (!hasMeta) return null;
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get();
  return row ? Number(row.value) : null;
}

function resetSchema(db) {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all();
  db.exec('PRAGMA foreign_keys = OFF');
  for (const { name } of tables) db.exec(`DROP TABLE "${name}"`);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
  db.prepare("INSERT INTO meta (key, value) VALUES ('schema_version', ?)").run(String(SCHEMA_VERSION));
}

function seed(db, options) {
  const { people, seats } = generateSeed(options);
  const insertPerson = db.prepare(
    'INSERT INTO people (name, email, team, title, seniority, status, left_on, edge_case) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertSeat = db.prepare(
    'INSERT INTO seats (person_id, tool, has_data, logins_30d, uses_1, uses_2, uses_3, uses_4) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  db.exec('BEGIN');
  try {
    const ids = people.map((p) =>
      Number(insertPerson.run(p.name, p.email, p.team, p.title, p.seniority, p.status, p.leftOn ?? null, p.edgeCase ?? null).lastInsertRowid)
    );
    for (const s of seats) insertSeat.run(ids[s.personIndex], s.tool, s.hasData ? 1 : 0, s.logins, ...s.uses);
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded_at', ?)").run(new Date().toISOString());
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function countPeople(db) {
  return db.prepare('SELECT COUNT(*) AS n FROM people').get().n;
}

/** Opens the database, resets it if the schema version changed, and seeds only if it is empty. */
function openDb(dbPath, { seedCount = 400, seedNumber } = {}) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  if (storedVersion(db) !== SCHEMA_VERSION) resetSchema(db);
  if (countPeople(db) === 0) seed(db, { count: seedCount, seed: seedNumber });
  return db;
}

/** Joined rows the rule needs: one per seat, with its person. */
function listSeats(db, onlyId) {
  const sql = `
    SELECT s.id, s.tool, s.has_data, s.logins_30d, s.uses_1, s.uses_2, s.uses_3, s.uses_4, s.flagged, s.flagged_at,
           p.id AS person_id, p.name, p.email, p.team, p.title, p.seniority, p.status, p.left_on, p.edge_case
    FROM seats s JOIN people p ON p.id = s.person_id`;
  if (onlyId != null) return db.prepare(`${sql} WHERE s.id = ?`).all(onlyId);
  return db.prepare(`${sql} ORDER BY s.id`).all();
}

function getSeat(db, id) {
  return listSeats(db, id)[0] ?? null;
}

/** Records the intent to reduce a seat at renewal. Nothing is removed or sent. */
function setFlag(db, id, flagged) {
  db.prepare('UPDATE seats SET flagged = ?, flagged_at = ? WHERE id = ?')
    .run(flagged ? 1 : 0, flagged ? new Date().toISOString() : null, id);
}

module.exports = { openDb, listSeats, getSeat, setFlag, countPeople, SCHEMA_VERSION };
