// The core rule (SPEC.md 04): which bucket a seat is in, and why.

const WINDOW_DAYS = 30;
const ADOPTED_MIN_WORKFLOWS = 3;
const SENIORITIES = ['exec', 'senior', 'staff'];
const STATUSES = ['active', 'left'];

const isCount = (n) => Number.isInteger(n) && n >= 0;

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function listNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * person: { status: 'active'|'left', seniority: 'exec'|'senior'|'staff', leftOn?: ISO date }
 * tool:   { name, workflows: string[] }
 * usage:  { hasData: boolean, logins: number, uses: number[] }  uses = times each workflow was used in the last 30 days
 * Returns { bucket, saveable, checkFirst, workflowsUsed, reason }
 */
function classifySeat(person, tool, usage) {
  if (!person || !STATUSES.includes(person.status)) throw new Error('person.status must be active or left');
  if (!SENIORITIES.includes(person.seniority)) throw new Error('person.seniority must be exec, senior or staff');
  if (!tool || !Array.isArray(tool.workflows) || tool.workflows.length === 0) throw new Error('tool.workflows is required');
  if (!usage || typeof usage.hasData !== 'boolean') throw new Error('usage.hasData must be true or false');
  if (!isCount(usage.logins)) throw new Error('usage.logins must be a whole number, 0 or more');
  if (!Array.isArray(usage.uses) || usage.uses.length !== tool.workflows.length || !usage.uses.every(isCount)) {
    throw new Error(`usage.uses must list a whole-number count for each of the ${tool.workflows.length} workflows`);
  }

  const total = tool.workflows.length;
  const usedNames = tool.workflows.filter((_, i) => usage.uses[i] > 0);
  const workflowsUsed = usedNames.length;
  const totalUses = usage.uses.reduce((a, b) => a + b, 0);

  let bucket;
  let reason;

  if (person.status === 'left') {
    bucket = 'left';
    reason = person.leftOn
      ? `Left the company on ${formatDate(person.leftOn)} but still holds a seat.`
      : 'Has left the company but still holds a seat.';
  } else if (!usage.hasData) {
    bucket = 'no_data';
    reason = `${tool.name} sent no usage data for this person, so we can't tell if they use it.`;
  } else if (workflowsUsed >= ADOPTED_MIN_WORKFLOWS) {
    bucket = 'adopted';
    reason = `Used ${workflowsUsed} of ${total} workflows in the last ${WINDOW_DAYS} days: ${listNames(usedNames)}.`;
  } else if (workflowsUsed >= 1) {
    bucket = 'minimal';
    reason = `Used ${workflowsUsed} of ${total} workflows in the last ${WINDOW_DAYS} days: ${listNames(usedNames)}.`;
    if (totalUses === 1) reason += ' This rests on a single use.';
  } else {
    bucket = 'unused';
    reason = `Used none of the ${total} workflows in the last ${WINDOW_DAYS} days.`;
    if (usage.logins > 0) {
      reason += ` Logged in ${usage.logins} ${usage.logins === 1 ? 'time' : 'times'}, but logins don't count as use.`;
    }
  }

  const saveable = bucket === 'left' || bucket === 'unused';
  const checkFirst = saveable && (person.seniority === 'exec' || person.seniority === 'senior');
  if (checkFirst) reason += ` ${person.seniority === 'exec' ? 'Exec' : 'Senior'} seat: check with them before removing.`;

  return { bucket, saveable, checkFirst, workflowsUsed, reason };
}

module.exports = { classifySeat, WINDOW_DAYS, ADOPTED_MIN_WORKFLOWS };
