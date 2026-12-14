const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, createUser, validTool, fileForm, uploadedFiles, PNG } = require('./helpers');

let admin;
let owner;
let stranger;

before(async () => {
  await start();
  admin = await createUser({ role: 'admin' });
  owner = await createUser({ name: 'Tool Owner' });
  stranger = await createUser();
});
after(stop);

const submit = (overrides) => api('POST', '/api/tools', { token: owner.token, json: validTool(overrides) });

test('a submitted tool is pending, private, and cannot approve itself', async () => {
  const res = await submit({ status: 'approved', adminNotes: 'self-approved' });
  assert.equal(res.status, 201);
  assert.equal(res.body.status, 'pending');
  assert.equal(res.body.adminNotes, '');
  assert.equal(res.body.category, 'research');
  assert.deepEqual(res.body.capabilities, ['Summaries', 'Flashcards']);
  const id = res.body._id;

  const publicList = await api('GET', '/api/tools');
  assert.equal(publicList.body.items.length, 0);

  assert.equal((await api('GET', `/api/tools/${id}`)).status, 404, 'hidden from visitors');
  assert.equal((await api('GET', `/api/tools/${id}`, { token: stranger.token })).status, 404, 'hidden from other users');
  assert.equal((await api('GET', `/api/tools/${id}`, { token: owner.token })).status, 200);
  assert.equal((await api('GET', `/api/tools/${id}`, { token: admin.token })).status, 200);

  const mine = await api('GET', '/api/tools/mine/list', { token: owner.token });
  assert.equal(mine.body.length, 1);
});

test('tool links must be http(s): javascript: URLs are rejected on create and update', async () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'example.com', '']) {
    assert.equal((await submit({ url })).status, 400, `create with ${url}`);
  }
  const created = await submit({ name: 'URL Probe' });
  const update = await api('PUT', `/api/tools/${created.body._id}`, { token: owner.token, json: { url: 'javascript:alert(document.domain)' } });
  assert.equal(update.status, 400);

  const missing = await api('POST', '/api/tools', { token: owner.token, json: { name: 'Only a name' } });
  assert.equal(missing.status, 400);
  assert.ok(missing.body.message);
});

test('a partial update changes only the fields that were sent', async () => {
  const created = await submit({ name: 'Partial Probe' });
  const res = await api('PUT', `/api/tools/${created.body._id}`, { token: owner.token, json: { name: 'Partial Probe Renamed', logo: 'https://tracker.example/p.gif', status: 'approved' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Partial Probe Renamed');
  assert.equal(res.body.category, 'research');
  assert.deepEqual(res.body.capabilities, ['Summaries', 'Flashcards']);
  assert.deepEqual(res.body.mainUsers, ['student']);
  assert.deepEqual(res.body.tags, ['notes', 'study']);
  assert.equal(res.body.logo, '', 'logo can only come from an upload');
  assert.equal(res.body.status, 'pending', 'owners cannot change status');
});

test('only the owner or an admin can edit or withdraw a pending tool', async () => {
  const created = await submit({ name: 'Ownership Probe' });
  const id = created.body._id;
  assert.equal((await api('PUT', `/api/tools/${id}`, { token: stranger.token, json: { name: 'Hijacked' } })).status, 403);
  assert.equal((await api('DELETE', `/api/tools/${id}`, { token: stranger.token })).status, 403);
  assert.equal((await api('DELETE', `/api/tools/${id}`, { token: owner.token })).status, 200);
  assert.equal((await api('GET', `/api/tools/${id}`, { token: owner.token })).status, 404);
});

test('approval publishes the tool; search, filters and categories find it', async () => {
  const created = await submit({ name: 'ChatHelper Pro', category: 'Study Assistant', tags: 'chatbot' });
  const id = created.body._id;

  const approved = await api('PATCH', `/api/tools/${id}/status`, { token: admin.token, json: { status: 'approved', adminNotes: 'Internal: checked vendor terms.' } });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.status, 'approved');

  const list = await api('GET', '/api/tools');
  assert.ok(list.body.items.some((t) => t._id === id));
  assert.ok(list.body.items.every((t) => t.adminNotes === undefined), 'review notes are not public');

  const detail = await api('GET', `/api/tools/${id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.adminNotes, undefined);
  assert.equal(detail.body.submittedBy.email, undefined, 'submitter email is not public');

  assert.equal((await api('GET', '/api/tools?q=chat')).body.total, 1, 'partial-word search');
  assert.equal((await api('GET', '/api/tools?q=zzzz')).body.total, 0);
  assert.equal((await api('GET', '/api/tools?category=STUDY%20assistant')).body.total, 1, 'case-insensitive category');
  assert.equal((await api('GET', '/api/tools?audience=student')).body.total, 1);
  assert.equal((await api('GET', '/api/tools?audience=staff')).body.total, 0);
  assert.deepEqual((await api('GET', '/api/tools/categories')).body, ['study assistant']);

  // Approving again without notes keeps the earlier notes.
  await api('PATCH', `/api/tools/${id}/status`, { token: admin.token, json: { status: 'approved' } });
  assert.equal((await api('GET', `/api/tools/${id}`, { token: admin.token })).body.adminNotes, 'Internal: checked vendor terms.');

  // Once approved, the owner can no longer edit or delete it.
  assert.equal((await api('PUT', `/api/tools/${id}`, { token: owner.token, json: { name: 'Changed after approval' } })).status, 403);
  assert.equal((await api('DELETE', `/api/tools/${id}`, { token: owner.token })).status, 403);
});

test('rejection keeps the tool private and shows the reason to its owner', async () => {
  const created = await submit({ name: 'Rejected Probe' });
  const id = created.body._id;
  const rejected = await api('PATCH', `/api/tools/${id}/status`, { token: admin.token, json: { status: 'rejected', adminNotes: 'Duplicate of an existing entry.' } });
  assert.equal(rejected.body.status, 'rejected');

  assert.equal((await api('GET', `/api/tools/${id}`)).status, 404);
  const ownerView = await api('GET', `/api/tools/${id}`, { token: owner.token });
  assert.equal(ownerView.body.adminNotes, 'Duplicate of an existing entry.');
  assert.ok(!(await api('GET', '/api/tools')).body.items.some((t) => t._id === id));

  assert.equal((await api('PATCH', `/api/tools/${id}/status`, { token: admin.token, json: { status: 'published' } })).status, 400);
  const pendingOnly = await api('GET', '/api/tools/admin/all?status=rejected', { token: admin.token });
  assert.ok(pendingOnly.body.every((t) => t.status === 'rejected'));
});

test('logo uploads accept real images only and are cleaned up', async () => {
  const before = uploadedFiles().length;

  const fake = await api('POST', '/api/tools', { token: owner.token, form: fileForm('logo', Buffer.from('<html><script>alert(1)</script></html>'), 'image/png', 'logo.html', validTool({ name: 'Fake Logo' })) });
  assert.equal(fake.status, 400);
  assert.equal(uploadedFiles().length, before, 'rejected upload must not stay on disk');

  const invalidBody = await api('POST', '/api/tools', { token: owner.token, form: fileForm('logo', PNG, 'image/png', 'logo.png', validTool({ url: 'javascript:alert(1)' })) });
  assert.equal(invalidBody.status, 400);
  assert.equal(uploadedFiles().length, before, 'upload is removed when the form is invalid');

  const ok = await api('POST', '/api/tools', { token: owner.token, form: fileForm('logo', PNG, 'image/png', '../../evil.html', validTool({ name: 'Real Logo' })) });
  assert.equal(ok.status, 201);
  assert.match(ok.body.logo, /^\/uploads\/[0-9a-f]{32}\.png$/);
  assert.equal(uploadedFiles().length, before + 1);

  assert.equal((await api('DELETE', `/api/tools/${ok.body._id}`, { token: owner.token })).status, 200);
  assert.equal(uploadedFiles().length, before, 'logo is removed with the tool');
});

test('malformed ids and query operators return 4xx, not 500', async () => {
  assert.equal((await api('GET', '/api/tools/not-an-id')).status, 400);
  assert.equal((await api('GET', '/api/tools/64b000000000000000000001')).status, 404);
  assert.equal((await api('GET', '/api/tools?q[$ne]=1&category[$ne]=x&page=abc')).status, 200);
});
