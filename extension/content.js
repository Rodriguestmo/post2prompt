// The button docked to the right edge of X post pages. Chrome loads content scripts as
// classic scripts, so this file has no imports; all real work happens in background.js.
(() => {
  const message = key => chrome.i18n.getMessage(key);
  const reloadText = message('errorReload'); // read now: unavailable after the extension updates
  const copyFailed = message('errorCopy');
  const ACTIONS = [
    ['save', message('actionSave')],
    ['claude', message('actionClaude')],
    ['terminal', message('actionTerminal')],
    ['codex', message('actionCodex')],
    ['copy', message('actionCopy')]
  ];
  const STYLE = `
    :host { all: initial; }
    [hidden] { display: none !important; }
    #dock { --bg: #fff; --fg: #171717; --dim: #666; --edge: #e2e2e2; --hover: #f2f2f2; --bad: #c50f1f;
      position: fixed; right: 0; z-index: 2147483647; color: var(--fg); font: 14px/20px Geist, system-ui, sans-serif; }
    #dock.dark { --bg: #0a0a0a; --fg: #ededed; --dim: #a1a1a1; --edge: #333; --hover: #1f1f1f; --bad: #ff6166; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    button:focus-visible { outline: 2px solid #0070f3; outline-offset: -2px; }
    #tab { width: 40px; height: 40px; display: grid; place-items: center; touch-action: none; user-select: none;
      background: #ff5a1f; border-radius: 10px 0 0 10px; }
    #tab svg { width: 28px; height: 28px; pointer-events: none; }
    #tab[aria-busy=true] { opacity: .5; cursor: progress; }
    #panel, #note { position: absolute; right: 48px; background: var(--bg); border: 1px solid var(--edge); border-radius: 8px;
      box-shadow: 0 4px 16px rgb(0 0 0 / .16); }
    .low { bottom: 0; } .high { top: 0; }
    #panel { width: 232px; padding: 4px; }
    #panel button { display: block; width: 100%; padding: 8px 12px; border-radius: 6px; }
    #panel button:hover { background: var(--hover); }
    #panel .minor { color: var(--dim); }
    #panel hr { margin: 4px 0; border: 0; border-top: 1px solid var(--edge); }
    #note { width: max-content; max-width: min(280px, calc(100vw - 72px)); padding: 8px 12px; box-sizing: border-box; overflow-wrap: anywhere; }
    #note.bad { color: var(--bad); }
  `;

  const create = (tag, props, children = []) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const entry = (text, onclick, className = '') => create('button', { type: 'button', textContent: text, onclick, className });

  // Same drawing as icons/icon.svg, without the background.
  function mark() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '12 14 104 104');
    svg.setAttribute('aria-hidden', 'true');
    const shapes = [
      { d: 'M30 22h68a14 14 0 0 1 14 14v42a14 14 0 0 1-14 14H62L40 111V92H30a14 14 0 0 1-14-14V36a14 14 0 0 1 14-14z', fill: '#fff6ec' },
      { d: 'M38 41l17 16-17 16', fill: 'none', stroke: '#1b1310' },
      { d: 'M66 73h24', fill: 'none', stroke: '#ff5a1f' }
    ];
    for (const shape of shapes) {
      const path = document.createElementNS(svg.namespaceURI, 'path');
      const attributes = { ...shape, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      for (const [name, value] of Object.entries(attributes)) path.setAttribute(name, value);
      svg.append(path);
    }
    return svg;
  }

  const settings = { button: true, buttonY: 0.75 };
  let hideNote;

  const tab = create('button', { id: 'tab', type: 'button', title: 'Post2Prompt' }, [mark()]);
  const panel = create('div', { id: 'panel', hidden: true }, [
    ...ACTIONS.map(([action, text]) => entry(text, () => run(action))),
    create('hr'),
    entry(message('settings'), () => { toggle(false); ask({ run: 'settings' }); }, 'minor'),
    entry(message('hideButton'), () => { toggle(false); update({ button: false }); show({ ok: true, text: message('buttonHidden') }); }, 'minor')
  ]);
  const note = create('div', { id: 'note', hidden: true });
  const dock = create('div', { id: 'dock' }, [tab, panel, note]);
  tab.setAttribute('aria-label', message('buttonLabel'));
  tab.setAttribute('aria-expanded', 'false');
  note.setAttribute('role', 'status');

  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  root.adoptedStyleSheets = [sheet];
  root.append(dock);

  const range = () => Math.max(1, innerHeight - 40);
  function layout() {
    dock.style.top = `${settings.buttonY * range()}px`;
    const side = settings.buttonY > 0.5 ? 'low' : 'high';
    panel.className = side;
    note.classList.remove('low', 'high');
    note.classList.add(side);
    tab.hidden = !settings.button || !/\/(status|article)\/\d+/.test(location.pathname);
    if (tab.hidden) toggle(false);
  }
  // X has its own theme, independent from the system one.
  function followTheme() {
    const [r, g, b] = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? [255, 255, 255]).map(Number);
    dock.classList.toggle('dark', r + g + b < 384);
  }
  function toggle(open) {
    if (open) { followTheme(); note.hidden = true; }
    panel.hidden = !open;
    tab.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('button').focus();
  }
  function show({ ok, text }) {
    followTheme();
    note.textContent = text;
    note.classList.toggle('bad', !ok);
    note.hidden = false;
    clearTimeout(hideNote);
    hideNote = setTimeout(() => { note.hidden = true; }, ok ? 4000 : 8000);
  }
  function update(values) {
    Object.assign(settings, values);
    layout();
    try { chrome.storage.local.set(values); } catch {} // fails only after the extension updates
  }
  async function ask(request) {
    try { return await chrome.runtime.sendMessage(request); } catch { return { ok: false, text: reloadText }; }
  }
  const setBusy = busy => tab.setAttribute('aria-busy', String(busy));

  async function run(action) {
    if (tab.getAttribute('aria-busy') === 'true') return;
    toggle(false);
    setBusy(true);
    let result = (await ask({ run: action, url: location.href })) ?? { ok: false, text: reloadText };
    if (result.copy) {
      try { await navigator.clipboard.writeText(result.copy); } catch { result = { ok: false, text: copyFailed }; }
    }
    setBusy(false);
    show(result);
  }

  // A drag moves the button up and down; a press without movement is a click.
  let grab = null;
  let dragged = false;
  tab.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragged = false;
    grab = { y: e.clientY, from: settings.buttonY };
    tab.setPointerCapture(e.pointerId);
  });
  tab.addEventListener('pointermove', e => {
    if (!grab || (!dragged && Math.abs(e.clientY - grab.y) < 6)) return;
    dragged = true;
    toggle(false);
    settings.buttonY = Math.min(1, Math.max(0, grab.from + (e.clientY - grab.y) / range()));
    layout();
  });
  const release = () => { if (grab && dragged) update({ buttonY: settings.buttonY }); grab = null; };
  tab.addEventListener('pointerup', release);
  tab.addEventListener('pointercancel', release);
  tab.addEventListener('click', () => { if (dragged) dragged = false; else toggle(panel.hidden); });

  dock.addEventListener('keydown', e => {
    e.stopPropagation(); // X has single-key shortcuts
    if (e.key === 'Escape' && !panel.hidden) { toggle(false); tab.focus(); }
  });
  addEventListener('pointerdown', e => { if (e.target !== host) toggle(false); }, true);
  addEventListener('resize', layout);
  navigation.addEventListener('currententrychange', layout); // X changes pages without reloading

  chrome.storage.onChanged.addListener(changes => {
    for (const key of Object.keys(settings)) if (changes[key]) settings[key] = changes[key].newValue;
    layout();
  });
  chrome.runtime.onMessage.addListener(({ busy, result }) => {
    setBusy(Boolean(busy));
    if (result) show(result);
  });
  chrome.storage.local.get(settings).then(saved => {
    Object.assign(settings, saved);
    layout();
    document.documentElement.append(host);
  });
})();
