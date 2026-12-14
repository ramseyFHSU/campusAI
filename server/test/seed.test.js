const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { start, stop, api, createUser, validTool } = require('./helpers');
const { assessSeedTarget } = require('../src/scripts/seedGuard');
const User = require('../src/models/User');
const Tool = require('../src/models/Tool');
const Story = require('../src/models/Story');
const ContactMessage = require('../src/models/ContactMessage');

before(start);
after(stop);

const runSeed = (args = [], env = {}) =>
  spawnSync(process.execPath, [path.join(__dirname, '..', 'src', 'scripts', 'seed.js'), ...args], {
    env: { ...process.env, NODE_ENV: 'development', ...env },
    encoding: 'utf8',
  });

test('the guard only allows databases that are clearly local or test', () => {
  const check = (uri, extra = {}) => assessSeedTarget({ uri, nodeEnv: 'development', ...extra }).ok;

  assert.equal(check('mongodb://127.0.0.1:27017/campusai_dev'), true);
  assert.equal(check('mongodb://localhost/campusai-test'), true);
  assert.equal(check('mongodb+srv://user:pass@cluster0.example.mongodb.net/campusai_test?retryWrites=true'), true);

  assert.equal(check('mongodb://127.0.0.1:27017/campusai'), false, 'local but not named as a test database');
  assert.equal(check('mongodb://127.0.0.1:27017/campusai', { confirmDb: 'campusai' }), true, 'local and explicitly confirmed');
  assert.equal(check('mongodb://127.0.0.1:27017/campusai', { confirmDb: 'other' }), false);
  assert.equal(check('mongodb+srv://user:pass@cluster0.example.mongodb.net/campusai'), false, 'remote, production-looking');
  assert.equal(check('mongodb+srv://user:pass@cluster0.example.mongodb.net/campusai', { confirmDb: 'campusai' }), false, 'remote cannot be confirmed by flag');
  assert.equal(check('mongodb://db1.internal,db2.internal/latest'), false, '"latest" does not count as "test"');
  assert.equal(check('mongodb://127.0.0.1:27017/'), false, 'no database name');
  assert.equal(check(undefined), false);

  const production = assessSeedTarget({ uri: 'mongodb://127.0.0.1:27017/campusai_test', nodeEnv: 'production' });
  assert.equal(production.ok, false, 'production is always refused');
});

test('the seed refuses to write when the environment is production', async () => {
  const result = runSeed([], { NODE_ENV: 'production' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /stopped before writing anything/);
  assert.equal(await User.countDocuments({ email: /@campusai\.test$/ }), 0);
});

test('seeding is repeatable, creates working accounts, and reset removes only seed data', async () => {
  // Real (non-seed) data that must survive both seed and reset.
  const real = await createUser({ email: 'real.person@example.edu', name: 'Real Person' });
  await api('POST', '/api/tools', { token: real.token, json: validTool({ name: 'Real Tool' }) });

  const first = runSeed();
  assert.equal(first.status, 0, first.stderr);
  const counts = async () => ({
    users: await User.countDocuments(),
    tools: await Tool.countDocuments(),
    stories: await Story.countDocuments(),
    messages: await ContactMessage.countDocuments(),
  });
  const afterFirst = await counts();
  assert.deepEqual(afterFirst, { users: 4, tools: 10, stories: 4, messages: 3 });

  const second = runSeed();
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(await counts(), afterFirst, 'running twice must not duplicate anything');

  // The documented accounts sign in and have the right roles.
  const admin = await api('POST', '/api/auth/login', { json: { email: 'admin@campusai.test', password: 'CampusAI-Admin-Test-1!' } });
  const user = await api('POST', '/api/auth/login', { json: { email: 'user@campusai.test', password: 'CampusAI-User-Test-1!' } });
  assert.equal(admin.status, 200);
  assert.equal(admin.body.user.role, 'admin');
  assert.equal(user.status, 200);
  assert.equal(user.body.user.role, 'user');
  assert.equal((await api('GET', '/api/admin/stats', { token: admin.body.token })).status, 200);
  assert.equal((await api('GET', '/api/admin/stats', { token: user.body.token })).status, 403);

  const publicTools = await api('GET', '/api/tools?limit=50');
  assert.equal(publicTools.body.total, 6, 'only approved sample tools are public');
  assert.ok(publicTools.body.items.every((t) => t.name.endsWith('(Sample)')));

  const reset = runSeed(['--reset']);
  assert.equal(reset.status, 0, reset.stderr);
  assert.deepEqual(await counts(), { users: 1, tools: 1, stories: 0, messages: 0 });
  assert.ok(await User.exists({ email: 'real.person@example.edu' }));
  assert.ok(await Tool.exists({ name: 'Real Tool' }));
});
