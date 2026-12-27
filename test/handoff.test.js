import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { appLink, fileName, isFolderName } from '../extension/core/handoff.js';

test('builds app links on macOS and Windows paths', () => {
  const link = new URL(appLink('terminal', { prompt: 'Read {file} & {file}', file: '/Users/a b/$&/x.md' }));
  assert.equal(link.protocol, 'claude-cli:');
  assert.equal(link.searchParams.get('q'), 'Read /Users/a b/$&/x.md & /Users/a b/$&/x.md');
  assert.equal(link.searchParams.get('cwd'), '/Users/a b/$&');
  assert.equal(new URL(appLink('codex', { prompt: '{file}', file: 'C:\\D\\x.md' })).searchParams.get('path'), 'C:\\D');
});

test('makes safe file names in any script', () => {
  assert.equal(fileName({ handle: 'ana', title: 'Olá, ../Ação: 1/2?', id: '9' }), 'ana-ola-acao-1-2-9.md');
  assert.equal(fileName({ handle: 'ana', title: '日本語 テスト', id: '9' }).includes('日本語'), true);
  assert.equal(fileName({ handle: 'ana', title: '🎉', id: '9' }), 'ana-9.md');
});

test('accepts a single plain folder name', () => {
  for (const name of ['post2prompt', 'Meus artigos', 'a.b']) assert.equal(isFolderName(name), true, name);
  for (const name of ['', '..', '.a', 'a.', 'a/b', 'a\\b', 'a:b', ' a']) assert.equal(isFolderName(name), false, name);
});

test('every locale has every message the code uses', () => {
  const root = new URL('../extension/', import.meta.url);
  const files = readdirSync(root, { recursive: true }).filter(f => /\.(js|html|json)$/.test(f) && !f.startsWith('_locales'));
  const source = files.map(f => readFileSync(new URL(f, root), 'utf8')).join('\n');
  const used = new Set([...source.matchAll(/message\('(\w+)'|data-text="(\w+)"|__MSG_(\w+)__|'(error\w+)'/g)].map(m => m.slice(1).find(Boolean)));
  for (const locale of readdirSync(new URL('_locales/', root))) {
    const messages = JSON.parse(readFileSync(new URL(`_locales/${locale}/messages.json`, root), 'utf8'));
    assert.deepEqual([...used].sort(), Object.keys(messages).sort(), locale);
  }
});
