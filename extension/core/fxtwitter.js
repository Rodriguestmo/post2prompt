// Reads posts from the public FxTwitter API: https://docs.fxtwitter.com
import { toDocument } from './document.js';

const API = 'https://api.fxtwitter.com/2';
const HOSTS = /^(?:www\.|mobile\.)?(?:x|twitter)\.com$/;
const POST_PATH = /^\/(?:i\/web|\w{1,15})\/(?:status|article)\/(\d{2,20})(?:\/|$)/;

// `code` is a key of _locales, so the UI decides the wording.
export class PostError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function parsePostId(address) {
  let url;
  try { url = new URL(address); } catch { return null; }
  if (url.protocol !== 'https:' || !HOSTS.test(url.hostname)) return null;
  // The number in /i/article/<n> is an article id, and the API only knows post ids.
  if (url.pathname.startsWith('/i/article/')) return null;
  return url.pathname.match(POST_PATH)?.[1] ?? null;
}

export async function loadDocument(address, { thread = true, fetch = globalThis.fetch } = {}) {
  const id = parsePostId(address);
  if (!id) throw new PostError('errorNotAPost');
  let data;
  try {
    const response = await fetch(`${API}/${thread ? 'thread' : 'status'}/${id}`, {
      credentials: 'omit',
      signal: AbortSignal.timeout(20_000)
    });
    data = await response.json();
  } catch {
    throw new PostError('errorNetwork');
  }
  if (data?.code === 401 || data?.code === 404 || data?.status?.type === 'tombstone') throw new PostError('errorNotFound');
  if (data?.code !== 200 || !data.status?.author) throw new PostError('errorNetwork');
  return toDocument(data);
}
