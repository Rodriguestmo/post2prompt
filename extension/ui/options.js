import { hasPlaceholder, isFolderName } from '../core/handoff.js';
import { message, readSettings, resetPrompt, writeSettings } from '../settings.js';
import { $, localize } from './page.js';

localize();
const settings = await readSettings();
let clearStatus;

function confirmSaved() {
  $('status').textContent = message('settingsSaved');
  clearTimeout(clearStatus);
  clearStatus = setTimeout(() => { $('status').textContent = ''; }, 2000);
}
async function store(values) { await writeSettings(values); confirmSaved(); }

function textField(id, isValid, errorKey) {
  $(id).value = settings[id];
  $(id).onchange = async () => {
    const value = $(id).value.trim();
    const ok = isValid(value);
    $(`${id}-error`).textContent = ok ? '' : message(errorKey);
    if (ok) await store({ [id]: value });
  };
}
textField('folder', isFolderName, 'errorFolder');
textField('prompt', hasPlaceholder, 'errorPrompt');

for (const id of ['thread', 'button']) {
  $(id).checked = settings[id];
  $(id).onchange = () => store({ [id]: $(id).checked });
}
$('app').value = settings.app;
$('app').onchange = () => store({ app: $('app').value });
$('prompt-reset').onclick = async () => {
  $('prompt').value = await resetPrompt();
  $('prompt-error').textContent = '';
  confirmSaved();
};
$('shortcuts').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
