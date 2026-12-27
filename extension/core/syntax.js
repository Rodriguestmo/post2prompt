// Small Markdown building blocks shared by the converters.
export const oneLine = value => String(value ?? '').replace(/\s+/g, ' ').trim();

const PERCENT = { '(': '%28', ')': '%29', '<': '%3C', '>': '%3E' };
const target = url => String(url).trim().replace(/[()<>]/g, c => PERCENT[c]).replace(/\s/g, encodeURIComponent);

export const link = (text, url) => `[${text}](${target(url)})`;
export const image = (alt, url) => `!${link(oneLine(alt).replace(/[[\]]/g, ''), url)}`;
export const prefixLines = (text, prefix) => text.split('\n').map(line => (prefix + line).trimEnd()).join('\n');

// The fence must be longer than any run of backticks in the code.
export function fence(code) {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map(run => run.length));
  const marks = '`'.repeat(longest + 1);
  return `${marks}\n${code}\n${marks}`;
}
