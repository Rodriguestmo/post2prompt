import { parsePostId } from '../core/fxtwitter.js';
import { message } from '../settings.js';
import { $, localize } from './page.js';

localize();
const buttons = [...document.querySelectorAll('[data-run]')];
const enable = on => { for (const button of buttons) button.disabled = !on; };
const say = (text, ok = true) => { $('status').textContent = text; $('status').className = ok ? 'dim' : 'bad'; };

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
if (!parsePostId(tab?.url)) { enable(false); say(message('errorNotAPost')); }

for (const button of buttons) {
  button.onclick = async () => {
    enable(false);
    say(message('working'));
    const result = await chrome.runtime.sendMessage({ run: button.dataset.run, url: tab.url, tabId: tab.id });
    try {
      if (result.copy) await navigator.clipboard.writeText(result.copy);
      say(result.text, result.ok);
    } catch { say(message('errorCopy'), false); }
    enable(true);
  };
}
$('settings').onclick = () => chrome.runtime.openOptionsPage();
