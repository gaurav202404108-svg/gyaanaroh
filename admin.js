let token = '';
let cached = [];
const notice = document.querySelector('#notice');
const records = document.querySelector('#records');
async function request(path, options = {}) {
  const response = await fetch('/api/admin/enquiries' + path, {
    ...options, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
  });
  if (!response.ok) throw new Error('Request failed (' + response.status + '). Check admin access.');
  return response.json();
}
async function refresh() {
  if (!token) return;
  try {
    const data = await request('');
    cached = data.enquiries;
    renderDesk();
  } catch (error) { records.replaceChildren(); notice.textContent = error.message; }
}
function renderDesk() {
    const filter = document.querySelector('#statusFilter').value;
    const items = cached.filter(item => !filter || item.status === filter);
    records.replaceChildren();
    notice.textContent = items.length + ' of ' + cached.length + ' enquiries shown.';
    for (const item of items) {
      const card = document.createElement('article'); card.className = 'checkPanel';
      const title = document.createElement('h3'); title.textContent = item.name;
      const info = document.createElement('p'); info.textContent = item.phone + ' | ' + item.city + ' | ' + item.course + ' | ' + item.created_at;
      const select = document.createElement('select');
      for (const status of ['new', 'contacted', 'closed']) select.add(new Option(status, status));
      select.value = item.status;
      select.onchange = async () => {
        try { await request('/' + item.id, { method: 'PATCH', body: JSON.stringify({ status: select.value }) }); item.status = select.value; notice.textContent = 'Status saved.'; }
        catch (error) { notice.textContent = error.message; await refresh(); }
      };
      const call = document.createElement('a'); call.textContent = 'Call student'; call.href = 'tel:' + item.phone.replace(/[^+0-9]/g, '');
      card.append(title, info, select, call); records.append(card);
    }
}
document.querySelector('#statusFilter').onchange = renderDesk;
document.querySelector('#refreshDesk').onclick = refresh;
document.querySelector('#lockDesk').onclick = () => {
  token = ''; cached = []; records.replaceChildren(); notice.textContent = 'Desk locked.';
};
document.querySelector('#login').onsubmit = async event => {
  event.preventDefault(); token = document.querySelector('#token').value;
  document.querySelector('#token').value = ''; await refresh();
};
