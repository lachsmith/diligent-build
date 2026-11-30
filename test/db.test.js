const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb, listSeats, countPeople } = require('../lib/db');
const { generateSeed } = require('../lib/seed');
const { classifyRows, summarise } = require('../lib/summary');

const tmpDb = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'db-test-')), 'app.db');

test('seeds the record count asked for, and is repeatable', () => {
  const a = generateSeed({ count: 120, seed: 7, asOf: new Date('2026-11-30') });
  const b = generateSeed({ count: 120, seed: 7, asOf: new Date('2026-11-30') });
  assert.strictEqual(a.people.length, 120);
  assert.deepStrictEqual(a, b);
});

test('every SPEC edge case has a named row that the rule classifies as expected', () => {
  const db = openDb(tmpDb(), { seedCount: 50 });
  const rows = classifyRows(listSeats(db)).filter((r) => r.edge_case);
  const by = (name, tool) => rows.find((r) => r.name === name && r.tool === tool);

  assert.deepStrictEqual(rows.filter((r) => r.name === 'Priya Shah').map((r) => r.bucket), ['left', 'left', 'left']);
  assert.strictEqual(by('Daniel Okafor', 'm365').bucket, 'unused');
  assert.strictEqual(by('Daniel Okafor', 'm365').checkFirst, true);
  assert.strictEqual(by('Tom Hughes', 'm365').bucket, 'unused');
  assert.strictEqual(by('Aisha Rahman', 'm365').bucket, 'adopted');
  assert.strictEqual(by('Ben Carter', 'github').bucket, 'minimal');
  assert.match(by('Chloe Martin', 'meetings').reason, /single use/);
  assert.strictEqual(by('Marcus Lee', 'meetings').bucket, 'no_data');
  db.close();
});

test('seeds only when empty, and data survives reopening', () => {
  const file = tmpDb();
  const first = openDb(file, { seedCount: 30 });
  first.prepare('UPDATE seats SET flagged = 1 WHERE id = 1').run();
  first.close();

  const second = openDb(file, { seedCount: 999 });
  assert.strictEqual(countPeople(second), 30);
  assert.strictEqual(second.prepare('SELECT flagged FROM seats WHERE id = 1').get().flagged, 1);
  second.close();
});

test('a different schema version drops everything and reseeds', () => {
  const file = tmpDb();
  const first = openDb(file, { seedCount: 30 });
  first.prepare('UPDATE seats SET flagged = 1').run();
  first.prepare("UPDATE meta SET value = '0' WHERE key = 'schema_version'").run();
  first.close();

  const second = openDb(file, { seedCount: 40 });
  assert.strictEqual(countPeople(second), 40);
  assert.strictEqual(second.prepare('SELECT SUM(flagged) AS n FROM seats').get().n, 0);
  second.close();
});

test('totals add up: buckets sum to seats, and money is seats times yearly price', () => {
  const db = openDb(tmpDb(), { seedCount: 400 });
  const s = summarise(classifyRows(listSeats(db)));
  for (const t of s.tools) {
    const bucketSeats = Object.values(t.buckets).reduce((a, b) => a + b.seats, 0);
    assert.strictEqual(bucketSeats, t.seats);
    assert.strictEqual(t.yearlySpend, t.seats * t.monthlyPrice * 12);
    assert.strictEqual(t.saveableSeats, t.buckets.unused.seats + t.buckets.left.seats);
  }
  assert.strictEqual(s.seats, listSeats(db).length);
  db.close();
});

test('a flag survives reopening the database, and unflagging clears it', () => {
  const { setFlag, getSeat } = require('../lib/db');
  const file = tmpDb();
  const first = openDb(file, { seedCount: 30 });
  setFlag(first, 1, true);
  first.close();

  const second = openDb(file, { seedCount: 30 });
  assert.strictEqual(getSeat(second, 1).flagged, 1);
  assert.ok(getSeat(second, 1).flagged_at);
  setFlag(second, 1, false);
  assert.strictEqual(getSeat(second, 1).flagged, 0);
  assert.strictEqual(getSeat(second, 1).flagged_at, null);
  second.close();
});
