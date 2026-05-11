// AP Police Portal — client
(function (global) {
  const SESSION_KEY = 'pp_station_v2';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  async function api(path, opts) {
    const res = await fetch(path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
    if (!res.ok) {
      let msg = 'Request failed';
      try { msg = (await res.json()).error || msg; } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  }

  function initLogin() {
    const form = document.getElementById('loginForm');
    const err = document.getElementById('err');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.textContent = '';
      const code = document.getElementById('stationCode').value.trim();
      try {
        const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ code }) });
        sessionStorage.setItem(SESSION_KEY, r.station);
        location.href = '/dashboard';
      } catch (e2) {
        err.textContent = e2.message;
      }
    });
  }

  function initDashboard() {
    const station = sessionStorage.getItem(SESSION_KEY);
    if (!station) { location.href = '/'; return; }
    document.getElementById('stationLabel').textContent = 'Station: ' + station;
    document.getElementById('logoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem(SESSION_KEY);
      location.href = '/';
    });

    const list = document.getElementById('list');
    const countLabel = document.getElementById('countLabel');
    const addForm = document.getElementById('addForm');
    const addErr = document.getElementById('addErr');
    const syncBtn = document.getElementById('syncBtn');
    const syncToast = document.getElementById('syncToast');

    function renderList(items) {
      countLabel.textContent = items.length + ' record' + (items.length === 1 ? '' : 's');
      if (!items.length) { list.innerHTML = '<p class="muted small">No records yet. Add the first one above.</p>'; return; }
      list.innerHTML = '';
      const origin = location.origin;
      for (const it of items) {
        const profileUrl = origin + '/p/' + it.id;
        const card = document.createElement('div');
        card.className = 'person';
        card.innerHTML = `
          <h3>${esc(it.name)}</h3>
          <div class="small"><strong>Mobile:</strong> ${esc(it.phone) || '-'}</div>
          <div class="small"><strong>Age / Gender:</strong> ${esc(it.age) || '-'} / ${esc(it.gender) || '-'}</div>
          <div class="small"><strong>Area:</strong> ${esc(it.area) || '-'}</div>
          <div class="qr-wrap">
            <a href="${esc(profileUrl)}" target="_blank" rel="noopener" title="Open profile">
              <canvas class="qrcanvas"></canvas>
            </a>
          </div>
          <div class="small muted" style="text-align:center">Scan or tap the QR → opens profile</div>
          <div class="actions">
            <a class="btn primary" target="_blank" rel="noopener" href="${esc(profileUrl)}">Open Profile</a>
            <a class="btn ghost" target="_blank" rel="noopener" href="${esc(it.mapsLink)}">Maps</a>
            <button class="btn danger" data-del="${esc(it.id)}">Delete</button>
          </div>`;
        list.appendChild(card);
        const canvas = card.querySelector('.qrcanvas');
        if (global.QRCode) {
          QRCode.toCanvas(canvas, profileUrl, { width: 200, margin: 1, color: { dark: '#3a1a04', light: '#ffffff' } });
        }
      }
      list.querySelectorAll('button[data-del]').forEach(b => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this record?')) return;
          try { await api('/api/persons/' + b.dataset.del, { method: 'DELETE' }); await sync(true); }
          catch (e) { alert(e.message); }
        });
      });
    }

    async function sync(silent) {
      syncBtn.classList.add('syncing');
      try {
        const items = await api('/api/persons');
        renderList(items);
        if (!silent) {
          syncToast.classList.add('show');
          setTimeout(() => syncToast.classList.remove('show'), 1400);
        }
      } catch (e) {
        addErr.textContent = 'Sync failed: ' + e.message;
      } finally {
        syncBtn.classList.remove('syncing');
      }
    }

    syncBtn.addEventListener('click', () => sync(false));

    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      addErr.textContent = '';
      const payload = {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        age: document.getElementById('age').value.trim(),
        gender: document.getElementById('gender').value,
        address: document.getElementById('address').value.trim(),
        area: document.getElementById('area').value.trim(),
        details: document.getElementById('details').value.trim(),
        mapsLink: document.getElementById('mapsLink').value.trim(),
      };
      if (!payload.name) { addErr.textContent = 'Name is required'; return; }
      try {
        await api('/api/persons', { method: 'POST', body: JSON.stringify(payload) });
        addForm.reset();
        await sync(false);
      } catch (err) { addErr.textContent = err.message; }
    });

    // initial load + auto-refresh every 20s
    sync(true);
    setInterval(() => sync(true), 20000);
  }

  global.PolicePortal = { initLogin, initDashboard };
})(window);
