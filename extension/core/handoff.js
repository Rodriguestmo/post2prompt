// File naming and the links that hand the file over to a desktop app.

// None of these links sends the prompt: the app opens with it typed in and the person presses Enter.
// `folder` on claude:// is not documented by Anthropic; the other parameters are.
const APPS = {
  claude: { name: 'Claude', base: 'claude://code/new', prompt: 'q', folder: 'folder' },
  terminal: { name: 'Claude Code', base: 'claude-cli://open', prompt: 'q', folder: 'cwd' },
  codex: { name: 'Codex', base: 'codex://new', prompt: 'prompt', folder: 'path' }
};
const PLACEHOLDER = '{file}';

export const isApp = id => Object.hasOwn(APPS, id);
export const appName = id => APPS[id].name;
export const hasPlaceholder = prompt => prompt.includes(PLACEHOLDER);

export function appLink(id, { prompt, file }) {
  const app = APPS[id];
  const folder = file.replace(/[\\/][^\\/]*$/, '');
  const text = prompt.replaceAll(PLACEHOLDER, () => file);
  return `${app.base}?${app.prompt}=${encodeURIComponent(text)}&${app.folder}=${encodeURIComponent(folder)}`;
}

export function fileName({ handle, title, id }) {
  const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-');
  const short = [...slug].slice(0, 60).join('').replace(/^-+|-+$/g, '');
  return `${[handle, short, id].filter(Boolean).join('-')}.md`;
}

// A single folder name: Chrome only lets extensions write inside Downloads.
export const isFolderName = name => /^[^\\/:*?"<>|~\p{Cc}]{1,100}$/u.test(name) && !/^[.\s]|[.\s]$/.test(name);
