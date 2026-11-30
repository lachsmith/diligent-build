const path = require('node:path');
const express = require('express');
const { openDb, listSeats, countPeople } = require('./lib/db');
const { classifyRows, summarise } = require('./lib/summary');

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
