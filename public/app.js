// Sri Sairam Auto Care — plain JavaScript frontend talking to our Express REST API
let token = localStorage.getItem('token') || '';
let user = JSON.parse(localStorage.getItem('user') || 'null');
let vehicles = [];
let bookings = [];

const el = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// Shows a temporary notification message at the bottom-right
let toastTimer;
function showToast(message, isError = false) {
  const t = el('toast');
  t.textContent = message;
  t.classList.toggle('error', isError);
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
}

// Appends each fetch() request and response into the Live Backend API Console
function logApiCall(method, url, status, ms, data) {
  const box = el('apiLog');
  const empty = box.querySelector('.console-empty');
  if (empty) empty.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  const ok = status >= 200 && status < 300;
  entry.innerHTML = `
    <div class="log-head">
      <span class="method-badge">${esc(method)}</span>
      <span>${esc(url)}</span>
      <span class="${ok ? 'st-ok' : 'st-err'}">${esc(status)}</span>
      <span class="log-time">${ms} ms &bull; ${new Date().toLocaleTimeString()}</span>
    </div>
    <pre>${esc(JSON.stringify(data, null, 2))}</pre>
  `;
  box.prepend(entry);
}

function clearConsole() {
  el('apiLog').innerHTML = '<div class="console-empty">Log cleared. Perform an action in the portal to inspect live API calls…</div>';
}

// Shared fetch() helper that attaches the JWT Bearer token and logs every request
async function apiRequest(url, method = 'GET', body = null, options = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token && !options.skipAuth) headers.Authorization = 'Bearer ' + token;

  const start = performance.now();
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const ms = Math.round(performance.now() - start);
  const data = await res.json().catch(() => ({ message: 'Invalid JSON response' }));

  logApiCall(method, url, res.status, ms, data);
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

// Checks GET /api/health when the page loads
async function checkHealth() {
  const badge = el('apiStatus');
  const text = el('apiStatusText');
  try {
    await apiRequest('/api/health', 'GET', null, { skipAuth: true });
    badge.className = 'status-badge online';
    text.textContent = 'API Online';
  } catch {
    badge.className = 'status-badge offline';
    text.textContent = 'API Offline';
  }
}

// Switches between Sign In and Create Account tabs
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  el('tabLogin').classList.toggle('active', isLogin);
  el('tabRegister').classList.toggle('active', !isLogin);
  el('loginForm').classList.toggle('hidden', !isLogin);
  el('registerForm').classList.toggle('hidden', isLogin);
}

function saveSession(data) {
  token = data.token;
  user = data.user;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  renderUI();
}

async function handleLogin(event) {
  event.preventDefault();
  try {
    const data = await apiRequest('/api/auth/login', 'POST', {
      email: el('loginEmail').value.trim(),
      password: el('loginPassword').value,
    });
    saveSession(data);
    showToast(`Welcome back, ${data.user.name}!`);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  try {
    const data = await apiRequest('/api/auth/register', 'POST', {
      name: el('regName').value.trim(),
      email: el('regEmail').value.trim(),
      password: el('regPassword').value,
      role: el('regRole').value,
    });
    saveSession(data);
    showToast('Account created and signed in!');
  } catch (err) {
    showToast(err.message, true);
  }
}

function logout() {
  token = '';
  user = null;
  vehicles = [];
  bookings = [];
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  el('lookupResult').classList.add('hidden');
  renderUI();
  showToast('Logged out successfully.');
}

// Updates KPI cards and visibility for logged-in vs logged-out state
function renderUI() {
  const loggedIn = Boolean(token && user);
  el('authSection').classList.toggle('hidden', loggedIn);
  el('dashboardSection').classList.toggle('hidden', !loggedIn);
  el('navUser').classList.toggle('hidden', !loggedIn);

  if (loggedIn) {
    el('navUserName').textContent = user.name;
    el('navUserRole').textContent = user.role;
    el('kpiScope').textContent = user.role === 'admin' ? 'Admin (All)' : 'My Garage';
    loadVehicles();
    loadBookings();
  }
}

function updateKpis() {
  el('kpiVehicles').textContent = vehicles.length;
  el('kpiActive').textContent = bookings.filter((b) => b.status === 'pending' || b.status === 'in-progress').length;
  el('kpiCompleted').textContent = bookings.filter((b) => b.status === 'completed').length;
}

// Fetches vehicles from GET /api/vehicles and renders cards + booking dropdown
async function loadVehicles() {
  try {
    vehicles = await apiRequest('/api/vehicles');
    const listEl = el('vehicleList');
    const selectEl = el('bVehicle');

    if (!vehicles.length) {
      listEl.innerHTML = '<div class="empty-state">No vehicles yet. Add your first car above!</div>';
      selectEl.innerHTML = '<option value="">Add a vehicle first</option>';
    } else {
      listEl.innerHTML = vehicles.map((v) => `
        <div class="record-card">
          <div class="record-main">
            <div class="record-title">
              <span>${esc(v.make)} ${esc(v.model)}</span>
              <span class="plate-badge">${esc(v.plateNumber)}</span>
            </div>
            <div class="record-meta">Year ${esc(v.year)} &bull; Owner: ${esc(v.owner?.name || user?.name || 'You')}</div>
          </div>
          <div class="record-actions">
            <button type="button" class="btn btn-sm btn-amber" onclick="pickVehicleForBooking('${v._id}')">Book</button>
            <button type="button" class="btn btn-sm btn-soft" onclick="openEditModal('${v._id}')">Edit</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="deleteVehicle('${v._id}')">Delete</button>
          </div>
        </div>
      `).join('');

      selectEl.innerHTML = vehicles
        .map((v) => `<option value="${v._id}">${esc(v.make)} ${esc(v.model)} (${esc(v.plateNumber)})</option>`)
        .join('');
    }
    updateKpis();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleAddVehicle(event) {
  event.preventDefault();
  try {
    await apiRequest('/api/vehicles', 'POST', {
      make: el('vMake').value.trim(),
      model: el('vModel').value.trim(),
      plateNumber: el('vPlate').value.trim(),
      year: Number(el('vYear').value),
    });
    event.target.reset();
    showToast('Vehicle added to your garage!');
    await loadVehicles();
  } catch (err) {
    showToast(err.message, true);
  }
}

function openEditModal(id) {
  const v = vehicles.find((item) => item._id === id);
  if (!v) return;
  el('editId').value = v._id;
  el('editMake').value = v.make;
  el('editModel').value = v.model;
  el('editPlate').value = v.plateNumber;
  el('editYear').value = v.year;
  el('editModal').classList.remove('hidden');
}

function closeEditModal() {
  el('editModal').classList.add('hidden');
}

async function handleSaveVehicleEdit(event) {
  event.preventDefault();
  const id = el('editId').value;
  try {
    await apiRequest(`/api/vehicles/${id}`, 'PATCH', {
      make: el('editMake').value.trim(),
      model: el('editModel').value.trim(),
      plateNumber: el('editPlate').value.trim(),
      year: Number(el('editYear').value),
    });
    closeEditModal();
    showToast('Vehicle updated!');
    await loadVehicles();
    await loadBookings();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deleteVehicle(id) {
  if (!confirm('Delete this vehicle from your garage?')) return;
  try {
    await apiRequest(`/api/vehicles/${id}`, 'DELETE');
    showToast('Vehicle deleted.');
    await loadVehicles();
  } catch (err) {
    showToast(err.message, true);
  }
}

// Pre-fills the booking form from a service package card or vehicle card
function selectService(serviceName) {
  el('bServiceType').value = serviceName;
  el('portal').scrollIntoView({ behavior: 'smooth' });
  showToast(token ? `Selected: ${serviceName}` : `Sign in to book: ${serviceName}`);
}

function pickVehicleForBooking(vehicleId) {
  el('bVehicle').value = vehicleId;
  el('bServiceType').focus();
}

// Fetches all visible bookings from GET /api/bookings (own for users, all for admins)
async function loadBookings() {
  try {
    bookings = await apiRequest('/api/bookings');
    const listEl = el('bookingList');
    if (!bookings.length) {
      listEl.innerHTML = '<div class="empty-state">No service bookings yet. Schedule one above!</div>';
    } else {
      listEl.innerHTML = bookings.map((b) => {
        const vLabel = b.vehicle ? `${esc(b.vehicle.make)} ${esc(b.vehicle.model)} (${esc(b.vehicle.plateNumber)})` : 'Removed vehicle';
        const dateStr = b.date ? b.date.slice(0, 10) : '';
        return `
          <div class="record-card">
            <div class="record-main">
              <div class="record-title">
                <span>${esc(b.serviceType)}</span>
                <span class="pill pill-${esc(b.status)}">${esc(b.status)}</span>
              </div>
              <div class="record-meta">
                ${vLabel} &bull; Date: ${esc(dateStr)} &bull; Customer: ${esc(b.user?.name || 'You')}<br/>
                ID: <code>${esc(b._id)}</code>
              </div>
            </div>
            <div class="record-actions">
              <select aria-label="Booking status" onchange="updateBookingStatus('${b._id}', this.value)">
                ${['pending', 'in-progress', 'completed', 'cancelled']
                  .map((s) => `<option value="${s}" ${b.status === s ? 'selected' : ''}>${s}</option>`)
                  .join('')}
              </select>
            </div>
          </div>
        `;
      }).join('');
    }
    updateKpis();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleCreateBooking(event) {
  event.preventDefault();
  if (!el('bVehicle').value) {
    return showToast('Please add a vehicle before booking.', true);
  }
  try {
    const created = await apiRequest('/api/bookings', 'POST', {
      vehicle: el('bVehicle').value,
      serviceType: el('bServiceType').value.trim(),
      date: el('bDate').value,
    });
    el('lookupId').value = created._id;
    el('bServiceType').value = '';
    showToast('Service booking created!');
    await loadBookings();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleLookupBooking() {
  const id = el('lookupId').value.trim();
  if (!id) return showToast('Enter a Booking ID to look up.', true);
  const out = el('lookupResult');
  try {
    const b = await apiRequest(`/api/bookings/${id}`);
    out.classList.remove('hidden');
    out.innerHTML = `<strong>${esc(b.serviceType)}</strong> — <span class="pill pill-${esc(b.status)}">${esc(b.status)}</span><br/>
      Vehicle: ${esc(b.vehicle?.make)} ${esc(b.vehicle?.model)} (${esc(b.vehicle?.plateNumber)}) &bull; Date: ${esc(b.date?.slice(0, 10))} &bull; Customer: ${esc(b.user?.name)}`;
    showToast('Booking loaded!');
  } catch (err) {
    out.classList.add('hidden');
    showToast(err.message, true);
  }
}

async function updateBookingStatus(id, status) {
  try {
    await apiRequest(`/api/bookings/${id}`, 'PATCH', { status });
    showToast(`Booking status updated to "${status}".`);
    await loadBookings();
  } catch (err) {
    showToast(err.message, true);
  }
}

// One-click demo proving JWT authMiddleware blocks unauthenticated requests (401)
async function testUnauthorized() {
  try {
    await apiRequest('/api/vehicles', 'GET', null, { skipAuth: true });
  } catch (err) {
    showToast(`Blocked as expected (401): ${err.message}`);
  }
}

// Initialize date picker to tomorrow and check API health on load
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
el('bDate').value = tomorrow;
renderUI();
checkHealth();
