// Runs the rule over every seat and adds up the totals. Money is yearly: seats are cut at renewal.
const { classifySeat } = require('./rule');
const { TOOLS, TOOLS_BY_ID } = require('./tools');

const BUCKETS = ['adopted', 'minimal', 'unused', 'left', 'no_data'];

function toRule(row) {
  return {
    person: { status: row.status, seniority: row.seniority, leftOn: row.left_on },
    usage: { hasData: row.has_data === 1, logins: row.logins_30d, uses: [row.uses_1, row.uses_2, row.uses_3, row.uses_4] },
  };
}

function classifyRows(rows) {
  return rows.map((row) => {
    const tool = TOOLS_BY_ID[row.tool];
    const { person, usage } = toRule(row);
    return { ...row, toolName: tool.name, yearlyCost: tool.monthlyPrice * 12, ...classifySeat(person, tool, usage) };
  });
}

function summarise(classified) {
  const tools = TOOLS.map((tool) => {
    const seats = classified.filter((s) => s.tool === tool.id);
    const buckets = Object.fromEntries(BUCKETS.map((b) => {
      const inBucket = seats.filter((s) => s.bucket === b);
      return [b, { seats: inBucket.length, yearlyCost: inBucket.length * tool.monthlyPrice * 12 }];
    }));
    const withData = seats.length - buckets.no_data.seats - buckets.left.seats;
    const saveable = seats.filter((s) => s.saveable);
    return {
      id: tool.id,
      name: tool.name,
      monthlyPrice: tool.monthlyPrice,
      seats: seats.length,
      yearlySpend: seats.length * tool.monthlyPrice * 12,
      buckets,
      adoptionRate: withData ? buckets.adopted.seats / withData : null,
      saveableSeats: saveable.length,
      saveableYearly: saveable.length * tool.monthlyPrice * 12,
      checkFirstSeats: saveable.filter((s) => s.checkFirst).length,
      checkFirstYearly: saveable.filter((s) => s.checkFirst).length * tool.monthlyPrice * 12,
    };
  });
  const sum = (key) => tools.reduce((a, t) => a + t[key], 0);
  return {
    seats: sum('seats'),
    yearlySpend: sum('yearlySpend'),
    saveableSeats: sum('saveableSeats'),
    saveableYearly: sum('saveableYearly'),
    checkFirstSeats: sum('checkFirstSeats'),
    checkFirstYearly: sum('checkFirstYearly'),
    flaggedSeats: classified.filter((s) => s.flagged === 1).length,
    flaggedYearly: classified.filter((s) => s.flagged === 1).reduce((a, s) => a + s.yearlyCost, 0),
    tools,
  };
}

module.exports = { classifyRows, summarise, BUCKETS };
