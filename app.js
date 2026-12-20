const filters = document.querySelectorAll('[data-filter]');
const cities = document.querySelectorAll('[data-city]');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  cities.forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.city !== button.dataset.filter; });
}));
const form = document.querySelector('#guideForm');
const result = document.querySelector('#result');
const download = document.querySelector('#download');
let summary = '';
document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => {
  form.elements.city.value = button.dataset.select;
  document.querySelector('#guidance').scrollIntoView({ behavior: 'smooth' });
  form.elements.course.focus({ preventScroll: true });
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  summary = 'GYAANAROH guidance summary\nName: ' + data.get('name') + '\nCity: ' + data.get('city') + '\nCourse: ' + data.get('course');
  result.textContent = 'Summary ready. Download it to share with your advisor. No request has been sent.';
  download.hidden = false;
});
form.addEventListener('input', () => { summary = ''; download.hidden = true; result.textContent = ''; });
download.addEventListener('click', () => {
  if (!summary) return;
  const url = URL.createObjectURL(new Blob([summary], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'gyaanaroh-guidance.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
