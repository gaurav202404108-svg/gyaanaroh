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
  summary = 'Vidyarah guidance summary\nName: ' + data.get('name') + '\nCity: ' + data.get('city') + '\nCourse: ' + data.get('course');
  result.textContent = 'Summary ready. Download it to share with your advisor. No request has been sent.';
  download.hidden = false;
});
form.addEventListener('input', () => { summary = ''; download.hidden = true; result.textContent = ''; });
download.addEventListener('click', () => {
  if (!summary) return;
  const url = URL.createObjectURL(new Blob([summary], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'vidyarah-guidance.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
