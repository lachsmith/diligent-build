const test = require('node:test');
const assert = require('node:assert');
const { classifySeat } = require('../lib/rule');
const { TOOLS_BY_ID } = require('../lib/tools');

const m365 = TOOLS_BY_ID.m365;
const staff = { status: 'active', seniority: 'staff' };
const usage = (uses, extra = {}) => ({ hasData: true, logins: 10, uses, ...extra });

test('SPEC 08: a leaver with a seat is Left and saveable', () => {
  const r = classifySeat({ status: 'left', seniority: 'staff', leftOn: '2026-09-17' }, m365, usage([0, 0, 0, 0], { logins: 0 }));
  assert.strictEqual(r.bucket, 'left');
  assert.strictEqual(r.saveable, true);
  assert.strictEqual(r.checkFirst, false);
  assert.match(r.reason, /Left the company on 17 Sept? 2026/);
});

test('a leaver counts as Left even if their old account shows use', () => {
  const r = classifySeat({ status: 'left', seniority: 'staff' }, m365, usage([5, 5, 5, 5]));
  assert.strictEqual(r.bucket, 'left');
});

test('SPEC 08: an exec with zero workflows is Unused but Check first', () => {
  const r = classifySeat({ status: 'active', seniority: 'exec' }, m365, usage([0, 0, 0, 0], { logins: 3 }));
  assert.strictEqual(r.bucket, 'unused');
  assert.strictEqual(r.saveable, true);
  assert.strictEqual(r.checkFirst, true);
  assert.match(r.reason, /Exec seat: check with them before removing/);
});

test('a senior seat that is saveable is Check first', () => {
  const r = classifySeat({ status: 'active', seniority: 'senior' }, m365, usage([0, 0, 0, 0]));
  assert.strictEqual(r.checkFirst, true);
});

test('a senior seat that is adopted is not Check first', () => {
  const r = classifySeat({ status: 'active', seniority: 'senior' }, m365, usage([1, 1, 1, 0]));
  assert.strictEqual(r.checkFirst, false);
});

test('SPEC 08: heavy logins with zero workflows is Unused', () => {
  const r = classifySeat(staff, m365, usage([0, 0, 0, 0], { logins: 62 }));
  assert.strictEqual(r.bucket, 'unused');
  assert.match(r.reason, /Logged in 62 times, but logins don't count as use/);
});

test('SPEC 08: exactly 3 workflows is Adopted', () => {
  const r = classifySeat(staff, m365, usage([8, 3, 5, 0]));
  assert.strictEqual(r.bucket, 'adopted');
  assert.strictEqual(r.workflowsUsed, 3);
  assert.strictEqual(r.reason, 'Used 3 of 4 workflows in the last 30 days: Copilot Chat, Word drafting and Outlook summaries.');
});

test('all 4 workflows is Adopted', () => {
  assert.strictEqual(classifySeat(staff, m365, usage([1, 1, 1, 1])).bucket, 'adopted');
});

test('SPEC 08: exactly 2 workflows is Minimal', () => {
  const r = classifySeat(staff, TOOLS_BY_ID.github, usage([40, 6, 0, 0]));
  assert.strictEqual(r.bucket, 'minimal');
  assert.strictEqual(r.saveable, false);
  assert.doesNotMatch(r.reason, /single use/);
});

test('SPEC 08: one workflow used once is Minimal and says it rests on a single use', () => {
  const r = classifySeat(staff, TOOLS_BY_ID.meetings, usage([1, 0, 0, 0]));
  assert.strictEqual(r.bucket, 'minimal');
  assert.match(r.reason, /This rests on a single use\./);
});

test('SPEC 08: no data is No data and never saveable', () => {
  const r = classifySeat({ status: 'active', seniority: 'senior' }, TOOLS_BY_ID.meetings, usage([0, 0, 0, 0], { hasData: false, logins: 0 }));
  assert.strictEqual(r.bucket, 'no_data');
  assert.strictEqual(r.saveable, false);
  assert.strictEqual(r.checkFirst, false);
});

test('bad input is rejected', () => {
  assert.throws(() => classifySeat({ status: 'gone', seniority: 'staff' }, m365, usage([0, 0, 0, 0])));
  assert.throws(() => classifySeat({ status: 'active', seniority: 'boss' }, m365, usage([0, 0, 0, 0])));
  assert.throws(() => classifySeat(staff, m365, usage([0, 0, 0])));
  assert.throws(() => classifySeat(staff, m365, usage([0, -1, 0, 0])));
  assert.throws(() => classifySeat(staff, m365, usage([0, 0, 0, 0], { logins: 1.5 })));
  assert.throws(() => classifySeat(staff, m365, { logins: 0, uses: [0, 0, 0, 0] }));
});
