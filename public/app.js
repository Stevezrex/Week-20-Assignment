import { PEOPLE, BRIEFING, NOTICES, CLIENTS, PLAYBOOK } from './data.js';

const root = document.getElementById('root');
const toasts = document.getElementById('toasts');
const IDLE_MS = 10 * 60 * 1000;
const phone = window.matchMedia('(max-width: 599px)');
const wide = window.matchMedia('(min-width: 1024px)');

function h(tag, attrs, ...kids) {
  const svg = tag === 'svg' || tag === 'use' || tag === 'path';
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.setAttribute('class', v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'open') { if (v) el.setAttribute(k, ''); if (k === 'checked') el.checked = !!v; }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(3)) {
    if (kid === undefined || kid === null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const icon = (name, extra = '') => h('svg', { class: `ic ${extra}`, 'aria-hidden': 'true' }, h('use', { href: `/img/icons.v1.svg#${name}` }));
const img = (src, alt, cls, extra = {}) => h('img', { src: `/img/${src}`, alt, class: cls, ...extra });
const store = (area) => ({
  get(k) { try { return window[area].getItem(k); } catch { return null; } },
  set(k, v) { try { window[area].setItem(k, v); } catch {} },
  del(k) { try { window[area].removeItem(k); } catch {} },
});
const tab = store('sessionStorage');
const disk = store('localStorage');
const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const avatar = (name, tone) => h('span', { class: `avatar tone-${tone}`, 'aria-hidden': 'true' }, initials(name));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}${Math.random()}`).slice(0, 36);

const S = {
  screen: 'signin', token: null, first: '', used: 0, open: null,
  view: 'workspace', inboxTab: 'q', sel: null, drawer: false, client: 'A', briefTab: 'brief',
  entries: {}, dirty: false, save: 'saved', seen: new Set(), note: '', busy: false, scroll: {},
};

const learnerId = () => {
  try { return JSON.parse(atob(S.token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).l; } catch { return 'x'; }
};
const copyKey = () => `asopo.copy.${learnerId()}.${S.open.n}`;
const keepCopy = () => { if (S.open) disk.set(copyKey(), JSON.stringify({ cp: S.open.cp, revision: S.open.revision, entries: S.entries })); };
const dropCopy = () => { if (S.open) disk.del(copyKey()); };

async function api(path, payload) {
  try {
    const res = await fetch(`/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => null);
    if (!data || res.status >= 500) return { offline: true };
    return data;
  } catch { return { offline: true }; }
}

let chain = Promise.resolve();
const queue = (job) => { const run = chain.then(job, job); chain = run.catch(() => {}); return run; };

function setSave(state) {
  S.save = state;
  document.querySelectorAll('[data-save]').forEach((el) => el.replaceWith(saveBadge()));
}
const SAVE = { saved: ['cloud-check', 'Saved'], saving: ['arrows-clockwise', 'Saving'], waiting: ['cloud-slash', NOTICES.offline], sent: ['check-circle', 'Submitted'] };
const saveBadge = () => h('span', { class: `save save-${S.save}`, 'data-save': '', role: 'status' }, icon(SAVE[S.save][0]), h('span', {}, SAVE[S.save][1]));

async function refused(res) {
  if (res.offline) { setSave('waiting'); return true; }
  if (!res.error) return false;
  if (res.error === 'taken') { await ask(NOTICES.taken, 'OK'); leave(); return true; }
  if (res.error === 'stale' && res.state) { adopt(res.state, false); setSave('saved'); paint(); return true; }
  if (res.error === 'closed') { finish(S.used); return true; }
  if (res.error === 'signed_out') { leave(); return true; }
  return false;
}

function adopt(state, useCopy) {
  S.open = state;
  S.entries = structuredClone(state.entries || {});
  S.dirty = false;
  if (useCopy) {
    try {
      const c = JSON.parse(disk.get(copyKey()) || 'null');
      if (c && c.cp === state.cp && c.revision === state.revision) {
        S.entries = { ...S.entries, ...c.entries };
        S.dirty = JSON.stringify(S.entries) !== JSON.stringify(state.entries);
      }
    } catch {}
  }
}

const saveDraft = () => queue(async () => {
  if (!S.open || !S.dirty || S.screen !== 'shift') return;
  setSave('saving');
  const sent = JSON.stringify(S.entries);
  const res = await api('save', { token: S.token, n: S.open.n, cp: S.open.cp, revision: S.open.revision, entries: S.entries, advance: false, op: uid() });
  if (await refused(res)) return;
  S.open.revision = res.revision;
  S.dirty = JSON.stringify(S.entries) !== sent;
  keepCopy();
  setSave('saved');
});

let idle = null;
function active() {
  clearTimeout(idle);
  if (S.screen === 'shift') idle = setTimeout(() => saveDraft(), IDLE_MS);
}
['input', 'change', 'click', 'keydown'].forEach((e) => document.addEventListener(e, active, { passive: true }));
window.addEventListener('online', () => { if (S.dirty) saveDraft(); });

function change(k, v, redraw = false) {
  S.entries[k] = v;
  S.dirty = true;
  keepCopy();
  if (redraw) paintMain();
}

function ask(text, yes, no) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'dialog', 'aria-label': text },
      h('p', {}, text),
      h('div', { class: 'dialog-actions' },
        no && h('button', { class: 'btn', type: 'button', onclick: () => done(false) }, no),
        h('button', { class: 'btn primary', type: 'button', onclick: () => done(true) }, yes)));
    function done(v) { d.close(); d.remove(); resolve(v); }
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    document.body.append(d);
    d.showModal();
  });
}
function viewer(att) {
  const d = h('dialog', { class: 'dialog viewer', 'aria-label': att.name },
    h('div', { class: 'viewer-head' }, h('span', { class: 'mono' }, att.name),
      h('button', { class: 'btn icon', type: 'button', 'aria-label': 'Close', onclick: () => { d.close(); d.remove(); } }, icon('x'))),
    img(att.full, att.alt, 'viewer-img'));
  d.addEventListener('cancel', () => d.remove());
  document.body.append(d);
  d.showModal();
}
function toast(text) {
  const t = h('div', { class: 'toast' }, icon('clock'), h('span', {}, text));
  toasts.append(t);
  setTimeout(() => t.remove(), 4500);
}

function leave(note = '') {
  dropToken();
  Object.assign(S, { screen: 'signin', token: null, open: null, entries: {}, dirty: false, note, busy: false, seen: new Set(), save: 'saved', briefTab: 'brief' });
  paint();
}
const dropToken = () => tab.del('asopo.t');

function enter(res) {
  S.token = res.token || S.token;
  S.first = res.first || S.first;
  S.used = res.used;
  tab.set('asopo.t', S.token);
  if (res.open) { adopt(res.open, true); startShift(); } else { S.screen = 'briefing'; paint(); }
}

function startShift() {
  S.screen = 'shift';
  S.view = phone.matches ? 'inbox' : 'workspace';
  S.inboxTab = 'q';
  S.sel = null;
  S.drawer = false;
  S.scroll = {};
  S.seen = new Set(S.open.content.points.slice(0, -1).flatMap((p) => p.inbox.map((m) => m.id)));
  setSaveQuiet('saved');
  active();
  paint();
}
const setSaveQuiet = (v) => { S.save = v; };

function finish(used) {
  dropCopy();
  dropToken();
  Object.assign(S, { screen: 'end', used, open: null, token: null, busy: false });
  clearTimeout(idle);
  paint();
}

async function signin(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  const res = await api('start', { action: 'signin', name: form.elements.namedItem('name').value, email: form.elements.namedItem('email').value });
  button.disabled = false;
  const note = form.querySelector('.form-note');
  if (res.offline) { note.textContent = NOTICES.offline; return; }
  if (res.error) { note.textContent = NOTICES[res.error] || NOTICES.offline; return; }
  enter(res);
}

async function begin() {
  if (!(await ask(NOTICES.start, 'Start shift', 'Not yet'))) return;
  const res = await api('start', { action: 'begin', token: S.token });
  if (res.offline) { S.note = NOTICES.offline; paint(); return; }
  if (res.error === 'used_up') { leave(NOTICES.used_up); return; }
  if (await refused(res)) return;
  S.used = res.used;
  S.note = '';
  adopt(res.open, false);
  startShift();
  toast('Clocked in 08:00 WAT');
}

async function logout() {
  if (S.screen !== 'shift') { leave(); return; }
  if (!(await ask(NOTICES.logout, 'Log out', 'Stay'))) return;
  await close('logout');
}

const close = (source) => queue(async () => {
  if (!S.open) return;
  setSave('saving');
  S.busy = true;
  paint();
  const res = await api('submit', { token: S.token, n: S.open.n, cp: S.open.cp, revision: S.open.revision, entries: S.entries, source, op: uid() });
  S.busy = false;
  if (await refused(res)) { paint(); return; }
  if (!res.done) { setSave('waiting'); paint(); return; }
  setSave('sent');
  finish(res.used);
});

async function reset() {
  if (S.open.resetUsed) return;
  if (!(await ask(NOTICES.reset, 'Reset shift', 'Cancel'))) return;
  await queue(async () => {
    setSave('saving');
    const res = await api('reset', { token: S.token, n: S.open.n, revision: S.open.revision, op: uid() });
    if (await refused(res)) return;
    dropCopy();
    adopt(res.state, false);
    startShift();
    toast('Clocked in 08:00 WAT');
  });
}

const gateOpen = (g) => !g || !!S.entries[g.k];
const shown = (when) => !when || when.in.includes(S.entries[when.k]);
const filled = (v) => (Array.isArray(v) ? v.length > 0 : String(v ?? '').trim() !== '');

const rankOptions = (b) => b.opts.filter(([v]) => !b.extra || v !== b.extra.id || shown(b.extra.when));
const rankValue = (b) => (S.entries[b.k] || []).filter((v) => rankOptions(b).some(([o]) => o === v));

function blanks() {
  const out = [];
  const walk = (b, prefix) => {
    if (Array.isArray(b)) return b.forEach((x) => walk(x, prefix));
    if (b.t === 'group') {
      if (!gateOpen(b.gate)) { out.push(b.title); return; }
      return walk(b.blocks, prefix);
    }
    if (b.t === 'case') { if (shown(b.when)) walk(b.blocks, `${b.ref}: `); return; }
    if (b.blocks) return walk(b.blocks, prefix);
    const need = (k, label) => { if (!filled(S.entries[k])) out.push(prefix + label); };
    if (b.t === 'one' || b.t === 'pick' || b.t === 'many' || b.t === 'time' || b.t === 'num' || b.t === 'text') need(b.k, b.label);
    else if (b.t === 'rank') { if (rankValue(b).length < rankOptions(b).length) out.push('Today’s work order'); }
    else if (b.t === 'nums') b.items.forEach(([k, l]) => need(k, `${b.label}, ${l}`));
    else if (b.t === 'daytime') { if (!filled(S.entries[b.k]) || !filled(S.entries[b.k2])) out.push(b.label); }
    else if (b.t === 'lines') b.rows.forEach(([k, l]) => need(k, l.replace(/\.$/, '')));
    else if (b.t === 'tick') {
      need(b.k, 'Clock critical items');
      b.opts.filter(([v]) => (S.entries[b.k] || []).includes(v)).forEach(([, l, k]) => need(k, `${l}, time`));
    }
  };
  walk(S.open.content.form, '');
  return out;
}

async function confirmBlanks() {
  const list = blanks();
  if (!list.length) return true;
  return ask(`Still blank: ${list.join('; ')}.`, 'Log anyway', 'Go back');
}

async function carryOn() {
  if (S.busy || !(await confirmBlanks())) return;
  await queue(async () => {
    S.busy = true;
    setSave('saving');
    paintMain();
    const op = S.pendingOp || (S.pendingOp = uid());
    const res = await api('save', { token: S.token, n: S.open.n, cp: S.open.cp, revision: S.open.revision, entries: S.entries, advance: true, op });
    S.busy = false;
    if (await refused(res)) { if (!res.offline) S.pendingOp = null; paintMain(); return; }
    S.pendingOp = null;
    dropCopy();
    adopt(res.state, false);
    S.view = phone.matches ? 'inbox' : 'workspace';
    S.sel = null;
    S.scroll = {};
    const fresh = S.open.content.points.at(-1).inbox;
    S.inboxTab = ['q', 't', 'p', 'a'].find((t) => fresh.some((m) => m.tab === t)) || 'q';
    setSaveQuiet('saved');
    paint();
    document.querySelectorAll('.pane').forEach((p) => { p.scrollTop = 0; });
  });
}

async function signOff() {
  if (S.busy || !(await confirmBlanks())) return;
  if (!(await ask(NOTICES.submit, 'Sign off', 'Stay'))) return;
  await close('submit');
}

const TABS = [['q', 'Queues'], ['t', 'Team'], ['p', 'Phone'], ['a', 'Activity']];
const messages = () => S.open.content.points.flatMap((p) => p.inbox);
const minutes = (time) => {
  const [h, m] = time.match(/\d{2}:\d{2}/g).at(-1).split(':').map(Number);
  return h * 60 + m - (time.startsWith('Monday') ? 1440 : 0);
};
const inTab = (t) => messages().filter((m) => m.tab === t || m.also === t).sort((a, b) => minutes(b.time) - minutes(a.time));
const unseen = (t) => inTab(t).filter((m) => !S.seen.has(m.id)).length;
const timeText = (m) => (m.time.includes(' ') ? m.time : `${m.time} WAT`);
const stamp = (m) => h('time', { class: 'mono' }, timeText(m));
const ref = (r) => h('span', { class: 'ref mono' }, r);
const badge = (b) => h('span', { class: `sla sla-${b.tone}` }, icon('clock'), b.text);
const sender = (m, tone) => h('div', { class: 'who' }, avatar(m.from, tone), h('strong', {}, m.from));
const orgMark = (o) => o && img(CLIENTS[o].mark, CLIENTS[o].short, 'org-mark', { width: 28, height: 28 });

const attachment = (a) => (a.thumb
  ? h('button', { class: 'attach photo', type: 'button', onclick: (e) => { e.stopPropagation(); viewer(a); } }, img(a.thumb, a.alt, 'thumb', { width: 120, height: 90 }), h('span', { class: 'mono' }, a.name))
  : h('span', { class: 'attach' }, icon('paperclip'), h('span', { class: 'mono' }, a.name)));

function ctxBlock(ctx) {
  return h('div', { class: 'ctx-block' },
    ctx.product && img(ctx.product.src, ctx.product.alt, 'product', { width: 80, height: 80 }),
    h('dl', {}, ctx.rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
    ctx.related && [h('h4', {}, 'Recent cases'), h('ul', { class: 'related' }, ctx.related.map(([r, t]) => h('li', {}, ref(r), ' ', t)))]);
}

function messageBody(m) {
  if (m.k === 'email') {
    return [
      h('div', { class: 'msg-head' }, sender(m, 'client'), orgMark(m.org)),
      h('div', { class: 'meta' }, m.ref && ref(m.ref), h('span', { class: 'chan' }, icon('envelope-simple'), 'Email'), stamp(m), m.local && h('span', { class: 'mono soft' }, `(${m.local})`)),
      (m.to || m.addr) && h('p', { class: 'addr' }, m.to ? `To ${m.to}` : m.addr),
      h('h3', {}, m.subject),
      m.body.map((p) => h('p', { class: 'body' }, p)),
      m.sig && h('p', { class: 'sig' }, m.sig.map((l) => [l, h('br', {})])),
      m.att && h('div', { class: 'attachments' }, m.att.map(attachment)),
      m.flag && h('p', { class: 'flag' }, icon('envelope-open'), m.flag),
      m.badge && badge(m.badge),
    ];
  }
  if (m.k === 'chat') {
    return [
      h('div', { class: 'msg-head' }, sender(m, 'client'), orgMark(m.org)),
      h('div', { class: 'meta' }, ref(m.ref), h('span', { class: 'chan' }, icon(m.channel === 'In app chat' ? 'device-mobile' : 'chat-circle-dots'), m.channel), stamp(m)),
      h('p', { class: 'bubble' }, m.body),
    ];
  }
  if (m.k === 'team') {
    const p = PEOPLE[m.from];
    const internal = m.id !== 't0';
    return [
      h('div', { class: 'who' }, avatar(p.name, p.tone), h('span', {}, h('strong', {}, p.name), h('small', {}, p.role)), stamp(m)),
      h('div', { class: internal ? 'bubble internal' : 'bubble' }, internal && h('span', { class: 'internal-tag' }, icon('lock-simple'), 'Internal'), h('p', {}, m.body)),
    ];
  }
  if (m.k === 'phone') {
    return [
      h('div', { class: 'phone-head' }, icon('device-mobile'), h('span', {}, 'Your phone'), h('span', { class: 'soft' }, m.app), stamp(m)),
      h('strong', {}, m.from), m.to && h('p', { class: 'addr' }, m.to),
      h('p', { class: 'body' }, m.body),
      m.tag && h('span', { class: 'tag' }, m.tag),
    ];
  }
  if (m.k === 'activity') return [h('div', { class: 'activity' }, stamp(m), h('p', {}, m.text))];
  if (m.k === 'watch') {
    return [h('div', { class: 'meta' }, img('asopo-mark.svg', '', 'org-mark', { width: 24, height: 24 }), h('strong', {}, m.title), icon(m.icon), stamp(m)), h('p', { class: 'body' }, m.body)];
  }
  if (m.k === 'batch') {
    return [
      h('div', { class: 'msg-head' }, h('h3', {}, m.title), orgMark(m.org)),
      h('div', { class: 'meta' }, h('span', { class: 'chan' }, icon('tray'), m.sub), stamp(m)),
      h('details', { class: 'batch', onclick: (e) => e.stopPropagation() }, h('summary', {}, 'Open the list'),
        h('ul', {}, m.items.map(([who, amount]) => h('li', {}, h('span', {}, who), h('span', { class: 'mono' }, amount), h('span', { class: 'pill new' }, icon('sparkle'), 'New'))))),
    ];
  }
  if (m.k === 'hotline') {
    return [
      h('div', { class: 'msg-head' }, h('div', { class: 'who' }, h('span', { class: 'avatar call' }, icon('phone-call')), h('strong', {}, m.from)), orgMark(m.org)),
      h('div', { class: 'meta' }, ref(m.ref), h('span', { class: 'chan' }, 'Hotline log'), stamp(m)),
      h('p', { class: 'body' }, m.body),
      h('p', { class: 'addr' }, m.logged),
    ];
  }
  if (m.k === 'notebook') return [h('div', { class: 'meta' }, icon('note-pencil'), h('span', {}, 'Your notebook'), stamp(m)), h('p', { class: 'hand' }, m.body)];
  if (m.k === 'band') return [icon('plug'), h('span', {}, m.text)];
  if (m.k === 'panel') return [helpdeskPanel(m)];
  return [];
}

function helpdeskPanel(m) {
  return h('div', { class: 'helpdesk' },
    h('div', { class: 'helpdesk-head' }, img(CLIENTS[m.org].logo, CLIENTS[m.org].name, 'logo'), h('div', {}, h('h3', {}, m.title), h('p', { class: 'soft' }, m.sub))),
    m.tables.map((t) => h('table', { class: 'data' },
      t.caption && h('caption', {}, t.caption),
      h('thead', {}, h('tr', {}, t.head.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, t.rows.map((r) => h('tr', {}, r.map((c) => h('td', { class: c.match(/^[A\d][\d:, A]*$/) ? 'mono' : '' }, c))))))));
}

function card(m, full) {
  const fresh = !S.seen.has(m.id);
  if (m.k === 'band') return h('li', { class: 'band' }, messageBody(m));
  if (m.k === 'panel' && !full) {
    return h('li', { class: 'msg panel-link' }, h('button', { type: 'button', class: 'open-panel', onclick: () => select(m.id, 'message') },
      orgMark(m.org), h('span', {}, h('strong', {}, m.title), h('small', {}, m.sub)), icon('caret-right')));
  }
  return h('li', { class: `msg msg-${m.k}${S.sel === m.id ? ' selected' : ''}${fresh ? ' fresh' : ''}`, tabindex: '0', 'data-id': m.id,
    onclick: () => select(m.id), onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) select(m.id); } },
    fresh && h('span', { class: 'dot', title: 'New' }),
    messageBody(m),
    m.ctx && h('details', { class: 'inline-ctx', onclick: (e) => e.stopPropagation() }, h('summary', {}, 'Details'), ctxBlock(m.ctx)));
}

const mainTop = () => { const el = root.querySelector('main.main'); if (el) S.scroll[S.view] = el.scrollTop; };
const restoreTop = () => { const el = root.querySelector('main.main'); if (el) el.scrollTop = S.scroll[S.view] || 0; };

function select(id, view) {
  S.sel = id;
  S.seen.add(id);
  if (view) { mainTop(); S.view = view; S.scroll[view] = 0; }
  document.querySelectorAll('.msg').forEach((el) => {
    el.classList.toggle('selected', el.dataset.id === id);
    if (el.dataset.id === id) { el.classList.remove('fresh'); el.querySelector('.dot')?.remove(); }
  });
  if (view) { paintMain(); restoreTop(); }
  paintContext();
  if (!wide.matches && !phone.matches && !view && messages().find((m) => m.id === id)?.ctx) { S.drawer = true; paintContext(); }
}

function inboxPane() {
  const list = inTab(S.inboxTab);
  const el = h('section', { class: 'inbox pane', 'aria-label': 'Inbox' },
    h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([k, label]) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(S.inboxTab === k), class: 'tab',
      onclick: () => { inTab(S.inboxTab).forEach((m) => S.seen.add(m.id)); S.inboxTab = k; paintInbox(); },
    }, label, unseen(k) > 0 && k !== S.inboxTab && h('span', { class: 'count' }, unseen(k))))),
    h('ol', { class: 'msgs' }, list.map((m) => card(m, false))));
  return el;
}

function contextPane() {
  const m = messages().find((x) => x.id === S.sel);
  const org = m?.org;
  const c = org && CLIENTS[org];
  const pick = (name) => c.rows.find(([k]) => k === name);
  return h('aside', { class: `context pane${S.drawer ? ' drawer-open' : ''}`, 'aria-label': 'Context' },
    h('div', { class: 'context-head' }, h('h2', {}, m?.ctx?.title || c?.short || 'Context'),
      h('button', { class: 'btn icon drawer-close', type: 'button', 'aria-label': 'Close', onclick: () => { S.drawer = false; paintContext(); } }, icon('x'))),
    !m && h('p', { class: 'empty' }, 'Select a message to see its client and case.'),
    m?.ctx && ctxBlock(m.ctx),
    c && h('div', { class: 'ctx-client' },
      h('div', { class: `brand-band client-${org}` }, img(c.mark, '', 'org-mark', { width: 28, height: 28 }), h('strong', {}, c.name)),
      h('dl', {}, ['Service targets and clocks', 'Approvals', 'Escalation contacts'].map((k) => [h('dt', {}, k), h('dd', {}, pick(k)[1])]))));
}

function clientsView() {
  const c = CLIENTS[S.client];
  return h('div', { class: 'ref-view' },
    h('h1', {}, 'Clients'),
    h('div', { class: 'tabs', role: 'tablist' }, Object.entries(CLIENTS).map(([k, x]) => h('button', {
      type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(S.client === k),
      onclick: () => { S.client = k; if (S.screen === 'shift') paintMain(); else paint(); },
    }, img(x.mark, '', 'org-mark', { width: 22, height: 22 }), x.short))),
    h('article', { class: 'panel profile' },
      h('header', { class: `brand-band client-${S.client}` }, h('span', { class: 'logo-plate' }, img(c.logo, c.name, 'logo')), h('span', {}, c.place)),
      h('dl', {}, c.rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))));
}

function playbookView() {
  const cp = S.open?.cp || 1;
  const rows = [...Object.values(PEOPLE), { name: S.first, role: 'Remote Support Operator', hours: '08:00 to 17:00', tone: 'operator' }];
  return h('div', { class: 'ref-view' },
    h('h1', {}, PLAYBOOK.title),
    h('article', { class: 'panel' }, h('dl', {}, PLAYBOOK.rules.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
    h('article', { class: 'panel' }, h('h2', {}, 'Team directory'),
      h('ul', { class: 'people' }, rows.map((p) => {
        const online = p.tone !== 'kemi' || cp >= 5;
        return h('li', {}, avatar(p.name, p.tone),
          h('span', {}, h('strong', {}, p.name), h('small', {}, p.role)),
          h('span', { class: 'mono soft' }, p.hours),
          h('span', { class: `presence ${online ? 'on' : 'away'}` }, online ? 'Online' : 'Away'));
      }))));
}

const choiceList = (b, multi) => h('fieldset', { class: 'field' },
  h('legend', {}, b.label),
  h('div', { class: 'choices' }, b.opts.map(([v, label]) => {
    const cur = S.entries[b.k];
    const on = multi ? (cur || []).includes(v) : cur === v;
    return h('label', { class: 'choice' },
      h('input', {
        type: multi ? 'checkbox' : 'radio', name: b.k, value: v, checked: on,
        onchange: (e) => {
          if (multi) {
            const set = new Set(S.entries[b.k] || []);
            if (e.target.checked) set.add(v); else set.delete(v);
            change(b.k, [...set]);
          } else {
            change(b.k, v, b.k === 'f01');
            if (b.k === 'f01') document.querySelector(`input[name="f01"][value="${v}"]`)?.focus({ preventScroll: true });
          }
        },
      }),
      h('span', {}, label));
  })));

const tidyTime = (s) => {
  const m = /^(\d{1,2})[:.h ]?(\d{2})$/.exec(s.trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : s.trim();
};
const timeInput = (k, label) => h('span', { class: 'affix' },
  h('input', {
    type: 'text', inputmode: 'numeric', maxlength: '5', class: 'mono short', id: `i-${k}`, value: S.entries[k] || '', 'aria-label': label, autocomplete: 'off',
    oninput: (e) => change(k, e.target.value),
    onblur: (e) => { e.target.value = tidyTime(e.target.value); if (e.target.value !== (S.entries[k] || '')) change(k, e.target.value); },
  }),
  h('span', { class: 'suffix' }, 'WAT'));
const numInput = (k, label, unit, dec) => h('span', { class: 'affix' },
  h('input', {
    type: 'text', inputmode: dec ? 'decimal' : 'numeric', maxlength: '6', class: 'mono short', id: `i-${k}`, value: S.entries[k] || '', 'aria-label': label, autocomplete: 'off',
    oninput: (e) => change(k, e.target.value.replace(',', '.').trim()),
  }),
  h('span', { class: 'suffix' }, unit));

function block(b) {
  switch (b.t) {
    case 'group':
      return h('section', { class: 'panel group' },
        h('header', {}, h('h2', {}, b.title), b.sub && h('span', { class: 'soft mono' }, b.sub)),
        gateOpen(b.gate) ? b.blocks.map(block) : h('p', { class: 'gate' }, icon('info'), b.gate.note));
    case 'case':
      if (!shown(b.when)) return null;
      return h('article', { class: 'case' },
        h('header', {}, orgMark(b.org), ref(b.ref), h('h3', {}, b.title)),
        b.blocks.map(block));
    case 'one': return choiceList(b, false);
    case 'many': return choiceList(b, true);
    case 'pick':
      return h('div', { class: 'field pick' }, h('label', { for: `i-${b.k}` }, b.label),
        h('select', { id: `i-${b.k}`, onchange: (e) => change(b.k, e.target.value) },
          h('option', { value: '' }, 'Choose'),
          b.opts.map(([v, label]) => h('option', { value: v, selected: S.entries[b.k] === v }, label))));
    case 'time': return h('div', { class: 'field inline' }, h('label', { for: `i-${b.k}` }, b.label), timeInput(b.k, b.label));
    case 'num': return h('div', { class: 'field inline' }, h('label', { for: `i-${b.k}` }, b.label), numInput(b.k, b.label, b.unit, b.dec));
    case 'nums':
      return h('fieldset', { class: 'field' }, h('legend', {}, b.label),
        h('div', { class: 'quad' }, b.items.map(([k, label]) => h('div', {}, h('label', { for: `i-${k}` }, label), numInput(k, label, 'cases')))));
    case 'daytime':
      return h('fieldset', { class: 'field' }, h('legend', {}, b.label),
        h('div', { class: 'daytime' },
          h('select', { 'aria-label': 'Day', onchange: (e) => change(b.k, e.target.value) },
            h('option', { value: '' }, 'Day'),
            b.days.map(([v, label]) => h('option', { value: v, selected: S.entries[b.k] === v }, label))),
          timeInput(b.k2, 'Time')));
    case 'rank': {
      const order = rankValue(b);
      return h('fieldset', { class: 'field' }, h('legend', {}, b.label),
        h('div', { class: 'rank' }, rankOptions(b).map(([v, label]) => {
          const at = order.indexOf(v);
          return h('button', {
            type: 'button', class: 'rank-item', 'aria-pressed': String(at >= 0), 'data-rank': v,
            onclick: () => {
              change(b.k, at >= 0 ? order.filter((x) => x !== v) : [...order, v], true);
              document.querySelector(`[data-rank="${v}"]`)?.focus();
            },
          }, h('span', { class: 'rank-no mono' }, at >= 0 ? at + 1 : ''), h('span', {}, label));
        })),
        order.length > 0 && h('button', { type: 'button', class: 'link', onclick: () => change(b.k, [], true) }, 'Clear order'));
    }
    case 'table':
      return h('table', { class: 'data' }, h('caption', {}, b.caption),
        h('thead', {}, h('tr', {}, b.head.map((c) => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, b.rows.map((r) => h('tr', {}, r.map((c, i) => h('td', { class: i === 2 ? 'mono num' : '' }, c))))));
    case 'info': return h('dl', { class: 'facts' }, b.rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', { class: 'mono' }, v))));
    case 'text':
      return h('div', { class: 'composer' },
        h('label', { for: `i-${b.k}` }, b.label),
        b.to && h('p', { class: 'to' }, h('span', {}, 'To'), h('strong', {}, b.to)),
        h('textarea', { id: `i-${b.k}`, rows: '4', maxlength: '1500', 'aria-describedby': `h-${b.k}`, oninput: (e) => change(b.k, e.target.value) }, S.entries[b.k] || ''),
        h('p', { class: 'hint', id: `h-${b.k}` }, b.hint));
    case 'tick': {
      const cur = S.entries[b.k] || [];
      return h('fieldset', { class: 'field' }, h('legend', {}, b.label),
        h('div', { class: 'choices' }, b.opts.map(([v, label, tk]) => h('div', { class: 'tick-row' },
          h('label', { class: 'choice' },
            h('input', {
              type: 'checkbox', value: v, checked: cur.includes(v), 'data-tick': v,
              onchange: (e) => {
                const set = new Set(S.entries[b.k] || []);
                if (e.target.checked) set.add(v); else set.delete(v);
                change(b.k, [...set], true);
                document.querySelector(`[data-tick="${v}"]`)?.focus();
              },
            }),
            h('span', {}, label)),
          cur.includes(v) && timeInput(tk, `${label}, time`)))));
    }
    case 'lines':
      return h('div', { class: 'lines' }, b.label && h('p', { class: 'lines-label' }, b.label),
        b.rows.map(([k, label]) => h('fieldset', { class: 'line' }, h('legend', {}, label),
          h('div', { class: 'seg' }, b.opts.map(([v, text]) => h('label', {},
            h('input', { type: 'radio', name: k, value: v, checked: S.entries[k] === v, onchange: () => change(k, v) }),
            h('span', {}, text)))))));
    case 'panel': {
      const m = messages().find((x) => x.id === b.id);
      return helpdeskPanel(m);
    }
    case 'report':
      return h('article', { class: 'document report' },
        h('header', { class: 'letterhead' }, img('asopo-logo.svg', 'Asopo Remote Services', 'logo'),
          h('div', {}, h('span', { class: 'soft' }, 'Prepared for'), img(CLIENTS[b.client].logo, CLIENTS[b.client].name, 'logo'))),
        h('h2', {}, b.title), h('p', { class: 'soft' }, b.sub),
        b.blocks.map(block), h('footer', {}, b.foot));
    case 'record':
      return h('article', { class: 'document record' },
        h('header', { class: 'letterhead' }, img('asopo-logo.svg', 'Asopo Remote Services', 'logo'),
          h('div', {}, h('h2', {}, b.title), h('p', { class: 'soft' }, b.sub.replace('{first}', S.first)))),
        b.blocks.map(block),
        S.open.cp === 6 && h('div', { class: 'signatures' },
          h('p', {}, h('span', {}, 'From'), h('strong', {}, S.first), h('span', { class: 'mono soft' }, '16:55 WAT')),
          h('p', {}, h('span', {}, 'To'), h('strong', {}, 'Kemi Lawal'), h('span', { class: 'mono soft' }, 'Read back 16:55 WAT'))));
    case 'band': return h('h3', { class: 'section-band' }, b.title);
    case 'fixed': return h('p', { class: 'fixed' }, b.text);
    case 'pending': return h('p', { class: 'pending' }, b.text);
    default: return null;
  }
}

function workspaceView() {
  const cp = S.open.cp;
  const point = S.open.content.points.at(-1);
  return h('div', { class: 'workspace' },
    h('div', { class: 'page-head' }, h('h1', {}, point.name), h('span', { class: 'mono soft' }, `Tuesday ${point.time} WAT`)),
    S.open.content.form.map(block),
    h('div', { class: 'continue' },
      cp < 6
        ? h('button', { type: 'button', class: 'btn primary wide', disabled: S.busy, onclick: carryOn }, 'Continue')
        : h('button', { type: 'button', class: 'btn primary wide', disabled: S.busy, onclick: signOff }, 'Submit and log out')));
}

function messageView() {
  const m = messages().find((x) => x.id === S.sel);
  if (!m) return h('div', { class: 'ref-view' }, h('h1', {}, 'Inbox'), h('p', { class: 'empty' }, 'Select a message from the list.'));
  return h('div', { class: 'ref-view' }, h('ol', { class: 'msgs solo' }, card(m, true)));
}

function timeline() {
  const cp = S.open.cp;
  return h('ol', { class: 'timeline', 'aria-label': 'Shift timeline' }, S.open.content.timeline.map((p) => h('li', {
    class: p.n < cp ? 'done' : p.n === cp ? 'now' : 'later', 'aria-current': p.n === cp ? 'step' : undefined,
  }, h('span', { class: 'node' }, p.n < cp && icon('check')), h('span', { class: 'mono' }, p.time), h('span', { class: 'label' }, p.name))));
}

const skyline = () => h('svg', { class: 'roofs', viewBox: '0 0 1200 40', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
  h('path', { class: 'far', d: 'M0 40V26l40-9 46 9V22l30-8 34 8v6l52-12 60 12V20l26-6 28 6v8l70-14 66 14V23l34-7 40 7v5l58-11 52 11V19l30-7 36 7v9l64-13 70 13V24l38-8 44 8v4l56-10 58 10V21l32-7 30 7v7l48-9 46 9V40z' }),
  h('path', { class: 'near', d: 'M0 40v-6l70-11 62 11v-4l40-7 44 7v5l90-13 82 13v-6l36-6 40 6v7l96-14 88 14v-5l44-8 50 8v4l84-12 78 12v-6l38-6 42 6v6l80-11 70 11v-3l34-6 40 6 52-5v12z' }));

const NAV = [['inbox', 'Inbox', 'tray'], ['workspace', 'Workspace', 'squares-four'], ['clients', 'Clients', 'buildings'], ['playbook', 'Playbook', 'book-open']];
function go(view) {
  mainTop();
  if (view === 'inbox' && !phone.matches) { S.view = 'message'; if (!S.sel) S.sel = inTab(S.inboxTab).find((m) => m.k !== 'band')?.id || null; } else S.view = view;
  S.drawer = false;
  paint();
  restoreTop();
}
const navButton = ([v, label, ic]) => {
  const on = S.view === v || (v === 'inbox' && S.view === 'message');
  const fresh = v === 'inbox' && ['q', 't', 'p', 'a'].some((t) => unseen(t) > 0);
  return h('button', { type: 'button', class: `nav-${v}`, 'aria-current': on ? 'page' : undefined, onclick: () => go(v) },
    icon(on ? `${ic}-fill` : ic), h('span', {}, label), fresh && h('i', { class: 'dot' }));
};
const resetButton = (cls) => h('button', { type: 'button', class: cls, 'aria-label': 'Reset', disabled: S.open.resetUsed || S.busy, onclick: reset }, icon('arrow-counter-clockwise'), h('span', {}, 'Reset'));

function mainContent() {
  if (S.view === 'clients') return clientsView();
  if (S.view === 'playbook') return playbookView();
  if (S.view === 'message') return messageView();
  return workspaceView();
}

function shiftScreen() {
  const last = S.open.cp === 6;
  const onPhone = phone.matches;
  return h('div', { class: 'app', 'data-sky': S.open.content.sky, 'data-view': S.view },
    h('a', { class: 'skip', href: '#main' }, 'Skip to content'),
    h('header', { class: 'sky' },
      h('div', { class: 'brand' }, img('asopo-logo-light.svg', 'Asopo Remote Services', 'logo'), h('span', { class: 'desk' }, 'Desk')),
      timeline(),
      h('div', { class: 'actions' },
        saveBadge(),
        resetButton('btn ghost top-reset'),
        h('button', { type: 'button', class: 'btn ghost', disabled: S.busy, 'aria-label': 'Log out', onclick: logout }, icon('sign-out'), h('span', {}, 'Log out')),
        last && h('button', { type: 'button', class: 'btn light', disabled: S.busy, onclick: signOff }, 'Submit and log out')),
      skyline()),
    h('nav', { class: 'rail', 'aria-label': 'Sections' }, NAV.map(navButton)),
    (!onPhone || S.view === 'inbox') && inboxPane(),
    (!onPhone || S.view !== 'inbox') && h('main', { id: 'main', class: 'main pane', tabindex: '-1' }, mainContent()),
    !onPhone && contextPane(),
    h('nav', { class: 'dock', 'aria-label': 'Sections' }, NAV.map(navButton), resetButton('nav-reset')));
}

const scene = (name, alt) => h('picture', { class: 'scene' },
  h('source', { media: '(max-width: 800px)', srcset: `/img/${name}-750.webp` }),
  img(`${name}.webp`, alt, '', { width: 1536, height: 960 }));

function signinScreen() {
  return h('div', { class: 'entry' },
    scene('asopo-desk-dawn', 'Home office desk at dawn'),
    h('main', { class: 'entry-card' },
      img('asopo-logo.svg', 'Asopo Remote Services', 'logo big'),
      h('h1', {}, 'Asopo Desk'),
      h('form', { onsubmit: signin, novalidate: true },
        h('label', {}, 'Name', h('input', { name: 'name', type: 'text', autocomplete: 'name', required: true, maxlength: '80' })),
        h('label', {}, 'Email', h('input', { name: 'email', type: 'email', autocomplete: 'email', required: true, maxlength: '120' })),
        h('p', { class: 'form-note', role: 'alert' }, S.note),
        h('button', { class: 'btn primary wide', type: 'submit' }, 'Sign in'))));
}

function briefingScreen() {
  const p = PEOPLE[BRIEFING.from];
  const view = S.briefTab === 'clients' ? clientsView() : S.briefTab === 'playbook' ? playbookView() : h('div', { class: 'brief' },
    h('article', { class: 'panel' },
      h('div', { class: 'who' }, avatar(p.name, p.tone), h('span', {}, h('strong', {}, p.name), h('small', {}, p.role)), h('time', { class: 'mono' }, BRIEFING.when)),
      h('div', { class: 'bubble' }, h('p', {}, BRIEFING.body))),
    h('button', { class: 'btn primary wide', type: 'button', onclick: begin }, 'Start shift'),
    h('p', { class: 'attempts' }, `Attempts used: ${S.used} of 3`),
    S.note && h('p', { class: 'form-note', role: 'alert' }, S.note));
  return h('div', { class: 'entry briefing' },
    scene('asopo-desk-dawn', 'Home office desk at dawn'),
    h('main', { class: 'entry-card wide-card' },
      h('div', { class: 'entry-head' }, img('asopo-logo.svg', 'Asopo Remote Services', 'logo'),
        h('button', { type: 'button', class: 'btn', onclick: logout }, icon('sign-out'), h('span', {}, 'Log out'))),
      h('div', { class: 'tabs', role: 'tablist' }, [['brief', 'Morning briefing'], ['clients', 'Clients'], ['playbook', 'Playbook']].map(([k, label]) => h('button', {
        type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(S.briefTab === k), onclick: () => { S.briefTab = k; paint(); },
      }, label))),
      view));
}

function endScreen() {
  return h('div', { class: 'entry end' },
    scene('asopo-desk-dusk', 'The same desk at dusk with the laptop closed'),
    h('main', { class: 'entry-card' },
      img('asopo-logo.svg', 'Asopo Remote Services', 'logo big'),
      h('h1', {}, `Shift closed. Thanks, ${S.first}.`),
      h('p', {}, `Attempts used: ${S.used} of 3.`),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => leave() }, 'Sign in')));
}

function paint() {
  const make = { signin: signinScreen, briefing: briefingScreen, shift: shiftScreen, end: endScreen }[S.screen];
  const keep = [...document.querySelectorAll('.pane')].map((p) => [p.classList[0], p.scrollTop]);
  root.replaceChildren(make());
  keep.forEach(([c, top]) => { const el = root.querySelector(`.${c}`); if (el) el.scrollTop = top; });
}
function swap(selector, node) {
  const old = root.querySelector(selector);
  if (!old || !node) return paint();
  const top = old.scrollTop;
  old.replaceWith(node);
  node.scrollTop = top;
}
function paintMain() {
  if (S.screen !== 'shift') return paint();
  const y = window.scrollY;
  const main = root.querySelector('main.main');
  if (!main) return paint();
  swap('main.main', h('main', { id: 'main', class: 'main pane', tabindex: '-1' }, mainContent()));
  window.scrollTo(0, y);
}
function paintInbox() { swap('section.inbox', inboxPane()); }
function paintContext() { if (!phone.matches) swap('aside.context', contextPane()); }

phone.addEventListener('change', () => { if (S.screen === 'shift' && !phone.matches && S.view === 'inbox') S.view = 'workspace'; paint(); });
wide.addEventListener('change', () => paint());

async function boot() {
  const token = tab.get('asopo.t');
  if (token) {
    S.token = token;
    const res = await api('start', { action: 'resume', token });
    if (!res.offline && !res.error) { enter(res); return; }
    S.token = null;
    if (res.error) dropToken();
    if (res.offline) S.note = NOTICES.offline;
  }
  paint();
}
boot();
