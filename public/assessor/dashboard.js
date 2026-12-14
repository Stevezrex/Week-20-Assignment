import { exportRecords } from './exports.js';

const root = document.getElementById('root');
const toasts = document.getElementById('toasts');
const CACHE = 'asopo.records';
const MARKS = 'asopo.reviewed';
const TIMES = ['08:00', '12:30', '13:55', '16:30', '16:45', '16:55'];

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let call;
let cache = read(CACHE, { records: {} });
let reviewed = new Set(read(MARKS, []));
const picked = new Set();
const opened = new Set();
const ui = { view: 'all', search: '', format: 'csv', drafts: false, busy: false, fetched: null };

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'checked') el.checked = true;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(3)) {
    if (kid === undefined || kid === null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

function toast(text) {
  const t = h('div', { class: 'toast' }, text);
  toasts.append(t);
  setTimeout(() => t.remove(), 4500);
}

export const when = (iso) => (iso
  ? `${new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))} WAT`
  : '');
const statusText = (a) => (a.status === 'open' ? 'Open' : a.source === 'assessor' ? 'Closed by assessor' : 'Submitted');

function learners() {
  const people = new Map();
  for (const [key, rec] of Object.entries(cache.records)) {
    if (key.startsWith('learner/')) people.set(rec.data.id, { ...rec.data, attempts: [] });
  }
  for (const [key, rec] of Object.entries(cache.records)) {
    if (!key.startsWith('attempt/')) continue;
    const a = rec.data;
    const p = people.get(a.learner);
    if (!p) continue;
    const id = `${a.learner}/${a.n}`;
    const mark = `${cache.assessment}|${id}|${rec.etag}`;
    p.attempts.push({ ...a, id, mark, unread: !reviewed.has(mark), statusText: statusText(a), reached: TIMES[a.cp - 1] });
  }
  const list = [...people.values()];
  list.forEach((p) => p.attempts.sort((a, b) => a.n - b.n));
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

const inView = (a) => ui.view === 'all' || (ui.view === 'open' ? a.status === 'open' : a.status === 'submitted');
function visible() {
  const q = ui.search.trim().toLowerCase();
  return learners().filter((p) => (ui.view === 'all' || p.attempts.some(inView))
    && (!q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || (p.emails || []).some((e) => e.includes(q))));
}

async function refresh(quiet) {
  ui.busy = true;
  paint();
  const known = Object.fromEntries(Object.entries(cache.records).map(([k, r]) => [k, r.etag]));
  const res = await call({ action: 'list', known });
  ui.busy = false;
  if (res.error === 'signed_out') { leave(); return false; }
  if (res.error) { paint(); toast('Waiting for signal'); return false; }
  const records = {};
  for (const key of res.keys) {
    const rec = res.changed[key] || cache.records[key];
    if (rec) records[key] = rec;
  }
  cache = { assessment: res.assessment, title: res.title, max: res.max, fields: res.fields, records };
  write(CACHE, cache);
  ui.fetched = new Date().toISOString();
  const ids = new Set(learners().flatMap((p) => p.attempts.map((a) => a.id)));
  [...picked].forEach((id) => { if (!ids.has(id)) picked.delete(id); });
  paint();
  if (!quiet) toast(`${Object.keys(res.changed).length} new or changed`);
  return true;
}

async function closeAll() {
  if (!(await refresh(true))) return;
  const n = learners().flatMap((p) => p.attempts).filter((a) => a.status === 'open').length;
  if (!n) { toast('No open attempts'); return; }
  const ok = await ask(`${n} open ${n === 1 ? 'attempt' : 'attempts'} will close. Only answers already saved on the server are included. Anyone still in an open shift is signed out of it. This cannot be undone.`, `Close ${n}`);
  if (!ok) return;
  ui.busy = true;
  paint();
  let res = { error: 'offline' };
  try {
    res = await (await fetch('/api/assessor-close-all', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json();
  } catch {}
  ui.busy = false;
  if (res.error === 'signed_out') { leave(); return; }
  if (res.error) { paint(); toast('Waiting for signal'); return; }
  await refresh(true);
  toast(`Closed ${res.closed}`);
}

function ask(text, yes) {
  return new Promise((resolve) => {
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    const d = h('dialog', { class: 'dialog', 'aria-label': text },
      h('p', {}, text),
      h('div', { class: 'dialog-actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => done(false) }, 'Cancel'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => done(true) }, yes)));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    document.body.append(d);
    d.showModal();
  });
}

async function leave() {
  await call({ action: 'logout' });
  try { sessionStorage.removeItem('asopo.a'); } catch {}
  location.reload();
}

function mark(on) {
  const all = learners().flatMap((p) => p.attempts).filter((a) => picked.has(a.id));
  if (!all.length) { toast('Select at least one attempt'); return; }
  all.forEach((a) => (on ? reviewed.add(a.mark) : reviewed.delete(a.mark)));
  write(MARKS, [...reviewed]);
  paint();
}

async function download(people) {
  const chosen = people.map((p) => ({ ...p, attempts: p.attempts.filter((a) => ui.drafts || a.status !== 'open') })).filter((p) => p.attempts.length);
  if (!chosen.length) { toast(ui.drafts ? 'Nothing to export' : 'Nothing to export. Open attempts need Include open drafts.'); return; }
  try {
    await exportRecords(ui.format, chosen, cache);
  } catch {
    toast('The export did not finish. Try again.');
  }
}
const downloadAll = () => download(learners());
const downloadPicked = () => {
  if (!picked.size) { toast('Select at least one attempt'); return; }
  download(learners().map((p) => ({ ...p, attempts: p.attempts.filter((a) => picked.has(a.id)) })));
};

function toggle(ids, on) {
  ids.forEach((id) => (on ? picked.add(id) : picked.delete(id)));
  paint();
}

function attemptCard(p, a) {
  return h('article', { class: `attempt ${a.unread ? 'unread' : 'seen'}` },
    h('header', {},
      h('input', { type: 'checkbox', checked: picked.has(a.id), 'aria-label': `Select ${p.name}, attempt ${a.n}`, 'data-f': `a-${a.id}`, onchange: (e) => toggle([a.id], e.target.checked) }),
      h('h3', {}, `Attempt ${a.n}`),
      a.unread && h('span', { class: 'new' }, 'Unread'),
      h('span', { class: `status ${a.status === 'open' ? 'is-open' : a.source === 'assessor' ? 'is-closed' : 'is-done'}` }, a.statusText),
      a.status === 'submitted' && h('strong', { class: 'result' }, `Server mark ${a.score} of ${cache.max}`),
      h('button', { type: 'button', class: 'btn small', 'data-f': `x-${a.id}`, onclick: () => download([{ ...p, attempts: [a] }]) }, 'Export')),
    h('dl', { class: 'facts-row' },
      [['Started', when(a.startedAt)], a.status === 'submitted' && ['Submitted', when(a.submittedAt)], ['Reached', a.reached], ['Reset', a.resetUsed ? 'Used' : 'Not used'], a.source === 'logout' && ['Ended by', 'Log out']]
        .filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    h('dl', { class: 'written' }, cache.fields.map(([k, label]) => [h('dt', {}, label), h('dd', { class: a.written[k] ? '' : 'blank' }, a.written[k] || 'Blank')])));
}

function learnerRow(p) {
  const shown = p.attempts.filter(inView);
  const ids = shown.map((a) => a.id);
  const all = ids.length > 0 && ids.every((id) => picked.has(id));
  const unread = shown.some((a) => a.unread);
  const isOpen = opened.has(p.id);
  const box = h('input', { type: 'checkbox', checked: all, disabled: !ids.length, 'aria-label': `Select ${p.name}`, 'data-f': `l-${p.id}`, onchange: (e) => toggle(ids, e.target.checked) });
  box.indeterminate = !all && ids.some((id) => picked.has(id));
  const openCount = p.attempts.filter((a) => a.status === 'open').length;
  const done = p.attempts.length - openCount;
  const numbers = ui.view === 'all' ? [1, 2, 3] : shown.map((a) => a.n);
  return h('li', { class: `learner ${unread ? 'unread' : 'seen'}` },
    h('div', { class: 'learner-head' },
      box,
      h('button', { type: 'button', class: 'expand', 'aria-expanded': String(isOpen), 'data-f': `e-${p.id}`, onclick: () => { if (isOpen) opened.delete(p.id); else opened.add(p.id); paint(); } },
        h('span', { class: 'mark', 'aria-hidden': 'true' }),
        h('span', { class: 'who-text' }, h('strong', {}, p.name), h('small', {}, p.email)),
        h('span', { class: 'chips' }, openCount > 0 && h('span', { class: 'status is-open' }, `${openCount} open`), done > 0 && h('span', { class: 'status is-done' }, `${done} submitted`), !p.attempts.length && h('span', { class: 'status' }, 'Not started')),
        h('span', { class: 'chevron', 'aria-hidden': 'true' })),
      h('button', { type: 'button', class: 'btn small', disabled: !p.attempts.length, 'data-f': `p-${p.id}`, onclick: () => download([p]) }, 'Export')),
    isOpen && h('div', { class: 'attempt-list' }, numbers.map((n) => {
      const a = p.attempts.find((x) => x.n === n);
      return a ? attemptCard(p, a) : h('article', { class: 'attempt none' }, h('header', {}, h('h3', {}, `Attempt ${n}`), h('span', { class: 'status' }, 'Not started')));
    })));
}

const count = (label, value) => h('div', { class: 'count-tile' }, h('strong', {}, value), h('span', {}, label));

function paint() {
  const focus = document.activeElement?.dataset?.f;
  const at = document.activeElement?.selectionStart;
  const y = window.scrollY;
  const all = learners();
  const attempts = all.flatMap((p) => p.attempts);
  const rows = visible();
  const shownIds = rows.flatMap((p) => p.attempts.filter(inView).map((a) => a.id));
  root.replaceChildren(h('div', { class: 'board' },
    h('a', { class: 'skip', href: '#records' }, 'Skip to records'),
    h('header', { class: 'board-head' },
      h('img', { src: '/img/asopo-logo-light.svg', alt: 'Asopo Remote Services' }),
      h('h1', {}, cache.title || 'Asopo Desk'),
      h('div', { class: 'board-actions' },
        h('button', { type: 'button', class: 'btn light', disabled: ui.busy, 'data-f': 'refresh', onclick: () => refresh() }, ui.busy ? 'Working' : 'Refresh'),
        h('button', { type: 'button', class: 'btn ghost', disabled: ui.busy, 'data-f': 'close', onclick: closeAll }, 'Close all active attempts'),
        h('button', { type: 'button', class: 'btn ghost', 'data-f': 'out', onclick: leave }, 'Sign out'))),
    h('main', { id: 'records', tabindex: '-1' },
      h('section', { class: 'counts', 'aria-label': 'Totals' },
        count('Registered learners', all.length),
        count('Open attempts', attempts.filter((a) => a.status === 'open').length),
        count('Submitted attempts', attempts.filter((a) => a.status === 'submitted').length)),
      ui.fetched && h('p', { class: 'soft' }, `Updated ${when(ui.fetched)}`),
      h('section', { class: 'tools', 'aria-label': 'Views and actions' },
        h('div', { class: 'tabs', role: 'tablist' }, [['all', 'All learners'], ['open', 'Open attempts'], ['done', 'Submitted attempts']].map(([v, label]) => h('button', {
          type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(ui.view === v), 'data-f': `v-${v}`, onclick: () => { ui.view = v; picked.clear(); paint(); },
        }, label))),
        h('input', { type: 'search', placeholder: 'Search name or email', 'aria-label': 'Search name or email', value: ui.search, 'data-f': 'search', oninput: (e) => { ui.search = e.target.value; paint(); } }),
        h('div', { class: 'bar' },
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: shownIds.length > 0 && shownIds.every((id) => picked.has(id)), 'data-f': 'every', onchange: (e) => toggle(shownIds, e.target.checked) }), `Select all shown (${picked.size} selected)`),
          h('button', { type: 'button', class: 'btn small', 'data-f': 'read', onclick: () => mark(true) }, 'Mark as reviewed'),
          h('button', { type: 'button', class: 'btn small', 'data-f': 'unread', onclick: () => mark(false) }, 'Mark as not reviewed')),
        h('div', { class: 'bar' },
          h('label', { class: 'check' }, 'Format', h('select', { 'data-f': 'format', onchange: (e) => { ui.format = e.target.value; } },
            [['csv', 'CSV'], ['docx', 'DOCX'], ['pdf', 'PDF']].map(([v, label]) => h('option', { value: v, selected: ui.format === v }, label)))),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.drafts, 'data-f': 'drafts', onchange: (e) => { ui.drafts = e.target.checked; } }), 'Include open drafts'),
          h('button', { type: 'button', class: 'btn small', 'data-f': 'all', onclick: downloadAll }, 'Export all'),
          h('button', { type: 'button', class: 'btn small', 'data-f': 'picked', onclick: downloadPicked }, 'Export selected'))),
      rows.length
        ? h('ul', { class: 'learners' }, rows.map(learnerRow))
        : h('p', { class: 'empty' }, all.length ? 'No learners match this view.' : 'No learners yet. Records appear here after the first sign in.'))));
  window.scrollTo(0, y);
  if (focus) {
    const el = root.querySelector(`[data-f="${focus}"]`);
    el?.focus({ preventScroll: true });
    if (el && focus === 'search' && at !== null) el.setSelectionRange(at, at);
  }
}

export async function start(api) {
  call = api;
  try { sessionStorage.setItem('asopo.a', '1'); } catch {}
  if (!document.querySelector('link[data-board]')) document.head.append(h('link', { rel: 'stylesheet', href: '/assessor/dashboard.css', 'data-board': '' }));
  cache.records ||= {};
  cache.fields ||= [];
  await refresh(true);
}
