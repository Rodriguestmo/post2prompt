import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadDocument, parsePostId } from '../extension/core/fxtwitter.js';

test('finds the post id only in X post addresses', () => {
  for (const url of ['https://x.com/ana/status/123', 'https://twitter.com/ana/status/123?s=20', 'https://www.x.com/i/web/status/123',
    'https://mobile.x.com/ana/article/123', 'https://x.com/ana/status/123/photo/1']) assert.equal(parsePostId(url), '123', url);
  for (const url of ['https://x.com/home', 'https://x.com/i/article/123', 'https://evil.com/ana/status/123', 'https://x.com.evil.com/a/status/123',
    'https://x.com/ana/status/12a', 'javascript:0', undefined]) assert.equal(parsePostId(url), null, String(url));
});

const url = 'https://x.com/ana/status/123';
const answer = data => async () => ({ json: async () => data });

test('chooses the endpoint by the thread setting', async () => {
  const seen = [];
  const fetch = async address => { seen.push(address); return { json: async () => ({ code: 404 }) }; };
  await assert.rejects(loadDocument(url, { fetch }));
  await assert.rejects(loadDocument(url, { fetch, thread: false }));
  assert.deepEqual(seen, ['https://api.fxtwitter.com/2/thread/123', 'https://api.fxtwitter.com/2/status/123']);
});

test('reports each failure with its own code', async () => {
  const code = (address, fetch) => loadDocument(address, { fetch }).then(() => null, e => e.code);
  assert.equal(await code('https://x.com/home'), 'errorNotAPost');
  assert.equal(await code(url, answer({ code: 404 })), 'errorNotFound');
  assert.equal(await code(url, answer({ code: 200, status: { type: 'tombstone' } })), 'errorNotFound');
  assert.equal(await code(url, answer({ code: 500 })), 'errorNetwork');
  assert.equal(await code(url, async () => { throw new TypeError('offline'); }), 'errorNetwork');
});
