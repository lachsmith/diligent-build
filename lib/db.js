const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS health_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL
    )
  `);
  return db;
}

function recordCheck(db) {
  db.prepare('INSERT INTO health_checks (created_at) VALUES (?)').run(new Date().toISOString());
}

function countChecks(db) {
  return db.prepare('SELECT COUNT(*) AS n FROM health_checks').get().n;
}

module.exports = { openDb, recordCheck, countChecks };
