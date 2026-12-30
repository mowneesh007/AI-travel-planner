const API_BASE = 'http://localhost:8000';

/* ============================================================
   NAVBAR — scroll behaviour
   ============================================================ */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 10);
}, { passive: true });

/* ============================================================
   MOBILE MENU
   ============================================================ */
const hamburger = document.getElementById('hamburger');
const hamburgerIcon = document.getElementById('hamburgerIcon');
const mobileMenu = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('open');
  hamburgerIcon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
});

function closeMobileMenu() {
  mobileMenu.classList.remove('open');
  hamburgerIcon.className = 'fa-solid fa-bars';
}

/* ============================================================
   SMOOTH SCROLL HELPER
   ============================================================ */
function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/* scroll-reveal removed — single hero entrance animation only */

/* ============================================================
   HERO MAP (Leaflet + CartoDB Positron — no API key needed)
   ============================================================ */
const DESTINATIONS_MAP = [
  { name: 'Paris',     coords: [48.8566,  2.3522],   place: 'Paris, France',      coord: '48.8566°N · 2.3522°E' },
  { name: 'Bali',      coords: [-8.3405, 115.0920],  place: 'Bali, Indonesia',    coord: '8.3405°S · 115.0920°E' },
  { name: 'Tokyo',     coords: [35.6762, 139.6503],  place: 'Tokyo, Japan',       coord: '35.6762°N · 139.6503°E' },
  { name: 'Santorini', coords: [36.3932,  25.4615],  place: 'Santorini, Greece',  coord: '36.3932°N · 25.4615°E' },
  { name: 'New York',  coords: [40.7128, -74.0060],  place: 'New York, USA',      coord: '40.7128°N · 74.0060°W' },
];

function initHeroMap() {
  if (!document.getElementById('heroMap') || typeof L === 'undefined') return;

  const map = L.map('heroMap', {
    zoomControl: false,
    scrollWheelZoom: false,
    attributionControl: true,
  });

  /* CartoDB Positron — clean minimal tiles, no key needed */
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(map);

  /* Zoom control — bottom-right */
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  /* Track zoom level in footer label */
  map.on('zoomend', () => {
    const zl = document.getElementById('mapZoomLabel');
    if (zl) zl.textContent = `ZOOM ${map.getZoom()}`;
  });

  /* Add markers */
  const bounds = [];
  DESTINATIONS_MAP.forEach((d) => {
    const icon = L.divIcon({
      className: '',
      html: `<div class="map-pin"><div class="mp-dot"></div><span class="mp-label">${d.name}</span></div>`,
      iconSize: [110, 20],
      iconAnchor: [4, 4],
    });

    const marker = L.marker(d.coords, { icon }).addTo(map);
    bounds.push(d.coords);

    /* clicking a pin fills destination and updates coord annotation */
    marker.on('click', () => {
      fillDestination(d.place);
      const coordEl = document.getElementById('heroCoord');
      if (coordEl) coordEl.textContent = d.coord;
    });
  });

  /* Fit all markers with padding */
  map.fitBounds(bounds, { padding: [32, 32] });
}

document.addEventListener('DOMContentLoaded', initHeroMap);

/* ============================================================
   DEFAULT DATES
   ============================================================ */
(function setDefaultDates() {
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  const fmt = (d) => d.toISOString().split('T')[0];
  const start = document.getElementById('startDate');
  const end = document.getElementById('endDate');
  start.min = fmt(today);
  start.value = fmt(today);
  end.min = fmt(today);
  end.value = fmt(nextWeek);
})();

/* ============================================================
   DESTINATION FILL — from hero search or destination cards
   ============================================================ */
function fillDestination(place) {
  const input = document.getElementById('destination');
  if (!input) return;
  input.value = place;
  scrollTo('planner');
  setTimeout(() => { input.focus(); input.select(); }, 400);
}

function heroSearchGo() {
  const val = document.getElementById('heroSearch')?.value.trim();
  if (val) fillDestination(val);
  else scrollTo('planner');
}

/* ============================================================
   FORM SUBMISSION
   ============================================================ */
const form = document.getElementById('plannerForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;
  await generateItinerary(collectFormData());
});

function collectFormData() {
  const interests = Array.from(
    document.querySelectorAll('input[name="interests"]:checked')
  ).map((el) => el.value);

  const travelStyle =
    document.querySelector('input[name="travelStyle"]:checked')?.value || 'comfort';

  return {
    destination: document.getElementById('destination').value.trim(),
    origin: document.getElementById('origin').value.trim(),
    start_date: document.getElementById('startDate').value,
    end_date: document.getElementById('endDate').value,
    travelers: document.getElementById('travelers').value,
    budget: document.getElementById('budget').value || null,
    travel_style: travelStyle,
    interests,
    notes: document.getElementById('notes').value.trim(),
  };
}

async function generateItinerary(data) {
  setLoading(true);
  hideError();

  try {
    const response = await fetch(`${API_BASE}/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Server error (${response.status})`);
    }

    const result = await response.json();
    displayResults(result, data);
  } catch (err) {
    if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
      showError(
        `Cannot reach the backend at ${API_BASE}. Make sure the server is running.`
      );
    } else {
      showError(err.message || 'An unexpected error occurred. Please try again.');
    }
  } finally {
    setLoading(false);
  }
}

/* ============================================================
   DISPLAY RESULTS
   ============================================================ */
function displayResults(result, formData) {
  const panel = document.getElementById('resultsPanel');
  const placeholder = document.getElementById('resultsPlaceholder');
  const title = document.getElementById('resultsTitle');
  const subtitle = document.getElementById('resultsSubtitle');
  const metaEl = document.getElementById('resultsMeta');
  const bodyEl = document.getElementById('itineraryBody');

  const nights = daysBetween(formData.start_date, formData.end_date);

  title.textContent = `${formData.destination}`;
  subtitle.textContent = `${nights} night${nights !== 1 ? 's' : ''} · ${capitalize(formData.travel_style)} style`;

  const tags = [
    { icon: 'fa-location-dot', text: formData.destination },
    { icon: 'fa-calendar-days', text: `${formatDate(formData.start_date)} → ${formatDate(formData.end_date)}` },
    { icon: 'fa-users', text: `${formData.travelers} traveler${formData.travelers !== '1' ? 's' : ''}` },
    ...(formData.budget ? [{ icon: 'fa-wallet', text: `$${Number(formData.budget).toLocaleString()}` }] : []),
    ...(formData.interests.length ? [{ icon: 'fa-heart', text: formData.interests.slice(0, 3).join(', ') }] : []),
  ];

  metaEl.innerHTML = tags
    .map((t) => `<span class="tag"><i class="fa-solid ${t.icon}"></i>${t.text}</span>`)
    .join('');

  const itineraryText =
    result.itinerary || result.plan || result.response || JSON.stringify(result, null, 2);
  bodyEl.innerHTML = renderMarkdown(itineraryText);

  placeholder.style.display = 'none';
  panel.style.display = 'flex';
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ============================================================
   MARKDOWN → HTML
   ============================================================ */
function renderMarkdown(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^---+$/gm, '<hr />')
    .replace(/^\s*[-*•] (.+)$/gm, '<li>$1</li>')
    .replace(/^\s*\d+\.\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)\n?(?!<li>)/g, '<ul>$1</ul>\n')
    .replace(/^(?!<[a-z]).+$/gm, (line) => (line.trim() ? `<p>${line}</p>` : ''));
}

/* ============================================================
   VALIDATION
   ============================================================ */
function validateForm() {
  let valid = true;

  const destination = document.getElementById('destination').value.trim();
  if (!destination) {
    setFieldError('destination', 'Please enter a destination.');
    valid = false;
  } else {
    clearFieldError('destination');
  }

  const startDate = document.getElementById('startDate').value;
  const endDate = document.getElementById('endDate').value;

  if (!startDate) {
    setFieldError('startDate', 'Please choose a start date.');
    valid = false;
  } else {
    clearFieldError('startDate');
  }

  if (!endDate) {
    setFieldError('endDate', 'Please choose an end date.');
    valid = false;
  } else if (endDate <= startDate) {
    setFieldError('endDate', 'End date must be after start date.');
    valid = false;
  } else {
    clearFieldError('endDate');
  }

  const travelers = document.getElementById('travelers').value;
  if (!travelers) {
    setFieldError('travelers', 'Please select number of travelers.');
    valid = false;
  } else {
    clearFieldError('travelers');
  }

  return valid;
}

function setFieldError(id, msg) {
  const errEl = document.getElementById(`${id}-error`);
  if (errEl) errEl.textContent = msg;
  document.getElementById(id)?.classList.add('input-error');
}

function clearFieldError(id) {
  const errEl = document.getElementById(`${id}-error`);
  if (errEl) errEl.textContent = '';
  document.getElementById(id)?.classList.remove('input-error');
}

/* ============================================================
   UI HELPERS
   ============================================================ */
function setLoading(loading) {
  const btn = document.getElementById('submitBtn');
  const text = btn.querySelector('.btn-text');
  const spinner = document.getElementById('btnSpinner');
  btn.disabled = loading;
  text.style.display = loading ? 'none' : 'flex';
  spinner.style.display = loading ? 'flex' : 'none';
}

function showError(message) {
  const banner = document.getElementById('errorBanner');
  document.getElementById('errorMessage').textContent = message;
  banner.style.display = 'flex';
  banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  document.getElementById('errorBanner').style.display = 'none';
}

function dismissError() {
  hideError();
}

/* ============================================================
   EXPORT ACTIONS
   ============================================================ */
function copyItinerary() {
  const text = document.getElementById('itineraryBody').innerText;
  navigator.clipboard.writeText(text).then(() => {
    showToast('<i class="fa-solid fa-check"></i> Copied to clipboard');
  }).catch(() => {
    showToast('<i class="fa-solid fa-xmark"></i> Copy failed — select manually');
  });
}

function printItinerary() {
  window.print();
}

/* ============================================================
   TOAST
   ============================================================ */
function showToast(html, duration = 3000) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = html;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ============================================================
   UTILS
   ============================================================ */
function daysBetween(a, b) {
  return Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));
}

function formatDate(str) {
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function capitalize(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : '';
}
