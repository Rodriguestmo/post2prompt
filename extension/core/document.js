// Builds the final .md document from a FxTwitter API response ({ status, thread }).
import { renderArticle } from './article.js';
import { image, link, oneLine, prefixLines } from './syntax.js';

const TITLE_LENGTH = 80;

function excerpt(text) {
  const line = oneLine(String(text ?? '').split('\n').find(l => l.trim()));
  const chars = [...line];
  return chars.length > TITLE_LENGTH ? `${chars.slice(0, TITLE_LENGTH - 1).join('').trimEnd()}…` : line;
}

const isPost = status => status?.type === 'status' && status.author;

// The API thread can include posts from other people before and after the author's own run.
function ownThread(status, thread) {
  const own = post => isPost(post) && post.author.id === status.author.id;
  const at = (thread ?? []).findIndex(post => post.id === status.id);
  if (at < 0) return [status];
  let from = at;
  let to = at;
  while (own(thread[from - 1])) from--;
  while (own(thread[to + 1])) to++;
  return thread.slice(from, to + 1);
}

function renderQuote(quote) {
  if (!isPost(quote)) return '> *[quoted post unavailable]*';
  const text = quote.article ? `Article: ${oneLine(quote.article.title)}` : quote.text ?? '';
  return prefixLines([`**@${quote.author.screen_name}:** ${text}`, ...renderMedia(quote), quote.url].join('\n\n'), '> ');
}

const renderMedia = post => (post.media?.all ?? []).map(m =>
  (m.type === 'photo' ? image(m.altText, m.url) : link(m.type === 'gif' ? 'GIF' : 'Video', m.url)));

function renderPost(post) {
  const parts = [(post.text ?? '').trim(), ...renderMedia(post)];
  if (post.poll) {
    parts.push(post.poll.choices.map(c => `- ${oneLine(c.label)}: ${c.percentage}% (${c.count})`).join('\n'));
  }
  if (post.quote) parts.push(renderQuote(post.quote));
  if (post.community_note?.text) parts.push(prefixLines(`**Community note:** ${post.community_note.text}`, '> '));
  return parts.filter(Boolean).join('\n\n');
}

function frontMatter(fields) {
  const lines = Object.entries(fields).filter(([, value]) => value != null)
    .map(([key, value]) => `${key}: ${typeof value === 'number' ? value : JSON.stringify(value)}`);
  return ['---', ...lines, '---'].join('\n');
}

export function toDocument({ status, thread }) {
  const { author, article } = status;
  const handle = author.screen_name;
  const posts = article ? [status] : ownThread(status, thread);
  const isThread = posts.length > 1;
  const title = article ? oneLine(article.title) || 'Untitled article' : excerpt(posts[0].text) || `Post by @${handle}`;
  const date = new Date(posts[0].created_at);

  const parts = [frontMatter({
    title,
    author: `${oneLine(author.name)} (@${handle})`,
    date: Number.isNaN(+date) ? undefined : date.toISOString().slice(0, 10),
    source: posts[0].url,
    type: article ? 'article' : isThread ? 'thread' : 'post',
    posts: isThread ? posts.length : undefined
  })];
  if (article) parts.push(`# ${title}`, renderArticle(article));
  else {
    if (isThread) parts.push(`# Thread by @${handle}`);
    const parent = posts[0].replying_to;
    if (parent?.status) parts.push(`*In reply to ${link(`@${parent.screen_name}`, `https://x.com/i/status/${parent.status}`)}*`);
    parts.push(posts.map(renderPost).filter(Boolean).join('\n\n---\n\n'));
  }
  return { id: posts[0].id, handle, title, markdown: `${parts.filter(Boolean).join('\n\n')}\n`.toWellFormed() };
}
