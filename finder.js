const directory = [
  { name: 'UPES', city: 'Dehradun', areas: ['Business','Technology','Law'], url: 'https://www.upes.ac.in/' },
  { name: 'University of Delhi', city: 'Delhi', areas: ['Business','Arts','Science'], url: 'https://admission.uod.ac.in/' },
  { name: 'CHRIST University', city: 'Bengaluru', areas: ['Business','Technology','Law','Arts','Science'], url: 'https://christuniversity.in/admission-ug' }
];
const $ = id => document.getElementById(id);
const selected = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('gyaanaroh.shortlist.v1') || '[]');
  for (const c of directory) if (Array.isArray(saved) && saved.includes(c.name)) selected.add(c.name);
} catch { /* Storage is optional. */ }
function node(tag, text) { const el = document.createElement(tag); el.textContent = text; return el; }
function render() {
  try { localStorage.setItem('gyaanaroh.shortlist.v1', JSON.stringify([...selected])); } catch { /* Storage is optional. */ }
  const city = $('findCity').value, area = $('findArea').value, query = $('findQuery').value.trim().toLowerCase();
  const matches = directory.filter(c => (!city || c.city === city) && (!area || c.areas.includes(area)) && c.name.toLowerCase().includes(query));
  $('findCount').textContent = matches.length + ' institutions found';
  $('findResults').replaceChildren();
  for (const c of matches) {
    const card = node('article', ''); card.className = 'checkPanel';
    card.append(node('h3', c.name), node('p', c.city + ' | ' + c.areas.join(', ')));
    const link = node('a', 'Official admissions ↗'); link.href = c.url; link.target = '_blank'; link.rel = 'noopener';
    const button = node('button', selected.has(c.name) ? 'Remove from comparison' : 'Add to comparison');
    button.className = 'choose'; button.disabled = !selected.has(c.name) && selected.size >= 3;
    button.onclick = () => { selected.has(c.name) ? selected.delete(c.name) : selected.add(c.name); render(); };
    card.append(link, button); $('findResults').append(card);
  }
  const box = $('compareTable'); box.replaceChildren();
  if (!selected.size) { box.append(node('p', 'No institutions selected yet.')); return; }
  const table = document.createElement('table');
  const head = document.createElement('tr');
  for (const label of ['Institution','City','Study areas']) head.append(node('th', label));
  table.append(head);
  for (const c of directory.filter(item => selected.has(item.name))) {
    const row = document.createElement('tr');
    for (const value of [c.name,c.city,c.areas.join(', ')]) row.append(node('td', value));
    table.append(row);
  }
  box.append(table);
}
for (const id of ['findCity','findArea','findQuery']) $(id).addEventListener('input', render);
render();
