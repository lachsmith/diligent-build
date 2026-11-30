const path = require('node:path');
const express = require('express');
const { openDb, listSeats, countPeople } = require('./lib/db');
const { classifyRows, summarise } = require('./lib/summary');
const { TOOLS_BY_ID } = require('./lib/tools');

const PORT = process.env.PORT || 8080;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'app.db');
const SEED_COUNT = Number(process.env.SEED_COUNT) || 400;

const db = openDb(DB_PATH, { seedCount: SEED_COUNT });
const app = express();

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, people: countPeople(db) });
});

app.get('/api/summary', (req, res) => {
  res.json({ ok: true, ...summarise(classifyRows(listSeats(db))) });
});

// Saveable seats, worst first: leavers, then unused seats with no logins, then the rest. Optional ?tool= filter.
app.get('/api/seats', (req, res) => {
  const tool = req.query.tool ?? 'all';
  if (tool !== 'all' && !TOOLS_BY_ID[tool]) {
    return res.status(400).json({ ok: false, message: 'Pick one of the listed tools.' });
  }
  const rank = (s) => (s.bucket === 'left' ? 0 : s.logins_30d === 0 ? 1 : 2);
  const seats = classifyRows(listSeats(db))
    .filter((s) => s.saveable && (tool === 'all' || s.tool === tool))
    .sort((a, b) => rank(a) - rank(b) || b.yearlyCost - a.yearlyCost || a.name.localeCompare(b.name))
    .map((s) => ({
      id: s.id,
      name: s.name,
      team: s.team,
      title: s.title,
      tool: s.tool,
      toolName: s.toolName,
      bucket: s.bucket,
      checkFirst: s.checkFirst,
      reason: s.reason,
      yearlyCost: s.yearlyCost,
      flagged: s.flagged === 1,
    }));
  res.json({ ok: true, seats });
});

app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, message: "We couldn't find that." });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ ok: false, message: 'Something went wrong. Please try again.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Running on http://localhost:${PORT} (database: ${DB_PATH})`);
});
