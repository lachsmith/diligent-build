const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb, recordCheck, countChecks } = require('../lib/db');

test('data survives closing and reopening the database', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'db-test-'));
  const file = path.join(dir, 'app.db');

  const first = openDb(file);
  recordCheck(first);
  first.close();

  const second = openDb(file);
  assert.strictEqual(countChecks(second), 1);
  second.close();
});
