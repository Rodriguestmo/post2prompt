// The only place that does work. The popup, the button and the shortcuts just send { run, url } here.
import { loadDocument } from './core/fxtwitter.js';
import { appLink, appName, fileName, isApp } from './core/handoff.js';
import { message, readSettings } from './settings.js';

// The downloads API needs no folder permission and tells us the absolute path the apps need.
async function save(folder, name, text) {
  const id = await chrome.downloads.download({
    url: `data:text/markdown;charset=utf-8,${encodeURIComponent(text)}`,
    filename: `${folder}/${name}`,
    conflictAction: 'overwrite',
    saveAs: false
  });
  const finished = async () => {
    const [item] = await chrome.downloads.search({ id });
    if (item?.state === 'interrupted') throw new Error(message('errorSave', item.error));
    return item?.state === 'complete' ? item.filename : null;
  };
  return new Promise((resolve, reject) => {
    const check = () => finished().then(file => { if (file) { stop(); resolve(file); } }, e => { stop(); reject(e); });
    const onChanged = delta => { if (delta.id === id && delta.state) check(); };
    const stop = () => chrome.downloads.onChanged.removeListener(onChanged);
    chrome.downloads.onChanged.addListener(onChanged);
    check(); // it may have finished before the listener existed
  });
}

async function run(action, { url, tabId }) {
  const settings = await readSettings();
  const post = await loadDocument(url, { thread: settings.thread });
  if (action === 'copy') return { text: message('copied'), copy: post.markdown };
  const name = fileName(post);
  const file = await save(settings.folder, name, post.markdown);
  if (action === 'save') return { text: message('saved', name) };
  // Chrome hands the link to the app and the page stays where it is.
  await chrome.tabs.update(tabId, { url: appLink(action, { prompt: settings.prompt, file }) });
  return { text: message('opening', appName(action)) };
}

const attempt = (action, target) => run(action, target).then(
  result => ({ ok: true, ...result }),
  error => ({ ok: false, text: (error.code && message(error.code)) || error.message })
);

chrome.runtime.onMessage.addListener((request, sender, reply) => {
  if (request.run === 'settings') { chrome.runtime.openOptionsPage(); return; }
  if (request.run !== 'save' && request.run !== 'copy' && !isApp(request.run)) return;
  const tabId = sender.tab?.id ?? request.tabId;
  attempt(request.run, { url: request.url, tabId }).then(reply);
  return true; // keeps the channel open for the reply
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (!tab?.url) return;
  const action = command === 'open' ? (await readSettings()).app : 'save';
  const notify = data => chrome.tabs.sendMessage(tab.id, data).catch(() => {}); // not an X page
  notify({ busy: true });
  notify({ result: await attempt(action, { url: tab.url, tabId: tab.id }) });
});
