// AP Police Portal server: Express + SQLite (better-sqlite3)
const express = require('express');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'portal.db');
const STATION_CODE = 'old guntur a.p';

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS persons (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    age TEXT,
    gender TEXT,
    address TEXT,
    area TEXT,
    details TEXT,
    maps_link TEXT,
    created_at INTEGER NOT NULL
  );
`);

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Auth (very simple shared code) ---
app.post('/api/login', (req, res) => {
  const code = String((req.body && req.body.code) || '').trim().toLowerCase();
  if (code !== STATION_CODE) return res.status(401).json({ error: 'Invalid station code' });
  res.json({ ok: true, station: 'Old Guntur A.P' });
});

// --- CRUD ---
app.get('/api/persons', (req, res) => {
  const rows = db.prepare('SELECT * FROM persons ORDER BY created_at DESC').all();
  res.json(rows.map(mapRow));
});

app.post('/api/persons', (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Name required' });
  const id = (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
  db.prepare(`INSERT INTO persons
    (id,name,phone,age,gender,address,area,details,maps_link,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
      id, b.name, b.phone || '', b.age || '', b.gender || '',
      b.address || '', b.area || '', b.details || '', b.mapsLink || '', Date.now()
    );
  res.json({ id });
});

app.delete('/api/persons/:id', (req, res) => {
  db.prepare('DELETE FROM persons WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

function mapRow(r) {
  return {
    id: r.id, name: r.name, phone: r.phone, age: r.age, gender: r.gender,
    address: r.address, area: r.area, details: r.details,
    mapsLink: r.maps_link, createdAt: r.created_at
  };
}

// --- Public profile page (what QR opens) ---
app.get('/p/:id', (req, res) => {
  const r = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id);
  if (!r) return res.status(404).send('<h1 style="font-family:sans-serif;text-align:center;margin-top:40px">Record not found</h1>');
  const p = mapRow(r);
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.send(renderProfile(p));
});

// Routes for HTML pages (clean URLs)
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/dashboard', (_, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function renderProfile(p) {
  const maps = p.mapsLink || '';
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(p.name)} — AP Police Profile</title>
<link rel="stylesheet" href="/style.css" />
</head><body class="profile-body">
<div class="lions-bg" aria-hidden="true"></div>
<header class="topbar">
  <img src="/logo.png" alt="AP Police" class="logo-sm" />
  <h1>AP Police — Profile</h1>
</header>
<main class="profile-main">
  <div class="profile-card">
    <img src="/logo.png" alt="AP Police" class="profile-logo" />
    <h2 class="profile-name">${esc(p.name)}</h2>
    <div class="rows">
      <div class="row"><span>Mobile</span><b>${esc(p.phone) || '-'}</b></div>
      <div class="row"><span>Age</span><b>${esc(p.age) || '-'}</b></div>
      <div class="row"><span>Gender</span><b>${esc(p.gender) || '-'}</b></div>
      <div class="row"><span>Address</span><b>${esc(p.address) || '-'}</b></div>
      <div class="row"><span>Area</span><b>${esc(p.area) || '-'}</b></div>
      <div class="row"><span>Details</span><b>${esc(p.details) || '-'}</b></div>
    </div>
    <a class="location-btn" href="${esc(maps)}" target="_blank" rel="noopener">
      <span class="pin">📍</span> Location — Open in Google Maps
    </a>
  </div>
</main>
</body></html>`;
}

app.listen(PORT, () => console.log('AP Police Portal running on :' + PORT + ' (db: ' + DB_PATH + ')'));
