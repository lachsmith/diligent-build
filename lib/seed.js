// Generates realistic, messy seed data: an HR staff list plus vendor usage exports.
// Deterministic for a given seed number, so numbers on screen are repeatable.

const DAY = 24 * 60 * 60 * 1000;

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Olivia', 'James', 'Amelia', 'Noah', 'Isla', 'Oliver', 'Ava', 'Leo', 'Mia', 'Arthur', 'Freya', 'Harry',
  'Grace', 'Oscar', 'Ella', 'George', 'Sophie', 'Jack', 'Lily', 'Theo', 'Hannah', 'Sam', 'Zara', 'Ravi', 'Mei', 'Kofi',
  'Fatima', 'Luca', 'Niamh', 'Ewan', 'Anya', 'Tomasz', 'Ines', 'Yusuf', 'Ruth', 'Callum', 'Esme', 'Dev', 'Nadia', 'Alfie'];
const LAST = ['Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Evans', 'Thomas', 'Patel', 'Khan', 'Walker',
  'Wright', 'Robinson', 'Wood', 'Thompson', 'White', 'Hall', 'Green', 'Clarke', 'Murphy', "O'Brien", 'Nowak', 'Chen',
  'Mensah', 'Kaur', 'Ali', 'Fraser', 'Campbell', 'Hughes', 'Price', 'Begum', 'Rossi', 'Silva', 'Novak', 'Ahmed'];

// Team weights, and job titles tagged with seniority. Titles are deliberately inconsistent, like a real HR export.
const TEAMS = [
  { name: 'Engineering', weight: 110, titles: [['Software Engineer', 'staff'], ['software engineer', 'staff'], ['Frontend dev', 'staff'], ['SRE', 'staff'], ['Senior Software Engineer', 'senior'], ['Snr. Engineer', 'senior'], ['Staff Engineer', 'senior'], ['Engineering Manager', 'senior']] },
  { name: 'Product', weight: 25, titles: [['Product Manager', 'staff'], ['PM', 'staff'], ['Senior Product Manager', 'senior'], ['Head of Product', 'senior']] },
  { name: 'Design', weight: 15, titles: [['Product Designer', 'staff'], ['UX designer', 'staff'], ['Design Lead', 'senior']] },
  { name: 'Sales', weight: 60, titles: [['Account Executive', 'staff'], ['SDR', 'staff'], ['Account Exec', 'staff'], ['Sales Manager', 'senior'], ['Head of Sales', 'senior']] },
  { name: 'Customer Success', weight: 50, titles: [['Customer Success Manager', 'staff'], ['Support Specialist', 'staff'], ['CSM', 'staff'], ['Head of CS', 'senior']] },
  { name: 'Marketing', weight: 30, titles: [['Marketing Manager', 'staff'], ['Content Writer', 'staff'], ['Growth marketer', 'staff'], ['Marketing Director', 'senior']] },
  { name: 'Finance', weight: 20, titles: [['Financial Analyst', 'staff'], ['Accountant', 'staff'], ['Finance Manager', 'senior']] },
  { name: 'People', weight: 15, titles: [['People Partner', 'staff'], ['Recruiter', 'staff'], ['Head of People', 'senior']] },
  { name: 'Legal', weight: 8, titles: [['Legal Counsel', 'staff'], ['Senior Counsel', 'senior']] },
  { name: 'Operations', weight: 25, titles: [['Operations Analyst', 'staff'], ['Office Manager', 'staff'], ['IT Support', 'staff'], ['Ops Manager', 'senior']] },
];

// One person per exec role, added once (the COO is an edge-case row).
const EXEC_TITLES = ['Chief Executive Officer', 'Chief Technology Officer', 'Chief Revenue Officer', 'VP Engineering', 'Chief People Officer', 'Chief Financial Officer'];

// Chance each team holds a seat in each tool.
const SEAT_CHANCE = {
  m365: { Engineering: 0.55, default: 0.85, Leadership: 1 },
  github: { Engineering: 0.95, Product: 0.15, Design: 0.1, Operations: 0.04, default: 0 },
  meetings: { Sales: 0.8, 'Customer Success': 0.75, Leadership: 1, Product: 0.6, People: 0.4, Marketing: 0.4, Engineering: 0.1, default: 0.2 },
};

// Usage profile weights: [adopted, minimal, unused].
function profileWeights(toolId, team) {
  if (toolId === 'github' && team === 'Engineering') return [0.55, 0.3, 0.15];
  if (toolId === 'github') return [0.2, 0.35, 0.45];
  if (toolId === 'meetings' && ['Sales', 'Customer Success'].includes(team)) return [0.45, 0.3, 0.25];
  return [0.35, 0.33, 0.32];
}

function makePicker(rand) {
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const weighted = (weights) => {
    let r = rand() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weights.length; i++) if ((r -= weights[i]) < 0) return i;
    return weights.length - 1;
  };
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  return { pick, int, weighted, shuffle };
}

function emailFor(name, used, rand) {
  let base = name.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.');
  let email = `${base}@example.com`;
  for (let n = 2; used.has(email); n++) email = `${base}${n}@example.com`;
  used.add(email);
  // Messy: some exports keep the capitalised version.
  return rand() < 0.08 ? email.replace(/^./, (c) => c.toUpperCase()) : email;
}

function usageFor(profile, r) {
  const uses = [0, 0, 0, 0];
  let logins = 0;
  if (profile === 'adopted') {
    for (const i of r.shuffle([0, 1, 2, 3]).slice(0, r.int(3, 4))) uses[i] = r.int(2, 40);
    logins = r.int(10, 80);
  } else if (profile === 'minimal') {
    for (const i of r.shuffle([0, 1, 2, 3]).slice(0, r.int(1, 2))) uses[i] = r.int(1, 6);
    logins = r.int(2, 40);
  } else {
    logins = r.int(0, 9) < 6 ? 0 : r.int(1, 30);
  }
  return { hasData: true, logins, uses };
}

// One named row per edge case in SPEC.md 08.
function edgeCases(asOf) {
  const ago = (d) => new Date(asOf.getTime() - d * DAY).toISOString().slice(0, 10);
  const none = [0, 0, 0, 0];
  return [
    {
      person: { name: 'Priya Shah', team: 'Marketing', title: 'Marketing Manager', seniority: 'staff', status: 'left', leftOn: ago(74), edgeCase: 'Leaver who still holds all three licences' },
      seats: [['m365', { hasData: true, logins: 0, uses: none }], ['github', { hasData: true, logins: 0, uses: none }], ['meetings', { hasData: true, logins: 0, uses: none }]],
    },
    {
      person: { name: 'Daniel Okafor', team: 'Leadership', title: 'Chief Operating Officer', seniority: 'exec', status: 'active', edgeCase: 'Exec with zero workflows' },
      seats: [['m365', { hasData: true, logins: 3, uses: none }]],
    },
    {
      person: { name: 'Tom Hughes', team: 'Sales', title: 'Account Executive', seniority: 'staff', status: 'active', edgeCase: 'Heavy logins but zero workflows' },
      seats: [['m365', { hasData: true, logins: 62, uses: none }]],
    },
    {
      person: { name: 'Aisha Rahman', team: 'Finance', title: 'Financial Analyst', seniority: 'staff', status: 'active', edgeCase: 'Exactly 3 workflows' },
      seats: [['m365', { hasData: true, logins: 24, uses: [8, 3, 5, 0] }]],
    },
    {
      person: { name: 'Ben Carter', team: 'Engineering', title: 'Software Engineer', seniority: 'staff', status: 'active', edgeCase: 'Exactly 2 workflows' },
      seats: [['github', { hasData: true, logins: 31, uses: [40, 6, 0, 0] }]],
    },
    {
      person: { name: 'Chloe Martin', team: 'Customer Success', title: 'CSM', seniority: 'staff', status: 'active', edgeCase: 'Single use of a single workflow' },
      seats: [['meetings', { hasData: true, logins: 2, uses: [1, 0, 0, 0] }]],
    },
    {
      person: { name: 'Marcus Lee', team: 'Sales', title: 'Sales Manager', seniority: 'senior', status: 'active', edgeCase: 'No data from the meeting summariser' },
      seats: [['meetings', { hasData: false, logins: 0, uses: none }]],
    },
  ];
}

/** Returns { people, seats }. Seats reference people by index (personIndex). */
function generateSeed({ count = 400, seed = 20261130, asOf = new Date() } = {}) {
  if (!Number.isInteger(count) || count < 7) throw new Error('count must be a whole number, at least 7');
  const rand = mulberry32(seed);
  const r = makePicker(rand);
  const usedEmails = new Set();
  const people = [];
  const seats = [];

  for (const ec of edgeCases(asOf)) {
    people.push({ ...ec.person, email: emailFor(ec.person.name, usedEmails, () => 1) });
    for (const [tool, usage] of ec.seats) seats.push({ personIndex: people.length - 1, tool, ...usage });
  }

  const weights = TEAMS.map((t) => t.weight);
  const leadership = { name: 'Leadership', titles: [] };
  const execQueue = [...EXEC_TITLES];
  while (people.length < count) {
    let team;
    let title;
    let seniority;
    if (execQueue.length) {
      team = leadership;
      title = execQueue.shift();
      seniority = 'exec';
    } else {
      team = TEAMS[r.weighted(weights)];
      // Most people are not senior: staff titles are five times as likely.
      [title, seniority] = team.titles[r.weighted(team.titles.map(([, sen]) => (sen === 'staff' ? 5 : 1)))];
    }
    const name = `${r.pick(FIRST)} ${r.pick(LAST)}`;
    const left = seniority !== 'exec' && rand() < 0.06;
    const person = {
      name,
      email: emailFor(name, usedEmails, rand),
      team: team.name,
      title,
      seniority,
      status: left ? 'left' : 'active',
      leftOn: left ? new Date(asOf.getTime() - r.int(5, 150) * DAY).toISOString().slice(0, 10) : null,
      edgeCase: null,
    };
    people.push(person);
    const personIndex = people.length - 1;

    for (const toolId of ['m365', 'github', 'meetings']) {
      const chances = SEAT_CHANCE[toolId];
      const chance = chances[team.name] ?? chances.default;
      if (rand() >= chance) continue;

      let usage;
      if (left) {
        // Leavers' accounts usually go quiet, but a few still show stray logins.
        usage = { hasData: true, logins: rand() < 0.2 ? r.int(1, 5) : 0, uses: [0, 0, 0, 0] };
      } else if (rand() < (toolId === 'meetings' ? 0.1 : 0.01)) {
        usage = { hasData: false, logins: 0, uses: [0, 0, 0, 0] };
      } else {
        usage = usageFor(['adopted', 'minimal', 'unused'][r.weighted(profileWeights(toolId, team.name))], r);
      }
      seats.push({ personIndex, tool: toolId, ...usage });
    }
  }

  return { people, seats };
}

module.exports = { generateSeed };
