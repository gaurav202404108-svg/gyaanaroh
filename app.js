const filters = document.querySelectorAll('[data-filter]');
for (const number of window.GYAANAROH_PHONES || []) {
  const phone = document.createElement('a');
  phone.textContent = 'Call ' + number;
  phone.href = 'tel:' + number.replace(/[^+0-9]/g, '');
  document.querySelector('#contactPhones').append(phone);
}
const cities = document.querySelectorAll('[data-city]');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  cities.forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.city !== button.dataset.filter; });
}));
const form = document.querySelector('#guideForm');
const result = document.querySelector('#result');
const submit = form.querySelector('button[type="submit"]');
const apiBase = (window.GYAANAROH_API || (location.protocol === 'file:' ? '' : location.origin)).replace(/\/$/, '');
submit.disabled = true;
if (apiBase) {
  fetch(apiBase + '/api/health', { signal: AbortSignal.timeout(60000) })
    .then(response => { if (!response.ok) throw new Error(); return response.json(); })
    .then(health => {
      submit.disabled = !health.enquiriesEnabled;
      if (!health.enquiriesEnabled) result.textContent = 'Online requests are not available yet. Please call us using the numbers below.';
    })
    .catch(() => { result.textContent = 'The enquiry service is unavailable. Please call us or refresh later.'; });
} else {
  result.textContent = 'The enquiry service is not connected.';
}
document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => {
  form.elements.city.value = button.dataset.select;
  document.querySelector('#guidance').scrollIntoView({ behavior: 'smooth' });
  form.elements.course.focus({ preventScroll: true });
}));
form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true; result.textContent = 'Sending request...';
  try {
    const base = window.GYAANAROH_API || (location.protocol === 'file:' ? '' : location.origin);
    if (!base || location.hostname.endsWith('github.io') && !window.GYAANAROH_API) throw new Error('Guidance requests are not connected yet. Please try again after the service is enabled.');
    const response = await fetch(base.replace(/\/$/, '') + '/api/enquiries', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: data.get('name'), phone: data.get('phone'), city: data.get('city'), course: data.get('course'), consent: data.get('consent') === 'on' })
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Request failed.');
    result.textContent = 'Request received. Reference: ' + body.id;
    form.reset();
  } catch (error) { result.textContent = error.message || 'Unable to send. Please try again.'; }
  finally { button.disabled = false; }
});
const checklist = ['Review programme eligibility', 'Collect marksheets and certificates', 'Check entrance exam requirements', 'Compare fees and living costs', 'Confirm official application dates'];
const checkKey = 'gyaanaroh.checklist.v1';
let checked = [];
try { checked = JSON.parse(localStorage.getItem(checkKey) || '[]'); } catch { checked = []; }
if (!Array.isArray(checked)) checked = [];
function updateChecks() {
  const count = checklist.filter((_, i) => checked[i] === true).length;
  document.querySelector('#checkProgress').value = count;
  document.querySelector('#checkStatus').textContent = count + ' of ' + checklist.length + ' complete';
  try { localStorage.setItem(checkKey, JSON.stringify(checked)); } catch { /* Storage may be disabled. */ }
}
function renderChecks() {
  const container = document.querySelector('#checkItems');
  container.replaceChildren();
  checklist.forEach((text, i) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox'; input.checked = checked[i] === true;
    input.addEventListener('change', () => { checked[i] = input.checked; updateChecks(); });
    label.append(input, document.createTextNode(text)); container.append(label);
  });
  updateChecks();
}
document.querySelector('#resetChecks').addEventListener('click', () => { checked = []; renderChecks(); });
renderChecks();
