import { message } from '../settings.js';

export const $ = id => document.getElementById(id);

export function localize() {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = message(node.dataset.text);
}
