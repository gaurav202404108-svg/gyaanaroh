import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_PATH = ':memory:';
process.env.ADMIN_TOKEN = 'test-only-token-with-32-characters';
const { server } = await import('./server.js');

test('enquiry lifecycle and access control', async t => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const headers = { 'Content-Type': 'application/json' };
  const admin = { ...headers, Authorization: 'Bearer ' + process.env.ADMIN_TOKEN };
  const post = data => fetch(base + '/api/enquiries', { method: 'POST', headers, body: JSON.stringify(data) });
  assert.equal((await post({})).status, 400);
  assert.equal((await fetch(base + '/api/admin/enquiries')).status, 401);
  const created = await post({ name: 'Test Student', phone: '+919876543210', city: 'Delhi', course: 'BBA', consent: true });
  assert.equal(created.status, 201);
  const { id } = await created.json();
  const patch = await fetch(base + '/api/admin/enquiries/' + id, { method: 'PATCH', headers: admin, body: JSON.stringify({ status: 'contacted' }) });
  assert.equal(patch.status, 200);
  const list = await (await fetch(base + '/api/admin/enquiries', { headers: admin })).json();
  assert.equal(list.enquiries[0].status, 'contacted');
  assert.equal((await fetch(base + '/api/admin/enquiries/' + id, { method: 'DELETE', headers: admin })).status, 200);
  assert.equal((await fetch(base + '/api/health', { headers: { Origin: 'https://untrusted.example' } })).status, 403);
});
