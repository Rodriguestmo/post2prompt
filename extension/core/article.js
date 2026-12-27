// Converts the Draft.js document used by X articles into Markdown.
import { fence, image, link, oneLine, prefixLines } from './syntax.js';

const HEADINGS = {
  'header-one': 1, 'header-two': 2, 'header-three': 3,
  'header-four': 4, 'header-five': 5, 'header-six': 6
};
const LISTS = new Set(['unordered-list-item', 'ordered-list-item']);

// Outermost first. Code has to stay innermost: Markdown is not parsed inside it.
const LAYERS = [
  { key: 'href', wrap: (text, href) => link(text, href) },
  { key: 'Bold', wrap: text => `**${text}**` },
  { key: 'Italic', wrap: text => `*${text}*` },
  { key: 'Strikethrough', wrap: text => `~~${text}~~` },
  { key: 'Code', wrap: text => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``) }
];

// The API has returned entityMap both as an object and as a list of { key, value }.
function readEntities(entityMap) {
  if (Array.isArray(entityMap)) return new Map(entityMap.map(({ key, value }) => [String(key), value]));
  return new Map(Object.entries(entityMap ?? {}));
}

// Splits the text wherever a style or link starts or ends. Offsets are UTF-16 units, like JS strings.
function toSegments(block, entities) {
  const text = block.text ?? '';
  const ranges = (block.inlineStyleRanges ?? []).map(r => ({ ...r, key: r.style, value: true }));
  for (const range of block.entityRanges ?? []) {
    const entity = entities.get(String(range.key));
    if (entity?.type === 'LINK' && entity.data?.url) ranges.push({ ...range, key: 'href', value: entity.data.url });
  }
  const edges = new Set([0, text.length]);
  for (const { offset, length } of ranges) edges.add(offset).add(Math.min(text.length, offset + length));
  const cuts = [...edges].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, i) => {
    const active = ranges.filter(r => r.offset <= from && from < r.offset + r.length);
    return { text: text.slice(from, cuts[i + 1]), marks: Object.fromEntries(active.map(r => [r.key, r.value])) };
  });
}

// Groups neighbours that share a mark, one layer at a time, so marks always nest and never cross.
function renderSegments(segments, layer = 0) {
  if (layer === LAYERS.length) return segments.map(s => s.text).join('');
  const { key, wrap } = LAYERS[layer];
  let out = '';
  for (let i = 0; i < segments.length;) {
    const value = segments[i].marks[key];
    let end = i + 1;
    while (end < segments.length && segments[end].marks[key] === value) end++;
    const inner = renderSegments(segments.slice(i, end), layer + 1);
    // Emphasis cannot touch a space: "**a **" is not bold.
    const [, before, body, after] = inner.match(/^(\s*)([\s\S]*?)(\s*)$/);
    out += value && body ? before + wrap(body, value) + after : inner;
    i = end;
  }
  return out;
}

function mediaSource(info) {
  const still = info?.original_img_url ?? info?.media_url_https ?? info?.preview_image?.original_img_url;
  const videos = (info?.video_info?.variants ?? info?.variants ?? [])
    .filter(v => v.url && /mp4/.test(v.content_type ?? v.url))
    .sort((a, b) => (b.bitrate ?? b.bit_rate ?? 0) - (a.bitrate ?? a.bit_rate ?? 0));
  if (videos.length) return { video: true, url: videos[0].url };
  return still ? { video: false, url: still } : null;
}

const mediaMarkdown = (source, alt) => (source.video ? link(oneLine(alt) || 'Video', source.url) : image(alt, source.url));

function renderEmbed({ type, data = {} }, media) {
  switch (type) {
    case 'MEDIA':
    case 'IMAGE':
      return (data.mediaItems ?? []).map(item => {
        const source = media.get(String(item.mediaId));
        return source ? mediaMarkdown(source, data.caption) : '*[media unavailable]*';
      }).join('\n\n');
    case 'TWEET': return data.tweetId ? link('Embedded post', `https://x.com/i/status/${data.tweetId}`) : '';
    case 'DIVIDER': return '---';
    case 'MARKDOWN': return (data.markdown ?? '').trim();
    case 'LATEX': return `$$\n${data.latex ?? data.content ?? ''}\n$$`;
    default: return data.url ? link(data.url, data.url) : `*[unsupported content: ${type}]*`;
  }
}

export function renderArticle(article) {
  const entities = readEntities(article.content?.entityMap);
  const media = new Map((article.media_entities ?? []).map(m => [String(m.media_id), mediaSource(m.media_info)]));
  const chunks = [];
  let counters = [];
  let afterList = false;

  const cover = mediaSource(article.cover_media?.media_info);
  if (cover) chunks.push(mediaMarkdown(cover, 'Cover'));

  for (const block of article.content?.blocks ?? []) {
    const isList = LISTS.has(block.type);
    let markdown;
    if (block.type === 'atomic') {
      markdown = (block.entityRanges ?? []).map(r => entities.get(String(r.key))).filter(Boolean)
        .map(entity => renderEmbed(entity, media)).filter(Boolean).join('\n\n');
    } else if (block.type === 'code-block') {
      markdown = fence(block.text ?? '');
    } else {
      const text = renderSegments(toSegments(block, entities)).trim();
      if (!text) continue;
      if (isList) {
        const depth = block.depth ?? 0;
        if (!afterList) counters = [];
        counters.length = depth + 1; // leaving a nested list restarts its numbering
        const ordered = block.type === 'ordered-list-item';
        counters[depth] = ordered ? (counters[depth] ?? 0) + 1 : 0;
        const indent = '    '.repeat(depth);
        const item = prefixLines(text, `${indent}    `).trimStart();
        markdown = `${indent}${ordered ? `${counters[depth]}.` : '-'} ${item}`;
      } else if (block.type === 'blockquote') markdown = prefixLines(text, '> ');
      else if (HEADINGS[block.type]) markdown = `${'#'.repeat(HEADINGS[block.type])} ${oneLine(text)}`;
      else markdown = text;
    }
    if (!markdown) continue;
    if (isList && afterList) chunks[chunks.length - 1] += `\n${markdown}`;
    else chunks.push(markdown);
    afterList = isList;
  }
  return chunks.join('\n\n');
}
