export const message = (key, ...values) => chrome.i18n.getMessage(key, values.map(String));

const defaults = () => ({
  folder: 'post2prompt',
  prompt: message('defaultPrompt'),
  app: 'claude',
  thread: true,
  button: true,
  buttonY: 0.75
});

export const readSettings = () => chrome.storage.local.get(defaults());
export const writeSettings = values => chrome.storage.local.set(values);
export const resetPrompt = async () => { await chrome.storage.local.remove('prompt'); return defaults().prompt; };
