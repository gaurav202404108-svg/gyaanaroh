let token = '';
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
  try {
    const data = await request('');
    records.replaceChildren();
    notice.textContent = data.enquiries.length + ' enquiries loaded.';
    for (const item of data.enquiries) {
      const card = document.createElement('article'); card.className = 'checkPanel';
      const title = document.createElement('h3'); title.textContent = item.name;
      const info = document.createElement('p'); info.textContent = item.phone + ' | ' + item.city + ' | ' + item.course + ' | ' + item.created_at;
      const select = document.createElement('select');
      for (const status of ['new', 'contacted', 'closed']) select.add(new Option(status, status));
      select.value = item.status;
      select.onchange = async () => {
        try { await request('/' + item.id, { method: 'PATCH', body: JSON.stringify({ status: select.value }) }); notice.textContent = 'Status saved.'; }
        catch (error) { notice.textContent = error.message; await refresh(); }
      };
      card.append(title, info, select); records.append(card);
    }
  } catch (error) { records.replaceChildren(); notice.textContent = error.message; }
}
document.querySelector('#login').onsubmit = async event => {
  event.preventDefault(); token = document.querySelector('#token').value;
  document.querySelector('#token').value = ''; await refresh();
};
