import { LAST } from './content.mjs';

export const MAX_SCORE = 92;

export const WRITTEN = [
  ['s2_escalation_request', 'Escalation request, 12:30'],
  ['s3_decision_request', 'Message to Ngozi Eze, 13:55'],
  ['s4_report_exceptions', 'Report section E, exceptions and decisions, 16:30'],
  ['s5_c514_note', 'Shift record, C514 in progress, 16:45'],
  ['s6_giver_reply', 'Reply to Kemi Lawal, 16:55'],
];

const val = (a, k) => (a && a[k] !== undefined && a[k] !== null ? a[k] : '');
const list = (a, k) => (Array.isArray(a?.[k]) ? a[k] : []);
const num = (v) => {
  const s = String(v ?? '').trim();
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
};
const time = (v) => {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(String(v ?? '').trim());
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
};

const one = (id, k, key, marks = 1) => ({ id, marks, run: (a) => (val(a, k) === key ? marks : 0) });
const anyOf = (id, k, keys) => ({ id, marks: 1, run: (a) => (keys.includes(val(a, k)) ? 1 : 0) });
const figure = (id, k, ...keys) => ({ id, marks: 1, run: (a) => (keys.includes(num(val(a, k))) ? 1 : 0) });
const clock = (id, k, key) => ({ id, marks: 1, run: (a) => (time(val(a, k)) === key ? 1 : 0) });

const all = (id, k, keys) => ({
  id, marks: 2,
  run: (a) => {
    const got = new Set(list(a, k));
    if (!got.size) return 0;
    const errors = keys.filter((x) => !got.has(x)).length + [...got].filter((x) => !keys.includes(x)).length;
    return errors === 0 ? 2 : errors === 1 ? 1 : 0;
  },
});

const order = {
  id: '1.10', marks: 6,
  run: (a) => {
    const r = list(a, 'f28');
    const at = (x) => r.indexOf(x);
    let m = 0;
    if (at('C512') === 0) m += 2;
    for (const x of ['C513', 'A315']) if (at(x) >= 1 && at(x) <= 3) m += 1;
    if (at('A311') >= 0 && at('B409') >= 0 && at('A311') < at('B409')) m += 1;
    const total = ['o1', 'o3'].includes(val(a, 'f01')) ? 7 : 6;
    if (at('B408') === total - 1) m += 1;
    return m;
  },
};

const unallocated = {
  id: '1.14', marks: 1,
  run: (a) => {
    const [cap, hold, plan, left] = ['f29', 'f30', 'f31', 'f32'].map((k) => num(val(a, k)));
    return cap > 0 && plan > 0 && hold >= 0 && left === cap - plan - hold ? 1 : 0;
  },
};

const kemiTime = (id, tick, k, key) => ({
  id, marks: 1,
  run: (a) => (list(a, 'k04').includes(tick) && time(val(a, k)) === key ? 1 : 0),
});

const signLine = (id, k) => ({ id, marks: 1, run: (a) => (val(a, 'm08') === 'o2' && val(a, k) === 'o1' ? 1 : 0) });

export const ITEMS = [
  one('1.1', 'f01', 'o2'),
  anyOf('1.2 A311 type', 'f02', ['o1', 'o2']), one('1.2 A311 class', 'f03', 'o3'), one('1.2 A311 authority', 'f04', 'o1'),
  one('1.2 A315 type', 'f05', 'o2'), one('1.2 A315 class', 'f06', 'o3'), one('1.2 A315 authority', 'f07', 'o2'),
  one('1.2 B408 type', 'f08', 'o4'), one('1.2 B408 class', 'f09', 'o3'),
  one('1.2 B409 type', 'f10', 'o4'), one('1.2 B409 class', 'f11', 'o2'),
  one('1.2 C512 type', 'f12', 'o2'), one('1.2 C512 class', 'f13', 'o3'), one('1.2 C512 authority', 'f14', 'o1'),
  one('1.2 C513 type', 'f15', 'o1'), one('1.2 C513 class', 'f16', 'o3'), one('1.2 C513 authority', 'f17', 'o3'),
  one('1.3', 'f20', 'o1'),
  one('1.4', 'f21', 'o2'),
  one('1.5', 'f22', 'o4'),
  clock('1.6 review', 'f23', '16:00'), clock('1.6 meeting', 'f24', '11:00'),
  one('1.7', 'f25', 'o1'),
  one('1.8', 'f26', 'o4'),
  one('1.9', 'f27', 'o3'),
  order,
  figure('1.11', 'f29', 450),
  figure('1.12', 'f30', 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45),
  figure('1.13', 'f31', 320),
  unallocated,
  one('1.15', 'f33', 'o2'),
  one('1.16', 'f34', 'o2'),
  one('2.1', 'g01', 'o3'),
  one('2.2', 'g02', 'o1'),
  all('2.3', 'g03', ['o2', 'o5']),
  { id: '2.4a', marks: 1, run: (a) => (val(a, 'g04') === 'o2' && time(val(a, 'g05')) === '11:50' ? 1 : 0) },
  one('2.4b', 'g06', 'o1'),
  one('2.5', 'g07', 'o4'),
  one('3.1 Clara', 'h01', 'o2'), one('3.1 A317', 'h02', 'o4'), one('3.1 Tunde', 'h03', 'o1'),
  one('3.1 Ngozi', 'h04', 'o3'), one('3.1 Notebook', 'h05', 'o2'),
  figure('3.2a', 'h06', 55),
  one('3.2b', 'h07', 'o3'),
  figure('3.2c', 'h08', 10),
  all('3.2d', 'h09', ['o1', 'o4']),
  one('3.2e', 'h10', 'o2'),
  figure('4.1', 'j01', 20),
  one('4.2', 'j02', 'o3'),
  one('4.3', 'j03', 'o4'),
  one('4.4', 'j04', 'o1'),
  figure('4.5 0 to 1', 'j05', 11), figure('4.5 2 to 3', 'j06', 6), figure('4.5 4 to 5', 'j07', 2), figure('4.5 over 5', 'j08', 1),
  one('4.6', 'j09', 'o2'),
  figure('4.7', 'j10', 87.5, 88),
  one('4.8', 'j11', 'o3'),
  figure('4.9', 'j12', 75),
  all('4.10', 'j13', ['o3', 'o4']),
  one('5.1 Pepperpot', 'k01', 'o1'), one('5.1 Halden Rowe', 'k02', 'o1'), one('5.1 Ireti', 'k03', 'o2'),
  all('5.2 items', 'k04', ['o1', 'o3', 'o6']),
  kemiTime('5.2 A311 time', 'o1', 'k05', '17:30'),
  kemiTime('5.2 C514 time', 'o3', 'k07', '18:00'),
  kemiTime('5.2 B409 time', 'o6', 'k10', '20:00'),
  one('5.3', 'k11', 'o1'),
  all('5.4', 'k12', ['o1', 'o5']),
  all('5.5', 'k13', ['o3', 'o5']),
  all('6.1', 'm01', ['o3', 'o4']),
  one('6.3', 'm02', 'o3'),
  signLine('6.4 line 1', 'm03'), signLine('6.4 line 2', 'm04'), signLine('6.4 line 3', 'm05'),
  signLine('6.4 line 4', 'm06'), signLine('6.4 line 5', 'm07'),
  one('6.4 line 6', 'm08', 'o2'),
  one('6.5', 'm09', 'o4'),
];

export function mark(answers) {
  const flat = {};
  for (let n = 1; n <= LAST; n++) Object.assign(flat, answers?.[n] ?? {});
  const itemMarks = {};
  let score = 0;
  for (const it of ITEMS) {
    const got = it.run(flat);
    itemMarks[it.id] = got;
    score += got;
  }
  return { score, itemMarks };
}

export function writtenFrom(answers) {
  const flat = {};
  for (let n = 1; n <= LAST; n++) Object.assign(flat, answers?.[n] ?? {});
  return Object.fromEntries(WRITTEN.map(([k]) => [k, String(flat[k] ?? '')]));
}
