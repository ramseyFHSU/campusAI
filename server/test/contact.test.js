const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, createUser } = require('./helpers');

let admin;
let member;

before(async () => {
  await start();
  admin = await createUser({ role: 'admin' });
  member = await createUser();
});
after(stop);

const message = (overrides = {}) => ({
  name: 'Jane Visitor',
  email: 'jane.visitor@campusai.test',
  subject: 'Partnership',
  message: 'We would like to suggest tools for the directory.',
  ...overrides,
});

test('a valid message is stored and visible to admins only', async () => {
  assert.equal((await api('POST', '/api/contact', { json: message() })).status, 201);

  assert.equal((await api('GET', '/api/contact')).status, 401);
  assert.equal((await api('GET', '/api/contact', { token: member.token })).status, 403);

  const list = await api('GET', '/api/contact', { token: admin.token });
  assert.equal(list.status, 200);
  assert.equal(list.body.total, 1);
  assert.equal(list.body.items[0].subject, 'Partnership');

  const id = list.body.items[0]._id;
  assert.equal((await api('DELETE', `/api/contact/${id}`, { token: member.token })).status, 403);
  assert.equal((await api('DELETE', `/api/contact/${id}`, { token: admin.token })).status, 200);
  assert.equal((await api('DELETE', `/api/contact/${id}`, { token: admin.token })).status, 404);
});

test('invalid messages are rejected with a reason', async () => {
  const cases = [
    [message({ email: 'not-an-email' }), /valid email/],
    [message({ name: '' }), /Name/],
    [message({ message: 'short' }), /Message/],
    [message({ message: 'x'.repeat(5001) }), /Message/],
    [message({ name: { $gt: '' } }), /Name/],
  ];
  for (const [body, pattern] of cases) {
    const res = await api('POST', '/api/contact', { json: body });
    assert.equal(res.status, 400);
    assert.match(res.body.message, pattern);
  }
  assert.equal((await api('GET', '/api/contact', { token: admin.token })).body.total, 0);
});

test('submissions that fill the hidden honeypot field are dropped silently', async () => {
  const res = await api('POST', '/api/contact', { json: message({ website: 'https://spam.example' }) });
  assert.equal(res.status, 201);
  assert.equal((await api('GET', '/api/contact', { token: admin.token })).body.total, 0);
});

test('the contact form is rate limited per address', async () => {
  let last;
  for (let i = 0; i < 6; i += 1) last = await api('POST', '/api/contact', { json: message({ subject: `Message ${i}` }) });
  assert.equal(last.status, 429);
  assert.match(last.body.message, /try again later/);
});
