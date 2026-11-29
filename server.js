const path = require('node:path');
const express = require('express');
const { openDb, recordCheck, countChecks } = require('./lib/db');

const PORT = process.env.PORT || 8080;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'app.db');

const db = openDb(DB_PATH);
const app = express();

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Setup check only: proves the database is writable and survives restarts.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, checks: countChecks(db) });
});

app.post('/api/health', (req, res) => {
  recordCheck(db);
  res.status(201).json({ ok: true, checks: countChecks(db) });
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
