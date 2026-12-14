const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, createUser } = require('./helpers');
const mongoose = require('mongoose');
const User = require('../src/models/User');

let admin;
let member;

before(async () => {
  await start();
  admin = await createUser({ role: 'admin', name: 'Admin Person' });
  member = await createUser({ name: 'Member Person' });
});
after(stop);

const someId = '64b000000000000000000001';

const MEMBER_ONLY = [
  ['GET', '/api/auth/me'],
  ['PUT', '/api/auth/me'],
  ['PUT', '/api/auth/me/password'],
  ['GET', '/api/tools/mine/list'],
  ['POST', '/api/tools'],
  ['PUT', `/api/tools/${someId}`],
  ['DELETE', `/api/tools/${someId}`],
  ['GET', '/api/stories/mine/list'],
  ['POST', '/api/stories'],
  ['DELETE', `/api/stories/${someId}`],
  ['POST', `/api/stories/${someId}/comments`],
];

const ADMIN_ONLY = [
  ['GET', '/api/admin/stats'],
  ['GET', '/api/users'],
  ['GET', `/api/users/${someId}`],
  ['PUT', `/api/users/${someId}`],
  ['DELETE', `/api/users/${someId}`],
  ['GET', '/api/tools/admin/all'],
  ['PATCH', `/api/tools/${someId}/status`],
  ['GET', '/api/contact'],
  ['DELETE', `/api/contact/${someId}`],
];

test('signed-out visitors get 401 on every protected endpoint', async () => {
  for (const [method, url] of [...MEMBER_ONLY, ...ADMIN_ONLY]) {
    const res = await api(method, url, { json: method === 'GET' || method === 'DELETE' ? undefined : {} });
    assert.equal(res.status, 401, `${method} ${url}`);
  }
});

test('regular users get 403 on every admin endpoint', async () => {
  for (const [method, url] of ADMIN_ONLY) {
    const res = await api(method, url, { token: member.token, json: method === 'GET' || method === 'DELETE' ? undefined : { role: 'admin', status: 'approved' } });
    assert.equal(res.status, 403, `${method} ${url}`);
  }
  assert.equal((await User.findById(member.id)).role, 'user');
});

test('admins can read the dashboard, users and messages', async () => {
  const stats = await api('GET', '/api/admin/stats', { token: admin.token });
  assert.equal(stats.status, 200);
  assert.equal(stats.body.users, 2);

  const users = await api('GET', '/api/users', { token: admin.token });
  assert.equal(users.status, 200);
  assert.equal(users.body.total, 2);
  assert.ok(users.body.items.every((u) => u.password === undefined && u.tokenVersion === undefined));

  assert.equal((await api('GET', '/api/contact', { token: admin.token })).status, 200);
});

test('user search treats input literally and cannot inject operators', async () => {
  assert.equal((await api('GET', '/api/users?q=(', { token: admin.token })).status, 200);
  assert.equal((await api('GET', '/api/users?q[$ne]=x', { token: admin.token })).status, 200);
  const found = await api('GET', '/api/users?q=member', { token: admin.token });
  assert.equal(found.body.total, 1);
  assert.equal((await api('GET', '/api/users?page=abc&limit=xyz', { token: admin.token })).status, 200);
});

test('an admin cannot change their own role or delete themselves', async () => {
  assert.equal((await api('PUT', `/api/users/${admin.id}`, { token: admin.token, json: { role: 'user' } })).status, 400);
  assert.equal((await api('DELETE', `/api/users/${admin.id}`, { token: admin.token })).status, 400);
  assert.equal((await User.findById(admin.id)).role, 'admin');
});

test('admins can promote, demote and delete other users', async () => {
  const other = await createUser();
  const promoted = await api('PUT', `/api/users/${other.id}`, { token: admin.token, json: { role: 'admin' } });
  assert.equal(promoted.status, 200);
  assert.equal(promoted.body.role, 'admin');
  assert.equal((await api('GET', '/api/admin/stats', { token: other.token })).status, 200);

  assert.equal((await api('PUT', `/api/users/${other.id}`, { token: admin.token, json: { role: 'superuser' } })).status, 400);

  const demoted = await api('PUT', `/api/users/${other.id}`, { token: admin.token, json: { role: 'user' } });
  assert.equal(demoted.body.role, 'user');
  assert.equal((await api('GET', '/api/admin/stats', { token: other.token })).status, 403);

  assert.equal((await api('DELETE', `/api/users/${other.id}`, { token: admin.token })).status, 200);
  assert.equal((await api('GET', '/api/auth/me', { token: other.token })).status, 401);
  assert.equal((await api('DELETE', `/api/users/${other.id}`, { token: admin.token })).status, 404);
});

test('bad ids and unknown routes return clean errors without internals', async () => {
  const bad = await api('GET', '/api/users/not-an-id', { token: admin.token });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.stack, undefined);

  const missing = await api('GET', '/api/nope');
  assert.equal(missing.status, 404);

  const malformed = await fetch(`${require('./helpers').getBaseUrl()}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' });
  assert.equal(malformed.status, 400);
});

test('responses carry security headers and hide the framework', async () => {
  const res = await api('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('content-security-policy'));
  assert.ok(res.headers.get('strict-transport-security'));
});

test('while the database is unreachable the API answers 503 quickly instead of hanging', async () => {
  await mongoose.disconnect();
  try {
    const health = await api('GET', '/api/health');
    assert.equal(health.status, 503);
    assert.equal(health.body.ok, false);

    const started = Date.now();
    const res = await api('GET', '/api/tools');
    assert.equal(res.status, 503);
    assert.match(res.body.message, /temporarily unavailable/);
    assert.ok(Date.now() - started < 2000, 'must not wait for a database timeout');
  } finally {
    await mongoose.connect(process.env.MONGO_URI);
  }
  assert.equal((await api('GET', '/api/health')).status, 200);
});
