/**
 * Shared setup for the API tests. Each test file runs in its own process
 * against a throwaway database that is wiped before the file starts.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const TEST_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/campusai_test';
const dbName = TEST_URI.split('?')[0].split('/').pop();
if (!/(^|[_-])test$/i.test(dbName)) {
  throw new Error(`Refusing to run tests against "${dbName}". MONGO_URI_TEST must name a database ending in "_test"; it is wiped on every run.`);
}

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = TEST_URI;
process.env.JWT_SECRET = 'test-only-secret-not-used-anywhere-else';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'campusai-test-uploads-'));

const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const generateToken = require('../src/utils/generateToken');

let server;
let baseUrl;

async function start() {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

async function stop() {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
}

/** Call the API. `json` sends a JSON body, `form` a multipart FormData body. */
async function api(method, url, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(baseUrl + url, { method, headers, body: form || (json !== undefined ? JSON.stringify(json) : undefined) });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch (_err) {
    body = text;
  }
  return { status: res.status, body, headers: res.headers };
}

let counter = 0;
/** Create an account directly in the database and return it with a valid token. */
async function createUser({ role = 'user', name = 'Test Person', email, password = 'correct-horse-1' } = {}) {
  counter += 1;
  const user = await User.create({ name, email: email || `person${counter}@campusai.test`, password, role });
  return { user, id: user._id.toString(), token: generateToken(user), password };
}

const uploadedFiles = () => fs.readdirSync(process.env.UPLOAD_DIR);

// Smallest valid files of each kind.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(32)]);

function fileForm(field, buffer, type, filename, fields = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  form.append(field, new Blob([buffer], { type }), filename);
  return form;
}

const validTool = (overrides = {}) => ({
  name: 'Lecture Helper',
  description: 'Summarises recorded lectures into study notes.',
  purpose: 'Help students review long lectures quickly.',
  url: 'https://example.com/lecture-helper',
  category: 'Research',
  capabilities: 'Summaries, Flashcards',
  mainUsers: 'student',
  tags: 'notes, study',
  ...overrides,
});

const validStory = (overrides = {}) => ({
  title: 'How AI helped my study group',
  content: 'We used an AI tool to turn our shared notes into practice questions before the exam.',
  ...overrides,
});

module.exports = { start, stop, api, createUser, uploadedFiles, fileForm, validTool, validStory, PNG, MP4, getBaseUrl: () => baseUrl };
