const path = require('node:path');
const express = require('express');
const { openDb, listSeats, getSeat, setFlag, countPeople } = require('./lib/db');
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
      logins: s.logins_30d,
      reason: s.reason,
      yearlyCost: s.yearlyCost,
      flagged: s.flagged === 1,
    }));
  res.json({ ok: true, seats });
});

// Flag or unflag one saveable seat. Body: { flagged: true | false }
app.post('/api/seats/:id/flag', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, message: "That seat number isn't valid." });
  if (typeof req.body?.flagged !== 'boolean') return res.status(400).json({ ok: false, message: 'Say whether to flag the seat or not.' });

  const row = getSeat(db, id);
  if (!row) return res.status(404).json({ ok: false, message: "We couldn't find that seat. Refresh and try again." });
  const [seat] = classifyRows([row]);
  if (req.body.flagged && !seat.saveable) {
    return res.status(409).json({ ok: false, message: 'Only seats with no real use, or held by people who have left, can be flagged.' });
  }

  setFlag(db, id, req.body.flagged);
  const s = summarise(classifyRows(listSeats(db)));
  res.json({ ok: true, id, flagged: req.body.flagged, flaggedSeats: s.flaggedSeats, flaggedYearly: s.flaggedYearly });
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
