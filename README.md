# AP Police Portal — Sync Edition

Login code: **Old Guntur A.P** (case-insensitive)

## Features
- Node.js + Express + SQLite (better-sqlite3) — data stored on the server, synced across all devices.
- Login (station code) → Dashboard → Add records (name, phone, age, gender, address, area, details, maps link).
- Generates QR codes with **shiny brown borders**. Scanning the QR opens a public profile page (`/p/:id`) showing all info; tap **Location** to open in Google Maps.
- **Sync Now** floating green button at the bottom — pulls the latest data from the server.
- Animated **golden lions running** background.

## Deploy to Render
1. Push this folder to a GitHub repo (or upload the zip via Render's "Deploy from Git" / blueprint).
2. On Render → New → Web Service.
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
3. Add a **Persistent Disk** (e.g. 1 GB) mounted at `/data` so the SQLite DB survives restarts.
   - Set environment variable `DB_PATH=/data/portal.db`.
4. Deploy. Visit your `*.onrender.com` URL.

## Run locally
```
npm install
npm start
# open http://localhost:3000
```

## Routes
- `/` login
- `/dashboard` add + manage records
- `/p/:id` public profile (what QR opens)
- `/api/persons` (GET, POST, DELETE) JSON API
