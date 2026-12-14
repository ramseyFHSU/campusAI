const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { start, stop, api, createUser, validStory, validTool, fileForm, uploadedFiles, PNG, MP4, getBaseUrl } = require('./helpers');

let admin;
let author;
let reader;

before(async () => {
  await start();
  admin = await createUser({ role: 'admin' });
  author = await createUser({ name: 'Story Author' });
  reader = await createUser({ name: 'Story Reader' });
});
after(stop);

test('creating a story requires sign-in and valid content', async () => {
  assert.equal((await api('POST', '/api/stories', { json: validStory() })).status, 401);
  assert.equal((await api('POST', '/api/stories', { token: author.token, json: { title: 'Hi', content: 'too short' } })).status, 400);

  const res = await api('POST', '/api/stories', { token: author.token, json: validStory() });
  assert.equal(res.status, 201);
  assert.equal(res.body.mediaType, 'none');

  const list = await api('GET', '/api/stories');
  assert.equal(list.body.total, 1);
  assert.equal(list.body.items[0].commentCount, 0);
  assert.equal(list.body.items[0].comments, undefined);
  assert.equal(list.body.items[0].createdBy.name, 'Story Author');

  assert.equal((await api('GET', '/api/stories?q=study%20group')).body.total, 1);
  assert.equal((await api('GET', '/api/stories?q=zzzz')).body.total, 0);
  assert.equal((await api('GET', '/api/stories?page=abc')).status, 200);
});

test('image upload: a real PNG is stored and served safely', async () => {
  const res = await api('POST', '/api/stories', { token: author.token, form: fileForm('media', PNG, 'image/png', 'photo.html', validStory({ title: 'Story with a picture' })) });
  assert.equal(res.status, 201);
  assert.equal(res.body.mediaType, 'image');
  assert.match(res.body.mediaUrl, /^\/uploads\/[0-9a-f]{32}\.png$/, 'extension comes from the type, not the filename');

  const file = await fetch(getBaseUrl() + res.body.mediaUrl);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'image/png');
  assert.equal(file.headers.get('x-content-type-options'), 'nosniff');
  assert.match(file.headers.get('content-security-policy'), /sandbox/);
  assert.equal(file.headers.get('cross-origin-resource-policy'), 'cross-origin');
});

test('video upload: an MP4 is accepted as a video', async () => {
  const res = await api('POST', '/api/stories', { token: author.token, form: fileForm('media', MP4, 'video/mp4', 'clip.mp4', validStory({ title: 'Story with a video' })) });
  assert.equal(res.status, 201);
  assert.equal(res.body.mediaType, 'video');
  assert.match(res.body.mediaUrl, /\.mp4$/);
});

test('upload validation rejects disguised, unsupported and oversized files and leaves nothing on disk', async () => {
  const before = uploadedFiles().length;
  const attempt = (buffer, type, name) => api('POST', '/api/stories', { token: author.token, form: fileForm('media', buffer, type, name, validStory({ title: 'Bad upload attempt' })) });

  const html = Buffer.from('<html><script>document.write(location.origin)</script></html>');
  assert.equal((await attempt(html, 'image/png', 'evil.html')).status, 400, 'HTML labelled as PNG');
  assert.equal((await attempt(html, 'text/html', 'evil.html')).status, 400, 'HTML as HTML');
  assert.equal((await attempt(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'image/svg+xml', 'x.svg')).status, 400, 'SVG');
  assert.equal((await attempt(Buffer.from('%PDF-1.7'), 'application/pdf', 'x.pdf')).status, 400, 'PDF');
  assert.equal((await attempt(PNG, 'video/mp4', 'x.mp4')).status, 400, 'PNG labelled as MP4');

  const bigImage = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  const tooBig = await attempt(bigImage, 'image/png', 'big.png');
  assert.equal(tooBig.status, 413);
  assert.match(tooBig.body.message, /5 MB/);

  assert.equal(uploadedFiles().length, before);
  assert.equal((await api('GET', '/api/stories?q=Bad%20upload')).body.total, 0);
});

test('avatar upload accepts images only and replaces the previous file', async () => {
  const user = await createUser();
  const before = uploadedFiles().length;

  assert.equal((await api('PUT', '/api/auth/me/avatar', { token: user.token, form: fileForm('avatar', MP4, 'video/mp4', 'a.mp4') })).status, 400);
  assert.equal((await api('PUT', '/api/auth/me/avatar', { token: user.token })).status, 400);

  const first = await api('PUT', '/api/auth/me/avatar', { token: user.token, form: fileForm('avatar', PNG, 'image/png', 'a.png') });
  assert.equal(first.status, 200);
  assert.match(first.body.avatar, /^\/uploads\/.+\.png$/);
  const second = await api('PUT', '/api/auth/me/avatar', { token: user.token, form: fileForm('avatar', PNG, 'image/png', 'b.png') });
  assert.notEqual(second.body.avatar, first.body.avatar);
  assert.equal(uploadedFiles().length, before + 1, 'old avatar file is removed');

  const removed = await api('DELETE', '/api/auth/me/avatar', { token: user.token });
  assert.equal(removed.body.avatar, '');
  assert.equal(uploadedFiles().length, before);
});

test('a story can only link to an approved tool', async () => {
  const tool = await api('POST', '/api/tools', { token: author.token, json: validTool() });
  const pending = await api('POST', '/api/stories', { token: author.token, json: validStory({ relatedTool: tool.body._id }) });
  assert.equal(pending.status, 400);

  await api('PATCH', `/api/tools/${tool.body._id}/status`, { token: admin.token, json: { status: 'approved' } });
  const linked = await api('POST', '/api/stories', { token: author.token, json: validStory({ title: 'Linked to a tool', relatedTool: tool.body._id }) });
  assert.equal(linked.status, 201);
  const detail = await api('GET', `/api/stories/${linked.body._id}`);
  assert.equal(detail.body.relatedTool.name, 'Lecture Helper');
});

test('comments: members can post, authors and admins can remove', async () => {
  const story = await api('POST', '/api/stories', { token: author.token, json: validStory({ title: 'Story with comments' }) });
  const url = `/api/stories/${story.body._id}/comments`;

  assert.equal((await api('POST', url, { json: { text: 'Hello' } })).status, 401);
  assert.equal((await api('POST', url, { token: reader.token, json: { text: '   ' } })).status, 400);
  assert.equal((await api('POST', url, { token: reader.token, json: { text: 'x'.repeat(1001) } })).status, 400);

  const first = await api('POST', url, { token: reader.token, json: { text: 'Helpful story, thank you.' } });
  assert.equal(first.status, 201);
  assert.equal(first.body.comments[0].createdBy.name, 'Story Reader');
  const second = await api('POST', url, { token: reader.token, json: { text: 'A second comment.' } });
  const [a, b] = second.body.comments.map((c) => c._id);

  assert.equal((await api('DELETE', `${url}/${a}`, { token: author.token })).status, 403, 'story author is not the comment author');
  assert.equal((await api('DELETE', `${url}/${a}`, { token: reader.token })).status, 200);
  const afterAdmin = await api('DELETE', `${url}/${b}`, { token: admin.token });
  assert.equal(afterAdmin.status, 200);
  assert.equal(afterAdmin.body.comments.length, 0);
  assert.equal((await api('DELETE', `${url}/${b}`, { token: admin.token })).status, 404);
});

test('stories written before length rules existed can still receive comments', async () => {
  const inserted = await mongoose.connection.collection('stories').insertOne({
    title: 't', content: 'c', mediaUrl: '', mediaType: 'none', createdBy: new mongoose.Types.ObjectId(author.id), comments: [], createdAt: new Date(), updatedAt: new Date(),
  });
  const res = await api('POST', `/api/stories/${inserted.insertedId}/comments`, { token: reader.token, json: { text: 'Still works.' } });
  assert.equal(res.status, 201);
});

test('only the author or an admin can delete a story, and its media goes with it', async () => {
  const created = await api('POST', '/api/stories', { token: author.token, form: fileForm('media', PNG, 'image/png', 'p.png', validStory({ title: 'To be deleted' })) });
  const before = uploadedFiles().length;
  const url = `/api/stories/${created.body._id}`;

  assert.equal((await api('DELETE', url, { token: reader.token })).status, 403);
  assert.equal((await api('PUT', url, { token: reader.token, json: { title: 'Hijacked title' } })).status, 403);
  assert.equal((await api('DELETE', url, { token: author.token })).status, 200);
  assert.equal(uploadedFiles().length, before - 1);
  assert.equal((await api('GET', url)).status, 404);

  const moderated = await api('POST', '/api/stories', { token: author.token, json: validStory({ title: 'Removed by a moderator' }) });
  assert.equal((await api('DELETE', `/api/stories/${moderated.body._id}`, { token: admin.token })).status, 200);

  assert.equal((await api('GET', '/api/stories/not-an-id')).status, 400);
});
