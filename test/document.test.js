import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toDocument } from '../extension/core/document.js';

const ana = { id: '1', screen_name: 'ana', name: 'Ana  "A"' };
const bob = { id: '2', screen_name: 'bob', name: 'Bob' };
const post = (id, text, extra = {}) => ({
  type: 'status', id, text, author: ana, url: `https://x.com/ana/status/${id}`,
  created_at: 'Tue Mar 21 20:50:14 +0000 2006', media: {}, ...extra
});
const body = markdown => markdown.split('\n---\n').slice(1).join('\n---\n').trim();
const article = (blocks, entityMap = [], extra = {}) => body(toDocument({
  status: post('10', '', { article: { title: 'T', content: { blocks, entityMap }, ...extra } })
}).markdown).replace(/^# T\n*/, '');
const style = (name, offset, length) => ({ style: name, offset, length });

test('writes front matter that is valid YAML', () => {
  const { markdown } = toDocument({ status: post('10', 'Hello: "world"\nmore') });
  assert.equal(markdown, `---
title: "Hello: \\"world\\""
author: "Ana \\"A\\" (@ana)"
date: "2006-03-21"
source: "https://x.com/ana/status/10"
type: "post"
---

Hello: "world"
more
`);
});

test('keeps only the author run around the open post', () => {
  const thread = [post('1', 'parent', { author: bob }), post('2', 'one'), post('3', 'two'), { type: 'tombstone' }, post('4', 'later')];
  const doc = toDocument({ status: thread[2], thread });
  assert.equal(doc.id, '2');
  assert.match(doc.markdown, /type: "thread"\nposts: 2\n/);
  assert.equal(body(doc.markdown), '# Thread by @ana\n\none\n\n---\n\ntwo');
});

test('renders media, poll, quote, reply and community note', () => {
  const { markdown } = toDocument({ status: post('10', 'text', {
    media: { all: [{ type: 'photo', url: 'https://p/a.jpg', altText: 'a [cat]\nhere' }, { type: 'video', url: 'https://v/(1).mp4' }] },
    poll: { choices: [{ label: 'Yes', percentage: 60, count: 3 }] },
    quote: post('5', 'line 1\nline 2', { author: bob }),
    community_note: { text: 'context' },
    replying_to: { screen_name: 'bob', status: '7' }
  }) });
  assert.equal(body(markdown), `*In reply to [@bob](https://x.com/i/status/7)*

text

![a cat here](https://p/a.jpg)

[Video](https://v/%281%29.mp4)

- Yes: 60% (3)

> **@bob:** line 1
> line 2
>
> https://x.com/ana/status/5

> **Community note:** context`);
});

test('survives an unavailable quote and broken unicode', () => {
  const { markdown } = toDocument({ status: post('10', 'x\ud800', { quote: { type: 'tombstone' } }) });
  assert.match(markdown, /quoted post unavailable/);
  assert.doesNotThrow(() => encodeURIComponent(markdown));
});

test('nests overlapping styles and keeps spaces outside', () => {
  assert.equal(article([{ type: 'unstyled', text: 'abc def ghi', inlineStyleRanges: [style('Bold', 0, 8), style('Italic', 4, 7)] }]),
    '**abc *def*** *ghi*');
});

test('renders links with styles, and code with backticks', () => {
  assert.equal(article([
    { type: 'unstyled', text: 'see docs', inlineStyleRanges: [style('Bold', 4, 4)], entityRanges: [{ key: 0, offset: 4, length: 4 }] },
    { type: 'unstyled', text: 'a`b', inlineStyleRanges: [style('Code', 0, 3)] },
    { type: 'code-block', text: '```js\n```' }
  ], [{ key: '0', value: { type: 'LINK', data: { url: 'https://e.com/a_(b)' } } }]),
  'see [**docs**](https://e.com/a_%28b%29)\n\n`` a`b ``\n\n````\n```js\n```\n````');
});

test('numbers nested lists and restarts after other blocks', () => {
  const li = (text, depth = 0, type = 'ordered-list-item') => ({ type, text, depth });
  assert.equal(article([li('a'), li('x', 1), li('y', 1), li('b'), li('z', 1), li('u', 0, 'unordered-list-item'),
    { type: 'header-two', text: 'H' }, li('c\nd')]),
  '1. a\n    1. x\n    2. y\n2. b\n    1. z\n- u\n\n## H\n\n1. c\n    d');
});

test('renders article embeds from both entityMap shapes', () => {
  const values = [
    { type: 'MEDIA', data: { caption: 'cap', mediaItems: [{ mediaId: '9' }, { mediaId: '8' }, { mediaId: '404' }] } },
    { type: 'TWEET', data: { tweetId: '20' } },
    { type: 'DIVIDER' },
    { type: 'MARKDOWN', data: { markdown: '```\ncode\n```\n' } },
    { type: 'NEW_THING', data: {} }
  ];
  const media_entities = [
    { media_id: '9', media_info: { original_img_url: 'https://p/9.jpg' } },
    { media_id: '8', media_info: { media_url_https: 'https://p/8.jpg', video_info: { variants: [
      { content_type: 'video/mp4', bitrate: 1, url: 'https://v/low.mp4' }, { content_type: 'video/mp4', bitrate: 2, url: 'https://v/high.mp4' }] } } }
  ];
  const blocks = values.map((_, key) => ({ type: 'atomic', text: ' ', entityRanges: [{ key, offset: 0, length: 1 }] }));
  const expected = `![cap](https://p/9.jpg)

[cap](https://v/high.mp4)

*[media unavailable]*

[Embedded post](https://x.com/i/status/20)

---

\`\`\`
code
\`\`\`

*[unsupported content: NEW_THING]*`;
  assert.equal(article(blocks, values.map((value, key) => ({ key: String(key), value })), { media_entities }), expected);
  assert.equal(article(blocks, { ...values }, { media_entities }), expected);
});
