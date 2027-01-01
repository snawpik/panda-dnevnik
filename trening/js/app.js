import * as C from './core.js';
import * as DB from './db.js';
import { figure } from './figure.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const P = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2.500v4M16 2.500v4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  walk: '<path d="M2.500 12.500h4l2.500-7 4.500 13 3-9 1.500 3h3.500"/>',
};
const I = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const framed = window !== top;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad/.test(navigator.userAgent);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const S = { log: [], meta: {}, plan: {}, workouts: [], ses: null, stack: [{ v: 'today' }], mode: 'mid', wid: null, form: null };
const today = () => C.dayOf(C.stamp());
const route = () => S.stack.at(-1);
const onDay = d => S.log.filter(e => e.day === d).sort(C.byTime);
const fig = (id, lv, cls = '') => `<div class="figure ${cls}">${figure(C.level(id, lv).pose, calm.matches)}</div>`;
const panda = (n, cls = '') => `<div class="panda ${cls}"><img src="img/${n}.webp" alt="" width="800" height="800"></div>`;
const bar = (t, right = '') => `<div class="bar"><button class="icon" data-a="back" aria-label="Назад">${I('left')}</button><h1>${t}</h1>${right || '<span></span>'}</div>`;

// ---- Данные ----
const setMeta = async (k, v) => { S.meta[k] = v; await DB.put('meta', v, k); };
async function reload() { const d = await DB.load(); S.log = d.log; S.meta = d.meta; S.plan = C.cleanPlan(d.meta.plan); S.workouts = C.cleanWorkouts(d.meta.workouts); S.ses = d.meta.session || null; }
async function saveLog(r) { await DB.put('log', r); const i = S.log.findIndex(x => x.id === r.id); i < 0 ? S.log.push(r) : (S.log[i] = r); navigator.storage?.persist?.().catch(() => {}); }
const savePlan = async (id, p) => { S.plan = { ...S.plan, [id]: p }; await DB.put('meta', S.plan, 'plan'); };
const saveEx = async (wid, ex) => { S.workouts = S.workouts.map(w => (w.id === wid ? { ...w, ex } : w)); await DB.put('meta', S.workouts.map(({ id, ex }) => ({ id, ex })), 'workouts'); };
const saveSes = () => (S.ses ? DB.put('meta', S.ses, 'session') : DB.del('meta', 'session'));

// ---- Навигация ----
const go = (v, p = {}) => { route().y = scrollY; S.stack.push({ v, ...p }); render('next'); };
const back = () => { if (S.stack.length > 1) S.stack.pop(); render('prev'); scrollTo(0, route().y || 0); };
const tab = v => { S.stack = [{ v, ...(v === 'cal' ? { day: today(), ym: today().slice(0, 7) } : {}) }]; render('fade'); };
const TABS = [['today', 'Сегодня', 'sun'], ['cal', 'Календарь', 'cal'], ['program', 'Программа', 'list']];
function render(dir) {
  const r = route(), app = $('#app'), full = r.v === 'session' || r.v === 'finish';
  app.innerHTML = V[r.v](r);
  document.body.classList.toggle('full', full);
  $('#tabs').hidden = full;
  $('#tabs').innerHTML = TABS.map(([v, n, i]) => `<button data-a="tab" data-v="${v}" ${S.stack[0].v === v ? 'aria-current="page"' : ''}>${I(i)}${n}</button>`).join('');
  if (dir) { scrollTo(0, 0); app.className = ''; void app.offsetWidth; app.className = 'in-' + dir; }
  awake(r.v === 'session'); tick();
}
let toastT;
function toast(text, act, fn, ms = act ? 5000 : 2600) {
  clearTimeout(toastT); const hide = () => { $('#toast').innerHTML = ''; };
  $('#toast').innerHTML = `<div><span>${esc(text)}</span>${act ? `<button>${esc(act)}</button>` : ''}</div>`;
  if (act) $('#toast button').onclick = async () => { hide(); try { await fn(); } catch (e) { fail(e); } };
  toastT = setTimeout(hide, ms);
}
const fail = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'На телефоне нет места, запись не сохранена' : `Не получилось: ${e?.message || 'ошибка базы'}`); };
let focusBack;
const sheet = html => { focusBack = document.activeElement; const el = $('#sheet'); el.hidden = false; el.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; el.firstChild.focus({ preventScroll: true }); };
const closeSheet = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; if (focusBack?.isConnected) focusBack.focus({ preventScroll: true }); };

// ---- Таймеры. Считаются от времени окончания, поэтому не сбиваются, когда телефон засыпает ----
let audio, lock = null;
const unlock = () => { if (S.meta.sound === false) return; try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* звука нет, таймер работает без него */ } };
function beep() {
  navigator.vibrate?.(200);
  if (S.meta.sound === false || audio?.state !== 'running') return;
  for (const [t, f] of [[0, 660], [.18, 880]]) { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.25, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .16); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .18); }
}
async function awake(on) {
  try { if (on && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch { lock = null; }
}
function tick() {
  const s = S.ses; if (route().v !== 'session' || !s) return;
  const t = s.rest || s.hold; if (!t) return;
  const left = Math.max(0, Math.ceil((t.until - Date.now()) / 1000)), el = $('#time');
  if (left > 0) { if (el) { el.textContent = C.clock(left); $('#ring').style.strokeDashoffset = 1 - left / t.total; } return; }
  beep();
  if (s.rest) { s.rest = null; saveSes().catch(fail); render('fade'); }
  else if (s.hold.side === 1) { s.hold = { total: s.hold.total, until: Date.now() + (s.hold.total + 5) * 1000, side: 2 }; saveSes().catch(fail); render(); }
  else setDone(s.hold.total).catch(fail);
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); awake(route().v === 'session'); } });

// ---- Ход тренировки. i: 0 разминка, 1…n упражнения, n+1 заминка ----
const WARM = [['Шаги на месте', '1 минута, спокойно'], ['Круги плечами', '10 назад и 10 вперёд'], ['Неглубокие приседания, держась за стул', '5 раз']];
const COOL = [['Лёжа на спине, колени к груди', '30 секунд'], ['Лёжа, ладони на животе, медленный выдох', '1 минута'], ['Повернись на бок, сядь и посиди', '1 минута, потом вставай не спеша']];
const COOLUP = [['Сядь на стул, плечи расслаблены', '30 секунд'], ['Медленный выдох, ладони на животе', '1 минута'], ['Встань не спеша, выпей воды', 'когда отдохнёшь']];
const cur = () => S.ses.steps[S.ses.i - 1];
async function begin() {
  const w = S.workouts.find(x => x.id === (S.wid || C.nextWorkout(S.log, S.workouts).id));
  S.ses = { wid: w.id, title: w.name, mode: S.mode, start: Date.now(), day: today(), i: 0, steps: C.build(w, S.plan, S.mode), rest: null, hold: null };
  await saveSes(); go('session');
}
async function step(i) { const s = S.ses; s.i = Math.max(0, i); s.rest = s.hold = null; await saveSes(); render('next'); }
async function setDone(n) {
  const s = S.ses, x = cur();
  x.done.push(n); s.hold = null;
  const over = x.done.length >= x.sets, last = s.i === s.steps.length;
  if (over) s.i++;
  if (!(over && last)) { const total = C.MODES[s.mode].rest; s.rest = { total, until: Date.now() + total * 1000 }; }
  await saveSes(); render('fade');
}
// Ошибочное нажатие: последний подход в этом упражнении, а если оно ещё не начато, то в предыдущем.
async function undoSet() { const s = S.ses; if (!cur()?.done.length) s.i--; cur().done.pop(); s.rest = s.hold = null; await saveSes(); render('prev'); }
const elapsed = s => { const m = Math.round((Date.now() - s.start) / 60000), est = C.estimate(s.steps, s.mode); return Math.max(1, m > est * 3 ? est : m); };
function finish() { const s = S.ses; s.rest = s.hold = null; S.form = { feel: null, minutes: elapsed(s), text: '', adj: false }; S.stack.pop(); S.stack.push({ v: 'finish' }); saveSes().catch(fail); render('next'); }

// ---- Экраны ----
const stepper = (k, val, name) => `<div class="stepper"><button class="icon" data-a="num" data-k="${k}" data-d="-1" aria-label="${name}: меньше">${I('minus')}</button><b>${val}</b><button class="icon" data-a="num" data-k="${k}" data-d="1" aria-label="${name}: больше">${I('plus')}</button></div>`;
const todo = l => `<ol class="card list todo">${l.map(([a, b]) => `<li><b>${a}</b><span class="soft">${b}</span></li>`).join('')}</ol>`;
const safety = `<div class="card list"><div><b>Слабость или кружится голова</b><p class="soft">Остановись и сядь или ляг. Короткая тренировка или отдых в такой день тоже правильный выбор.</p></div>
  <div><b>Вставай в два этапа</b><p class="soft">Сначала сядь, подожди минуту, потом вставай. Упражнения на полу собраны в конце, чтобы подниматься один раз.</p></div>
  <div><b>Лекарства</b><p class="soft">Не тренируйся, пока после них клонит в сон. Если слабость появилась или усилилась от лекарства, расскажи об этом врачу, а сам приём без врача не меняй.</p></div>
  <div><b>Бутыль</b><p class="soft">Литр воды весит килограмм, полная бутыль на 20 литров почти 20 кг. Начни с 5 литров, плотно закрути крышку, поднимай с прямой спиной. Дыши, не задерживай дыхание.</p></div>
  <div><b>Звони 112</b><p class="soft">Если был обморок, болит или давит в груди, трудно дышать или сердце колотится и не успокаивается в покое.</p></div></div>`;
const logCard = e => `<button class="card row" data-a="open" data-id="${e.id}"><span class="mark">${I(e.kind === 'program' ? 'check' : 'walk')}</span><span class="grow"><b>${esc(e.title)}</b><br><span class="soft">${[e.minutes && `${e.minutes} мин`, e.items?.length && C.plural(e.items.length, 'упражнение', 'упражнения', 'упражнений'), e.feel && C.FEEL[e.feel].toLowerCase()].filter(Boolean).join(' · ') || 'Отмечено'}</span></span>${I('right')}</button>`;
const V = {
  welcome() {
    return `<div class="saved">${panda('energy-75')}</div><div class="center"><h1>Тренировки дома</h1><p class="soft">Без расписания и долгов: занимаешься, когда есть силы</p></div>
    ${!framed && !standalone && ios ? '<p class="note"><b>Сначала поставь на экран «Домой»:</b> «Поделиться» → «На экран „Домой“», и открывай с иконки. Записи из Safari туда не перейдут.</p>' : ''}
    <h2>Прежде чем начать</h2>${safety}<button class="btn" data-a="start">Понятно</button>`;
  },
  today() {
    if (!S.meta.welcomed) return V.welcome();
    const d = today(), s = S.ses, next = C.nextWorkout(S.log, S.workouts), w = S.workouts.find(x => x.id === S.wid) || next, steps = C.build(w, S.plan, S.mode), done = onDay(d), mon = C.addDays(d, -C.weekday(d)), has = new Set(S.log.map(e => e.day));
    const week = Array.from({ length: 7 }, (_, i) => C.addDays(mon, i)), n = week.filter(x => has.has(x)).length, lb = S.meta.lastBackup, stale = S.log.length >= 8 && (!lb || Date.now() - lb > 14 * 864e5);
    return `<header class="hero"><div><h1>Сегодня</h1><p>${done.length ? 'Тренировка есть' : 'Как по силам?'}</p></div>${panda(done.length ? 'mood-100' : { low: 'energy-25', mid: 'mood-50', high: 'energy-75' }[S.mode])}</header>
    <div class="card"><div class="week">${week.map((x, i) => `<div class="${has.has(x) ? 'on' : ''}${x === d ? ' now' : ''}"><small>${C.WDS[i]}</small><i>${has.has(x) ? I('check') : +x.slice(8)}</i></div>`).join('')}</div><p class="soft">${n ? `На этой неделе: ${C.plural(n, 'день', 'дня', 'дней')} с тренировкой` : 'На этой неделе ещё не было. Начать можно в любой день'}</p></div>
    ${done.map(logCard).join('')}
    ${s ? `<div class="card"><h2>${esc(s.title)}</h2><p class="soft">Тренировка не закончена, сделанное сохранено</p><button class="btn" data-a="resume">Продолжить</button><button class="btn ghost" data-a="finish">Закончить и записать</button></div>` : `
    <fieldset><legend>Сколько сегодня сил</legend><div class="chips three">${Object.entries(C.MODES).map(([k, m]) => `<button class="chip" data-a="mode" data-v="${k}" aria-pressed="${S.mode === k}">${m.name}</button>`).join('')}</div></fieldset>
    <div class="card"><div class="row top"><span class="grow"><h2>${w.name}</h2><span class="soft">${C.MODES[S.mode].word} · около ${C.estimate(steps, S.mode)} мин</span></span><button class="link" data-a="pickW">Другая</button></div>
      <ul class="plain">${steps.map(x => `<li><span class="grow">${C.EX[x.ex].name}</span><span class="val">${C.target(x)}</span></li>`).join('') || '<li class="soft">Упражнений нет, добавь их в программе</li>'}</ul>
      <button class="btn" data-a="begin" ${steps.length ? '' : 'disabled'}>Начать</button></div>`}
    <button class="btn quiet" data-a="other" data-day="${d}">Отметить другое занятие</button>
    ${stale ? `<button class="card row" data-a="settings"><span class="grow"><b>Пора сделать копию</b><br><span class="soft">${lb ? 'Последняя: ' + C.dayFull(C.stamp(new Date(lb)).slice(0, 10)) : 'Записи пока только на этом телефоне'}</span></span>${I('right')}</button>` : ''}`;
  },
  session() {
    const s = S.ses, n = s.steps.length, x = cur(), dots = `<div class="prog">${Array.from({ length: n + 2 }, (_, i) => `<i class="${i < s.i ? 'did' : i === s.i ? 'now' : ''}"></i>`).join('')}</div>`;
    const head = t => `<div class="bar"><button class="icon" data-a="pause" aria-label="Выйти, сделанное сохранится">${I('x')}</button><span class="soft">${t}</span><button class="icon" data-a="skip" aria-label="Пропустить">${I('right')}</button></div>${dots}`;
    const ill = '<button class="btn ghost" data-a="ill">Мне нехорошо</button>', prev = s.i ? '<button class="btn ghost" data-a="prev">Назад</button>' : '<span></span>', undo = '<button class="btn ghost" data-a="undoSet">Отменить подход</button>';
    const ring = (t, label) => `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle id="ring" cx="60" cy="60" r="54" pathLength="1"/></svg><div><b id="time">${C.clock(Math.max(0, Math.ceil((t.until - Date.now()) / 1000)))}</b><span class="soft">${label}</span></div></div>`;
    if (s.i === 0) return `${head('Разминка')}<div class="saved">${panda('energy-75')}</div><h1 class="center">Разминка</h1>${todo(WARM)}<button class="btn" data-a="skip">Готово, к упражнениям</button><div class="two">${prev}${ill}</div>`;
    if (s.i > n) return `${head('Заминка')}<div class="saved">${panda('mood-50')}</div><h1 class="center">Заминка</h1>${todo(s.steps.some(y => C.level(y.ex, y.lv).floor && y.done.length) ? COOL : COOLUP)}<button class="btn" data-a="finish">Закончить тренировку</button><div class="two">${s.steps.at(-1).done.length ? undo : prev}${ill}</div>`;
    const e = C.EX[x.ex], l = C.level(x.ex, x.lv), side = C.isSide(x.ex, x.lv), sec = e.unit === 'sec', setN = x.done.length + 1;
    if (s.rest) return `${head(`${s.i} из ${n}`)}<h1 class="center">Отдых</h1>${ring(s.rest, 'подыши')}<div class="two"><button class="btn quiet" data-a="more">+30 секунд</button><button class="btn" data-a="ready">Дальше</button></div>
      <div class="card next"><div class="row">${fig(x.ex, x.lv, 'small')}<span class="grow"><span class="soft">Потом${x.done.length ? ` подход ${setN} из ${x.sets}` : ''}</span><br><b>${e.name}</b><br><span class="soft">${l.n}${x.jug ? `, ${x.jug} л` : ''}</span></span></div></div><div class="two">${undo}${ill}</div>`;
    return `${head(`${s.i} из ${n}`)}${fig(x.ex, x.lv)}
      <div class="center"><h1>${e.name}</h1><p class="lvl">${l.n}${x.jug ? `, ${x.jug} л воды` : ''}</p></div>
      ${s.hold ? ring(s.hold, side ? `сторона ${s.hold.side}` : 'дыши') : `<div class="aim">${stepper('reps', `${x.reps}<small>${sec ? 'секунд' : side ? 'раз на каждую сторону' : 'раз'}</small>`, sec ? 'Секунды' : 'Повторы')}</div>`}
      <div class="sets" aria-label="Подход ${setN} из ${x.sets}">${Array.from({ length: x.sets }, (_, i) => `<i class="${i < x.done.length ? 'did' : i === x.done.length ? 'now' : ''}">${i < x.done.length ? I('check') : i + 1}</i>`).join('')}</div>
      ${s.hold ? '<button class="btn quiet" data-a="stop">Остановить</button>' : sec ? '<button class="btn" data-a="hold">Запустить таймер</button>' : '<button class="btn" data-a="did">Подход сделан</button>'}
      <p class="card how">${e.how}</p>
      <div class="two">${x.done.length ? prev : `<button class="btn ghost" data-a="easier" ${x.lv ? '' : 'disabled'}>Проще</button>`}${ill}</div>`;
  },
  finish() {
    const s = S.ses, f = S.form, items = C.itemsOf(s.steps), adj = { easy: 'В следующий раз чуть больше', hard: 'В следующий раз чуть меньше' }[f.feel];
    return `<div class="saved">${panda(items.length ? 'mood-100' : 'energy-0')}</div><div class="center"><h1>${items.length ? 'Готово' : 'Сегодня отдых'}</h1><p class="soft">${items.length ? `${esc(s.title)}, ${C.plural(items.length, 'упражнение', 'упражнения', 'упражнений')}` : 'Подходов не было. Можно записать как разминку или не записывать'}</p></div>
    ${items.length ? `<ul class="card plain">${items.map(i => `<li><span class="grow">${i.name}</span><span class="val">${C.itemText(i)}</span></li>`).join('')}</ul>
    <fieldset><legend>Как прошло</legend><div class="chips three">${Object.entries(C.FEEL).map(([k, t]) => `<button class="chip" data-a="feel" data-v="${k}" aria-pressed="${f.feel === k}">${t}</button>`).join('')}</div></fieldset>
    ${adj && s.mode !== 'low' ? `<button class="switch" role="switch" aria-checked="${f.adj}" data-a="adj"><span>${adj}</span><i></i></button>` : ''}` : ''}
    <label class="f"><span>Минут</span><input type="number" inputmode="numeric" min="1" max="1440" data-f="minutes" value="${f.minutes}"></label>
    <label class="f"><span>Заметка <small>(необязательно)</small></span><textarea data-f="text" rows="2" placeholder="Самочувствие, что далось легко">${esc(f.text)}</textarea></label>
    <button class="btn" data-a="saveW">Записать</button><div class="two"><button class="btn ghost" data-a="resume">Вернуться</button><button class="btn ghost" data-a="drop">Не записывать</button></div>`;
  },
  cal(r) {
    const first = r.ym + '-01', len = C.diffDays(first, C.addMonths(r.ym, 1) + '-01'), t = today(), has = new Set(S.log.map(e => e.day)), list = onDay(r.day), m = S.log.filter(e => e.day.startsWith(r.ym)), days = new Set(m.map(e => e.day)).size, min = m.reduce((a, e) => a + (e.minutes || 0), 0);
    return `<header class="head"><h1>Календарь</h1><button class="icon" data-a="settings" aria-label="Настройки и копия">${I('gear')}</button></header>
    <div class="card"><div class="bar"><button class="icon" data-a="ym" data-n="-1" aria-label="Прошлый месяц">${I('left')}</button><h2>${C.monthName(r.ym)}</h2><button class="icon" data-a="ym" data-n="1" aria-label="Следующий месяц">${I('right')}</button></div>
    <div class="cal">${C.WDS.map(w => `<span>${w}</span>`).join('')}${'<u></u>'.repeat(C.weekday(first))}${Array.from({ length: len }, (_, i) => { const d = C.addDays(first, i); return `<button data-a="pick" data-day="${d}" class="${has.has(d) ? 'has ' : ''}${d === r.day ? 'sel ' : ''}${d === t ? 'today' : ''}" ${d > t ? 'disabled' : ''} aria-label="${C.dayName(d)}${has.has(d) ? ', была тренировка' : ''}"><em>${i + 1}</em></button>`; }).join('')}</div>
    <p class="soft center">${days ? `${C.plural(days, 'день', 'дня', 'дней')} с тренировкой${min ? `, ${min} мин` : ''}` : 'В этом месяце записей нет'}</p></div>
    <h2>${C.dayName(r.day)}</h2>${list.map(logCard).join('') || '<p class="soft">В этот день записей нет</p>'}
    <button class="btn quiet" data-a="other" data-day="${r.day}">Добавить занятие</button>`;
  },
  entry(r) {
    const e = S.log.find(x => x.id === r.id); if (!e) return bar('Запись удалена');
    return `${bar(esc(e.title))}<div class="card list"><div class="row"><span class="grow">Дата</span><b>${C.dayName(e.day)}</b></div>${e.minutes ? `<div class="row"><span class="grow">Время</span><b>${e.minutes} мин</b></div>` : ''}${e.mode ? `<div class="row"><span class="grow">Сил было</span><b>${C.MODES[e.mode].name.toLowerCase()}</b></div>` : ''}${e.feel ? `<div class="row"><span class="grow">Как прошло</span><b>${C.FEEL[e.feel].toLowerCase()}</b></div>` : ''}</div>
    ${e.items?.length ? `<div class="card list">${e.items.map(i => `<div class="row"><span class="grow"><b>${esc(i.name)}</b><br><span class="soft">${esc(i.level)}</span></span><span class="val">${C.itemText(i)}</span></div>`).join('')}</div>` : ''}
    ${e.text ? `<p class="card said">${esc(e.text)}</p>` : ''}
    <button class="btn quiet" data-a="edit" data-id="${e.id}">Изменить</button><button class="btn ghost" data-a="delLog" data-id="${e.id}">Удалить</button>`;
  },
  other() {
    const f = S.form, own = [...new Set(S.log.filter(e => e.kind === 'other').sort(C.byTime).reverse().map(e => e.title))].filter(t => !C.OTHER.includes(t)).slice(0, 5);
    return `${bar(f.id ? 'Изменить запись' : 'Другое занятие')}
    ${f.kind === 'program' ? '' : `<fieldset><legend>Что было</legend><div class="chips">${[...C.OTHER, ...own].map(t => `<button class="chip" data-a="kind" data-v="${esc(t)}" aria-pressed="${f.title === t}">${esc(t)}</button>`).join('')}</div></fieldset>
    <label class="f"><span>Или своими словами</span><input data-f="title" maxlength="60" value="${esc(f.title)}"></label>`}
    <div class="two"><label class="f"><span>Дата</span><input type="date" data-f="day" max="${today()}" value="${f.day}"></label><label class="f"><span>Минут</span><input type="number" inputmode="numeric" min="1" max="1440" data-f="minutes" value="${f.minutes ?? ''}"></label></div>
    <fieldset><legend>Как прошло <small>(необязательно)</small></legend><div class="chips three">${Object.entries(C.FEEL).map(([k, t]) => `<button class="chip" data-a="feel" data-v="${k}" aria-pressed="${f.feel === k}">${t}</button>`).join('')}</div></fieldset>
    <label class="f"><span>Заметка <small>(необязательно)</small></span><textarea data-f="text" rows="2">${esc(f.text)}</textarea></label>
    <button class="btn" data-a="saveO">Сохранить</button>`;
  },
  program() {
    const next = C.nextWorkout(S.log, S.workouts).id;
    return `<header class="head"><h1>Программа</h1><button class="icon" data-a="settings" aria-label="Настройки и копия">${I('gear')}</button></header>
    <p class="soft">Три тренировки идут по очереди. Нажми на упражнение, чтобы посмотреть движение и поменять нагрузку.</p>
    ${S.workouts.map(w => `<section><div class="row"><h2 class="grow">${w.name}</h2>${w.id === next ? '<span class="tag">следующая</span>' : ''}</div><div class="card list">${C.ordered(w.ex.map(ex => ({ ex, ...S.plan[ex] }))).map(x => `<button class="row" data-a="ex" data-id="${x.ex}" data-w="${w.id}"><span class="grow"><b>${C.EX[x.ex].name}</b><br><span class="soft">${C.level(x.ex, x.lv).n}</span></span><span class="val">${C.target(x)}</span>${I('right')}</button>`).join('')}<button class="row add" data-a="addEx" data-w="${w.id}">${I('plus')}<b>Добавить упражнение</b></button></div></section>`).join('')}
    <button class="btn ghost" data-a="safety">О безопасности и бутыли</button>`;
  },
  ex(r) {
    const e = C.EX[r.id], p = S.plan[r.id], side = C.isSide(r.id, p.lv);
    return `${bar(e.name)}${fig(r.id, p.lv)}<p class="card how">${e.how}</p>
    <fieldset><legend>Вариант</legend><div class="card list" role="radiogroup">${e.lv.map((l, i) => `<button class="radio" role="radio" aria-checked="${i === p.lv}" data-a="level" data-v="${i}"><span>${l.n}</span><i></i></button>`).join('')}</div></fieldset>
    ${C.canLevelUp(r.id, p) ? '<p class="note">Здесь уже хороший объём. Если даётся легко, попробуй следующий вариант.</p>' : ''}
    <div class="card list"><div class="row"><span class="grow">Подходы</span>${stepper('sets', p.sets, 'Подходы')}</div><div class="row"><span class="grow">${e.unit === 'sec' ? 'Секунды' : 'Повторы'}${side ? '<br><span class="soft">на каждую сторону</span>' : ''}</span>${stepper('reps', p.reps, e.unit === 'sec' ? 'Секунды' : 'Повторы')}</div>${p.jug ? `<div class="row"><span class="grow">Вода в бутыли<br><span class="soft">литр весит килограмм</span></span>${stepper('jug', p.jug + ' л', 'Литры')}</div>` : ''}</div>
    <button class="btn ghost" data-a="rmEx" data-id="${r.id}" data-w="${r.w}">Убрать из «${S.workouts.find(w => w.id === r.w).name}»</button>`;
  },
  safety: () => `${bar('Безопасность')}${safety}`,
  settings() {
    const lb = S.meta.lastBackup, t = S.meta.theme || 'auto';
    return `${bar('Настройки')}
    <section><h2>Копия</h2><div class="card"><p class="soft">Записи лежат только на этом телефоне и никуда не отправляются. Если удалить иконку, они пропадут. ${lb ? `Последняя копия: ${C.dayFull(C.stamp(new Date(lb)).slice(0, 10))}.` : 'Копии ещё нет.'}</p><button class="btn" data-a="json">Сохранить копию</button><button class="btn ghost" data-a="import">Восстановить из копии</button><input type="file" id="file" accept=".json,application/json" hidden></div></section>
    <section><h2>Вид и звук</h2><div class="card"><div class="chips three">${[['auto', 'Авто'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, n]) => `<button class="chip" data-a="theme" data-v="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div><button class="switch" role="switch" aria-checked="${S.meta.sound !== false}" data-a="sound"><span>Звук в конце таймера</span><i></i></button></div></section>
    <button class="btn quiet" data-a="safety">О безопасности и бутыли</button>
    <button class="btn ghost" data-a="resetPlan">Вернуть исходную программу</button><button class="btn ghost" data-a="wipe">Удалить все данные</button>
    <p class="soft center">Версия ${C.VERSION}${standalone ? ', с экрана «Домой»' : ''}</p>`;
  },
};
const applyTheme = () => { const t = S.meta.theme || 'auto', dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('meta[name=theme-color]').content = dark ? '#241d2e' : '#ebe2f6'; };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// Файл сначала готовится, потом отдаётся отдельным нажатием: иначе iOS не откроет окно «Поделиться».
function giveFile(blob, name, after) {
  const file = new File([blob], name, { type: blob.type }), can = navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android|Macintosh.*Mobile/.test(navigator.userAgent);
  sheet(`<h2>Копия готова</h2><p class="soft">${can ? 'В открывшемся окне выбери «Сохранить в Файлы» или отправь, куда удобно.' : 'Файл сохранится в загрузки.'}</p><button class="btn" id="give">${can ? 'Сохранить или отправить' : 'Скачать'}</button><button class="btn ghost" data-a="close">Закрыть</button>`);
  $('#give').onclick = async () => {
    try {
      if (can) await navigator.share({ files: [file] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
      closeSheet(); await after();
    } catch (e) { if (e.name !== 'AbortError') fail(e); }
  };
}
async function importFile(file) {
  const b = C.readBackup(await file.text());
  sheet(`<h2>Копия прочитана</h2><p>${C.plural(b.log.length, 'запись', 'записи', 'записей')}. Сейчас в приложении: ${S.log.length}.</p><button class="btn" id="im">Добавить к текущим</button><button class="btn quiet" id="ir">Заменить всё содержимое</button><p class="soft">Замена сотрёт записи, которых нет в копии, и вернёт программу из неё.</p><button class="btn ghost" data-a="close">Отмена</button>`);
  const run = rep => async () => { try { await DB.restore(b, rep); closeSheet(); await reload(); render(); toast(`Восстановлено. Записей: ${S.log.length}`); } catch (e) { fail(e); } };
  $('#im').onclick = run(false); $('#ir').onclick = run(true);
}
const minutesOf = v => { const n = Math.round(Number(v)); if (v === '' || v == null) return null; if (!(n >= 1 && n <= 1440)) throw new Error('минуты должны быть от 1 до 1440'); return n; };

// ---- Действия ----
const A = {
  tab: d => tab(d.v), back, close: closeSheet, settings: () => go('settings'), safety: () => go('safety'),
  async start() { await setMeta('welcomed', true); render('fade'); },
  mode(d) { S.mode = d.v; render(); },
  pickW() { sheet(`<h2>Какая тренировка</h2><div class="card list">${S.workouts.map(w => `<button class="row" data-a="setW" data-id="${w.id}"><span class="grow"><b>${w.name}</b><br><span class="soft">${w.ex.map(x => C.EX[x].name.toLowerCase()).join(', ')}</span></span></button>`).join('')}</div><button class="btn ghost" data-a="close">Закрыть</button>`); },
  setW(d) { S.wid = d.id; closeSheet(); render(); },
  begin, resume() { if (route().v === 'finish') S.stack.pop(); go('session'); },
  pause() { S.ses.hold = null; saveSes().catch(fail); S.wid = null; tab('today'); },
  async skip() { if (S.ses.i > S.ses.steps.length) finish(); else await step(S.ses.i + 1); },
  undoSet, prev: () => step(S.ses.i - 1),
  did: () => setDone(cur().reps),
  async hold() { const x = cur(), side = C.isSide(x.ex, x.lv); S.ses.hold = { total: x.reps, until: Date.now() + x.reps * 1000, side: side ? 1 : 0 }; await saveSes(); render(); },
  async stop() { S.ses.hold = null; await saveSes(); render(); },
  async ready() { S.ses.rest = null; await saveSes(); render('next'); },
  async more() { const r = S.ses.rest; r.until += 30000; r.total = Math.max(r.total, Math.ceil((r.until - Date.now()) / 1000)); await saveSes(); tick(); },
  async easier() { const x = cur(); Object.assign(x, { jug: undefined }, C.planFor(x.ex, x.lv - 1), { sets: x.sets }); await saveSes(); render('fade'); },
  async ill() {
    S.ses.hold = null; S.ses.rest = null; await saveSes(); render();
    sheet(`<h2>Остановись</h2><p>Сядь или ляг, можно приподнять ноги. Дыши спокойно, выпей воды. Вставай, только когда совсем пройдёт, и не спеша.</p><p class="note">Был обморок, болит в груди, трудно дышать или сердце колотится и не успокаивается: звони 112.</p><button class="btn" data-a="finish">Закончить на сегодня</button><button class="btn ghost" data-a="close">Прошло, продолжу</button>`);
  },
  finish() { closeSheet(); if (route().v !== 'session') S.stack.push({ v: 'session' }); finish(); },
  feel(d) { S.form.feel = S.form.feel === d.v ? null : d.v; S.form.adj = S.form.feel === 'hard'; render(); },
  adj() { S.form.adj = !S.form.adj; render(); },
  async saveW() {
    const s = S.ses, f = S.form, items = C.itemsOf(s.steps), t = Date.now(), min = minutesOf(f.minutes), base = { id: uid(), day: s.day, created: t, updated: t, ...(min ? { minutes: min } : {}), ...(f.text.trim() ? { text: f.text.trim() } : {}) };
    const rec = items.length ? { ...base, kind: 'program', wid: s.wid, mode: s.mode, title: s.title, items, ...(f.feel ? { feel: f.feel } : {}) } : { ...base, kind: 'other', title: 'Разминка' };
    const plan = items.length && f.adj && s.mode !== 'low' ? C.adjust(S.plan, s.steps, f.feel === 'easy' ? 1 : -1) : S.plan;
    await DB.finish(rec, plan); S.log.push(rec); S.plan = plan; S.ses = null; S.wid = null; navigator.storage?.persist?.().catch(() => {});
    tab('today'); toast('Записано');
  },
  async drop() { const s = S.ses; S.ses = null; await saveSes(); S.wid = null; tab('today'); toast('Не записано', 'Вернуть', async () => { S.ses = s; await saveSes(); tab('today'); }); },
  ym(d) { const r = route(); r.ym = C.addMonths(r.ym, +d.n); render(); }, pick(d) { route().day = d.day; render(); },
  open: d => go('entry', { id: d.id }),
  other(d) { S.form = { kind: 'other', title: '', day: d.day > today() ? today() : d.day, minutes: null, feel: null, text: '' }; go('other'); },
  kind(d) { S.form.title = d.v; render(); },
  edit(d) { S.form = { text: '', feel: null, minutes: null, ...structuredClone(S.log.find(e => e.id === d.id)) }; go('other'); },
  async saveO() {
    const { feel, text, ...f } = S.form, t = Date.now(), title = f.title.trim();
    if (!title) throw new Error('выбери занятие или напиши своё');
    if (!f.day || f.day > today()) throw new Error('дата должна быть не позже сегодняшней');
    const min = minutesOf(f.minutes); delete f.minutes;
    await saveLog({ ...f, title, id: f.id || uid(), created: f.created || t, updated: t, ...(min ? { minutes: min } : {}), ...(feel ? { feel } : {}), ...(text.trim() ? { text: text.trim() } : {}) });
    back(); toast('Сохранено');
  },
  async delLog(d) { const e = S.log.find(x => x.id === d.id); await DB.del('log', d.id); S.log = S.log.filter(x => x !== e); back(); toast('Запись удалена', 'Вернуть', async () => { await saveLog(e); render(); }); },
  ex: d => go('ex', { id: d.id, w: d.w }),
  async level(d) { const id = route().id; await savePlan(id, { ...C.planFor(id, +d.v), sets: S.plan[id].sets }); render(); },
  async num(d) {
    const ses = route().v === 'session', id = ses ? cur().ex : route().id, x = ses ? cur() : { ...S.plan[id] }, [lo, hi] = C.LIMIT[d.k] || [];
    x[d.k] = d.k === 'reps' ? C.nudge(x.reps, +d.d, C.EX[id].unit) : Math.min(hi, Math.max(lo, x[d.k] + +d.d));
    ses ? await saveSes() : await savePlan(id, x); render();
  },
  addEx(d) { const w = S.workouts.find(x => x.id === d.w), l = Object.keys(C.EX).filter(x => !w.ex.includes(x)); sheet(`<h2>Добавить в «${w.name}»</h2><div class="card list">${l.map(x => `<button class="row" data-a="putEx" data-id="${x}" data-w="${w.id}"><span class="grow"><b>${C.EX[x].name}</b><br><span class="soft">${C.level(x, S.plan[x].lv).n}</span></span>${I('plus')}</button>`).join('') || '<p>Все упражнения уже здесь</p>'}</div><button class="btn ghost" data-a="close">Закрыть</button>`); },
  async putEx(d) { await saveEx(d.w, [...S.workouts.find(w => w.id === d.w).ex, d.id]); closeSheet(); render(); },
  async rmEx(d) { const old = S.workouts.find(w => w.id === d.w).ex; await saveEx(d.w, old.filter(x => x !== d.id)); back(); toast('Упражнение убрано', 'Вернуть', async () => { await saveEx(d.w, old); render(); }); },
  json() { giveFile(new Blob([JSON.stringify(C.makeBackup(S.log, S.plan, S.workouts), null, 1)], { type: 'application/json' }), `Копия тренировок ${today()}.json`, async () => { await setMeta('lastBackup', Date.now()); render(); }); },
  import: () => $('#file').click(),
  async theme(d) { await setMeta('theme', d.v); applyTheme(); render(); },
  async sound() { await setMeta('sound', S.meta.sound === false); render(); },
  resetPlan() { sheet('<h2>Вернуть исходную программу?</h2><p>Состав тренировок и нагрузка станут такими, как в начале. Записи о тренировках останутся.</p><button class="btn quiet" id="rs">Вернуть</button><button class="btn" data-a="close">Оставить мою</button>'); $('#rs').onclick = async () => { try { await DB.del('meta', 'plan'); await DB.del('meta', 'workouts'); closeSheet(); await reload(); render(); toast('Программа исходная'); } catch (e) { fail(e); } }; },
  wipe() { sheet(`<h2>Удалить все данные?</h2><p>Сотрутся ${C.plural(S.log.length, 'запись', 'записи', 'записей')} и твоя программа. Вернуть их можно будет только из копии.</p><button class="btn quiet" id="wp">Удалить навсегда</button><button class="btn" data-a="close">Оставить</button>`); $('#wp').onclick = async () => { try { await DB.wipe(); closeSheet(); await reload(); applyTheme(); tab('today'); } catch (e) { fail(e); } }; },
};
let busy = false;
document.addEventListener('click', async ev => {
  if (ev.target.id === 'sheet') return closeSheet();
  const el = ev.target.closest('[data-a]'); if (!el || busy) return;
  unlock(); busy = true;
  try { await A[el.dataset.a](el.dataset); } catch (e) { fail(e); } finally { busy = false; }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
document.addEventListener('input', ev => { const k = ev.target.dataset.f; if (k) { S.form[k] = ev.target.value; if (k === 'title') document.querySelectorAll('[data-a=kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ev.target.value)); } });
document.addEventListener('change', async ev => { if (ev.target.id === 'file' && ev.target.files[0]) { try { await importFile(ev.target.files[0]); } catch (e) { fail(e); } ev.target.value = ''; } });

(async () => {
  try { await reload(); applyTheme(); render(); }
  catch (e) { console.error(e); $('#app').innerHTML = '<p class="boot">Не открылась база на телефоне. Закрой приложение и открой снова. Если открыто в приватном окне, открой в обычном.</p>'; return; }
  if (!framed && 'serviceWorker' in navigator) {
    let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => asked && location.reload());
    const offer = w => toast('Есть обновление', 'Обновить', () => { asked = true; w.postMessage('update'); }, 12000);
    // Пока управляет чужой воркер (дневник лежит папкой выше), это первая установка, а не обновление.
    try { const reg = await navigator.serviceWorker.register('sw.js'); if (reg.waiting && reg.active) offer(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => w.state === 'installed' && reg.active && offer(w)); }); } catch (e) { console.warn('Офлайн-режим не включился', e); }
  }
})();
