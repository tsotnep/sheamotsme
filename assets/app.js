(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

const PAGE = document.body.dataset.page;
const lang = document.body.dataset.lang;
const ROOT = document.body.dataset.root || '';
const CFG = window.SITE_CONFIG || {};
const L = window.I18N;
const t = k => (L[lang][k] !== undefined ? L[lang][k] : L.en[k]);
const resolve = u => (/^([a-z]+:)?\/\//i.test(u) || u.startsWith('/') || u.startsWith('data:')) ? u : ROOT + u;

/* ---------- "tested" badges ---------- */
const STORE = 'hwtester-tested';
let testedSet = new Set();
try { testedSet = new Set(JSON.parse(store.get(STORE, '[]'))); } catch (e) {}
function markTested(id) {
  if (testedSet.has(id)) return;
  testedSet.add(id);
  store.set(STORE, JSON.stringify([...testedSet]));
}

/* ---------- icons ---------- */
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  sysinfo: svg('<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/>'),
  monitor: svg('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  memory: svg('<rect x="2" y="7" width="20" height="10" rx="1"/><path d="M6 7v10M10 7v10M14 7v10M18 7v10M4 17v3M20 17v3"/>'),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>'),
  battery: svg('<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4"/>'),
  gpu: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="15" cy="12" r="3"/><path d="M6 10h3M6 14h3"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
};

/* ---------- shared helpers ---------- */
const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const fmtHz = f => f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 1 : 2) + ' ' + t('khz') : Math.round(f) + ' ' + t('hz');
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; };
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

function showMediaError(box, err) {
  let text;
  const n = err && err.name;
  if (!window.isSecureContext) text = t('errHttps');
  else if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) text = t('errUnsupported');
  else if (n === 'NotAllowedError' || n === 'SecurityError') text = inFrame ? t('errFrame') : t('errBlocked');
  else if (n === 'NotFoundError' || n === 'OverconstrainedError') text = t('errNotFound');
  else if (n === 'NotReadableError' || n === 'AbortError') text = t('errBusy');
  else text = t('errOther') + esc(err && err.message || err);
  box.className = 'msg bad';
  box.innerHTML = `<span>${text}</span>` + (inFrame ? ` <a class="btn primary" href="${esc(location.href)}" target="_blank" rel="noopener">${t('openTab')}</a>` : '');
  box.hidden = false;
}
async function fillDevices(select, kind, currentId) {
  try {
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === kind);
    const keep = select.value;
    select.innerHTML = devs.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || (kind === 'videoinput' ? t('camN') : t('micN')) + ' ' + (i + 1))}</option>`).join('')
      || `<option value="">${t('noDevices')}</option>`;
    const want = currentId || keep;
    if (want && devs.some(d => d.deviceId === want)) select.value = want;
  } catch (e) {}
}

/* =====================================================================
   KEYBOARD
   ===================================================================== */
const LEG_KA = { KeyQ:'ქ',KeyW:'წ',KeyE:'ე',KeyR:'რ',KeyT:'ტ',KeyY:'ყ',KeyU:'უ',KeyI:'ი',KeyO:'ო',KeyP:'პ',KeyA:'ა',KeyS:'ს',KeyD:'დ',KeyF:'ფ',KeyG:'გ',KeyH:'ჰ',KeyJ:'ჯ',KeyK:'კ',KeyL:'ლ',KeyZ:'ზ',KeyX:'ხ',KeyC:'ც',KeyV:'ვ',KeyB:'ბ',KeyN:'ნ',KeyM:'მ' };
const LEG_RU = { Backquote:'Ё',KeyQ:'Й',KeyW:'Ц',KeyE:'У',KeyR:'К',KeyT:'Е',KeyY:'Н',KeyU:'Г',KeyI:'Ш',KeyO:'Щ',KeyP:'З',BracketLeft:'Х',BracketRight:'Ъ',KeyA:'Ф',KeyS:'Ы',KeyD:'В',KeyF:'А',KeyG:'П',KeyH:'Р',KeyJ:'О',KeyK:'Л',KeyL:'Д',Semicolon:'Ж',Quote:'Э',KeyZ:'Я',KeyX:'Ч',KeyC:'С',KeyV:'М',KeyB:'И',KeyN:'Т',KeyM:'Ь',Comma:'Б',Period:'Ю' };

function kbLayout(form, iso, isMac) {
  const K = [];
  const META = isMac ? '⌘' : 'Win', ALT = isMac ? '⌥' : 'Alt';
  const add = (code, label, x, y, w = 1, h = 1) => K.push({ code, label, x, y, w, h });
  const row = (y, x, items) => { for (const it of items) { if (typeof it === 'number') { x += it; continue; } const [c, l, w = 1] = it; add(c, l, x, y, w); x += w; } };
  const letters = s => [...s].map(c => ['Key' + c, c]);
  const F = n => ['F' + n, 'F' + n];
  const compact = form === 'compact';
  const g = compact ? 1.25 : 1.5;
  if (compact) row(0, 0, [['Escape', 'Esc'], ...[1,2,3,4,5,6,7,8,9,10,11,12].map(F), ['PrintScreen', 'PrtSc'], ['Delete', 'Del']]);
  else row(0, 0, [['Escape', 'Esc'], 1, F(1), F(2), F(3), F(4), .5, F(5), F(6), F(7), F(8), .5, F(9), F(10), F(11), F(12)]);
  row(g, 0, [['Backquote', '`'], ...[1,2,3,4,5,6,7,8,9,0].map(d => ['Digit' + d, String(d)]), ['Minus', '-'], ['Equal', '='], ['Backspace', 'Backspace', 2]]);
  row(g + 1, 0, [['Tab', 'Tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '['], ['BracketRight', ']'], ...(iso ? [] : [['Backslash', '\\', 1.5]])]);
  if (iso) add('Enter', 'Enter', 13.75, g + 1, 1.25, 2);
  row(g + 2, 0, [['CapsLock', 'Caps', 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ';'], ['Quote', "'"], ...(iso ? [['Backslash', '#']] : [['Enter', 'Enter', 2.25]])]);
  const r3 = [...(iso ? [['ShiftLeft', 'Shift', 1.25], ['IntlBackslash', '\\']] : [['ShiftLeft', 'Shift', 2.25]]), ...letters('ZXCVBNM'), ['Comma', ','], ['Period', '.'], ['Slash', '/']];
  if (compact) r3.push(['ShiftRight', '⇧', 0.75], ['ArrowUp', '↑']); else r3.push(['ShiftRight', 'Shift', 2.75]);
  row(g + 3, 0, r3);
  if (compact) row(g + 4, 0, [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', META, 1.25], ['AltLeft', ALT, 1.25], ['Space', 'Space', 5.25], ['AltRight', ALT], ['ControlRight', 'Ctrl'], 1, ['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']]);
  else row(g + 4, 0, [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', META, 1.25], ['AltLeft', ALT, 1.25], ['Space', 'Space', 6.25], ['AltRight', ALT, 1.25], ['MetaRight', META, 1.25], ['ContextMenu', 'Menu', 1.25], ['ControlRight', 'Ctrl', 1.25]]);
  let W = 15;
  if (!compact) {
    row(0, 15.5, [['PrintScreen', 'PrtSc'], ['ScrollLock', 'ScrLk'], ['Pause', 'Pause']]);
    row(g, 15.5, [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']]);
    row(g + 1, 15.5, [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']]);
    add('ArrowUp', '↑', 16.5, g + 3);
    row(g + 4, 15.5, [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']]);
    W = 18.5;
  }
  if (form === 'full') {
    row(g, 19, [['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '−']]);
    row(g + 1, 19, [['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9']]);
    add('NumpadAdd', '+', 22, g + 1, 1, 2);
    row(g + 2, 19, [['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6']]);
    row(g + 3, 19, [['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3']]);
    add('NumpadEnter', 'Ent', 22, g + 3, 1, 2);
    row(g + 4, 19, [['Numpad0', '0', 2], ['NumpadDecimal', '.']]);
    W = 23;
  }
  return { K, W, H: g + 5, META };
}

function renderKeyboard(el) {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  let opts = { form: 'full', iso: false, leg: lang === 'ka' ? 'ka' : lang === 'ru' ? 'ru' : 'none' };
  try { opts = Object.assign(opts, JSON.parse(store.get('hwt-kb', '{}'))); } catch (e) {}
  el.innerHTML = `
    <p class="hint">${t('kbHint')}</p>
    <div class="toolbar">
      <label class="chk">${t('layout')}
        <select id="kForm"><option value="full">${t('lyFull')}</option><option value="tkl">${t('lyTkl')}</option><option value="compact">${t('lyCompact')}</option></select></label>
      <label class="chk"><input type="checkbox" id="kIso"> ${t('iso')}</label>
      <label class="chk">${t('legends')}
        <select id="kLeg"><option value="none">${t('lgNone')}</option><option value="ka">${t('lgKa')}</option><option value="ru">${t('lgRu')}</option></select></label>
    </div>
    <div class="panel"><div class="kb-scroll"><div class="kb" id="kb"></div></div></div>
    <div class="stats">
      <div class="stat"><div class="label">${t('lastKey')}</div><div class="value" id="kLast">—</div></div>
      <div class="stat"><div class="label">event.code</div><div class="value" id="kCode">—</div></div>
      <div class="stat"><div class="label">keyCode</div><div class="value" id="kNum">—</div></div>
      <div class="stat"><div class="label">${t('heldNow')}</div><div class="value" id="kHeld">0</div></div>
      <div class="stat"><div class="label">${t('maxHeld')}</div><div class="value" id="kMax">0</div></div>
      <div class="stat"><div class="label">${t('keysTested')}</div><div class="value" id="kCount">0</div></div>
    </div>
    <div class="msg" id="kChat" hidden></div>
    <div class="toolbar"><button id="kReset">${t('reset')}</button><span class="other-keys" id="kOther"></span></div>
    <p class="hint small" id="kNote"></p>`;
  $('#kForm').value = opts.form; $('#kIso').checked = opts.iso; $('#kLeg').value = opts.leg;

  const held = new Set(), done = new Set(), other = new Set(), chat = new Set(), lastDown = {};
  let map = new Map(), total = 0, maxHeld = 0;
  const build = () => {
    const { K, W, H, META } = kbLayout(opts.form, opts.iso, isMac);
    const leg = opts.leg === 'ka' ? LEG_KA : opts.leg === 'ru' ? LEG_RU : {};
    const kb = $('#kb');
    kb.style.aspectRatio = `${W}/${H}`;
    kb.style.minWidth = Math.round(W * 34) + 'px';
    kb.style.maxWidth = Math.round(W * 62) + 'px';
    kb.innerHTML = K.map(k => `<div class="key" data-code="${k.code}" style="left:${k.x / W * 100}%;top:${k.y / H * 100}%;width:calc(${k.w / W * 100}% - 4px);height:calc(${k.h / H * 100}% - 4px)">${esc(k.label)}${leg[k.code] ? `<span class="alt">${leg[k.code]}</span>` : ''}</div>`).join('');
    map = new Map([...kb.querySelectorAll('.key')].map(k => [k.dataset.code, k]));
    total = K.length;
    map.forEach((k, c) => { if (done.has(c)) k.classList.add('tested'); if (chat.has(c)) k.classList.add('chatter'); });
    $('#kNote').textContent = t('kbNote')(META);
    upd();
  };
  const save = () => { opts = { form: $('#kForm').value, iso: $('#kIso').checked, leg: $('#kLeg').value }; store.set('hwt-kb', JSON.stringify(opts)); build(); };
  ['kForm', 'kIso', 'kLeg'].forEach(id => $('#' + id).addEventListener('change', e => { save(); e.target.blur(); }));

  const upd = () => {
    $('#kHeld').textContent = held.size;
    $('#kMax').textContent = maxHeld;
    $('#kCount').textContent = `${[...done].filter(c => map.has(c)).length} / ${total}`;
    $('#kOther').textContent = other.size ? t('otherKeys') + [...other].join(', ') : '';
    $('#kChat').hidden = !chat.size;
    if (chat.size) $('#kChat').innerHTML = esc(t('kbChatter')([...chat].join(', ')));
  };
  const test = code => {
    done.add(code);
    const k = map.get(code);
    if (k) k.classList.add('tested'); else if (code) other.add(code);
  };
  const isField = e => e.target && /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key !== 'Escape';
  const onDown = e => {
    if (isField(e) && /^(Tab|Arrow|Enter| )/.test(e.key)) e.target.blur();
    e.preventDefault();
    const code = e.code || 'Unidentified';
    const now = performance.now();
    if (!e.repeat && !held.has(code)) {
      if (lastDown[code] && now - lastDown[code] < 45) { chat.add(code); map.get(code)?.classList.add('chatter'); }
      lastDown[code] = now;
    }
    held.add(code); maxHeld = Math.max(maxHeld, held.size);
    test(code);
    map.get(code)?.classList.add('down');
    $('#kLast').textContent = e.key === ' ' ? 'Space' : (e.key || '?');
    $('#kCode').textContent = code;
    $('#kNum').textContent = e.keyCode;
    markTested('keyboard');
    upd();
  };
  const onUp = e => {
    e.preventDefault();
    const code = e.code || 'Unidentified';
    if (!held.has(code)) {
      test(code);
      const k = map.get(code);
      if (k) { k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 150); }
      $('#kLast').textContent = e.key || code; $('#kCode').textContent = code; $('#kNum').textContent = e.keyCode;
      markTested('keyboard');
    }
    held.delete(code);
    map.get(code)?.classList.remove('down');
    upd();
  };
  const onBlur = () => { held.clear(); map.forEach(k => k.classList.remove('down')); upd(); };
  $('#kReset').onclick = e => {
    e.currentTarget.blur();
    done.clear(); other.clear(); held.clear(); chat.clear(); maxHeld = 0;
    for (const k in lastDown) delete lastDown[k];
    map.forEach(k => k.classList.remove('tested', 'down', 'chatter'));
    ['kLast', 'kCode', 'kNum'].forEach(id => $('#' + id).textContent = '—');
    upd();
  };
  build();
  window.addEventListener('keydown', onDown, true);
  window.addEventListener('keyup', onUp, true);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onDown, true);
    window.removeEventListener('keyup', onUp, true);
    window.removeEventListener('blur', onBlur);
  };
}

/* =====================================================================
   MOUSE
   ===================================================================== */
function renderMouse(el) {
  const dists = [['5cm', 5 / 2.54, '5 ' + t('cm')], ['10cm', 10 / 2.54, '10 ' + t('cm')], ['2in', 2, '2 ' + t('inch')], ['4in', 4, '4 ' + t('inch')]];
  el.innerHTML = `
    <p class="hint">${t('mouseHint')}</p>
    <div class="mouse-grid">
      <div class="panel">
        <svg class="mouse-svg" viewBox="0 0 200 290">
          <rect x="40" y="20" width="120" height="250" rx="60" class="m-body"/>
          <path id="mb0" class="m-btn" d="M98 22 A58 58 0 0 0 42 80 L42 125 L98 125 Z"/>
          <path id="mb2" class="m-btn" d="M102 22 A58 58 0 0 1 158 80 L158 125 L102 125 Z"/>
          <rect id="mb1" class="m-btn" x="91" y="46" width="18" height="46" rx="9"/>
          <rect id="mb4" class="m-btn" x="30" y="140" width="12" height="34" rx="5"/>
          <rect id="mb3" class="m-btn" x="30" y="180" width="12" height="34" rx="5"/>
          <text class="m-lbl" x="25" y="161" text-anchor="end">${esc(t('fwd'))}</text>
          <text class="m-lbl" x="25" y="201" text-anchor="end">${esc(t('bk'))}</text>
        </svg>
      </div>
      <div class="mouse-area" id="mArea">
        <div><div class="big" id="mPoll">— ${t('hz')}</div><div class="muted small">${t('pollTitle')}</div><div class="muted small" id="mPeak"></div><div class="muted small" id="mPos"></div></div>
        <div class="wheel-ind" id="mWheel"></div>
      </div>
    </div>
    <div class="stats" id="mStats"></div>
    <div class="msg" id="mChatter" hidden></div>
    <div class="toolbar"><button id="mReset">${t('reset')}</button></div>
    <div class="two-col">
      <div class="panel">
        <h3>${t('reactTitle')}</h3>
        <div class="react" id="rBox">${t('reactStart')}</div>
        <div class="stats" style="margin-bottom:6px">
          <div class="stat"><div class="label">${t('last')}</div><div class="value" id="rLast">—</div></div>
          <div class="stat"><div class="label">${t('avg5')}</div><div class="value" id="rAvg">—</div></div>
          <div class="stat"><div class="label">${t('best')}</div><div class="value" id="rBest">—</div></div>
        </div>
        <div class="muted small">${t('reactNote')}</div>
      </div>
      <div class="panel">
        <h3>${t('dpiTitle')}</h3>
        <div class="muted small">${t('dpiHow')}</div>
        <div class="dpi-box" id="dBox"><div><div class="big-num" id="dVal">— DPI</div><div class="muted small" id="dSub"></div></div></div>
        <div class="row">
          <label class="chk">${t('distance')} <select id="dDist">${dists.map(d => `<option value="${d[0]}">${d[2]}</option>`).join('')}</select></label>
          <button class="primary" id="dStart">${t('dpiStart')}</button>
        </div>
        <div class="muted small" id="dNote" style="margin-top:10px"></div>
      </div>
    </div>`;

  const area = $('#mArea');
  let c;
  const reset = () => { c = { b: [0, 0, 0, 0, 0], dbl: 0, up: 0, down: 0, tl: 0, tr: 0, chatter: 0 }; };
  reset();
  const upd = () => {
    const s = [...t('mBtns').map((n, i) => [n, c.b[i]]), [t('dbl'), c.dbl], [t('wUp'), c.up], [t('wDown'), c.down], [t('tilt'), c.tl + ' / ' + c.tr]];
    $('#mStats').innerHTML = s.map(([l, v]) => `<div class="stat"><div class="label">${esc(l)}</div><div class="value">${v}</div></div>`).join('');
    const ch = $('#mChatter');
    ch.hidden = !c.chatter;
    ch.innerHTML = t('chatter')(c.chatter);
  };
  upd();

  let lastLeft = 0;
  const onDown = e => {
    if (e.button === 1 || e.button > 2) e.preventDefault();
    const b = $('#mb' + e.button);
    if (b) b.classList.add('down', 'tested');
    if (c.b[e.button] !== undefined) c.b[e.button]++;
    if (e.button === 0) {
      const now = performance.now();
      if (now - lastLeft < 60) c.chatter++;
      lastLeft = now;
    }
    markTested('mouse');
    upd();
  };
  const onUp = e => { if (e.button > 2) e.preventDefault(); $('#mb' + e.button)?.classList.remove('down'); };
  const onAux = e => { if (e.button !== 0) e.preventDefault(); };
  const onDbl = () => { c.dbl++; upd(); };
  const onCtx = e => e.preventDefault();
  let wheelT;
  const onWheel = e => {
    e.preventDefault();
    const ind = $('#mWheel');
    if (e.deltaY < 0) { c.up++; ind.textContent = '▲'; } else if (e.deltaY > 0) { c.down++; ind.textContent = '▼'; }
    if (e.deltaX < 0) { c.tl++; ind.textContent = '◀'; } else if (e.deltaX > 0) { c.tr++; ind.textContent = '▶'; }
    ind.classList.add('show'); clearTimeout(wheelT); wheelT = setTimeout(() => ind.classList.remove('show'), 120);
    markTested('mouse');
    upd();
  };
  const raw = 'onpointerrawupdate' in window;
  const evName = raw ? 'pointerrawupdate' : 'pointermove';
  let cnt = 0, peak = 0;
  const onMove = e => {
    if (!area.contains(e.target)) return;
    cnt += (!raw && e.getCoalescedEvents) ? Math.max(1, e.getCoalescedEvents().length) : 1;
    $('#mPos').textContent = `x ${Math.round(e.offsetX)}, y ${Math.round(e.offsetY)}`;
  };
  const iv = setInterval(() => {
    const rate = cnt * 2; cnt = 0;
    if (rate > 0) {
      $('#mPoll').textContent = rate + ' ' + t('hz');
      if (rate > peak) { peak = rate; $('#mPeak').textContent = t('peak') + ': ' + peak + ' ' + t('hz'); }
    } else $('#mPoll').textContent = (peak ? '0' : '—') + ' ' + t('hz');
  }, 500);
  $('#mReset').onclick = () => {
    reset(); peak = 0; $('#mPeak').textContent = ''; $('#mPoll').textContent = '— ' + t('hz');
    el.querySelectorAll('.m-btn').forEach(b => b.classList.remove('tested'));
    upd();
  };

  /* reaction time */
  const rBox = $('#rBox');
  let rState = 'idle', rTimer = 0, rT0 = 0;
  const rTimes = [];
  const rSet = (cls, txt) => { rBox.className = 'react' + (cls ? ' ' + cls : ''); rBox.textContent = txt; };
  rBox.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (rState === 'idle' || rState === 'done' || rState === 'early') {
      rState = 'wait'; rSet('wait', t('reactWait'));
      rTimer = setTimeout(() => { rState = 'go'; rSet('go', t('reactGo')); rT0 = performance.now(); }, 1500 + Math.random() * 2500);
    } else if (rState === 'wait') {
      clearTimeout(rTimer); rState = 'early'; rSet('', t('reactEarly'));
    } else if (rState === 'go') {
      const ms = Math.round(performance.now() - rT0);
      rTimes.push(ms); rState = 'done'; rSet('', t('reactResult')(ms));
      const last5 = rTimes.slice(-5);
      $('#rLast').textContent = ms + ' ' + t('ms');
      $('#rAvg').textContent = Math.round(last5.reduce((a, b) => a + b, 0) / last5.length) + ' ' + t('ms');
      $('#rBest').textContent = Math.min(...rTimes) + ' ' + t('ms');
    }
  });

  /* DPI */
  const dBox = $('#dBox');
  let dSum = 0, dSumY = 0, dRaw = false, dActive = false;
  const dIn = () => dists.find(d => d[0] === $('#dDist').value)[1];
  const onLock = () => {
    if (document.pointerLockElement === dBox) {
      dActive = true; dSum = 0; dSumY = 0;
      dBox.classList.add('on');
      $('#dVal').textContent = '0 ' + t('counts');
      $('#dSub').textContent = t('dpiMoving');
    } else if (dActive) {
      dActive = false;
      dBox.classList.remove('on');
      const counts = Math.abs(dSum);
      if (counts > 20) {
        $('#dVal').textContent = '≈ ' + Math.round(counts / dIn()) + ' DPI';
        $('#dSub').textContent = `${Math.round(counts)} ${t('counts')} / ${$('#dDist').selectedOptions[0].text}`;
        $('#dNote').textContent = dRaw ? t('dpiRaw') : t('dpiAccel');
      } else { $('#dVal').textContent = '— DPI'; $('#dSub').textContent = ''; }
    }
  };
  const onLockErr = () => { $('#dNote').textContent = t('dpiNoLock'); };
  const onLockMove = e => { if (dActive) { dSum += e.movementX; dSumY += e.movementY; $('#dVal').textContent = Math.round(Math.abs(dSum)) + ' ' + t('counts'); } };
  const onLockClick = () => { if (dActive) document.exitPointerLock(); };
  $('#dStart').onclick = async () => {
    $('#dNote').textContent = '';
    if (!dBox.requestPointerLock) { onLockErr(); return; }
    try {
      const p = dBox.requestPointerLock({ unadjustedMovement: true });
      dRaw = true;
      if (p && p.then) await p.catch(async () => { dRaw = false; await dBox.requestPointerLock(); });
      else dRaw = false;
    } catch (e) { dRaw = false; try { await dBox.requestPointerLock(); } catch (e2) { onLockErr(); } }
  };
  document.addEventListener('pointerlockchange', onLock);
  document.addEventListener('pointerlockerror', onLockErr);
  document.addEventListener('mousemove', onLockMove);
  dBox.addEventListener('mousedown', onLockClick);

  window.addEventListener('mousedown', onDown, true);
  window.addEventListener('mouseup', onUp, true);
  window.addEventListener('auxclick', onAux, true);
  window.addEventListener('dblclick', onDbl, true);
  window.addEventListener('contextmenu', onCtx, true);
  window.addEventListener(evName, onMove);
  area.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    clearInterval(iv); clearTimeout(rTimer);
    if (document.pointerLockElement) document.exitPointerLock();
    document.removeEventListener('pointerlockchange', onLock);
    document.removeEventListener('pointerlockerror', onLockErr);
    document.removeEventListener('mousemove', onLockMove);
    window.removeEventListener('mousedown', onDown, true);
    window.removeEventListener('mouseup', onUp, true);
    window.removeEventListener('auxclick', onAux, true);
    window.removeEventListener('dblclick', onDbl, true);
    window.removeEventListener('contextmenu', onCtx, true);
    window.removeEventListener(evName, onMove);
  };
}

/* =====================================================================
   SPEAKERS
   ===================================================================== */
function renderSpeakers(el) {
  const waves = ['sine', 'square', 'triangle', 'sawtooth'];
  el.innerHTML = `
    <p class="hint">${t('spkHint')}</p>
    <div class="spk-row"><div class="spk" id="sL">${esc(t('spkL'))}</div><div class="spk" id="sR">${esc(t('spkR'))}</div></div>
    <div class="panel spk-section">
      <div class="range-row">
        <span>${t('volume')}</span><input type="range" id="sVol" min="0" max="100" value="30"><span id="sVolV" style="width:42px">30%</span>
        <span>${t('wave')}</span><select id="sWave">${waves.map((w, i) => `<option value="${w}">${esc(t('waves')[i])}</option>`).join('')}</select>
      </div>
    </div>
    <div class="panel spk-section">
      <h3>${t('chTest')}</h3>
      <div class="toolbar" style="margin:0">
        <button data-pan="-1">${t('left')}</button><button data-pan="0">${t('both')}</button><button data-pan="1">${t('right')}</button>
        <button id="sAlt">${t('alt')}</button>
      </div>
    </div>
    <div class="panel spk-section">
      <h3>${t('testTone')}</h3>
      <div class="range-row">
        <div class="freq" id="sFreq" style="min-width:160px">${fmtHz(440)}</div>
        <input type="range" id="sFreqR" min="0" max="1000" value="${Math.round(Math.log(440 / 20) / Math.log(1000) * 1000)}">
        <button id="sTone" class="primary">${t('playTone')}</button>
      </div>
      <p class="muted small" style="margin:8px 0 0">${t('toneNote')}</p>
    </div>
    <div class="panel spk-section">
      <h3>${t('sweep')}</h3>
      <div class="range-row"><div class="freq" id="sSweepV" style="min-width:160px">${fmtHz(20)}</div><button id="sSweep">${t('sweepBtn')}</button></div>
      <p class="muted small" style="margin:8px 0 0">${t('sweepNote')}</p>
    </div>
    <div class="panel spk-section">
      <h3>${t('phaseTitle')}</h3>
      <div class="toolbar" style="margin:0 0 8px"><button id="sIn">${t('inPhase')}</button><button id="sOut">${t('outPhase')}</button></div>
      <p class="muted small" style="margin:0">${t('phaseNote')}</p>
    </div>
    <button id="sStop">${t('stopAll')}</button>`;

  let ctx = null, master = null, voices = [], timers = [], raf = 0, noiseBuf = null;
  const vol = () => Math.pow($('#sVol').value / 100, 2);
  const ac = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = vol(); master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const lights = pan => { $('#sL').classList.toggle('on', pan !== null && pan <= 0); $('#sR').classList.toggle('on', pan !== null && pan >= 0); };
  const voice = (freq, pan) => {
    ac();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = $('#sWave').value; o.frequency.value = freq;
    g.gain.value = 0;
    let node = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    o.connect(g); node.connect(master);
    o.start();
    g.gain.setTargetAtTime(0.9, ctx.currentTime, 0.01);
    const v = { o, g, stop() { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.015); o.stop(ctx.currentTime + 0.12); } catch (e) {} } };
    voices.push(v); lights(pan);
    return v;
  };
  const phase = invert => {
    ac();
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const env = ctx.createGain(); env.gain.value = 0;
    const gl = ctx.createGain(), gr = ctx.createGain(); gl.gain.value = 1; gr.gain.value = invert ? -1 : 1;
    const merge = ctx.createChannelMerger(2);
    src.connect(lp); lp.connect(env); env.connect(gl); env.connect(gr);
    gl.connect(merge, 0, 0); gr.connect(merge, 0, 1); merge.connect(master);
    src.start();
    env.gain.setTargetAtTime(0.9, ctx.currentTime, 0.02);
    const v = { o: { type: '' }, stop() { try { env.gain.setTargetAtTime(0, ctx.currentTime, 0.02); src.stop(ctx.currentTime + 0.15); } catch (e) {} } };
    voices.push(v); lights(0);
    return v;
  };
  let toneV = null;
  const stopAll = () => {
    voices.forEach(v => v.stop()); voices = []; toneV = null;
    timers.forEach(clearTimeout); timers = [];
    cancelAnimationFrame(raf);
    lights(null);
    $('#sTone').textContent = t('playTone');
    ['sSweep', 'sIn', 'sOut'].forEach(id => $('#' + id).classList.remove('active'));
  };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  el.querySelectorAll('[data-pan]').forEach(b => b.onclick = () => {
    stopAll(); markTested('speakers');
    const v = voice(440, +b.dataset.pan);
    later(() => { v.stop(); lights(null); }, 1500);
  });
  $('#sAlt').onclick = () => {
    stopAll(); markTested('speakers');
    [-1, 1, -1, 1].forEach((pan, i) => later(() => {
      voices.forEach(v => v.stop()); voices = [];
      voice(440, pan);
      if (i === 3) later(() => stopAll(), 700);
    }, i * 800));
  };
  const sliderFreq = () => Math.round(20 * Math.pow(1000, $('#sFreqR').value / 1000));
  $('#sFreqR').oninput = () => {
    const f = sliderFreq(); $('#sFreq').textContent = fmtHz(f);
    if (toneV) toneV.o.frequency.setTargetAtTime(f, ctx.currentTime, 0.02);
  };
  $('#sTone').onclick = () => {
    if (toneV) { stopAll(); return; }
    stopAll(); markTested('speakers');
    toneV = voice(sliderFreq(), 0);
    $('#sTone').textContent = t('stopTone');
  };
  $('#sSweep').onclick = () => {
    stopAll(); markTested('speakers');
    const v = voice(20, 0), t0 = ctx.currentTime, D = 15;
    v.o.frequency.setValueAtTime(20, t0);
    v.o.frequency.exponentialRampToValueAtTime(20000, t0 + D);
    $('#sSweep').classList.add('active');
    const tick = () => {
      const p = Math.min(1, (ctx.currentTime - t0) / D);
      $('#sSweepV').textContent = fmtHz(20 * Math.pow(1000, p));
      if (p < 1) raf = requestAnimationFrame(tick); else stopAll();
    };
    tick();
  };
  [['sIn', false], ['sOut', true]].forEach(([id, inv]) => $('#' + id).onclick = () => {
    stopAll(); markTested('speakers');
    phase(inv); $('#' + id).classList.add('active');
    later(() => stopAll(), 3500);
  });
  $('#sVol').oninput = () => {
    $('#sVolV').textContent = $('#sVol').value + '%';
    if (master) master.gain.setTargetAtTime(vol(), ctx.currentTime, 0.02);
  };
  $('#sWave').onchange = () => voices.forEach(v => { if (v.o.type) v.o.type = $('#sWave').value; });
  $('#sStop').onclick = stopAll;
  return () => { stopAll(); if (ctx) ctx.close(); };
}

/* =====================================================================
   GAMEPAD
   ===================================================================== */
function renderGamepad(el) {
  const STD = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2', 'Back / Share', 'Start / Options', ...t('gpStd')];
  el.innerHTML = `
    <div class="msg" id="gpHint"><span>${t('gpHint')}</span></div>
    <div id="gpList"></div>
    <p class="hint small">${t('gpDrift')}</p>`;
  if (!navigator.getGamepads) {
    $('#gpHint').className = 'msg bad';
    $('#gpHint').innerHTML = t('gpNoApi');
    return;
  }
  const panels = new Map();
  let raf;
  const make = gp => {
    const d = document.createElement('div');
    d.className = 'panel gp';
    const std = gp.mapping === 'standard';
    const name = gp.id.replace(/\(.*?Vendor.*?\)/i, '').trim() || gp.id;
    d.innerHTML = `
      <div class="gp-head">
        <div><div class="gp-name">${esc(name)}</div><div class="muted small">${esc(t('gpMeta')(gp.index + 1, gp.buttons.length, gp.axes.length, std))}</div></div>
        <div class="gp-actions"><button data-r="0.3,0">${t('rumbleLight')}</button><button data-r="1,1">${t('rumbleStrong')}</button></div>
      </div>
      <div class="gp-body">
        <div class="sticks">
          <div class="stick-wrap"><div class="stick"><div class="dz"></div><div class="dot"></div></div><div class="lbl">${t('lStick')}</div><div class="small s-val">0.00, 0.00</div></div>
          <div class="stick-wrap"><div class="stick"><div class="dz"></div><div class="dot"></div></div><div class="lbl">${t('rStick')}</div><div class="small s-val">0.00, 0.00</div></div>
        </div>
        <div>
          ${std ? `<div class="trigs">
            <div class="trig"><span class="lbl">LT</span><div class="bar"><i data-t="6"></i></div><span data-tv="6">0%</span></div>
            <div class="trig"><span class="lbl">RT</span><div class="bar"><i data-t="7"></i></div><span data-tv="7">0%</span></div>
          </div>` : ''}
          <div class="gp-buttons">${gp.buttons.map((b, i) => `<div class="gbtn"><span>${esc(std && STD[i] ? STD[i] : t('button') + ' ' + i)}</span><b></b></div>`).join('')}</div>
        </div>
      </div>
      <div class="small muted axes"></div>`;
    const act = gp.vibrationActuator;
    d.querySelectorAll('[data-r]').forEach(b => {
      if (!act) { b.disabled = true; return; }
      b.onclick = () => {
        const [s, w] = b.dataset.r.split(',').map(Number);
        const live = navigator.getGamepads()[gp.index];
        live?.vibrationActuator?.playEffect('dual-rumble', { startDelay: 0, duration: 700, strongMagnitude: s, weakMagnitude: Math.max(w, 0.5) }).catch(() => {});
      };
    });
    if (!act) d.querySelector('.gp-actions').insertAdjacentHTML('beforeend', `<span class="muted small">${t('noVib')}</span>`);
    $('#gpList').appendChild(d);
    return { el: d, id: gp.id, btns: [...d.querySelectorAll('.gbtn')], sticks: [...d.querySelectorAll('.stick')], vals: [...d.querySelectorAll('.s-val')], axes: d.querySelector('.axes') };
  };
  const loop = () => {
    const pads = [...navigator.getGamepads()].filter(Boolean);
    $('#gpHint').hidden = pads.length > 0;
    const seen = new Set();
    for (const gp of pads) {
      seen.add(gp.index);
      let p = panels.get(gp.index);
      if (!p || p.id !== gp.id) { if (p) p.el.remove(); p = make(gp); panels.set(gp.index, p); markTested('gamepad'); }
      gp.buttons.forEach((b, i) => {
        const e = p.btns[i]; if (!e) return;
        const on = b.pressed || b.value > 0.1;
        e.classList.toggle('down', on);
        if (on) e.classList.add('tested');
        e.lastChild.textContent = b.value > 0 && b.value < 1 ? b.value.toFixed(2) : '';
      });
      [6, 7].forEach(i => {
        const bar = p.el.querySelector(`[data-t="${i}"]`);
        if (bar && gp.buttons[i]) { const v = gp.buttons[i].value; bar.style.width = v * 100 + '%'; p.el.querySelector(`[data-tv="${i}"]`).textContent = Math.round(v * 100) + '%'; }
      });
      p.sticks.forEach((s, k) => {
        const x = gp.axes[k * 2] || 0, y = gp.axes[k * 2 + 1] || 0;
        s.querySelector('.dot').style.left = 50 + x * 50 + '%';
        s.querySelector('.dot').style.top = 50 + y * 50 + '%';
        s.classList.toggle('pressed', !!(gp.buttons[10 + k] && gp.buttons[10 + k].pressed));
        p.vals[k].textContent = `${x.toFixed(2)}, ${y.toFixed(2)}`;
      });
      p.axes.textContent = t('rawAxes') + gp.axes.map((a, i) => `${i}: ${a.toFixed(3)}`).join('   ');
    }
    for (const [i, p] of panels) if (!seen.has(i)) { p.el.remove(); panels.delete(i); }
    raf = requestAnimationFrame(loop);
  };
  loop();
  return () => cancelAnimationFrame(raf);
}

/* =====================================================================
   CAMERA (+ video recording)
   ===================================================================== */
function renderCamera(el) {
  el.innerHTML = `
    <div class="toolbar">
      <button class="primary" id="cStart">${t('startCam')}</button>
      <select id="cDev"><option value="">${t('defCam')}</option></select>
      <select id="cRes"><option value="640x480">480p</option><option value="1280x720" selected>720p</option><option value="1920x1080">1080p</option><option value="3840x2160">4K</option></select>
      <label class="chk"><input type="checkbox" id="cMirror" checked> ${t('mirror')}</label>
      <button id="cSnap" disabled>${t('snapshot')}</button>
    </div>
    <div class="msg" id="cMsg" hidden></div>
    <div class="video-wrap">
      <video id="cVid" class="mirror" autoplay playsinline muted></video>
      <div class="placeholder" id="cPh">${t('camOff')}</div>
      <div class="rec-badge" id="cBadge" hidden>● REC 0.0</div>
    </div>
    <div class="panel rec-panel">
      <h3>${t('vRec')}</h3>
      <div class="rec-row">
        <button id="cRec" disabled>${t('vRecBtn')}</button>
        <label class="chk">${t('length')}
          <select id="cLen">${[5, 10, 15, 30].map(s => `<option value="${s}"${s === 10 ? ' selected' : ''}>${s} ${t('sec')}</option>`).join('')}</select>
        </label>
        <label class="chk"><input type="checkbox" id="cAudio"> ${t('withAudio')}</label>
      </div>
      <div class="bar rec-prog" id="cProgWrap" hidden><i id="cProg"></i></div>
      <div class="muted small" id="cRecHint">${t('vHint')}</div>
      <div class="rec-out" id="cOut" hidden>
        <video id="cRecVid" controls playsinline></video>
        <div class="rec-row"><a class="btn primary" id="cDl">${t('vDownload')}</a><span class="muted small" id="cInfo"></span></div>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><div class="label">${t('resolution')}</div><div class="value" id="cR">—</div></div>
      <div class="stat"><div class="label">${t('frameRate')}</div><div class="value" id="cF">—</div></div>
      <div class="stat"><div class="label">${t('maxSup')}</div><div class="value" id="cMax">—</div></div>
      <div class="stat"><div class="label">${t('camera')}</div><div class="value" id="cN" style="font-size:14px">—</div></div>
    </div>
    <div class="shots" id="cShots"></div>`;
  const vid = $('#cVid');
  let stream = null, fpsId = 0, frames = 0, fpsIv = 0, alive = true;
  let rec = null, recMic = null, recIv = 0, recUrl = null;
  const urls = [];
  if (!window.MediaRecorder) $('#cRecHint').textContent = t('vUnsup');

  const pickMime = withAudio => {
    const list = withAudio
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return list.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
  };
  const stopRec = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
  const recUI = on => {
    $('#cRec').textContent = on ? t('vStop') : t('vRecBtn');
    $('#cRec').classList.toggle('recording', on);
    $('#cBadge').hidden = !on; $('#cProgWrap').hidden = !on;
    $('#cLen').disabled = on; $('#cAudio').disabled = on;
  };
  const startRec = async () => {
    if (!stream || !window.MediaRecorder) return;
    const tracks = [...stream.getVideoTracks()];
    let noMic = false;
    if ($('#cAudio').checked) {
      try { recMic = await navigator.mediaDevices.getUserMedia({ audio: true, video: false }); tracks.push(...recMic.getAudioTracks()); }
      catch (e) { noMic = true; recMic = null; }
    }
    if (!stream || !alive) { if (recMic) recMic.getTracks().forEach(x => x.stop()); return; }
    const hasAudio = tracks.some(x => x.kind === 'audio');
    const mime = pickMime(hasAudio);
    const chunks = [];
    try { rec = new MediaRecorder(new MediaStream(tracks), mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : {}); }
    catch (e) { $('#cRecHint').textContent = t('recFail') + e.message; if (recMic) recMic.getTracks().forEach(x => x.stop()); return; }
    const D = +$('#cLen').value;
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearInterval(recIv);
      if (recMic) { recMic.getTracks().forEach(x => x.stop()); recMic = null; }
      recUI(false);
      if (!alive || !chunks.length) return;
      const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
      const blob = new Blob(chunks, { type });
      const ext = /mp4/.test(type) ? 'mp4' : 'webm';
      if (recUrl) URL.revokeObjectURL(recUrl);
      recUrl = URL.createObjectURL(blob);
      $('#cRecVid').src = recUrl;
      const a = $('#cDl'); a.href = recUrl; a.download = `video-test_${stamp()}.${ext}`;
      $('#cOut').hidden = false;
      $('#cInfo').textContent = `${t('vReady')} · ${(blob.size / 1048576).toFixed(1)} ${t('mb')} · ${ext.toUpperCase()} · ${hasAudio ? t('vWithSound') : t('vNoSound')}`;
      $('#cRecHint').textContent = noMic ? t('vNoMic') : '';
    };
    rec.start(250);
    markTested('camera');
    recUI(true);
    $('#cRecHint').textContent = t('vRecording');
    const t0 = performance.now();
    recIv = setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      $('#cBadge').textContent = `● REC ${s.toFixed(1)} / ${D} ${t('sec')}`;
      $('#cProg').style.width = Math.min(100, s / D * 100) + '%';
      if (s >= D) stopRec();
    }, 100);
  };
  $('#cRec').onclick = () => (rec && rec.state === 'recording') ? stopRec() : startRec();

  const stop = () => {
    stopRec();
    if (stream) stream.getTracks().forEach(x => x.stop());
    stream = null; vid.srcObject = null;
    clearInterval(fpsIv);
    if (fpsId && vid.cancelVideoFrameCallback) vid.cancelVideoFrameCallback(fpsId);
    $('#cPh').hidden = false; $('#cSnap').disabled = true; $('#cRec').disabled = true;
    $('#cStart').textContent = t('startCam'); $('#cStart').classList.add('primary');
  };
  const start = async () => {
    stop();
    $('#cMsg').hidden = true;
    const [w, h] = $('#cRes').value.split('x').map(Number);
    const dev = $('#cDev').value;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: dev ? { exact: dev } : undefined, width: { ideal: w }, height: { ideal: h } } });
      if (!alive) { stream.getTracks().forEach(x => x.stop()); return; }
    } catch (e) { stream = null; showMediaError($('#cMsg'), e); return; }
    markTested('camera');
    vid.srcObject = stream;
    $('#cPh').hidden = true; $('#cSnap').disabled = false; $('#cRec').disabled = !window.MediaRecorder;
    $('#cStart').textContent = t('stopCam'); $('#cStart').classList.remove('primary');
    const track = stream.getVideoTracks()[0];
    await fillDevices($('#cDev'), 'videoinput', track.getSettings().deviceId);
    $('#cN').textContent = track.label || '—';
    const caps = track.getCapabilities ? track.getCapabilities() : null;
    $('#cMax').textContent = caps && caps.width ? `${caps.width.max}×${caps.height.max}${caps.frameRate ? ' @ ' + Math.round(caps.frameRate.max) + ' fps' : ''}` : t('unknown');
    const showRes = () => { $('#cR').textContent = vid.videoWidth ? `${vid.videoWidth}×${vid.videoHeight}` : '—'; };
    vid.onloadedmetadata = vid.onresize = showRes;
    if (vid.requestVideoFrameCallback) {
      const cb = () => { frames++; fpsId = vid.requestVideoFrameCallback(cb); };
      fpsId = vid.requestVideoFrameCallback(cb);
      fpsIv = setInterval(() => { $('#cF').textContent = frames + ' fps'; frames = 0; showRes(); }, 1000);
    } else {
      const fr = track.getSettings().frameRate;
      $('#cF').textContent = fr ? Math.round(fr) + ' fps' : '—';
    }
  };
  $('#cStart').onclick = () => stream ? stop() : start();
  $('#cDev').onchange = $('#cRes').onchange = () => { if (stream) start(); };
  $('#cMirror').onchange = () => vid.classList.toggle('mirror', $('#cMirror').checked);
  $('#cSnap').onclick = () => {
    const c = document.createElement('canvas');
    c.width = vid.videoWidth; c.height = vid.videoHeight;
    const g = c.getContext('2d');
    if ($('#cMirror').checked) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(vid, 0, 0);
    c.toBlob(b => {
      const u = URL.createObjectURL(b); urls.push(u);
      const a = document.createElement('a');
      a.href = u; a.download = `photo-test_${stamp()}.png`; a.title = t('dlClick');
      a.innerHTML = `<img src="${u}" alt="">`;
      $('#cShots').prepend(a);
    }, 'image/png');
  };
  return () => { alive = false; stop(); clearInterval(recIv); if (recMic) recMic.getTracks().forEach(x => x.stop()); urls.forEach(URL.revokeObjectURL); if (recUrl) URL.revokeObjectURL(recUrl); };
}

/* =====================================================================
   MICROPHONE
   ===================================================================== */
function renderMic(el) {
  el.innerHTML = `
    <div class="toolbar">
      <button class="primary" id="aStart">${t('startMic')}</button>
      <select id="aDev"><option value="">${t('defMic')}</option></select>
      <label class="chk"><input type="checkbox" id="aEC"> ${t('ec')}</label>
      <label class="chk"><input type="checkbox" id="aNS"> ${t('ns')}</label>
      <label class="chk"><input type="checkbox" id="aAGC"> ${t('agc')}</label>
    </div>
    <div class="msg" id="aMsg" hidden></div>
    <div class="panel">
      <div class="meter"><div class="meter-fill" id="aFill"></div><div class="meter-peak" id="aPeak"></div></div>
      <div class="row-between small muted"><span id="aDb">${t('level')}: —</span><span id="aInfo"></span></div>
      <div class="scope-label">${t('waveform')}</div>
      <canvas class="scope" id="aWave"></canvas>
      <div class="scope-label row-between"><span>${t('spectrum')}</span><span id="aPeakF"></span></div>
      <canvas class="scope" id="aSpec"></canvas>
    </div>
    <div class="panel rec">
      <div class="rec-row"><button id="aRec" disabled>${t('recBtn')}</button><span id="aTimer" class="muted"></span></div>
      <div class="muted small" id="aRecHint">${t('micHint')}</div>
      <audio id="aPlay" controls hidden></audio>
      <div><a class="btn" id="aDl" hidden>${t('dlAudio')}</a></div>
      <label class="chk"><input type="checkbox" id="aMon" disabled> ${t('monitor')}</label>
    </div>`;
  let stream = null, ctx = null, an = null, src = null, mon = null, raf = 0, rec = null, chunks = [], recT0 = 0, recIv = 0, url = null, alive = true, peak = 0, peakT = 0;
  const cv = $('#aWave'), g = cv.getContext('2d'), sv = $('#aSpec'), sg = sv.getContext('2d');
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4f8cff';
  const muted = () => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#8a92a3';
  const fit = c => { const dpr = window.devicePixelRatio || 1, W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return [W, H, dpr]; };
  const stopRec = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
  const stop = () => {
    stopRec();
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(x => x.stop());
    if (ctx) ctx.close();
    stream = ctx = an = src = mon = null;
    $('#aRec').disabled = true; $('#aMon').disabled = true; $('#aMon').checked = false;
    $('#aStart').textContent = t('startMic'); $('#aStart').classList.add('primary');
    $('#aFill').style.width = '0'; $('#aPeak').style.left = '0'; $('#aDb').textContent = t('level') + ': —'; $('#aPeakF').textContent = '';
    g.clearRect(0, 0, cv.width, cv.height); sg.clearRect(0, 0, sv.width, sv.height);
  };
  const start = async () => {
    stop();
    $('#aMsg').hidden = true;
    const dev = $('#aDev').value;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev ? { exact: dev } : undefined, echoCancellation: $('#aEC').checked, noiseSuppression: $('#aNS').checked, autoGainControl: $('#aAGC').checked }, video: false });
      if (!alive) { stream.getTracks().forEach(x => x.stop()); return; }
    } catch (e) { stream = null; showMediaError($('#aMsg'), e); return; }
    markTested('microphone');
    const track = stream.getAudioTracks()[0];
    await fillDevices($('#aDev'), 'audioinput', track.getSettings().deviceId);
    const st = track.getSettings();
    $('#aInfo').textContent = [track.label, st.sampleRate && (st.sampleRate / 1000) + ' ' + t('khz'), st.channelCount && (st.channelCount === 1 ? t('mono') : st.channelCount + ' ' + t('ch'))].filter(Boolean).join(' · ');
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    src = ctx.createMediaStreamSource(stream);
    an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0.75;
    mon = ctx.createGain(); mon.gain.value = 0;
    src.connect(an); src.connect(mon); mon.connect(ctx.destination);
    $('#aRec').disabled = !window.MediaRecorder; $('#aMon').disabled = false;
    if (!window.MediaRecorder) $('#aRecHint').textContent = t('recUnsup');
    $('#aStart').textContent = t('stopMic'); $('#aStart').classList.remove('primary');
    const buf = new Float32Array(an.fftSize), fbuf = new Uint8Array(an.frequencyBinCount);
    const nyq = ctx.sampleRate / 2, fMax = Math.min(20000, nyq), fMin = 20;
    const draw = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;
      const pct = Math.max(0, Math.min(100, (db + 60) / 60 * 100));
      peak = Math.max(pct, peak - 0.4);
      $('#aFill').style.width = pct + '%';
      $('#aPeak').style.left = peak + '%';
      $('#aDb').textContent = t('level') + ': ' + (db < -99 ? '−∞' : db.toFixed(1)) + ' ' + t('db');
      const col = accent();
      // waveform
      let [W, H, dpr] = fit(cv);
      g.clearRect(0, 0, W, H);
      g.lineWidth = 2 * dpr; g.strokeStyle = col; g.beginPath();
      const step = buf.length / W;
      for (let x = 0; x < W; x++) { const y = H / 2 + buf[Math.floor(x * step)] * H / 2 * 0.95; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      // spectrum (log frequency axis)
      an.getByteFrequencyData(fbuf);
      [W, H, dpr] = fit(sv);
      sg.clearRect(0, 0, W, H);
      sg.fillStyle = col;
      const bins = fbuf.length;
      for (let x = 0; x < W; x += 2 * dpr) {
        const f = fMin * Math.pow(fMax / fMin, x / W);
        const v = fbuf[Math.min(bins - 1, Math.round(f / nyq * bins))] / 255;
        sg.fillRect(x, H - v * (H - 14 * dpr), 1.5 * dpr, v * (H - 14 * dpr));
      }
      sg.fillStyle = muted(); sg.font = `${10 * dpr}px system-ui,sans-serif`;
      [50, 100, 500, 1000, 5000, 10000].forEach(f => {
        const x = Math.log(f / fMin) / Math.log(fMax / fMin) * W;
        sg.globalAlpha = 0.25; sg.fillRect(x, 0, 1, H - 12 * dpr);
        sg.globalAlpha = 1; sg.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 3 * dpr, H - 2 * dpr);
      });
      // loudest frequency (updated a few times per second)
      const now = performance.now();
      if (now - peakT > 250) {
        peakT = now;
        let mi = 0, mv = 0;
        for (let i = 2; i < bins; i++) if (fbuf[i] > mv) { mv = fbuf[i]; mi = i; }
        $('#aPeakF').textContent = mv > 90 ? `${t('peakFreq')}: ${fmtHz(mi * nyq / bins)}` : '';
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
  };
  $('#aStart').onclick = () => stream ? stop() : start();
  ['aDev', 'aEC', 'aNS', 'aAGC'].forEach(id => $('#' + id).onchange = () => { if (stream) start(); });
  $('#aMon').onchange = () => { if (mon) mon.gain.setTargetAtTime($('#aMon').checked ? 1 : 0, ctx.currentTime, 0.02); };
  $('#aRec').onclick = () => {
    if (rec && rec.state === 'recording') { stopRec(); return; }
    chunks = [];
    try { rec = new MediaRecorder(stream); } catch (e) { $('#aRecHint').textContent = t('recFail') + e.message; return; }
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearInterval(recIv);
      $('#aRec').textContent = t('recAgain'); $('#aRec').classList.remove('recording');
      $('#aTimer').textContent = '';
      if (!alive || !chunks.length) return;
      if (url) URL.revokeObjectURL(url);
      const type = (rec.mimeType || 'audio/webm').split(';')[0];
      url = URL.createObjectURL(new Blob(chunks, { type }));
      const p = $('#aPlay'); p.src = url; p.hidden = false;
      const dl = $('#aDl'); dl.href = url; dl.download = `voice-test_${stamp()}.${/mp4|aac/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm'}`; dl.hidden = false;
      $('#aRecHint').textContent = t('playing');
      p.onended = () => { $('#aRecHint').textContent = t('listenAgain'); };
      p.play().catch(() => { $('#aRecHint').textContent = t('pressPlay'); });
    };
    rec.start();
    recT0 = performance.now();
    $('#aRec').textContent = t('stopPlay'); $('#aRec').classList.add('recording');
    $('#aRecHint').textContent = t('sayIt');
    recIv = setInterval(() => {
      const s = (performance.now() - recT0) / 1000;
      $('#aTimer').textContent = `${s.toFixed(1)} / 10 ${t('sec')}`;
      if (s >= 10) stopRec();
    }, 100);
  };
  return () => { alive = false; stop(); clearInterval(recIv); if (url) URL.revokeObjectURL(url); };
}

/* =====================================================================
   SCREEN (display) TEST
   ===================================================================== */
function openFullscreenSequence(screens) {
  const ov = document.createElement('div');
  ov.className = 'fs-overlay';
  ov.innerHTML = '<div class="fs-stage" style="position:absolute;inset:0"></div><div class="fs-hint"></div>';
  document.body.appendChild(ov);
  const stage = ov.firstChild, hint = ov.lastChild;
  let i = 0, hintT = 0, curT = 0, closed = false;
  const show = () => {
    const s = screens[i];
    stage.innerHTML = ''; stage.style.background = '';
    s.paint(stage);
    hint.textContent = `${i + 1} / ${screens.length} · ${s.name} — ${t('fsNav')}`;
    hint.classList.remove('fade'); clearTimeout(hintT);
    hintT = setTimeout(() => hint.classList.add('fade'), 2500);
  };
  const close = () => {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFs);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ov.remove();
  };
  const next = () => { if (i < screens.length - 1) { i++; show(); } else close(); };
  const prev = () => { if (i > 0) { i--; show(); } };
  const onKey = e => {
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') close();
    else if (['ArrowRight', 'ArrowDown', ' ', 'Enter', 'PageDown'].includes(e.key)) next();
    else if (['ArrowLeft', 'ArrowUp', 'Backspace', 'PageUp'].includes(e.key)) prev();
  };
  const onFs = () => { if (!document.fullscreenElement) close(); };
  ov.addEventListener('click', next);
  ov.addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
  ov.addEventListener('mousemove', () => { ov.classList.add('show-cursor'); clearTimeout(curT); curT = setTimeout(() => ov.classList.remove('show-cursor'), 1500); });
  document.addEventListener('keydown', onKey, true);
  if (ov.requestFullscreen) ov.requestFullscreen().then(() => document.addEventListener('fullscreenchange', onFs)).catch(() => {});
  show();
  return close;
}
function renderDisplay(el) {
  const COL = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#00ffff', '#ff00ff', '#ffff00', '#808080'];
  const solid = (c, name) => ({ name, paint: s => { s.style.background = c; } });
  const dead = COL.map((c, i) => solid(c, t('colNames')[i]));
  const bleed = ['#000000', '#1a1a1a', '#808080'].map((c, i) => solid(c, t('bleedNames')[i]));
  const grad = [
    { name: t('gradNames')[0], paint: s => { s.innerHTML = '<div class="fs-bands">' + ['#fff', '#f00', '#0f0', '#00f'].map(c => `<div style="background:linear-gradient(to right,#000,${c})"></div>`).join('') + '</div>'; } },
    { name: t('gradNames')[1], paint: s => { s.innerHTML = `<div class="fs-bands"><div style="background:linear-gradient(to right,#000,#fff)"></div><div style="display:flex">${Array.from({ length: 32 }, (_, k) => { const v = Math.round(k * 255 / 31); return `<i style="flex:1;background:rgb(${v},${v},${v})"></i>`; }).join('')}</div></div>`; } },
    { name: t('gradNames')[2], paint: s => { s.style.background = '#000'; s.innerHTML = `<div style="position:absolute;inset:0;display:flex">${Array.from({ length: 16 }, (_, k) => { const v = k * 2; return `<div style="flex:1;background:rgb(${v},${v},${v});display:flex;align-items:flex-end;justify-content:center;color:#444;font:12px system-ui;padding-bottom:70px">${v}</div>`; }).join('')}</div>`; } },
  ];
  const sw = cs => `<div class="swatches">${cs.map(c => `<i style="background:${c}"></i>`).join('')}</div>`;
  el.innerHTML = `
    <p class="hint">${t('dpHint')}</p>
    <div class="disp-grid">
      <div class="panel disp-card"><h3>${t('deadTitle')}</h3>${sw(COL)}<p>${t('deadDesc')}</p><div><button class="primary" data-seq="dead">${t('startFs')}</button></div></div>
      <div class="panel disp-card"><h3>${t('bleedTitle')}</h3>${sw(['#000', '#1a1a1a', '#808080'])}<p>${t('bleedDesc')}</p><div><button class="primary" data-seq="bleed">${t('startFs')}</button></div></div>
      <div class="panel disp-card"><h3>${t('gradTitle')}</h3><div class="swatches"><i style="width:120px;background:linear-gradient(to right,#000,#fff)"></i></div><p>${t('gradDesc')}</p><div><button class="primary" data-seq="grad">${t('startFs')}</button></div></div>
    </div>
    <div class="panel section">
      <div class="row-between"><h3 style="margin:0">${t('motionTitle')}</h3><div class="row"><span class="muted small" id="mHz">${t('yourDisplay')}: ${t('measuring')}</span><button id="mPause">${t('pause')}</button></div></div>
      <p class="muted small" style="margin:6px 0 12px">${t('motionDesc')}</p>
      <canvas id="motionCv" height="330"></canvas>
    </div>`;
  const seqs = { dead, bleed, grad };
  let closeFs = null;
  el.querySelectorAll('[data-seq]').forEach(b => b.onclick = () => { markTested('display'); closeFs = openFullscreenSequence(seqs[b.dataset.seq]); });

  // motion test
  const cv = $('#motionCv'), g = cv.getContext('2d');
  const SPEEDS = [240, 480, 960];
  let raf = 0, paused = false, last = 0, pos = 0, frames = 0, fT = performance.now();
  const ft = [];
  const drawObj = (x, y, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(x, y, s, s);
    g.fillStyle = '#000000';
    const b = s / 7;
    for (let k = 1; k < 7; k += 2) g.fillRect(x + k * b, y + b, b, s - 2 * b);
  };
  const frame = now => {
    const dpr = window.devicePixelRatio || 1;
    const Wc = cv.clientWidth, Hc = 330;
    if (cv.width !== Math.round(Wc * dpr)) { cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr); }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    if (last) { ft.push(now - last); if (ft.length > 120) ft.shift(); }
    last = now;
    if (!paused) pos += dt;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#16181d'; g.fillRect(0, 0, Wc, Hc);
    const lane = Hc / 3, S = 56;
    SPEEDS.forEach((sp, k) => {
      const y = k * lane;
      g.fillStyle = k % 2 ? '#1c1f26' : '#16181d'; g.fillRect(0, y, Wc, lane);
      g.fillStyle = '#9aa3b2'; g.font = '13px system-ui,sans-serif';
      g.fillText(`${sp} ${t('pxs')}`, 10, y + 20);
      const span = Wc + S;
      const x = Math.round(((pos * sp) % span) - S);
      drawObj(x, Math.round(y + (lane - S) / 2 + 6), S);
    });
    frames++;
    if (now - fT > 1000) {
      const sorted = ft.slice().sort((a, b) => a - b);
      const hz = sorted.length ? Math.round(1000 / sorted[Math.floor(sorted.length / 2)]) : frames;
      $('#mHz').textContent = `${t('yourDisplay')}: ≈ ${hz} ${t('hz')}`;
      frames = 0; fT = now;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  $('#mPause').onclick = () => { paused = !paused; $('#mPause').textContent = paused ? t('resume') : t('pause'); };
  return () => { cancelAnimationFrame(raf); if (closeFs) closeFs(); };
}

/* =====================================================================
   TOUCHSCREEN TEST
   ===================================================================== */
function renderTouch(el) {
  const maxPts = navigator.maxTouchPoints || 0;
  el.innerHTML = `
    <p class="hint">${t('tHint')}</p>
    ${maxPts ? '' : `<div class="msg">${t('noTouch')}</div>`}
    <div class="toolbar"><button id="tFs">${t('fullscreen')}</button><button id="tReset">${t('reset')}</button></div>
    <div class="touch-area" id="tArea"><div class="touch-grid" id="tGrid"></div><button class="touch-exit" id="tExit" hidden>${t('exitFs')}</button></div>
    <div class="stats">
      <div class="stat"><div class="label">${t('touchesNow')}</div><div class="value" id="tNow">0</div></div>
      <div class="stat"><div class="label">${t('maxHeld')}</div><div class="value" id="tMax">0</div></div>
      <div class="stat"><div class="label">${t('coverage')}</div><div class="value" id="tCov">0%</div></div>
      <div class="stat"><div class="label">${t('devSupports')}</div><div class="value" id="tSup">${maxPts ? esc(t('pts')(maxPts)) : '—'}</div></div>
    </div>`;
  const area = $('#tArea'), grid = $('#tGrid');
  let cols = 0, rows = 0, cells = [], hit = 0, maxNow = 0;
  const pts = new Map();
  const build = () => {
    const r = area.getBoundingClientRect();
    const size = r.width < 600 ? 40 : 52;
    cols = Math.max(4, Math.round(r.width / size)); rows = Math.max(4, Math.round(r.height / size));
    grid.style.gridTemplateColumns = `repeat(${cols},1fr)`; grid.style.gridTemplateRows = `repeat(${rows},1fr)`;
    grid.innerHTML = '<i></i>'.repeat(cols * rows);
    cells = [...grid.children]; hit = 0; upd();
  };
  const upd = () => {
    $('#tNow').textContent = pts.size;
    $('#tMax').textContent = maxNow;
    const pct = cells.length ? Math.floor(hit / cells.length * 100) : 0;
    $('#tCov').textContent = (pct === 100 ? '✓ ' : '') + pct + '%';
  };
  const mark = (x, y) => {
    const r = area.getBoundingClientRect();
    const cx = Math.floor((x - r.left) / r.width * cols), cy = Math.floor((y - r.top) / r.height * rows);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
    const c = cells[cy * cols + cx];
    if (c && !c.classList.contains('hit')) { c.classList.add('hit'); hit++; }
  };
  const dot = (id, x, y) => {
    let p = pts.get(id);
    const r = area.getBoundingClientRect();
    if (!p) {
      const d = document.createElement('div');
      d.className = 'touch-pt';
      const n = pts.size + 1, hue = (n * 67) % 360;
      d.style.borderColor = `hsl(${hue},85%,60%)`; d.style.color = `hsl(${hue},85%,60%)`; d.style.background = `hsla(${hue},85%,60%,.15)`;
      d.textContent = n;
      area.appendChild(d);
      p = { d, lx: x, ly: y }; pts.set(id, p);
    }
    p.d.style.left = (x - r.left) + 'px'; p.d.style.top = (y - r.top) + 'px';
    // fill cells along the path so fast swipes don't skip squares
    const steps = Math.ceil(Math.hypot(x - p.lx, y - p.ly) / 12);
    for (let s = 1; s <= steps; s++) mark(p.lx + (x - p.lx) * s / steps, p.ly + (y - p.ly) * s / steps);
    mark(x, y);
    p.lx = x; p.ly = y;
  };
  const onDown = e => {
    if (e.target.id === 'tExit') return;
    e.preventDefault();
    try { area.setPointerCapture(e.pointerId); } catch (err) {}
    dot(e.pointerId, e.clientX, e.clientY);
    maxNow = Math.max(maxNow, pts.size);
    markTested('touch');
    upd();
  };
  const onMove = e => {
    if (!pts.has(e.pointerId)) return;
    e.preventDefault();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach(ev => dot(e.pointerId, ev.clientX, ev.clientY));
    upd();
  };
  const onUp = e => {
    const p = pts.get(e.pointerId);
    if (p) { p.d.remove(); pts.delete(e.pointerId); }
    upd();
  };
  area.addEventListener('pointerdown', onDown);
  area.addEventListener('pointermove', onMove);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => area.addEventListener(ev, onUp));
  area.addEventListener('contextmenu', e => e.preventDefault());

  const setFs = on => {
    area.classList.toggle('fs', on);
    $('#tExit').hidden = !on;
    document.body.style.overflow = on ? 'hidden' : '';
    requestAnimationFrame(build);
  };
  const onFsChange = () => { if (!document.fullscreenElement && area.classList.contains('fs')) setFs(false); };
  document.addEventListener('fullscreenchange', onFsChange);
  $('#tFs').onclick = () => {
    setFs(true);
    if (area.requestFullscreen) area.requestFullscreen().catch(() => {});
  };
  $('#tExit').onclick = e => {
    e.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setFs(false);
  };
  $('#tReset').onclick = () => { maxNow = 0; build(); };
  let rT = 0;
  const onResize = () => { clearTimeout(rT); rT = setTimeout(build, 200); };
  window.addEventListener('resize', onResize);
  build();
  return () => {
    window.removeEventListener('resize', onResize);
    document.removeEventListener('fullscreenchange', onFsChange);
    document.body.style.overflow = '';
  };
}

/* =====================================================================
   SYSTEM INFO
   ===================================================================== */
function webglInfo() {
  try {
    const c = document.createElement('canvas');
    let gl = c.getContext('webgl2'), ver = 'WebGL 2';
    if (!gl) { gl = c.getContext('webgl') || c.getContext('experimental-webgl'); ver = 'WebGL 1'; }
    if (!gl) return null;
    let vendor = gl.getParameter(gl.VENDOR), renderer = gl.getParameter(gl.RENDERER);
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) { vendor = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || vendor; renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || renderer; }
    const info = { vendor, renderer, ver, maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return info;
  } catch (e) { return null; }
}
function cleanGpu(r) {
  if (!r) return r;
  let name = r;
  const m = r.match(/^ANGLE \((.*)\)$/);
  if (m) { const parts = m[1].split(', '); name = parts.length >= 2 ? parts[1] : parts[0]; }
  return name.replace(/^ANGLE Metal Renderer:\s*/i, '').replace(/\s*\(0x[0-9a-f]+\)/ig, '').replace(/\s+(Direct3D|OpenGL|Vulkan|vs_\d).*$/i, '').replace(/\/PCIe\/SSE2$/, '').trim();
}
async function webgpuInfo() {
  if (!navigator.gpu) return null;
  try {
    const a = await withTimeout(navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), 3000);
    if (!a) return null;
    const i = a.info || (a.requestAdapterInfo ? await withTimeout(a.requestAdapterInfo(), 2000) : null);
    return i ? { vendor: i.vendor, arch: i.architecture } : {};
  } catch (e) { return null; }
}
function measureHz() {
  return new Promise(res => {
    const ts = []; let last = 0, n = 0;
    const f = now => {
      if (last) ts.push(now - last);
      last = now;
      if (++n < 90) requestAnimationFrame(f);
      else {
        ts.sort((a, b) => a - b);
        const hz = 1000 / ts[Math.floor(ts.length / 2)];
        const common = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 170, 175, 180, 200, 240, 280, 300, 360, 480, 500];
        const near = common.find(c => Math.abs(c - hz) / c < 0.04);
        res(near || Math.round(hz));
      }
    };
    requestAnimationFrame(f);
  });
}
function detectOS(hi) {
  const ua = navigator.userAgent, plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  let m;
  if (/Win/i.test(plat) || /Windows NT/.test(ua)) {
    if (hi.platformVersion) { const maj = parseInt(hi.platformVersion, 10); return maj >= 13 ? 'Windows 11' : maj > 0 ? 'Windows 10' : 'Windows 7 / 8.1'; }
    return 'Windows 10 / 11';
  }
  if (/Android/i.test(ua) || plat === 'Android') return 'Android' + ((m = ua.match(/Android ([\d.]+)/)) ? ' ' + m[1] : hi.platformVersion ? ' ' + hi.platformVersion : '');
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS / iPadOS' + ((m = ua.match(/OS (\d+[_\d]*)/)) ? ' ' + m[1].replace(/_/g, '.') : '');
  if (/Mac/.test(plat) || /Mac OS X/.test(ua)) {
    if (navigator.maxTouchPoints > 1) return 'iPadOS';
    return 'macOS' + (hi.platformVersion ? ' ' + hi.platformVersion : '');
  }
  if (/CrOS/.test(ua) || /Chrome OS/i.test(plat)) return 'ChromeOS';
  if (/Linux/i.test(plat) || /Linux/.test(ua)) return 'Linux';
  return plat || '—';
}
function detectBrowser(hi) {
  const list = hi.fullVersionList || (navigator.userAgentData && navigator.userAgentData.brands);
  if (list && list.length) {
    const real = list.filter(b => !/Not.?A.?Brand/i.test(b.brand));
    const pick = real.find(b => b.brand !== 'Chromium') || real[0];
    if (pick) return `${pick.brand} ${pick.version}`;
  }
  const ua = navigator.userAgent; let m;
  if ((m = ua.match(/Edg\/([\d.]+)/))) return 'Microsoft Edge ' + m[1];
  if ((m = ua.match(/OPR\/([\d.]+)/))) return 'Opera ' + m[1];
  if ((m = ua.match(/Firefox\/([\d.]+)/))) return 'Firefox ' + m[1];
  if ((m = ua.match(/Chrome\/([\d.]+)/))) return 'Chrome ' + m[1];
  if ((m = ua.match(/Version\/([\d.]+).*Safari/))) return 'Safari ' + m[1];
  return '—';
}
function renderSysinfo(el) {
  el.innerHTML = `
    <p class="hint">${t('sysHint')}</p>
    <div class="toolbar"><button id="sysCopy">${t('copyText')}</button><span class="muted small" id="sysCopied"></span></div>
    <div class="sys-grid" id="sys"><div class="panel muted">${t('detecting')}</div></div>`;
  markTested('sysinfo');
  let alive = true, groups = [];
  (async () => {
    let hi = {};
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      try { hi = await navigator.userAgentData.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion', 'fullVersionList']); } catch (e) {}
    }
    const ua = navigator.userAgent;
    const [gpu2, hz, batt] = await Promise.all([
      webgpuInfo(), measureHz(),
      navigator.getBattery ? withTimeout(navigator.getBattery().catch(() => null), 2000) : null,
    ]);
    if (!alive) return;
    const gl = webglInfo();
    let arch = hi.architecture ? (hi.architecture === 'x86' && hi.bitness === '64' ? 'x86-64 (64-bit)' : `${hi.architecture}${hi.bitness ? ' (' + hi.bitness + '-bit)' : ''}`) : null;
    if (!arch) arch = /arm|aarch64/i.test(ua) ? 'ARM' : /x86_64|Win64|x64|amd64|WOW64/i.test(ua) ? 'x86-64 (64-bit)' : null;
    const cpu = [
      [t('logical'), navigator.hardwareConcurrency ? t('threads')(navigator.hardwareConcurrency) : t('notReported'), t('threadsNote')],
      [t('arch'), arch || t('notReported')],
      [t('model'), t('notAvail'), t('cpuNote')],
    ];
    const gpuRows = [];
    if (gl) {
      gpuRows.push([t('gpuCard'), cleanGpu(gl.renderer) || t('hiddenBy')]);
      if (gpu2 && gpu2.vendor) gpuRows.push([t('vendor'), gpu2.vendor[0].toUpperCase() + gpu2.vendor.slice(1) + (gpu2.arch ? ' · ' + gpu2.arch : '')]);
      else if (gl.vendor) gpuRows.push([t('vendor'), gl.vendor]);
      gpuRows.push([t('renderer'), gl.renderer, t('rawWebgl')]);
      gpuRows.push([t('apis'), [gl.ver, gpu2 ? 'WebGPU' : null].filter(Boolean).join(', ')]);
      gpuRows.push([t('maxTex'), gl.maxTex + ' ' + t('px')]);
    } else gpuRows.push([t('gpuCard'), t('notAvail'), t('webglOff')]);
    const dm = navigator.deviceMemory;
    const mem = [[t('ram'), dm ? (dm >= 8 ? t('atLeast')(dm) : t('about')(dm)) : t('notReported'), dm ? t('ramNote') : t('ramNone')]];
    const dpr = window.devicePixelRatio || 1;
    const disp = [
      [t('screenRes'), `${Math.round(screen.width * dpr)} × ${Math.round(screen.height * dpr)}`, t('scaling')(screen.width, screen.height, Math.round(dpr * 100))],
      [t('refresh'), '≈ ' + hz + ' ' + t('hz'), t('refreshNote')],
      [t('colorDepth'), t('bits')(screen.colorDepth)],
      ['HDR', matchMedia('(dynamic-range: high)').matches ? t('supported') : t('notDetected')],
      [t('touch'), navigator.maxTouchPoints > 0 ? t('yesTouch')(navigator.maxTouchPoints) : t('no')],
    ];
    const sys = [
      [t('os'), detectOS(hi)],
      [t('browser'), detectBrowser(hi)],
      [t('devModel'), hi.model || null],
      [t('language'), navigator.language],
      [t('tz'), Intl.DateTimeFormat().resolvedOptions().timeZone],
      [t('conn'), navigator.connection && navigator.connection.effectiveType ? `${navigator.connection.effectiveType.toUpperCase()}${navigator.connection.downlink ? ' · ~' + navigator.connection.downlink + ' ' + t('mbps') : ''}` : null, t('connNote')],
    ].filter(r => r[1]);
    groups = [[t('gCpu'), ICONS.sysinfo, cpu], [t('gGpu'), ICONS.gpu, gpuRows], [t('gMem'), ICONS.memory, mem], [t('gDisp'), ICONS.monitor, disp], [t('gSys'), ICONS.globe, sys]];
    if (batt) groups.push([t('gBatt'), ICONS.battery, [
      [t('level'), Math.round(batt.level * 100) + '%'],
      [t('status'), batt.charging
        ? t('charging') + (isFinite(batt.chargingTime) && batt.chargingTime > 0 ? t('fullIn')(Math.round(batt.chargingTime / 60)) : '')
        : t('onBatt') + (isFinite(batt.dischargingTime) ? t('leftMin')(Math.round(batt.dischargingTime / 60)) : '')],
    ]]);
    $('#sys').innerHTML = groups.map(([title, ic, rows]) => `
      <div class="panel"><h3>${ic}${esc(title)}</h3>${rows.map(([k, v, n]) => `<div class="sys-row"><div class="k">${esc(k)}</div><div class="v">${esc(v)}${n ? `<span class="n">${esc(n)}</span>` : ''}</div></div>`).join('')}</div>`).join('');
  })();
  $('#sysCopy').onclick = async () => {
    const txt = groups.map(([title, , rows]) => `== ${title} ==\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(txt); $('#sysCopied').textContent = t('copied'); }
    catch (e) { $('#sysCopied').textContent = t('copyFail'); }
    setTimeout(() => { $('#sysCopied').textContent = ''; }, 2500);
  };
  return () => { alive = false; };
}

/* =====================================================================
   THEME
   ===================================================================== */
function initTheme() {
  const btn = $('#themeBtn');
  if (!btn) return;
  const paint = () => { btn.innerHTML = document.documentElement.dataset.theme === 'light' ? ICONS.moon : ICONS.sun; };
  btn.title = btn.ariaLabel = t('themeToggle');
  paint();
  btn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    store.set('hwt-theme', next);
    paint();
  };
}

/* =====================================================================
   CONSENT, ANALYTICS, ADSENSE
   ===================================================================== */
const GA_ID = (CFG.analytics && CFG.analytics.gaId || '').trim();
const AS = CFG.adsense || {};
const AS_CLIENT = (AS.client || '').trim();
const needsConsent = !!(GA_ID || AS_CLIENT);
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
let gaLoaded = false;
function loadScript(src, attrs = {}) {
  const s = document.createElement('script'); s.async = true; s.src = src;
  Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
  document.head.appendChild(s);
}
function applyConsent(choice) {
  const v = choice === 'granted' ? 'granted' : 'denied';
  gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
  if (v === 'granted' && GA_ID && !gaLoaded) {
    gaLoaded = true;
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID));
    gtag('js', new Date());
    gtag('config', GA_ID);
  }
}
function showConsent() {
  if ($('.consent')) return;
  const d = document.createElement('div');
  d.className = 'consent';
  d.innerHTML = `<p>${t('consentText')} <a href="${ROOT}${lang}/privacy/">${t('learnMore')}</a></p>
    <div class="row"><button class="primary" data-c="granted">${t('accept')}</button><button data-c="denied">${t('decline')}</button></div>`;
  d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { store.set('hwt-consent', b.dataset.c); applyConsent(b.dataset.c); d.remove(); });
  document.body.appendChild(d);
}
function initConsent() {
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
  const btn = $('#cookieBtn');
  if (btn) { btn.hidden = !needsConsent; btn.onclick = showConsent; }
  if (!needsConsent) return;
  const c = store.get('hwt-consent', '');
  if (c) applyConsent(c); else showConsent();
  if (AS_CLIENT) loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(AS_CLIENT), { crossorigin: 'anonymous' });
}

/* =====================================================================
   ADS
   ===================================================================== */
function renderAdSlot(box, items, mobile) {
  if (!box) return;
  const ph = mobile ? t('adPhM') : t('adPh');
  const slot = mobile ? AS.mobileSlot : AS.verticalSlot;
  const wanted = window.matchMedia('(max-width:1150px)').matches === mobile;
  let inner;
  if (AS_CLIENT && slot) {
    inner = wanted ? `<ins class="adsbygoogle" style="display:block;width:100%;height:100%" data-ad-client="${esc(AS_CLIENT)}" data-ad-slot="${esc(slot)}"></ins>` : '';
  } else {
    inner = `<div class="ad-ph"${items.length ? ' hidden' : ''}><div>${ph}</div></div>` +
      items.map((a, i) => `<a class="slide${i === 0 ? ' show' : ''}" href="${esc(a.link || '#')}" ${a.link ? 'target="_blank" rel="noopener sponsored"' : ''}><img src="${esc(resolve(a.image))}" alt="${esc(a.alt || '')}"></a>`).join('');
  }
  box.innerHTML = `${mobile ? '' : `<div class="ad-label">${t('ad')}</div>`}<div class="ad-box${mobile ? ' m' : ''}">${inner}</div>` +
    (!AS_CLIENT && items.length > 1 ? `<div class="ad-dots">${items.map((_, i) => `<i data-i="${i}" class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : '');
  if (AS_CLIENT && slot && wanted) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} return; }
  const slides = [...box.querySelectorAll('a.slide')];
  const dots = [...box.querySelectorAll('.ad-dots i')];
  let idx = 0, timer = 0, broken = 0;
  slides.forEach(s => s.querySelector('img').onerror = () => {
    s.remove(); broken++;
    if (broken === slides.length) box.querySelector('.ad-ph').hidden = false;
  });
  const show = i => {
    const live = [...box.querySelectorAll('a.slide')];
    if (!live.length) return;
    idx = i % live.length;
    live.forEach((s, k) => s.classList.toggle('show', k === idx));
    dots.forEach((d, k) => d.classList.toggle('on', k === idx));
  };
  const restart = () => { clearInterval(timer); if (items.length > 1) timer = setInterval(() => show(idx + 1), Math.max(2, (CFG.ads && CFG.ads.rotateSeconds) || 8) * 1000); };
  dots.forEach(d => d.onclick = () => { show(+d.dataset.i); restart(); });
  restart();
}
function initAds() {
  const ads = CFG.ads || {};
  const clean = l => (l || []).filter(a => a && a.image);
  renderAdSlot($('#ad'), clean(ads.vertical), false);
  renderAdSlot($('#mobileAd'), clean(ads.mobile), true);
}

/* =====================================================================
   PAGE START
   ===================================================================== */
const RENDER = {
  keyboard: renderKeyboard, mouse: renderMouse, speakers: renderSpeakers, gamepad: renderGamepad,
  camera: renderCamera, microphone: renderMic, display: renderDisplay, touch: renderTouch, sysinfo: renderSysinfo,
};
function initHome() {
  document.querySelectorAll('.card[data-id]').forEach(c => {
    if (testedSet.has(c.dataset.id)) c.insertAdjacentHTML('afterbegin', `<span class="badge">${t('tested')}</span>`);
  });
  const box = $('#clearBox');
  if (box && testedSet.size) {
    box.innerHTML = `<button class="reset-link">${t('clearTested')}</button>`;
    box.firstChild.onclick = () => { store.del(STORE); testedSet.clear(); document.querySelectorAll('.card .badge').forEach(b => b.remove()); box.innerHTML = ''; };
  }
}
document.querySelectorAll('.lang a[data-lang]').forEach(a => a.addEventListener('click', () => store.set('hwtester-lang', a.dataset.lang)));
store.set('hwtester-lang', lang);
initTheme();
initConsent();
initAds();
if (PAGE === 'home') initHome();
else if (PAGE === 'privacy') document.querySelectorAll('.contact-email').forEach(s => {
  const em = (CFG.contactEmail || '').trim();
  s.innerHTML = em ? `<a href="mailto:${esc(em)}">${esc(em)}</a>` : '—';
});
else if (RENDER[PAGE]) {
  const cleanup = RENDER[PAGE]($('#page'));
  window.addEventListener('pagehide', () => { try { cleanup && cleanup(); } catch (e) {} });
}
})();
