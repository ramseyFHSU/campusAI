/**
 * Decides whether a database is safe to fill with test data.
 *
 * The seed creates accounts with documented passwords, including an admin.
 * That must never happen in a real deployment, so the script only runs when
 * the target is clearly a local or test database:
 *
 *   1. NODE_ENV=production is always refused.
 *   2. A database whose name ends in "test" or "dev" (campusai_dev,
 *      campusai-test, ...) is accepted on any host.
 *   3. Any other database is accepted only if it is on this machine AND
 *      SEED_CONFIRM_DB is set to its exact name.
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'host.docker.internal']);
const TEST_DB_NAME = /(^|[_-])(test|dev)$/i;

function parseMongoUri(uri) {
  const match = /^mongodb(\+srv)?:\/\/([^/?]+)(?:\/([^?]*))?/.exec(uri || '');
  if (!match) return null;
  const hosts = match[2]
    .split('@')
    .pop() // drop credentials
    .split(',')
    .map((host) => host.replace(/:\d+$/, '').toLowerCase());
  return { hosts, database: decodeURIComponent(match[3] || '') };
}

function assessSeedTarget({ uri, nodeEnv, confirmDb }) {
  const target = parseMongoUri(uri);
  if (!target) return { ok: false, reason: 'MONGO_URI is missing or is not a MongoDB connection string.' };

  const { hosts, database } = target;
  const describe = `database "${database || '(none)'}" on ${hosts.join(', ')}`;

  if (nodeEnv === 'production') {
    return { ok: false, target, reason: `NODE_ENV is "production". Test data is never written to a production environment (${describe}).` };
  }
  if (!database) {
    return { ok: false, target, reason: 'MONGO_URI does not name a database. Add one, for example mongodb://127.0.0.1:27017/campusai_dev.' };
  }
  if (TEST_DB_NAME.test(database)) return { ok: true, target };

  const isLocal = hosts.every((host) => LOCAL_HOSTS.has(host));
  if (isLocal && confirmDb === database) return { ok: true, target };

  return {
    ok: false,
    target,
    reason:
      `Cannot confirm that ${describe} is a local or test database.\n` +
      '  Use a database whose name ends in "_dev" or "_test" (recommended), for example\n' +
      '    MONGO_URI=mongodb://127.0.0.1:27017/campusai_dev\n' +
      (isLocal
        ? `  or, if this local database really is disposable, run again with SEED_CONFIRM_DB=${database}.`
        : '  Remote databases are only accepted when their name ends in "_dev" or "_test".'),
  };
}

module.exports = { assessSeedTarget, parseMongoUri };
