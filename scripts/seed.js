// Seeds the database if it is empty. Usage: node scripts/seed.js [--count 400] [--reset]
const fs = require('node:fs');
const path = require('node:path');
const { openDb, countPeople } = require('../lib/db');

const args = process.argv.slice(2);
const countArg = args.indexOf('--count');
const count = countArg >= 0 ? Number(args[countArg + 1]) : Number(process.env.SEED_COUNT) || 400;
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db');

if (args.includes('--reset')) {
  for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) fs.rmSync(f, { force: true });
}

const db = openDb(dbPath, { seedCount: count });
const seats = db.prepare('SELECT tool, COUNT(*) AS n FROM seats GROUP BY tool').all();
console.log(`${countPeople(db)} people in ${dbPath}`);
for (const s of seats) console.log(`  ${s.tool}: ${s.n} seats`);
db.close();
