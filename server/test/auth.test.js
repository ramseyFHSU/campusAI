const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, createUser } = require('./helpers');
const User = require('../src/models/User');

before(start);
after(stop);

test('sign-up creates a regular user and ignores a role sent by the client', async () => {
  const res = await api('POST', '/api/auth/register', {
    json: { name: 'New Person', email: 'New.Person@Campusai.test', password: 'a-good-password', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
  assert.equal(res.body.user.email, 'new.person@campusai.test');
  assert.ok(res.body.token);
  assert.equal(res.body.user.password, undefined);

  const stored = await User.findOne({ email: 'new.person@campusai.test' }).select('+password');
  assert.equal(stored.role, 'user');
  assert.notEqual(stored.password, 'a-good-password', 'password must be stored hashed');
});

test('sign-up validation returns a readable message', async () => {
  const short = await api('POST', '/api/auth/register', { json: { name: 'A B', email: 'short@campusai.test', password: '1234567' } });
  assert.equal(short.status, 400);
  assert.match(short.body.message, /at least 8 characters/);

  const badEmail = await api('POST', '/api/auth/register', { json: { name: 'A B', email: 'not-an-email', password: 'a-good-password' } });
  assert.equal(badEmail.status, 400);
  assert.match(badEmail.body.message, /valid email/);

  const objectEmail = await api('POST', '/api/auth/register', { json: { name: 'A B', email: { $gt: '' }, password: 'a-good-password' } });
  assert.equal(objectEmail.status, 400);

  const duplicate = await api('POST', '/api/auth/register', { json: { name: 'Again', email: 'new.person@campusai.test', password: 'a-good-password' } });
  assert.equal(duplicate.status, 409);
});

test('sign-in succeeds with the right password and gives one generic error otherwise', async () => {
  const { user, password } = await createUser();
  const ok = await api('POST', '/api/auth/login', { json: { email: user.email.toUpperCase(), password } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await api('POST', '/api/auth/login', { json: { email: user.email, password: 'wrong-password' } });
  const unknown = await api('POST', '/api/auth/login', { json: { email: 'nobody@campusai.test', password: 'wrong-password' } });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.message, unknown.body.message, 'must not reveal whether the email exists');
});

test('accounts stored under the old Gmail-normalised form can still sign in', async () => {
  await User.create({ name: 'Legacy', email: 'janedoe@gmail.com', password: 'legacy-password' });
  const res = await api('POST', '/api/auth/login', { json: { email: 'jane.doe+campus@gmail.com', password: 'legacy-password' } });
  assert.equal(res.status, 200);
});

test('the session endpoint requires a valid token', async () => {
  const { token, user } = await createUser();
  assert.equal((await api('GET', '/api/auth/me')).status, 401);
  assert.equal((await api('GET', '/api/auth/me', { token: 'not-a-token' })).status, 401);
  const me = await api('GET', '/api/auth/me', { token });
  assert.equal(me.status, 200);
  assert.equal(me.body.email, user.email);
});

test('a deleted account loses access immediately', async () => {
  const { token, user } = await createUser();
  await User.deleteOne({ _id: user._id });
  assert.equal((await api('GET', '/api/auth/me', { token })).status, 401);
  assert.equal((await api('POST', '/api/stories', { token, json: { title: 'Ghost post', content: 'Posted by an account that no longer exists.' } })).status, 401);
});

test('a demoted admin loses admin access immediately, with the same token', async () => {
  const admin = await createUser({ role: 'admin' });
  assert.equal((await api('GET', '/api/admin/stats', { token: admin.token })).status, 200);
  await User.updateOne({ _id: admin.user._id }, { role: 'user' });
  assert.equal((await api('GET', '/api/admin/stats', { token: admin.token })).status, 403);
});

test('changing the password: wrong current password is a 400, success replaces the session', async () => {
  const { token, user, password } = await createUser();

  const wrong = await api('PUT', '/api/auth/me/password', { token, json: { currentPassword: 'nope', newPassword: 'another-good-one' } });
  assert.equal(wrong.status, 400, 'a 401 here would make the client sign the user out');

  const weak = await api('PUT', '/api/auth/me/password', { token, json: { currentPassword: password, newPassword: 'short' } });
  assert.equal(weak.status, 400);

  const ok = await api('PUT', '/api/auth/me/password', { token, json: { currentPassword: password, newPassword: 'another-good-one' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  assert.equal((await api('GET', '/api/auth/me', { token })).status, 401, 'old token must stop working');
  assert.equal((await api('GET', '/api/auth/me', { token: ok.body.token })).status, 200);
  assert.equal((await api('POST', '/api/auth/login', { json: { email: user.email, password } })).status, 401);
  assert.equal((await api('POST', '/api/auth/login', { json: { email: user.email, password: 'another-good-one' } })).status, 200);
});

test('profile updates are validated and cannot set role or an arbitrary avatar URL', async () => {
  const a = await createUser();
  const b = await createUser();

  assert.equal((await api('PUT', '/api/auth/me', { token: a.token, json: { email: 'not-an-email' } })).status, 400);
  assert.equal((await api('PUT', '/api/auth/me', { token: a.token, json: { name: '' } })).status, 400);
  assert.equal((await api('PUT', '/api/auth/me', { token: a.token, json: { email: b.user.email } })).status, 409);

  const res = await api('PUT', '/api/auth/me', {
    token: a.token,
    json: { name: 'Renamed Person', role: 'admin', avatar: 'https://tracker.example/pixel.gif' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Renamed Person');
  assert.equal(res.body.role, 'user');
  assert.equal(res.body.avatar, '');
});

test('repeated failed sign-ins for one account are rate limited', async () => {
  const { user } = await createUser();
  let last;
  for (let i = 0; i < 11; i += 1) {
    last = await api('POST', '/api/auth/login', { json: { email: user.email, password: 'wrong-password' } });
  }
  assert.equal(last.status, 429);
  assert.match(last.body.message, /Too many sign-in attempts/);
});
