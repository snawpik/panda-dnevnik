import { cleanFood, cleanOwn, cleanWeight, cleanProfile } from './food.js';
// Чистая логика без экрана и базы: упражнения, программа, даты, копии.
export const VERSION = '1.1.0';
export const SCHEMA = 2; // 2: питание и вес
export const DAY_START_HOUR = 4; // тренировка в 01:00 относится к прошедшему дню

// Уровни идут от простого к сложному. reps: [с чего начать, докуда добавлять]; jug: сколько литров в бутыли для начала.
// sets: подходы по умолчанию (иначе 2); jstep: по сколько литров добавлять (иначе 2).
// floor: на полу. Такие упражнения всегда идут в конце, чтобы вставать с пола один раз.
export const EX = {
  squat: { name: 'Присед на стул', unit: 'reps', sets: 3, how: 'Стул у стены, стопы на ширине плеч. Отведи таз назад, мягко сядь и встань. Колени смотрят туда же, куда носки.', lv: [
    { n: 'Опираясь руками о бёдра', reps: [6, 12], pose: 'squat0' },
    { n: 'Без помощи рук', reps: [6, 15], pose: 'squat1' },
    { n: 'С бутылью у груди', reps: [6, 12], jug: 5, pose: 'squat2' }] },
  push: { name: 'Отжимания', unit: 'reps', sets: 3, how: 'Тело ровное от макушки до пяток, живот подтянут. Опускаясь, выдерживай две секунды, вверх на выдохе.', lv: [
    { n: 'От стены', reps: [8, 15], pose: 'push0' },
    { n: 'От крепкого стола', reps: [6, 12], pose: 'push1' },
    { n: 'От пола с колен', reps: [5, 12], floor: true, pose: 'push2' },
    { n: 'От пола', reps: [4, 12], floor: true, pose: 'push3' }] },
  narrow: { name: 'Узкие отжимания', unit: 'reps', how: 'Ладони на ширине плеч или чуть уже, локти скользят вдоль тела. Работают трицепс и грудь.', lv: [
    { n: 'От стены', reps: [8, 15], pose: 'push0' },
    { n: 'От крепкого стола', reps: [6, 12], pose: 'push1' },
    { n: 'От пола с колен', reps: [5, 12], floor: true, pose: 'push2' }] },
  curl: { name: 'Сгибание рук с бутылью', unit: 'reps', jstep: 1, how: 'Держи бутыль двумя руками снизу и за горлышко. Локти прижаты к телу и не двигаются, корпус не раскачивается.', lv: [
    { n: 'В спокойном темпе', reps: [8, 15], jug: 5, pose: 'curl' },
    { n: 'Опуская 3 секунды', reps: [8, 15], jug: 5, pose: 'curl' }] },
  calf: { name: 'Подъём на носки', unit: 'reps', how: 'Придерживайся за стену. Поднимись на носки, потом медленно опусти пятки.', lv: [
    { n: 'На двух ногах', reps: [10, 20], pose: 'calf0' },
    { n: 'С паузой 2 секунды наверху', reps: [8, 15], pose: 'calf0' },
    { n: 'На одной ноге', reps: [5, 12], side: true, pose: 'calf1' }] },
  row: { name: 'Тяга к поясу', unit: 'reps', sets: 3, jstep: 1, how: 'Спина прямая. Тяни локоть назад вдоль тела, сведи лопатки, опускай медленно.', lv: [
    { n: 'Стоя, без веса: сводить лопатки', reps: [10, 15], pose: 'row0' },
    { n: 'С бутылью, другая рука на стуле', reps: [6, 12], jug: 5, side: true, pose: 'row1' }] },
  hinge: { name: 'Наклон с прямой спиной', unit: 'reps', sets: 3, how: 'Колени чуть согнуты. Отведи таз назад, будто закрываешь им дверь, и вернись. Спина не круглится, голова не ниже таза. Поднимайся не спеша.', lv: [
    { n: 'Без веса, руки на бёдрах', reps: [8, 15], pose: 'hinge0' },
    { n: 'С бутылью в обеих руках', reps: [6, 12], jug: 5, pose: 'hinge1' }] },
  legback: { name: 'Отведение ноги назад', unit: 'reps', side: true, how: 'Держись за стену. Отведи прямую ногу назад за счёт ягодицы, поясницу не прогибай.', lv: [
    { n: 'Спокойно', reps: [8, 15], pose: 'legback' },
    { n: 'С паузой 2 секунды', reps: [8, 15], pose: 'legback' }] },
  lunge: { name: 'Выпад назад', unit: 'reps', side: true, how: 'Шагни назад и согни обе ноги, вес на передней. Оттолкнись и вернись.', lv: [
    { n: 'Неглубоко, держась за стул', reps: [5, 10], pose: 'lunge0' },
    { n: 'Глубже, держась за стул', reps: [5, 12], pose: 'lunge1' },
    { n: 'Без опоры', reps: [5, 12], pose: 'lunge2' },
    { n: 'С бутылью у груди', reps: [5, 12], jug: 5, pose: 'lunge3' }] },
  march: { name: 'Шаги на месте', unit: 'sec', how: 'Дыши ровно, в темпе, при котором можно разговаривать.', lv: [
    { n: 'Спокойно', reps: [40, 90], pose: 'march0' },
    { n: 'Высоко поднимая колени', reps: [30, 90], pose: 'march1' },
    { n: 'С бутылью в обеих руках', reps: [20, 60], jug: 5, pose: 'march2' }] },
  bridge: { name: 'Ягодичный мост', unit: 'reps', sets: 3, how: 'Лёжа на спине, стопы у таза. Подними таз до прямой линии от плеч до колен, сожми ягодицы и опустись.', lv: [
    { n: 'Спокойно', reps: [8, 15], floor: true, pose: 'bridge0' },
    { n: 'С паузой 3 секунды наверху', reps: [8, 15], floor: true, pose: 'bridge0' },
    { n: 'С бутылью на бёдрах', reps: [8, 15], jug: 5, floor: true, pose: 'bridge1' }] },
  deadbug: { name: 'Жук на спине', unit: 'reps', side: true, how: 'Поясница прижата к полу всё время. Двигайся медленно, на выдохе.', lv: [
    { n: 'Касаться пола пяткой', reps: [5, 10], floor: true, pose: 'bug0' },
    { n: 'Вытягивать руку и другую ногу', reps: [5, 12], floor: true, pose: 'bug1' }] },
  birddog: { name: 'Птица-собака', unit: 'reps', side: true, how: 'Стоя на четвереньках. Вытяни ногу, задержись на пару секунд, таз не заваливай.', lv: [
    { n: 'Только нога', reps: [5, 10], floor: true, pose: 'bird0' },
    { n: 'Нога и другая рука', reps: [5, 12], floor: true, pose: 'bird1' }] },
  plank: { name: 'Планка', unit: 'sec', how: 'На предплечьях, живот подтянут, таз не провисает. Дыши, не задерживай дыхание.', lv: [
    { n: 'С колен', reps: [15, 45], floor: true, pose: 'plank0' },
    { n: 'На прямых ногах', reps: [15, 60], floor: true, pose: 'plank1' }] },
};
// Силовая программа: каждая тренировка на всё тело, крупные мышцы первыми, пока есть силы.
export const WORKOUTS = [
  { id: 'a', name: 'Ноги, грудь, спина', ex: ['squat', 'push', 'row', 'curl', 'plank'] },
  { id: 'b', name: 'Ягодицы и грудь', ex: ['hinge', 'push', 'lunge', 'bridge', 'deadbug'] },
  { id: 'c', name: 'Ноги, спина, руки', ex: ['squat', 'row', 'narrow', 'calf', 'bridge'] },
];
const START_LEVEL = { squat: 2, push: 1, narrow: 1, row: 1, hinge: 1, bridge: 2 }; // остальные начинаются с самого простого
export const MODES = {
  low: { name: 'Мало', word: 'Короткая, без бутыли', rest: 90 },
  mid: { name: 'Обычно', word: 'По программе', rest: 90 },
  high: { name: 'Много', word: 'На подход больше', rest: 90 },
};
export const FEEL = { easy: 'Легко', ok: 'В самый раз', hard: 'Тяжело' };
export const OTHER = ['Ходьба', 'Растяжка', 'Йога', 'Велосипед', 'Бег', 'Танцы', 'Плавание'];
export const LIMIT = { sets: [1, 5], reps: [1, 50], sec: [5, 300], jug: [1, 20] };
const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
export const unitStep = unit => (unit === 'sec' ? 5 : 1);
export const nudge = (v, dir, unit) => clamp(v + dir * unitStep(unit), LIMIT[unit]);
export const level = (id, l) => EX[id].lv[l];
export const isSide = (id, l) => !!(EX[id].side || EX[id].lv[l].side);

// ---- Программа ----
export const planFor = (id, l) => { const v = level(id, l); return { lv: l, sets: EX[id].sets || 2, reps: v.reps[0], ...(v.jug ? { jug: v.jug } : {}) }; };
export const defaultPlan = () => Object.fromEntries(Object.keys(EX).map(id => [id, planFor(id, START_LEVEL[id] || 0)]));
export const ordered = list => [...list.filter(x => !level(x.ex, x.lv).floor), ...list.filter(x => level(x.ex, x.lv).floor)];
// Что делать сегодня: план подстраивается под силы, сам план при этом не меняется.
export function build(workout, plan, mode) {
  let list = workout.ex.map(ex => ({ ex, ...plan[ex], done: [] }));
  if (mode === 'low') list = list.map(x => {
    let p = x;
    if (level(x.ex, x.lv).jug) { let l = x.lv; while (l > 0 && level(x.ex, l).jug) l--; p = { ex: x.ex, ...planFor(x.ex, l), done: [] }; }
    return { ...p, sets: 1, reps: Math.max(LIMIT[EX[x.ex].unit][0], EX[x.ex].unit === 'sec' ? Math.round(p.reps * .7 / 5) * 5 : Math.round(p.reps * .7)) };
  });
  if (mode === 'low') list = list.filter(x => !level(x.ex, x.lv).jug); // есть упражнения, которых без бутыли не бывает
  if (mode === 'high') list = list.map(x => ({ ...x, sets: clamp(x.sets + 1, LIMIT.sets) }));
  list = ordered(list);
  return mode === 'low' ? list.slice(0, 3) : list;
}
export const estimate = (steps, mode) => Math.max(5, Math.round((steps.reduce((a, x) => a + x.sets * ((EX[x.ex].unit === 'sec' ? x.reps : x.reps * 4) * (isSide(x.ex, x.lv) ? 2 : 1) + MODES[mode].rest), 0) + 210) / 60));
// Без расписания: следующая тренировка та, что стоит в очереди после последней сделанной.
export function nextWorkout(log, workouts) {
  const last = log.filter(e => e.kind === 'program').sort(byTime).at(-1), i = workouts.findIndex(w => w.id === last?.wid);
  for (let n = 1; n <= workouts.length; n++) { const w = workouts[(i + n) % workouts.length]; if (w.ex.length) return w; }
  return workouts[0];
}
// Рост нагрузки: сначала повторы до верхней границы, потом вода в бутыль, и повторы с начала.
// Больше становится только там, где сделаны все подходы и повторы. Меньше: сначала вода, потом повторы.
export function adjust(plan, steps, dir) {
  const out = structuredClone(plan);
  for (const x of steps) {
    const p = out[x.ex], r = level(x.ex, p.lv).reps, u = EX[x.ex].unit, j = EX[x.ex].jstep || 2;
    if (!x.done.length || x.lv !== p.lv || (p.jug && x.jug !== p.jug)) continue;
    if (dir > 0) {
      if (x.done.length < p.sets || !x.done.every(n => n >= p.reps)) continue;
      if (p.reps < r[1]) p.reps = Math.min(r[1], p.reps + unitStep(u));
      else if (p.jug && p.jug < LIMIT.jug[1]) { p.jug = Math.min(LIMIT.jug[1], p.jug + j); p.reps = r[0]; }
    } else if (p.jug > 1 && p.reps <= r[0]) p.jug = Math.max(1, p.jug - j);
    else p.reps = Math.min(p.reps, Math.max(u === 'sec' ? 10 : 3, p.reps - unitStep(u)));
  }
  return out;
}
export const canLevelUp = (id, p) => p.lv < EX[id].lv.length - 1 && p.reps >= level(id, p.lv).reps[1] && !(p.jug < LIMIT.jug[1]);
export const amount = (n, unit) => (unit === 'sec' ? `${n} с` : String(n));
export const target = x => `${x.sets} × ${amount(x.reps, EX[x.ex].unit)}${isSide(x.ex, x.lv) ? ' на сторону' : ''}${x.jug ? `, ${x.jug} л` : ''}`;
export const itemsOf = steps => steps.filter(x => x.done.length).map(x => ({ ex: x.ex, name: EX[x.ex].name, level: level(x.ex, x.lv).n, unit: EX[x.ex].unit, side: isSide(x.ex, x.lv), sets: [...x.done], ...(x.jug ? { jug: x.jug } : {}) }));
export const itemText = i => `${i.sets.map(n => amount(n, i.unit)).join(', ')}${i.side ? ' на сторону' : ''}${i.jug ? ` · ${i.jug} л` : ''}`;

// ---- Даты. Хранятся строкой местного времени ----
const p2 = n => String(n).padStart(2, '0');
export const stamp = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const utc = day => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (day, n) => new Date(utc(day) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const weekday = day => (new Date(utc(day)).getUTCDay() + 6) % 7; // 0 = понедельник
export const dayOf = at => (+at.slice(11, 13) < DAY_START_HOUR ? addDays(at.slice(0, 10), -1) : at.slice(0, 10));
export const byTime = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.created - b.created);
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_G = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
export const WDS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const monthName = ym => `${MONTHS[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
export const dayName = day => `${+day.slice(8)} ${MONTHS_G[+day.slice(5, 7) - 1]}, ${WD[weekday(day)]}`;
export const dayFull = day => `${day.slice(8)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
export const addMonths = (ym, n) => { const x = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(x / 12)}-${p2((x % 12) + 1)}`; };
export const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
export const clock = s => `${Math.floor(s / 60)}:${p2(s % 60)}`;

// ---- Копия ----
export const makeBackup = d => ({ app: 'panda-trening', schema: SCHEMA, version: VERSION, exportedAt: new Date().toISOString(), log: d.log, plan: d.plan, workouts: d.workouts, food: d.food, own: d.own, weight: d.weight, profile: d.profile || null });
const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(utc(s)) && addDays(s, 0) === s;
const isId = s => typeof s === 'string' && /^[\w-]{1,64}$/.test(s);
const num = (v, d) => (Number.isFinite(v) ? v : d);
const str = v => (typeof v === 'string' ? v : '');
const int = (v, [a, b]) => Number.isInteger(v) && v >= a && v <= b;
function cleanLog(e) {
  if (!e || !isId(e.id) || !isDay(e.day) || !['program', 'other'].includes(e.kind) || !str(e.title)) throw 0;
  const r = { id: e.id, kind: e.kind, day: e.day, title: e.title, created: num(e.created, 0), updated: num(e.updated, 0) };
  if (e.minutes != null) { if (!int(e.minutes, [0, 1440])) throw 0; r.minutes = e.minutes; }
  if (e.feel != null) { if (!Object.hasOwn(FEEL, e.feel)) throw 0; r.feel = e.feel; }
  if (str(e.text)) r.text = e.text;
  if (e.kind === 'program') {
    if (!isId(e.wid) || !Object.hasOwn(MODES, e.mode) || !Array.isArray(e.items)) throw 0;
    r.wid = e.wid; r.mode = e.mode;
    r.items = e.items.map(i => {
      if (!i || !isId(i.ex) || !str(i.name) || !['reps', 'sec'].includes(i.unit) || !Array.isArray(i.sets) || !i.sets.length || !i.sets.every(n => int(n, [1, 300]))) throw 0;
      if (i.jug != null && !int(i.jug, LIMIT.jug)) throw 0;
      return { ex: i.ex, name: i.name, level: str(i.level), unit: i.unit, side: !!i.side, sets: [...i.sets], ...(i.jug ? { jug: i.jug } : {}) };
    });
  }
  return r;
}
// План мог быть записан другой версией: незнакомое пропускаем, недостающее берём из исходного.
export function cleanPlan(p) {
  const out = defaultPlan();
  for (const id in out) { const x = p?.[id]; if (!x || !EX[id].lv[x.lv] || !int(x.sets, LIMIT.sets) || !int(x.reps, LIMIT[EX[id].unit])) continue; const j = level(id, x.lv).jug; out[id] = { lv: x.lv, sets: x.sets, reps: x.reps, ...(j ? { jug: int(x.jug, LIMIT.jug) ? x.jug : j } : {}) }; }
  return out;
}
export const cleanWorkouts = ws => WORKOUTS.map(w => { const x = Array.isArray(ws) && ws.find(y => y?.id === w.id); return { ...w, ex: x && Array.isArray(x.ex) ? [...new Set(x.ex)].filter(id => typeof id === 'string' && Object.hasOwn(EX, id)) : [...w.ex] }; });
// Копия принимается целиком или не принимается вовсе: тихо терять записи нельзя.
export function readBackup(text) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error('Файл не читается. Нужна копия в формате JSON.'); }
  if (o?.app !== 'panda-trening' || !Array.isArray(o.log)) throw new Error('Это не копия этого приложения.');
  if (!(o.schema <= SCHEMA)) throw new Error('Копия сделана более новой версией. Сначала обнови приложение.');
  const run = (list, f, what) => (list === undefined ? [] : list).map((x, i) => { try { return f(x, isDay); } catch { throw new Error(`Копия повреждена: ${what} №${i + 1}. Ничего не изменено.`); } });
  for (const k of ['food', 'own', 'weight']) if (o[k] !== undefined && !Array.isArray(o[k])) throw new Error('Копия повреждена. Ничего не изменено.');
  return { log: run(o.log, cleanLog, 'запись'), plan: cleanPlan(o.plan), workouts: cleanWorkouts(o.workouts), food: run(o.food, cleanFood, 'еда'), own: run(o.own, cleanOwn, 'продукт'), weight: run(o.weight, cleanWeight, 'вес'), profile: cleanProfile(o.profile), exportedAt: str(o.exportedAt) };
}
