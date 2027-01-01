import * as C from './core.js';
import * as DB from './db.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const P = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  book: '<path d="M12 6.5C10 5 7 4.500 3 5v13c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V5c-4-.5-7 0-9 1.500zM12 6.500v13"/>',
  pill: '<rect x="1.500" y="7.500" width="21" height="9" rx="4.500" transform="rotate(-45 12 12)"/><path d="M8.800 8.800l6.400 6.400"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2.500v4M16 2.500v4"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  down: '<path d="M5 9l7 7 7-7"/>', up: '<path d="M5 15l7-7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20l1-4L16.500 4.500a2 2 0 0 1 3 3L8 19z"/>', undo: '<path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  lock: '<rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  mood: '<circle cx="12" cy="12" r="9"/><path d="M8.500 14c1.500 2.500 5.500 2.500 7 0M9 9.500v.1M15 9.500v.1"/>', energy: '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>', anxiety: '<path d="M7 18.500a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.400 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>',
  irritability: '<circle cx="12" cy="12" r="9"/><path d="M8.500 16.500c1.500-2.200 5.500-2.200 7 0M7.500 8.500l3 1.500M16.500 8.500l-3 1.500"/>', thoughts: '<path d="M3 8h10M3 12h15M3 16h8M16 8h2M14 16h5"/>', interest: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300 7.600 14 3 9.600l6.300-.8z"/>',
  social: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5.500a3.300 3.300 0 0 1 0 6.200M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/>', impulsivity: '<path d="M2.500 12.500h4l2.500-7 4.500 13 3-9 1.500 3h3.500"/>',
};
const I = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const framed = window !== top;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const S = { entries: [], meds: [], meta: {}, draft: {}, draftText: '', stack: [{ v: 'today' }], form: null, err: '', picked: null };
const today = () => C.dayOf(C.stamp());
const now = () => C.stamp();
const route = () => S.stack.at(-1);
const onDay = d => S.entries.filter(e => C.entryDay(e) === d).sort(C.byDay);
// Последнее сохранённое значение каждого показателя за день: { mood: { v, t } }
const latest = d => { const o = {}; for (const e of onDay(d)) if (e.type === 'state') for (const k in e.values) o[k] = { v: e.values[k], t: e.at.slice(11) }; return o; };
const panda = (v, big) => `<div class="panda${big ? ' big' : ''}"><img src="img/mood-${v ?? 50}.webp" alt="" width="800" height="800"></div>`;
const bar = (t, right = '') => `<div class="bar"><button class="icon" data-a="back" aria-label="Назад">${I('left')}</button><h1>${t}</h1>${right || '<span></span>'}</div>`;

// ---- Запись данных ----
async function reload() { const d = await DB.load(); Object.assign(S, d); const own = d.meta.draft?.day === today(); S.draft = own ? d.meta.draft.values : {}; S.draftText = (own && d.meta.draft.text) || ''; }
async function save(store, o, undo) {
  await DB.put(store, o);
  const l = S[store], i = l.findIndex(x => x.id === o.id); i < 0 ? l.push(o) : (l[i] = o);
  if (!undo) navigator.storage?.persist?.().catch(() => {});
}
async function removeEntry(id) {
  const e = S.entries.find(x => x.id === id); if (!e) return;
  await DB.del('entries', id); S.entries = S.entries.filter(x => x.id !== id);
  toast('Запись удалена', 'Вернуть', async () => { await save('entries', e, true); render(); }, 3500);
}
const setMeta = async (k, v) => { S.meta[k] = v; await DB.put('meta', v, k); };
const saveDraft = () => setMeta('draft', { day: today(), values: S.draft, text: S.draftText });
const entry = (type, at, rest) => ({ id: uid(), type, at, tz: -new Date().getTimezoneOffset(), created: Date.now(), updated: Date.now(), ...rest });

// ---- Навигация ----
const go = (v, p = {}) => { route().y = scrollY; S.stack.push({ v, ...p }); S.err = ''; render(true, v === 'saved' ? 'rise' : 'next'); };
const back = () => { if (S.stack.length > 1) S.stack.pop(); S.err = ''; render(true, 'prev'); scrollTo(0, route().y || 0); };
const tab = v => { S.stack = [{ v, ...(v === 'diary' ? { day: today() } : v === 'meds' ? { day: today() } : {}) }]; S.err = ''; render(true); };
const TABS = [['today', 'Сегодня', 'sun'], ['diary', 'Дневник', 'book'], ['meds', 'Лекарства', 'pill'], ['history', 'История', 'clock']];

function render(topp, dir = 'fade') {
  const r = route(), app = $('#app');
  app.innerHTML = V[r.v](r);
  $('#tabs').innerHTML = TABS.map(([v, n, i]) => `<button data-a="tab" data-v="${v}" ${S.stack[0].v === v ? 'aria-current="page"' : ''}>${I(i)}${n}</button>`).join('');
  if (r.v === 'history') drawCharts(r);
  if (r.v === 'scale') startRuler(r);
  if (r.v === 'scale' && r.id === 'thoughts') startSky();
  if (topp) { scrollTo(0, 0); play(app, 'in-' + dir); }
  accent();
}
// Движение: перезапуск анимации и акцент на том, что только что нажали.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function play(el, name) {
  if (!el) return;
  for (const c of [...el.classList]) if (c.startsWith('in-')) el.classList.remove(c);
  void el.offsetWidth; el.classList.add(name);
  el.addEventListener('animationend', function end(e) { if (e.target === el) { el.classList.remove(name); el.removeEventListener('animationend', end); } });
}
let hit = null;
function accent() {
  if (!hit) return;
  const h = hit; hit = null;
  if (['ym', 'week', 'shift'].includes(h.a)) { const n = +h.n > 0 ? 'in-next' : 'in-prev'; document.querySelectorAll('#app .cal,#app .bar h2,#app .bar b').forEach(e => play(e, n)); return; }
  for (const el of document.querySelectorAll(`#app [data-a="${h.a}"]`)) if (['id', 'v', 'slot', 'day', 'k'].every(k => el.dataset[k] === h[k])) { play(el, 'in-pop'); break; }
}
let toastT;
const hideToast = () => { const el = $('#toast'), d = el.firstElementChild; clearTimeout(toastT); if (!d) return; d.classList.add('out'); toastT = setTimeout(() => (el.innerHTML = ''), calm.matches ? 0 : 280); };
function toast(text, act, fn, ms = act ? 4500 : 2600) {
  clearTimeout(toastT); $('#toast').innerHTML = `<div><span>${esc(text)}</span>${act ? `<button>${esc(act)}</button>` : ''}</div>`;
  if (act) $('#toast button').onclick = async () => { hideToast(); try { await fn(); } catch (e) { fail(e); } };
  toastT = setTimeout(hideToast, ms);
}
const fail = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'На телефоне нет места, запись не сохранена' : `Не получилось: ${e?.message || 'ошибка базы'}`); };
let sheetT;
const sheet = html => { clearTimeout(sheetT); const el = $('#sheet'); el.classList.remove('out'); el.hidden = false; el.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; };
const closeSheet = () => { const el = $('#sheet'); if (el.hidden) return; el.classList.add('out'); clearTimeout(sheetT); sheetT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; el.classList.remove('out'); }, calm.matches ? 0 : 200); };

// ---- Экраны ----
const stateList = v => C.SCALES.filter(s => v[s.id] != null).map(s => `<div class="row"><span class="grow">${s.name}<br><span class="soft">${C.word(s, v[s.id])}</span></span><span class="val">${v[s.id]}%</span></div>`).join('');
// Спать можно несколько раз за день: каждый сон отдельной записью, вверху карточки сумма.
const sleepCard = d => {
  const l = S.entries.filter(e => e.type === 'sleep' && C.entryDay(e) === d).sort(C.byTime), m = l.some(e => e.minutes != null) ? l.reduce((a, e) => a + (e.minutes || 0), 0) : null;
  if (!l.length) return `<button class="card row" data-a="sleep">${I('moon')}<b class="grow">Сон</b><b>Добавить</b></button>`;
  return `<div class="card list sleep"><div class="row">${I('moon')}<b class="grow">Сон</b><b>${C.duration(m)}</b><button class="icon" data-a="sleep" aria-label="Добавить ещё один сон">${I('plus')}</button></div>
    ${l.map(e => `<button class="row" data-a="editEntry" data-id="${e.id}"><span class="grow">${e.bed ? `${e.bed}–` : 'до '}${e.at.slice(11)}</span><span class="soft">${C.duration(e.minutes)}</span>${I('right')}</button>`).join('')}</div>`;
};
const calGrid = (ym, sel, has) => {
  const first = ym + '-01', t = today();
  return `<div class="cal">${C.WDS.map(w => `<span>${w}</span>`).join('')}${'<i></i>'.repeat(C.weekday(first))}${Array.from({ length: C.diffDays(first, C.addMonths(ym, 1) + '-01') }, (_, i) => calDay(C.addDays(first, i), sel, has, t)).join('')}</div>`;
};
const effectForm = (f, text) => `<fieldset><legend>Что заметно</legend><div class="chips">${[...new Set([...C.EFFECTS, ...f.effects])].map(x => `<button class="chip" data-a="eff" data-v="${esc(x)}" aria-pressed="${f.effects.includes(x)}">${esc(x)}</button>`).join('')}</div></fieldset>
  ${text('Своими словами <small>(необязательно)</small>')}
  <fieldset><legend>Насколько сильно <small>(необязательно)</small></legend><div class="chips three">${[1, 2, 3].map(n => `<button class="chip" data-a="strength" data-v="${n}" aria-pressed="${f.strength === n}">${C.STRENGTH[n]}</button>`).join('')}</div></fieldset>
  <label class="f"><span>После какого препарата <small>(если есть догадка)</small></span><select data-f="medId"><option value="">Не знаю</option>${S.meds.filter(m => !m.archived || m.id === f.medId).map(m => `<option value="${m.id}" ${m.id === f.medId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
  <p class="soft">Если реакция сильная или внезапная, не откладывай: позвони врачу или в 112.</p>`;
const calDay = (d, sel, has, t) => `<button data-a="pick" data-day="${d}" class="${d === sel ? 'sel ' : ''}${d === t ? 'today ' : ''}${has.has(d) ? 'dot' : ''}" aria-label="${C.dayName(d)}${has.has(d) ? ', есть отметки' : ''}"><em>${+d.slice(8)}</em></button>`;
// Карточка, которую можно смахнуть влево: справа за краем кнопка удаления той же высоты.
const swipe = (act, attrs, card) => `<div class="swipe"><button class="del" data-a="${act}" ${attrs} aria-hidden="true" tabindex="-1">Удалить</button><div class="front">${card}</div></div>`;
const swipeHint = () => (S.meta.swiped ? '' : '<p class="soft center">Смахни карточку влево, чтобы удалить</p>');
const V = {
  welcome() {
    const row = (i, t, d) => `<div class="row" style="align-items:flex-start"><span style="color:var(--main)">${I(i)}</span><span class="grow"><b>${t}</b><br><span class="soft">${d}</span></span></div>`, web = !framed && !standalone && /iPhone|iPad/.test(navigator.userAgent);
    return `<div class="saved">${panda(75)}</div><div class="center"><h1 style="font-size:29px">Это твой дневник</h1><p class="soft">Настроение, сон, лекарства и то, что происходит вокруг</p></div>
    ${web ? '<p class="note"><b>Сначала поставь его на экран «Домой»:</b> «Поделиться» → «На экран „Домой“», и открывай уже с иконки. То, что запишешь здесь, в Safari, туда не перейдёт.</p>' : ''}
    <div class="card list">${row('lock', 'Записи только у тебя', 'Они лежат на этом телефоне и никуда не отправляются. Их не видит никто, даже автор приложения.')}
    ${row('undo', 'Копию храни отдельно', 'Если удалить иконку или потерять телефон, записи пропадут. Раз в неделю сохраняй копию в «Файлы»: «История» → значок справа вверху.')}
    ${row('mood', 'Заполняй как получится', 'Одного показателя хватит. Пропуски это нормально, дневник за них не ругает.')}
    ${row('book', 'Это записи, а не диагноз', 'Приложение ничего не решает и не советует. Показать врачу можно в PDF.')}</div>
    <p class="soft center">Кроме тебя, дневник никто не читает. Если тебе сейчас опасно, позвони 112.</p>
    <button class="btn" data-a="start">${S.meta.welcomed || S.entries.length ? 'Понятно' : 'Начать'}</button>${S.entries.length ? '' : '<button class="btn ghost" data-a="settings">У меня есть копия</button>'}`;
  },
  today() {
    if (!S.meta.welcomed && !S.entries.length && !S.meds.length) return V.welcome();
    const d = today(), n = onDay(d).filter(e => e.type === 'state'), has = Object.keys(S.draft).length, last = latest(d), lb = S.meta.lastBackup;
    const stale = S.entries.length >= 10 && (!lb || Date.now() - lb > 7 * 864e5);
    return `<header class="hero"><div><h1>${I('cal')}Сегодня</h1><p>Как ты сейчас?</p></div>${panda(S.draft.mood ?? last.mood?.v)}</header>
    ${framed ? '<p class="note">Это пробный просмотр. Настоящие записи сюда не вноси: копия и PDF здесь не сохраняются.</p>' : !standalone && /iPhone|iPad/.test(navigator.userAgent) ? '<p class="note"><b>Сначала установи на телефон:</b> «Поделиться» → «На экран „Домой“». Записи, сделанные в Safari, туда не перейдут.</p>' : ''}
    ${sleepCard(d)}
    ${n.length ? `<button class="card row" data-a="day" data-day="${d}">${I('check')}<b class="grow">Отметок сегодня: ${n.length}</b><span class="soft">в ${n.at(-1).at.slice(11)}</span>${I('right')}</button>` : ''}
    <div class="grid">${C.SCALES.map(s => { const isNew = S.draft[s.id] != null, v = S.draft[s.id] ?? last[s.id]?.v; return `<button class="tile${v == null ? ' empty' : isNew ? ' new' : ''}" data-a="scale" data-id="${s.id}">${I(s.id)}<span class="name">${s.name.replace('Раздражительность', 'Раздражи&shy;тельность').replace('Импульсивность', 'Импульсив&shy;ность').replace('Общительность', 'Общитель&shy;ность')}</span><span class="val">${v == null ? '—' : v + '%'}${v == null || isNew ? '' : `<time>${last[s.id].t}</time>`}</span><small>${v == null ? 'Не отмечено' : C.word(s, v)}</small></button>`; }).join('')}</div>
    <p class="soft center">${has ? 'Сохранится: ' + C.SCALES.filter(s => S.draft[s.id] != null).map(s => s.name.toLowerCase()).join(', ') : n.length ? 'Что-то изменилось? Нажми на показатель' : 'Можно заполнить не всё'}</p>
    ${has ? `<label class="f"><span>Что происходит <small>(необязательно)</small></span><textarea class="short" id="draftText" rows="2">${esc(S.draftText)}</textarea></label>` : ''}
    <button class="btn" data-a="saveState" ${has ? '' : 'disabled'}>Сохранить отметку</button>
    ${stale ? `<button class="card row" data-a="settings"><span class="grow"><b>Пора сделать копию</b><br><span class="soft">${lb ? 'Последняя: ' + C.dayFull(C.stamp(new Date(lb)).slice(0, 10)) : 'Копии ещё нет, записи только на этом телефоне'}</span></span>${I('right')}</button>` : ''}`;
  },
  scale(r) {
    const s = C.SCALES.find(x => x.id === r.id), v = r.val;
    return `${bar(s.name)}<div class="panda big poses">${[...new Set(C.STEPS.map(x => C.pose(s.id, x)))].map(p => `<div class="pose${p === C.pose(s.id, v) ? ' on' : ''}" data-p="${p}">${cloudImgs(p)}${p === 'interest-0' ? yarn(p) : ''}<img src="img/${p}.webp" alt="" width="800" height="800">${p === 'interest-25' ? yarn(p) : ''}</div>`).join('')}</div>
    <div class="big-word" id="word">${v == null ? '<span class="soft">Проведи по шкале</span>' : C.word(s, v)}</div><div class="big-num" id="num">${v == null ? '—' : v + '%'}</div>
    <div class="ruler" role="slider" tabindex="0" aria-label="${s.name}" aria-valuemin="0" aria-valuemax="100" ${v == null ? 'aria-valuetext="Не отмечено"' : `aria-valuenow="${v}" aria-valuetext="${C.word(s, v)}"`}>
    ${Array.from({ length: 41 }, (_, i) => `<i class="${i % 10 ? '' : 'm'}" style="left:${i * 2.5}%"></i>`).join('')}<b class="thumb"></b>${C.STEPS.map(x => `<span class="${x === v ? 'on' : ''}" data-p="${x}" style="left:${x}%">${x}</span>`).join('')}</div>
    <button class="btn" data-a="scaleOk" ${v == null ? 'disabled' : ''}>Готово</button><button class="btn ghost" data-a="scaleSkip">Пропустить</button>`;
  },
  saved(r) {
    const e = S.entries.find(x => x.id === r.id); if (!e) return V.today();
    return `<div class="saved">${panda(e.values.mood)}</div><div class="center"><h1 style="font-size:29px">Отметка сохранена</h1><p class="soft">${C.dayName(C.entryDay(e), false)}, ${e.at.slice(11)}</p></div>
    ${sleepCard(C.entryDay(e))}<div class="card list">${stateList(e.values)}</div>${e.text ? `<p class="card said">${esc(e.text)}</p>` : ''}<button class="btn" data-a="tab" data-v="today">Готово</button><button class="btn ghost" data-a="editEntry" data-id="${e.id}">Изменить</button>`;
  },
  diary(r) {
    const ym = r.ym || r.day.slice(0, 7);
    const has = new Set(S.entries.map(C.entryDay)), n = onDay(r.day).length;
    return `<header class="hero"><h1>${I('book')}Дневник</h1>${panda()}</header>
    <div class="card"><div class="bar"><button class="icon" data-a="ym" data-n="-1" aria-label="Предыдущий месяц">${I('left')}</button><h2>${C.monthName(ym)}</h2><button class="icon" data-a="ym" data-n="1" aria-label="Следующий месяц">${I('right')}</button></div>
    ${calGrid(ym, r.day, has)}</div>
    <button class="card row" data-a="day" data-day="${r.day}"><span class="grow"><b>${C.dayName(r.day)}</b><br><span class="soft">${n ? C.plural(n, 'запись', 'записи', 'записей') : 'Записей нет'}</span></span>${I('right')}</button>
    <button class="btn" data-a="add" data-day="${r.day}">${I('plus')}Добавить запись</button>`;
  },
  day(r) {
    const l = onDay(r.day);
    return `${bar(C.dayName(r.day))}${l.map(e => swipe('delEntry', `data-id="${e.id}"`, `<button class="card entry" data-a="editEntry" data-id="${e.id}"><time>${C.timeOf(e) || '—'}</time><div><b>${C.TYPES[e.type]}</b>${e.type === 'state' ? `<dl>${C.SCALES.filter(s => e.values[s.id] != null).map(s => `<div><dt>${s.name}</dt><dd class="val">${e.values[s.id]}%</dd></div>`).join('')}</dl>${e.text ? `<p>${esc(e.text)}</p>` : ''}` : `<p>${esc(C.describe(e))}</p>`}</div>${I('right')}</button>`)).join('') || '<p class="soft center" style="padding:40px 0">В этот день записей нет</p>'}
    ${l.length ? swipeHint() : ''}
    <button class="btn" data-a="add" data-day="${r.day}">${I('plus')}Добавить запись</button>`;
  },
  form() {
    const f = S.form, t = f.type, F = (k, type, label, x = '') => `<label class="f"><span>${label}</span><input type="${type}" data-f="${k}" value="${esc(f[k])}" ${x}></label>`;
    const mini = (s, v, k) => `<div class="card mini"><div class="row"><b>${s.name}</b><span class="soft">${v == null ? 'Не отмечено' : C.word(s, v)}</span></div><div class="steps">${C.STEPS.map(x => `<button data-a="step" data-k="${k}" data-id="${s.id}" data-v="${x}" aria-pressed="${v === x}" aria-label="${s.name}: ${C.word(s, x)}">${x}</button>`).join('')}</div></div>`;
    const text = (l, h = '') => `<label class="f"><span>${l}</span><textarea data-f="text" placeholder="${h}">${esc(f.text)}</textarea></label>`;
    return `${bar(f.id ? C.TYPES[t] : 'Новая запись')}
    ${f.id ? '' : `<label class="f"><span>Тип записи</span><select data-f="type">${Object.entries(C.TYPES).map(([k, n]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}
    ${t === 'sleep' ? `${F('date', 'date', 'Дата записи')}<div class="two">${F('bed', 'time', 'Засыпание')}${F('time', 'time', 'Пробуждение')}</div>
      <fieldset><legend>Длительность <small>(считается сама, можно исправить)</small></legend><div class="two"><input type="text" inputmode="numeric" data-f="h" value="${esc(f.h)}" placeholder="часы" aria-label="Часы"><input type="text" inputmode="numeric" data-f="m" value="${esc(f.m)}" placeholder="минуты" aria-label="Минуты"></div></fieldset>
      ${C.SLEEP_SCALES.map(s => mini(s, f[s.id], 'sleep')).join('')}${text('Заметка <small>(необязательно)</small>')}`
      : t === 'dose' && f.noTime ? F('date', 'date', 'Дата') : `<div class="two">${F('date', 'date', 'Дата')}${F('time', 'time', 'Время')}</div>`}
    ${t === 'dose' ? sw('noTimeForm', 'Без времени', f.noTime) : ''}
    ${t === 'state' ? C.SCALES.map(s => mini(s, f.values[s.id], 'state')).join('') + text('Что происходит <small>(необязательно)</small>') : ''}
    ${t === 'effect' ? effectForm(f, text) : ''}
    ${t === 'dose' ? `<label class="f"><span>Препарат</span><select data-f="medId">${S.meds.filter(m => !m.archived || m.id === f.medId).map(m => `<option value="${m.id}" ${m.id === f.medId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}<option value="" ${f.medId ? '' : 'selected'}>Другой препарат</option></select></label>${f.medId ? '' : F('medName', 'text', `Название${f.id ? '' : ' <small>(сохранится в списке)</small>'}`, 'autocomplete="off"')}${F('dose', 'text', 'Доза <small>(необязательно)</small>', 'autocomplete="off"')}${text('Заметка <small>(необязательно)</small>')}` : ''}
    ${t === 'event' ? text('Что произошло') : t === 'note' ? text('Заметка') : t === 'expense' ? text('На что') + F('sum', 'text', 'Сумма, ₽ <small>(необязательно)</small>', 'inputmode="decimal" autocomplete="off"') : ''}
    ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}<button class="btn" data-a="saveForm">Сохранить</button>${f.id ? '<button class="btn ghost" data-a="delForm">Удалить запись</button>' : ''}`;
  },
  meds(r) {
    const week = S.meta.medWeek, ym = r.ym || r.day.slice(0, 7), mon = C.addDays(r.day, -C.weekday(r.day)), t = today(), has = new Set(S.entries.filter(e => e.type === 'dose').map(e => e.slotDay)), hidden = S.meds.filter(m => !m.archived).reduce((n, m) => n + (m.skip || []).filter(s => s.startsWith(r.day)).length, 0), list = C.slotsFor(S.meds, r.day), doses = S.entries.filter(e => e.type === 'dose' && e.slotDay === r.day);
    return `<header class="hero"><h1>${I('pill')}Лекарства</h1>${panda()}</header>
    <div class="card"><div class="bar"><button class="icon" data-a="${week ? 'week' : 'ym'}" data-n="${week ? -7 : -1}" aria-label="Назад по календарю">${I('left')}</button><h2>${C.monthName(week ? r.day : ym)}</h2><button class="icon" data-a="${week ? 'week' : 'ym'}" data-n="${week ? 7 : 1}" aria-label="Вперёд по календарю">${I('right')}</button></div>
    ${week ? `<div class="cal">${C.WDS.map(w => `<span>${w}</span>`).join('')}${[0, 1, 2, 3, 4, 5, 6].map(i => calDay(C.addDays(mon, i), r.day, has, t)).join('')}</div>` : calGrid(ym, r.day, has)}
    <button class="fold" data-a="fold" aria-label="${week ? 'Показать весь месяц' : 'Свернуть до недели'}">${I(week ? 'down' : 'up')}</button></div>
    <div class="row"><h2 class="grow">${r.day === t ? 'Сегодня' : C.dayName(r.day)}</h2><button class="row" style="width:auto;gap:4px;min-height:44px;color:var(--main)" data-a="doses" data-day="${r.day}">История дня${I('right')}</button></div>
    ${list.map(({ med, slot }) => { const ds = doses.filter(e => e.medId === med.id && e.slot === slot).sort(C.byTime), on = ds.length > 0;
      return swipe('askDelMed', `data-id="${med.id}" data-slot="${slot}"`, `<div class="card dose"><button data-a="editMed" data-id="${med.id}" aria-label="Изменить: ${esc(med.name)}"><b>${esc(C.medTitle({ medName: med.name, dose: C.doseAt(med, r.day) }))}</b><br><span class="soft">${slot === 'day' ? C.MODES.daily : slot === 'prn' ? C.MODES.prn : 'По расписанию · ' + slot}${on ? ` · ${slot === 'prn' && ds.length > 1 ? C.plural(ds.length, 'раз', 'раза', 'раз') + (C.timeOf(ds.at(-1)) ? ', последний' : '') : 'отмечено'}${C.timeOf(ds.at(-1)) ? ' в ' + C.timeOf(ds.at(-1)) : ''}` : ''}</span></button>
      <button class="tick" data-a="tick" data-id="${med.id}" data-slot="${slot}" aria-pressed="${on}" ${r.day > t ? 'disabled' : ''} aria-label="${esc(med.name)}: ${on ? 'принято, исправить' : 'отметить приём'}"><i>${I('check')}</i></button></div>`); }).join('') || `<p class="soft center" style="padding:16px 0">${S.meds.some(m => !m.archived) ? 'На этот день по расписанию ничего нет' : 'Добавь лекарство, и оно появится здесь'}</p>`}
    ${hidden ? `<button class="btn ghost" data-a="unskip">Скрыто на этот день: ${hidden}. Вернуть</button>` : ''}${list.length ? swipeHint() : ''}
    <button class="btn" data-a="took" data-day="${r.day}" ${r.day > t ? 'disabled' : ''}>${I('plus')}Отметить приём</button><button class="btn quiet" data-a="addEffect" data-day="${r.day}" ${r.day > t ? 'disabled' : ''}>Отметить побочный эффект</button><button class="btn ghost" data-a="newMed">Добавить лекарство</button>
    <div class="card" style="padding-block:4px">${sw('trackTime', 'Записывать время приёма', !S.meta.noTime)}</div>`;
  },
  doses(r) {
    const l = onDay(r.day).filter(e => e.type === 'dose');
    return `${bar('История приёмов')}<div class="card bar" style="display:grid;padding:4px"><button class="icon" data-a="shift" data-n="-1" aria-label="Предыдущий день">${I('left')}</button><b>${C.dayName(r.day)}</b><button class="icon" data-a="shift" data-n="1" aria-label="Следующий день">${I('right')}</button></div>
    <h2>Фактические приёмы</h2>${l.map(e => swipe('delEntry', `data-id="${e.id}"`, `<div class="card"><div class="entry" style="grid-template-columns:58px 1fr"><time>${C.timeOf(e) || '—'}</time><div><b>${esc(C.medTitle(e))}</b><p>${C.doseKind(e)}${e.noTime ? '\nБез времени' : ''}${e.text ? '\n' + esc(e.text) : ''}</p></div></div><div class="acts"><button data-a="editEntry" data-id="${e.id}">${I('edit')}Исправить</button><button data-a="delEntry" data-id="${e.id}">${I('undo')}Отменить запись</button></div></div>`)).join('') || '<p class="soft center" style="padding:30px 0">Отмеченных приёмов нет.<br>Это не значит, что они пропущены.</p>'}
    <button class="btn" data-a="took" data-day="${r.day}" ${r.day > today() ? 'disabled' : ''}>${I('plus')}Отметить приём</button>`;
  },
  med() {
    const f = S.form, k = f.freq.kind;
    return `${bar(f.id ? 'Лекарство' : 'Новое лекарство')}<label class="f"><span>Название</span><input type="text" data-f="name" value="${esc(f.name)}" autocomplete="off"></label>
    <div class="two"><label class="f"><span>Доза <small>(необязат.)</small></span><input type="text" data-f="dose" value="${esc(f.dose)}" placeholder="например, 25 мг" autocomplete="off"></label><label class="f"><span>С какого числа</span><input type="date" data-f="doseFrom" value="${f.doseFrom}"></label></div>
    ${f.doses.length > 1 ? `<div class="card list">${[...f.doses].reverse().map(d => `<div class="row" style="padding-block:4px"><span class="grow">${esc(d.text) || 'Не указана'}<br><span class="soft">с ${C.dayFull(d.from)}</span></span><button class="icon" data-a="delDose" data-v="${d.from}" aria-label="Убрать дозу ${esc(d.text)} с ${C.dayFull(d.from)}">${I('x')}</button></div>`).join('')}</div>` : ''}
    <fieldset><legend>Режим</legend><div class="card list" role="radiogroup" style="padding-block:0">${Object.entries(C.MODES).map(([m, n]) => `<button class="radio" style="padding-block:0" role="radio" aria-checked="${f.mode === m}" data-a="mode" data-v="${m}">${n}<i></i></button>`).join('')}</div></fieldset>
    ${f.mode === 'schedule' ? `<label class="f"><span>Периодичность</span><select data-f="kind"><option value="daily" ${k === 'daily' ? 'selected' : ''}>Каждый день</option><option value="weekly" ${k === 'weekly' ? 'selected' : ''}>Каждую неделю</option><option value="interval" ${k === 'interval' ? 'selected' : ''}>Раз в несколько дней</option></select></label>
    ${k === 'weekly' ? `<fieldset><legend>Дни недели</legend><div class="days">${C.WDS.map((w, i) => `<button class="chip" data-a="wd" data-v="${i}" aria-pressed="${f.freq.days.includes(i)}">${w}</button>`).join('')}</div></fieldset>` : ''}
    ${k === 'interval' ? `<div class="two"><label class="f"><span>Раз в … дней</span><input type="text" inputmode="numeric" data-f="every" value="${esc(f.freq.every)}"></label><label class="f"><span>Начиная с</span><input type="date" data-f="start" value="${f.freq.start}"></label></div>` : ''}
    <fieldset><legend>Время приёмов</legend>${f.times.length ? `<div class="chips" style="margin-bottom:10px">${f.times.map(t => `<button class="chip" data-a="delTime" data-v="${t}" aria-label="Убрать ${t}">${t} ${I('x').replace('class="i"', 'class="i" style="width:16px;height:16px"')}</button>`).join('')}</div>` : ''}<div class="two"><input type="time" id="newTime" aria-label="Новое время"><button class="btn quiet" data-a="addTime">${I('plus')}Время</button></div></fieldset>` : ''}
    ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}<button class="btn" data-a="saveMed">Сохранить</button>${f.id ? '<button class="btn ghost" data-a="archive">Удалить лекарство</button><p class="soft center">Прошлые приёмы останутся в истории</p>' : ''}`;
  },
  history(r) {
    range(r); const days = [...new Set(S.entries.map(C.entryDay))].filter(d => d >= r.from && d <= r.to).sort().reverse();
    return `<header class="hero" style="min-height:64px"><h1>${I('clock')}История</h1><button class="icon" data-a="settings" aria-label="Данные и настройки">${I('gear')}</button></header>
    <div class="chips">${[[7, '7 дней'], [30, '30 дней'], [90, '90 дней'], [0, 'Свой период']].map(([n, t]) => `<button class="chip" data-a="period" data-v="${n}" aria-pressed="${r.n === n}">${t}</button>`).join('')}</div>
    ${r.n ? '' : `<div class="two"><label class="f"><span>С</span><input type="date" data-r="from" value="${r.from}"></label><label class="f"><span>По</span><input type="date" data-r="to" value="${r.to}"></label></div>`}
    <div class="chips">${[...C.SCALES, { id: 'sleep', name: 'Сон' }].map(s => `<button class="chip" data-a="metric" data-v="${s.id}" aria-pressed="${metrics().includes(s.id)}">${s.name}</button>`).join('')}</div>
    <div id="charts"></div><button class="btn" data-a="pdf">PDF для врача</button><button class="btn ghost" data-a="settings">Копия данных и настройки</button>
    ${days.length ? `<h2>Дни с записями</h2><div class="card list">${days.slice(0, r.all ? 1e4 : 14).map(d => `<button class="row" data-a="day" data-day="${d}"><b class="grow">${C.dayName(d)}</b><span class="soft">${C.plural(onDay(d).length, 'запись', 'записи', 'записей')}</span></button>`).join('')}</div>${days.length > 14 && !r.all ? `<button class="btn ghost" data-a="allDays">Показать все: ${days.length}</button>` : ''}` : ''}`;
  },
  settings() {
    const lb = S.meta.lastBackup, th = S.meta.theme || 'auto';
    return `${bar('Данные и настройки')}<div class="card"><b>Все записи только на этом телефоне</b><p class="soft">Никуда не отправляются. Если удалить иконку приложения, записи сотрутся, поэтому копию держи отдельно, например в «Файлах».</p></div>
    <h2>Копия</h2><p class="soft">${lb ? 'Последняя: ' + C.dayFull(C.stamp(new Date(lb)).slice(0, 10)) + ', ' + C.stamp(new Date(lb)).slice(11) : 'Копии ещё нет'}. Файл не зашифрован: его прочитает любой, у кого он окажется.</p>
    <button class="btn" data-a="json">Сохранить копию</button><button class="btn quiet" data-a="import">Восстановить из копии</button><input type="file" id="file" accept=".json,application/json" hidden><button class="btn quiet" data-a="csv">Таблица CSV</button>
    <h2>Тема</h2><div class="chips">${[['auto', 'Как в телефоне'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([v, n]) => `<button class="chip" data-a="theme" data-v="${v}" aria-pressed="${th === v}">${n}</button>`).join('')}</div>
    ${S.meds.some(m => m.archived) ? `<h2>Удалённые лекарства</h2><div class="card list">${S.meds.filter(m => m.archived).map(m => `<div class="row"><span class="grow">${esc(m.name)}</span><button class="chip" data-a="unarchive" data-id="${m.id}">Вернуть</button></div>`).join('')}</div>` : ''}
    <h2>О приложении</h2><div class="card list"><div class="row"><span class="grow">Версия</span><b>${C.VERSION}</b></div><div class="row"><span class="grow">Записей</span><b>${S.entries.length}</b></div><div class="row"><span class="grow">Открыто</span><b>${standalone ? 'с экрана «Домой»' : 'в браузере'}</b></div><div class="row"><span class="grow">Защита от автоочистки</span><b>${S.persisted == null ? '—' : S.persisted ? 'есть' : 'нет'}</b></div></div>
    <button class="btn ghost" data-a="welcome">Как устроен дневник</button>
    <button class="btn ghost" data-a="wipe">Удалить все данные</button>`;
  },
};

// ---- Графики: один показатель на полосу, общая ось дат ----
const metrics = () => S.meta.metrics || ['mood', 'energy', 'anxiety', 'sleep'];
function range(r) { if (r.n == null) r.n = 7; if (r.n) { r.to = today(); r.from = C.addDays(r.to, 1 - r.n); } }
let marks = {};
function drawCharts(r) {
  const box = $('#charts'), W = Math.max(260, box.clientWidth - 32), L = 30, PW = W - L - 8, H = 84, T = 8, n = C.diffDays(r.from, r.to) + 1, x = d => L + (d / n) * PW;
  marks = {}; const every = Math.max(1, Math.ceil(n / 6)), axis = Array.from({ length: n }, (_, i) => i).filter(i => i % every === 0).map(i => `<text x="${x(i + .5)}" y="${H + T + 17}" text-anchor="middle">${C.dayShort(C.addDays(r.from, i))}</text>`).join('');
  const dm = C.doseMarks(S.meds, r.from, r.to), lines = [...new Set(dm.map(m => m.day))].map(d => `<line class="d" x1="${x(C.diffDays(r.from, d))}" x2="${x(C.diffDays(r.from, d))}" y1="${T}" y2="${T + H}"/>`).join('');
  box.innerHTML = [...C.SCALES, { id: 'sleep', name: 'Сон' }].filter(s => metrics().includes(s.id)).map(s => {
    let body, m, hi = 100, unit = '';
    if (s.id === 'sleep') {
      const sl = [...C.sleepByDay(S.entries, r.from, r.to)]; hi = Math.max(12, Math.ceil(Math.max(0, ...sl.map(a => a[1])) / 60 / 2) * 2); unit = ' ч'; const w = Math.min(24, Math.max(2, (PW / n) - 2));
      m = sl.map(([d, v]) => ({ px: x(C.diffDays(r.from, d) + .5), day: d, label: `${C.dayName(d, false)}: ${C.duration(v)}` }));
      body = sl.map(([, v], i) => { const h = Math.max(1, v / 60 / hi * H), q = Math.min(4, w / 2, h); return `<path class="b" style="animation-delay:${Math.round(i / sl.length * 260)}ms" d="M${m[i].px - w / 2} ${T + H}v${-(h - q)}q0 ${-q} ${q} ${-q}h${w - 2 * q}q${q} 0 ${q} ${q}v${h - q}z"/>`; }).join('');
    } else {
      const { pts, segs } = C.series(S.entries, s.id, r.from, r.to), y = v => T + H - v / 100 * H;
      m = pts.map(p => ({ px: x(p.x), day: C.entryDay(p.e), label: `${C.dayName(p.e.at.slice(0, 10), false)}, ${p.e.at.slice(11)}: ${p.v}%, ${C.word(s, p.v).toLowerCase()}` }));
      body = segs.map(g => (g.length > 1 ? `<polyline class="l" pathLength="1" points="${g.map(p => `${x(p.x)},${y(p.v)}`).join(' ')}"/>` : '')).join('') + pts.map(p => `<circle class="p" style="animation-delay:${Math.round(p.x / n * 420)}ms" cx="${x(p.x)}" cy="${y(p.v)}" r="${pts.length > 20 ? 3.5 : 5}"/>`).join('');
    }
    marks[s.id] = m;
    return `<div class="card chart" style="margin-top:10px" data-m="${s.id}"><b>${s.name}</b>${m.length ? `<svg viewBox="0 0 ${W} ${H + T + 22}" role="img" aria-label="${s.name}: ${C.plural(m.length, 'точка', 'точки', 'точек')}">${[0, .5, 1].map(g => `<line class="g" x1="${L}" x2="${W - 8}" y1="${T + H * g}" y2="${T + H * g}"/><text x="${L - 6}" y="${T + H * g + 4}" text-anchor="end">${hi * (1 - g)}</text>`).join('')}${axis}${lines}${body}</svg><button class="read" style="width:100%;min-height:44px" disabled>Нажми на точку${unit ? ' или столбик' : ''}</button>` : '<p class="soft">За этот период замеров нет</p>'}</div>`;
  }).join('') + (dm.length && metrics().length ? `<p class="note" style="margin-top:10px">Пунктир: с этого дня записана другая доза.<br>${dm.map(m => `${C.dayName(m.day, false)}: ${esc(m.label)}`).join('<br>')}</p>` : '') || '<p class="soft center">Выбери хотя бы один показатель</p>';
}
function hover(ev) {
  const svg = ev.target.closest?.('.chart svg'); if (!svg) return;
  const c = svg.parentElement, m = marks[c.dataset.m], b = svg.getBoundingClientRect(), px = (ev.clientX - b.left) / b.width * svg.viewBox.baseVal.width;
  let i = 0; m.forEach((p, j) => { if (Math.abs(p.px - px) < Math.abs(m[i].px - px)) i = j; });
  svg.querySelectorAll('.on').forEach(e => e.classList.remove('on')); svg.querySelectorAll('.p,.b')[i].classList.add('on');
  const rd = c.querySelector('.read'); rd.disabled = false; rd.dataset.a = 'day'; rd.dataset.day = m[i].day; rd.textContent = m[i].label + ' ›';
}

// ---- Формы ----
function openForm(o) {
  const t = o.type || 'event';
  S.form = { type: t, date: o.at?.slice(0, 10) || o.date || today(), time: o.at?.slice(11) ?? (t === 'sleep' ? '' : o.date && o.date !== today() ? '' : now().slice(11)), text: '', values: {}, bed: '', h: '', m: '', medId: S.meds.find(m => !m.archived)?.id || '', medName: '', sum: '', ...o, noTime: o.id ? !!o.noTime : !!S.meta.noTime };
  if (o.noTime) S.form.time = '';
  if (!o.at && o.date === today() && t !== 'sleep' && !(t === 'dose' && S.form.noTime)) S.form.date = now().slice(0, 10); // после полуночи дата уже новая
  S.form.values = { ...o.values }; S.form.effects = [...(o.effects || [])]; S.form.dose = o.dose ?? '';
  if (t === 'effect') S.form.medId = o.medId || '';
  if (!o.id) S.form.dose = C.doseAt(S.meds.find(m => m.id === S.form.medId), S.form.date);
  if (o.minutes != null) { S.form.h = String(Math.floor(o.minutes / 60)); S.form.m = String(o.minutes % 60); }
  if (o.sum != null) S.form.sum = String(o.sum).replace('.', ',');
  if (o.id && (t === 'dose' || t === 'effect')) { S.form.medId = S.meds.some(m => m.id === o.medId) ? o.medId : ''; }
  go('form');
}
function readForm() {
  const f = S.form, old = f.id && S.entries.find(e => e.id === f.id), E = m => { throw { user: m }; }, text = f.text.trim(), free = f.type === 'dose' && f.noTime;
  if (!f.date || (!f.time && !free)) E(f.type === 'sleep' ? 'Укажи дату записи и время пробуждения' : 'Укажи дату и время');
  const at = `${f.date}T${free ? '12:00' : f.time}`; if (free ? f.date > now().slice(0, 10) : at > now()) E('Это время ещё не наступило');
  const x = {}; if (text) x.text = text;
  if (f.type === 'state') { if (!Object.keys(f.values).length) E('Отметь хотя бы один показатель'); x.values = { ...f.values }; }
  if (f.type === 'sleep') {
    if (f.bed) x.bed = f.bed;
    if (f.h !== '' || f.m !== '') { const h = +(f.h || 0), m = +(f.m || 0); if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0 || m > 59 || h * 60 + m > 1440) E('Проверь длительность сна: часы от 0 до 24, минуты от 0 до 59'); x.minutes = h * 60 + m; }
    for (const s of C.SLEEP_SCALES) if (f[s.id] != null) x[s.id] = f[s.id];
  }
  if (f.type === 'dose') {
    const m = S.meds.find(y => y.id === f.medId), name = m ? (old?.medId === m.id ? old.medName : m.name) : f.medName.trim(); if (!name) E('Укажи название препарата');
    const same = old && old.medId === (m?.id || null);
    if (f.dose.trim()) x.dose = f.dose.trim();
    if (free) x.noTime = true;
    Object.assign(x, { medId: m?.id || null, medName: name, slot: same ? old.slot : m?.mode === 'prn' ? 'prn' : null, slotDay: same && old.slot && old.slot !== 'prn' ? old.slotDay : C.dayOf(at) });
  }
  if (f.type === 'effect') {
    if (!f.effects.length && !text) E('Выбери, что заметно, или опиши своими словами');
    const m = S.meds.find(y => y.id === f.medId); if (f.effects.length) x.effects = [...f.effects]; if (f.strength) x.strength = f.strength; if (m) { x.medId = m.id; x.medName = m.name; }
  }
  if ((f.type === 'event' || f.type === 'note') && !text) E('Напиши хотя бы пару слов');
  if (f.type === 'expense') { const s = String(f.sum).replace(/\s/g, '').replace(',', '.'); if (s) { if (!/^\d+(\.\d{1,2})?$/.test(s)) E('Сумма должна быть числом, например 650'); x.sum = +s; } if (!text && !s) E('Напиши, на что, или укажи сумму'); }
  return old ? { id: old.id, type: old.type, at, tz: old.tz, created: old.created, updated: Date.now(), ...x } : entry(f.type, at, x);
}
const openMed = m => { const cur = m?.doses?.at(-1); S.form = m ? { ...m, times: [...(m.times || [])], freq: { kind: 'daily', days: [], every: 2, start: today(), ...m.freq } } : { name: '', mode: 'daily', times: [], freq: { kind: 'daily', days: [], every: 2, start: today() } }; Object.assign(S.form, { doses: (m?.doses || []).map(d => ({ ...d })), dose: cur?.text || '', doseFrom: cur?.from || today() }); go('med'); };

// Файл сначала готовится, потом отдаётся отдельным нажатием: иначе iOS не откроет окно «Поделиться».
function giveFile(blob, name, title, after) {
  const file = new File([blob], name, { type: blob.type }), can = !framed && navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android|Macintosh.*Mobile/.test(navigator.userAgent);
  sheet(`<h2>${title}</h2><p class="soft">${framed ? 'В пробном просмотре файл сохранить нельзя.' : can ? 'В открывшемся окне выбери «Сохранить в Файлы» или отправь, кому нужно.' : 'Файл сохранится в загрузки.'}</p><button class="btn" id="give" ${framed ? 'disabled' : ''}>${can ? 'Сохранить или отправить' : 'Скачать'}</button><button class="btn ghost" data-a="close">Закрыть</button>`);
  $('#give').onclick = async () => {
    try {
      if (can) await navigator.share({ files: [file] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
      closeSheet(); await after?.(); toast('Файл отдан');
    } catch (e) { if (e.name !== 'AbortError') fail(e); }
  };
}
const applyTheme = () => { const t = S.meta.theme || 'auto', dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('meta[name=theme-color]').content = dark ? '#241d2e' : '#ebe2f6'; };

// ---- Названия лекарств ----
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
// Названия, введённые вручную до того, как дневник начал их запоминать. Удалённые из списка не возвращаются.
const typedNames = () => S.entries.filter(e => e.type === 'dose' && !e.medId).sort(C.byTime).reverse().filter((e, i, l) => l.findIndex(x => sameName(x.medName, e.medName)) === i && !S.meds.some(m => sameName(m.name, e.medName)));
// Введённое название остаётся в списке «По необходимости». Если такое уже есть, второе не создаётся.
async function keepName(name, dose, day) {
  const old = S.meds.find(m => !m.archived && sameName(m.name, name)) || S.meds.find(m => m.mode === 'prn' && sameName(m.name, name)); if (old && !old.archived) return old;
  const m = old ? { ...old, archived: false, updated: Date.now() } : { id: uid(), name: name.trim(), mode: 'prn', created: Date.now(), updated: Date.now(), archived: false, ...(dose ? { doses: [{ from: day, text: dose }] } : {}) };
  await save('meds', m); return m;
}
async function markDose(m, slot, day, picked) {
  const mark = async (at, noTime) => {
    const e = entry('dose', at, { medId: m.id, medName: m.name, slot, slotDay: day, ...(C.doseAt(m, day) ? { dose: C.doseAt(m, day) } : {}), ...(noTime ? { noTime: true } : {}) });
    await save('entries', e); render();
    if (picked) toast(`${m.name}: отмечено${noTime ? '' : ' в ' + at.slice(11)}`, 'Отменить', async () => { await removeEntry(e.id); render(); });
    else if (!noTime && day === today()) toast(`Отмечено в ${at.slice(11)}`);
  }, free = () => mark(day + 'T12:00', true);
  if (S.meta.noTime) return free();
  if (day === today()) return mark(now());
  sheet(`<h2>${esc(m.name)}</h2><p class="soft">${C.dayName(day)}. Во сколько был приём на самом деле?</p><div class="two"><label class="f"><span>Дата</span><input type="date" id="pd" value="${day}"></label><label class="f"><span>Время</span><input type="time" id="pt" value="${/:/.test(slot) ? slot : ''}"></label></div><p class="err" id="pe" hidden></p><button class="btn" id="pok">Отметить</button><button class="btn quiet" id="pfree">Отметить без времени</button><button class="btn ghost" data-a="close">Закрыть</button>`);
  $('#pfree').onclick = async () => { try { await free(); closeSheet(); } catch (e) { fail(e); } };
  $('#pok').onclick = async () => { const at = `${$('#pd').value}T${$('#pt').value}`; if (at.length !== 16 || at > now()) { $('#pe').hidden = false; $('#pe').textContent = at.length !== 16 ? 'Укажи дату и время' : 'Это время ещё не наступило'; return; } try { await mark(at); closeSheet(); } catch (e) { fail(e); } };
}

// ---- Действия ----
const A = {
  async start() { await setMeta('welcomed', true); tab('today'); }, welcome: () => go('welcome'),
  tab: d => tab(d.v), back, close: closeSheet, settings: () => go('settings'), day: d => go('day', { day: d.day }), doses: d => go('doses', { day: d.day }),
  scale: d => go('scale', { id: d.id, val: S.draft[d.id] ?? latest(today())[d.id]?.v }),
  async scaleOk() { const r = route(); S.draft[r.id] = r.val; await saveDraft(); hit = { a: 'scale', id: r.id }; back(); },
  async scaleSkip() { delete S.draft[route().id]; await saveDraft(); back(); },
  async saveState() { const e = entry('state', now(), { values: { ...S.draft }, ...(S.draftText.trim() ? { text: S.draftText.trim() } : {}) }); await save('entries', e); S.draft = {}; S.draftText = ''; await saveDraft(); go('saved', { id: e.id }); },
  sleep: () => openForm({ type: 'sleep', date: now().slice(0, 10) }),
  ym(d) { const r = route(); r.ym = C.addMonths(r.ym || r.day.slice(0, 7), +d.n); render(); }, pick(d) { route().day = d.day; render(); },
  week(d) { const r = route(); r.day = C.addDays(r.day, +d.n); render(); }, shift(d) { const r = route(); r.day = C.addDays(r.day, +d.n); render(); },
  add: d => openForm({ type: 'event', date: d.day }), editEntry: d => openForm(S.entries.find(e => e.id === d.id)),
  async delEntry(d) { await leave(d.id); await removeEntry(d.id); render(); swiped(); },
  askDelMed(d) {
    const m = S.meds.find(x => x.id === d.id), day = route().day, at = `data-id="${m.id}" data-slot="${d.slot}" data-day="${day}"`;
    closeSwipes(); sheet(`<h2>Удалить «${esc(m.name)}»?</h2><p class="soft">Прошлые отметки о приёме в дневнике останутся.</p><button class="btn quiet" data-a="skipMed" ${at}>${day === today() ? 'Только на сегодня' : 'Только на ' + C.dayName(day, false)}</button><button class="btn quiet" data-a="dropMed" ${at}>На всём календаре</button><button class="btn ghost" data-a="close">Отмена</button>`);
  },
  async skipMed(d) { const m = S.meds.find(x => x.id === d.id); await leave(d.id, d.slot); await save('meds', { ...m, skip: [...new Set([...(m.skip || []), `${d.day}|${d.slot}`])], updated: Date.now() }); render(); swiped(); toast(d.day === today() ? 'Убрано на сегодня' : `Убрано на ${C.dayName(d.day, false)}`, 'Вернуть', () => restoreMed(m)); },
  async dropMed(d) { const m = S.meds.find(x => x.id === d.id); await leave(d.id); await save('meds', { ...m, archived: true, updated: Date.now() }); render(); swiped(); toast('Удалено из календаря', 'Вернуть', () => restoreMed(m)); },
  async unskip() { const day = route().day; for (const m of S.meds) if (m.skip?.some(s => s.startsWith(day))) await save('meds', { ...m, skip: m.skip.filter(s => !s.startsWith(day)), updated: Date.now() }); render(); },
  async fold() { const r = route(); await setMeta('medWeek', !S.meta.medWeek); r.ym = r.day.slice(0, 7); render(); },
  async trackTime() { await setMeta('noTime', !S.meta.noTime); render(); toast(S.meta.noTime ? 'Приёмы отмечаются без времени' : 'Время приёма записывается'); },
  noTimeForm() { S.form.noTime = !S.form.noTime; render(); },
  step(d) { const f = S.form, o = d.k === 'state' ? f.values : f; if (o[d.id] === +d.v) delete o[d.id]; else o[d.id] = +d.v; render(); },
  async saveForm() {
    const e = readForm(), isNew = !S.form.id, typed = isNew && e.type === 'dose' && !e.medId;
    if (typed) { const m = await keepName(e.medName, e.dose, C.dayOf(e.at)); Object.assign(e, { medId: m.id, medName: m.name, slot: m.mode === 'prn' ? 'prn' : null }); }
    await save('entries', e); back(); toast(typed ? 'Записано, название сохранено' : isNew ? `Записано на ${C.dayName(C.entryDay(e), false)}` : 'Изменено');
  },
  async delForm() { const id = S.form.id; S.stack = S.stack.filter(r => r.v !== 'saved'); await removeEntry(id); back(); if (!S.stack.length) tab('today'); },
  async tick(d) {
    const day = route().day, m = S.meds.find(x => x.id === d.id), ds = S.entries.filter(e => e.type === 'dose' && e.medId === m.id && e.slot === d.slot && e.slotDay === day).sort(C.byTime);
    if (ds.length) return ds.length > 1 ? go('doses', { day }) : sheet(`<h2>${esc(m.name)}</h2><p>Отмечено${C.timeOf(ds[0]) ? ' в ' + C.timeOf(ds[0]) : ''}, ${C.dayName(ds[0].at.slice(0, 10), false)}</p><button class="btn" data-a="editEntry" data-id="${ds[0].id}">Исправить</button><button class="btn quiet" data-a="delEntry" data-id="${ds[0].id}">Отменить отметку</button>${d.slot === 'prn' ? `<button class="btn quiet" data-a="took" data-day="${day}" data-id="${m.id}">Отметить ещё раз</button>` : ''}<button class="btn ghost" data-a="close">Закрыть</button>`);
    await markDose(m, d.slot, day);
  },
  took(d) {
    if (d.id) return openForm({ type: 'dose', date: d.day, medId: d.id });
    const ms = S.meds.filter(m => !m.archived), old = typedNames(), row = (at, name, sub) => `<button class="row" data-a="pickMed" data-day="${d.day}" ${at}><span class="grow"><b>${esc(name)}</b><br><span class="soft">${sub}</span></span>${I('plus')}</button>`;
    if (!ms.length && !old.length) return A.newName(d);
    sheet(`<h2>Что отметить?</h2><p class="soft">${d.day === today() ? 'Сегодня' : C.dayName(d.day)}. Нажми на название, и приём запишется.</p><div class="card list names">${ms.map(m => row(`data-id="${m.id}"`, C.medTitle({ medName: m.name, dose: C.doseAt(m, d.day) }), C.freqText(m))).join('')}${old.map(e => row(`data-v="${esc(e.medName)}"`, C.medTitle(e), 'Из прошлых записей')).join('')}</div><button class="btn quiet" data-a="newName" data-day="${d.day}">Другое название</button><button class="btn ghost" data-a="close">Закрыть</button>`);
  },
  newName: d => openForm({ type: 'dose', date: d.day, medId: '' }),
  async pickMed(d) {
    const e = d.id ? null : typedNames().find(x => x.medName === d.v), m = d.id ? S.meds.find(x => x.id === d.id) : await keepName(e.medName, e.dose, d.day);
    const taken = S.entries.some(x => x.type === 'dose' && x.medId === m.id && x.slot === 'day' && x.slotDay === d.day);
    if (m.mode === 'schedule' || (m.mode === 'daily' && taken)) return A.took({ day: d.day, id: m.id }); // приём сверх плана: время и доза уточняются в форме
    await markDose(m, m.mode === 'prn' ? 'prn' : 'day', d.day, true);
  },
  addEffect: d => openForm({ type: 'effect', date: d.day }),
  eff(d) { const f = S.form; f.effects = f.effects.includes(d.v) ? f.effects.filter(x => x !== d.v) : [...f.effects, d.v]; render(); },
  strength(d) { S.form.strength = S.form.strength === +d.v ? null : +d.v; render(); },
  delDose(d) { const f = S.form, top = f.doses.at(-1); f.doses = f.doses.filter(x => x.from !== d.v); if (top.from === d.v) { const c = f.doses.at(-1); f.dose = c.text; f.doseFrom = c.from; } render(); },
  newMed: () => openMed(), editMed: d => openMed(S.meds.find(m => m.id === d.id)), mode(d) { S.form.mode = d.v; render(); },
  wd(d) { const q = S.form.freq, v = +d.v; q.days = q.days.includes(v) ? q.days.filter(x => x !== v) : [...q.days, v].sort(); render(); },
  addTime() { const t = $('#newTime').value; if (!t) return toast('Сначала выбери время'); S.form.times = [...new Set([...S.form.times, t])].sort(); render(); }, delTime(d) { S.form.times = S.form.times.filter(t => t !== d.v); render(); },
  async saveMed() {
    const f = S.form, E = m => { throw { user: m }; }, name = f.name.trim(); if (!name) E('Укажи название');
    const m = { id: f.id || uid(), name, mode: f.mode, created: f.created || Date.now(), updated: Date.now(), archived: false, ...(f.skip ? { skip: f.skip } : {}) };
    const dose = f.dose.trim(), cur = f.doses.at(-1); let ds = f.doses;
    if (dose || cur) {
      if (!f.doseFrom) E('Укажи, с какого числа эта доза');
      if (cur && cur.text === dose) ds = ds.slice(0, -1); // та же доза, поправили только дату
      ds = [...ds.filter(x => x.from !== f.doseFrom), { from: f.doseFrom, text: dose }].sort((a, b) => (a.from < b.from ? -1 : 1));
      m.doses = ds;
    }
    if (f.mode === 'schedule') {
      const p = $('#newTime')?.value; if (p) f.times = [...new Set([...f.times, p])].sort();
      if (!f.times.length) E('Добавь хотя бы одно время'); m.times = f.times; const q = f.freq;
      if (q.kind === 'weekly' && !q.days.length) E('Выбери хотя бы один день'); if (q.kind === 'interval' && (!Number.isInteger(+q.every) || +q.every < 1 || !q.start)) E('Проверь число дней и дату начала');
      m.freq = q.kind === 'daily' ? { kind: 'daily' } : q.kind === 'weekly' ? { kind: 'weekly', days: q.days } : { kind: 'interval', every: +q.every, start: q.start };
    }
    await save('meds', m); back();
  },
  async archive() { const m = S.meds.find(x => x.id === S.form.id); await save('meds', { ...m, archived: true, updated: Date.now() }); back(); toast('Удалено из календаря', 'Вернуть', async () => { await save('meds', { ...m, updated: Date.now() }); render(); }); },
  async unarchive(d) { await save('meds', { ...S.meds.find(m => m.id === d.id), archived: false, updated: Date.now() }); render(); },
  period(d) { const r = route(); range(r); r.n = +d.v; render(); }, allDays() { route().all = true; render(); },
  async metric(d) { const m = metrics(); await setMeta('metrics', m.includes(d.v) ? m.filter(x => x !== d.v) : [...m, d.v]); render(); },
  pdf() {
    const r = route(); sheet(`<h2>PDF для врача</h2><p class="soft">${C.dayFull(r.from)} – ${C.dayFull(r.to)}</p><label class="check"><input type="checkbox" id="pn" checked>События, заметки и строчки к отметкам</label><label class="check"><input type="checkbox" id="pm" checked>Внеплановые траты</label><button class="btn" id="mk">Собрать PDF</button><button class="btn ghost" data-a="close">Закрыть</button>`);
    $('#mk').onclick = async ev => { const o = { notes: $('#pn').checked, money: $('#pm').checked }; ev.target.disabled = true; ev.target.textContent = 'Собираю…'; try { const { makePDF } = await import('./report.js'); giveFile(await makePDF(S.entries, S.meds, r.from, r.to, o), `Дневник ${r.from} - ${r.to}.pdf`, 'PDF готов'); } catch (e) { closeSheet(); fail(e); } };
  },
  json() { giveFile(new Blob([JSON.stringify(C.makeBackup(S.entries, S.meds), null, 1)], { type: 'application/json' }), `Копия дневника ${now().slice(0, 10)}.json`, 'Копия готова', async () => { await setMeta('lastBackup', Date.now()); render(); }); },
  csv() { giveFile(new Blob([C.toCSV(S.entries)], { type: 'text/csv' }), `Дневник ${now().slice(0, 10)}.csv`, 'Таблица готова'); },
  import: () => $('#file').click(),
  async theme(d) { await setMeta('theme', d.v); applyTheme(); render(); },
  wipe() { sheet(`<h2>Удалить все данные?</h2><p>Сотрутся ${C.plural(S.entries.length, 'запись', 'записи', 'записей')} и список лекарств. Вернуть их можно будет только из копии.</p><button class="btn quiet" id="wp">Удалить навсегда</button><button class="btn" data-a="close">Оставить</button>`); $('#wp').onclick = async () => { try { await DB.wipe(); closeSheet(); await reload(); applyTheme(); tab('today'); } catch (e) { fail(e); } }; },
};
async function importFile(file) {
  const b = C.readBackup(await file.text()), n = C.plural(b.entries.length, 'запись', 'записи', 'записей');
  sheet(`<h2>Копия прочитана</h2><p>${n}, ${C.plural(b.meds.length, 'лекарство', 'лекарства', 'лекарств')}${b.exportedAt && !isNaN(new Date(b.exportedAt)) ? `, сделана ${C.dayFull(C.stamp(new Date(b.exportedAt)).slice(0, 10))}` : ''}.</p><button class="btn" id="im">Добавить к текущим</button><button class="btn quiet" id="ir">Заменить всё содержимое</button><p class="soft">Замена сотрёт записи, которых нет в копии. Сейчас в дневнике: ${S.entries.length}.</p><button class="btn ghost" data-a="close">Отмена</button>`);
  const run = rep => async () => { try { await DB.restore(b, rep); closeSheet(); await reload(); render(); toast(`Восстановлено. В дневнике: ${S.entries.length}`); } catch (e) { fail(e); } };
  $('#im').onclick = run(false); $('#ir').onclick = run(true);
}

// ---- Свайп влево ----
const sw = (act, name, on) => `<button class="switch" role="switch" aria-checked="${!!on}" data-a="${act}"><span>${name}</span><i></i></button>`;
const restoreMed = async m => { await save('meds', { ...m, updated: Date.now() }); render(); };
const swiped = () => { if (!S.meta.swiped) setMeta('swiped', true).catch(() => {}); };
const closeSwipes = keep => document.querySelectorAll('.swipe.open').forEach(e => { if (e !== keep) { e.classList.remove('open'); e.style.removeProperty('--x'); } });
// Карточка уезжает влево и освобождает место, и только потом запись убирается из списка.
async function leave(id, slot) {
  const els = [...document.querySelectorAll('.swipe')].filter(e => { const b = e.firstElementChild.dataset; return b.id === id && (slot == null || b.slot === slot); });
  if (!els.length || calm.matches) return;
  for (const e of els) { e.style.height = e.offsetHeight + 'px'; e.classList.add('gone'); void e.offsetHeight; e.style.height = '0px'; e.style.marginTop = '0px'; e.style.setProperty('--x', -e.offsetWidth - 8 + 'px'); }
  await new Promise(r => setTimeout(r, 270));
}
const OPEN = 104;
let sp = null, noClick = false;
document.addEventListener('pointerdown', ev => {
  noClick = false; const el = ev.target.closest('.swipe'); closeSwipes(el);
  sp = el && ev.isPrimary && !ev.target.closest('.del') ? { el, x: ev.clientX, y: ev.clientY, base: el.classList.contains('open') ? -OPEN : 0, on: false, dx: 0 } : null;
});
document.addEventListener('pointermove', ev => {
  if (!sp || !ev.isPrimary) return; const dx = ev.clientX - sp.x, dy = ev.clientY - sp.y;
  if (!sp.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sp = null; return; } if (Math.abs(dx) < 9) return; sp.on = true; sp.x += Math.sign(dx) * 9; sp.el.classList.add('drag'); try { sp.el.setPointerCapture(ev.pointerId); } catch { /* палец уже отпущен */ } }
  sp.dx = Math.min(0, sp.base + ev.clientX - sp.x); sp.el.style.setProperty('--x', sp.dx + 'px'); sp.el.classList.toggle('full', sp.dx < -sp.el.offsetWidth * .55);
});
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => {
  if (!sp) return; const { el, on, dx } = sp; sp = null; if (!on) return;
  noClick = true; setTimeout(() => (noClick = false), 60); el.classList.remove('drag');
  const full = t === 'pointerup' && el.classList.contains('full'), open = full || (t === 'pointerup' && dx < -OPEN / 2); el.classList.remove('full');
  el.classList.toggle('open', open); if (open) el.style.setProperty('--x', (full ? -el.offsetWidth - 8 : -OPEN) + 'px'); else el.style.removeProperty('--x');
  if (full) setTimeout(() => el.firstElementChild.click(), 80);
});
// Жест не должен заодно открывать карточку, а нажатие на сдвинутую карточку просто возвращает её на место.
document.addEventListener('click', ev => {
  const back = ev.target.closest?.('.swipe.open') && !ev.target.closest('.del');
  if (!noClick && !back) return;
  if (!noClick) closeSwipes(); noClick = false; ev.stopPropagation(); ev.preventDefault();
}, true);

let busy = false;
document.addEventListener('click', async ev => {
  if (ev.target.id === 'sheet') return closeSheet();
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || busy) return;
  busy = true; if (b.closest('#sheet')) closeSheet();
  try { S.err = ''; hit = { ...b.dataset }; await A[b.dataset.a](b.dataset); } catch (e) { if (e?.user) { S.err = e.user; render(); $('.err')?.scrollIntoView({ block: 'center' }); } else fail(e); } finally { busy = false; hit = null; }
});
const autoSleep = () => { const f = S.form, m = C.sleepMinutes(f.bed, f.time); if (m != null) { f.h = String(Math.floor(m / 60)); f.m = String(m % 60); for (const k of ['h', 'm']) { const el = $(`[data-f=${k}]`); if (el) el.value = f[k]; } } };
document.addEventListener('input', ev => {
  if (ev.target.id === 'draftText') { S.draftText = ev.target.value; saveDraft().catch(fail); return; }
  const k = ev.target.dataset.f, v = ev.target.value; if (!k || !S.form) return;
  if (k === 'type') { S.form.type = v; if (v === 'sleep' && !S.form.touched) S.form.time = ''; const m = v === 'dose' && S.meds.find(x => !x.archived); S.form.medId = m ? m.id : ''; S.form.dose = m ? C.doseAt(m, S.form.date) : ''; return render(); }
  if (k === 'kind') { S.form.freq.kind = v; return render(); }
  if (k === 'every' || k === 'start') { S.form.freq[k] = v; return; }
  S.form[k] = v; if (k === 'dose' && route().v === 'med') { const c = S.form.doses.at(-1); S.form.doseFrom = c && c.text === v.trim() ? c.from : S.form.doseTouched || today(); $('[data-f=doseFrom]').value = S.form.doseFrom; }
  if (k === 'doseFrom') S.form.doseTouched = v;
  if (k === 'time') S.form.touched = true;
  if (k === 'medId' && S.form.type === 'dose') { if (!S.form.id) S.form.dose = C.doseAt(S.meds.find(m => m.id === v), S.form.date); render(); }
  if (S.form.type === 'sleep' && (k === 'bed' || k === 'time')) autoSleep();
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'file' && ev.target.files[0]) { importFile(ev.target.files[0]).catch(e => sheet(`<h2>Не получилось</h2><p>${esc(e.message)}</p><button class="btn" data-a="close">Понятно</button>`)); ev.target.value = ''; }
  const k = ev.target.dataset.r; if (k && ev.target.value) { const r = route(); r[k] = ev.target.value; if (r.from > r.to) r[k === 'from' ? 'to' : 'from'] = r[k]; if (C.diffDays(r.from, r.to) > 730) { r[k === 'from' ? 'to' : 'from'] = C.addDays(r[k], k === 'from' ? 730 : -730); toast('Период не длиннее двух лет'); } render(); }
});
// ---- Облачка-мысли ----
// Координаты в единицах картинки 1254×1254. float: облачко покачивается на месте; arc: поток идёт по дуге над головой за trip секунд.
const SKY = {
  'thoughts-0': { float: [1011, 715, 14, 11, 11], items: [['big', 474]] },
  'thoughts-25': { float: [777, 92, 26, 12, 6.5], items: [['a', 202]] },
  'thoughts-75': { trip: 17, dir: -1, items: Array.from({ length: 5 }, (_, i) => [i % 2 ? 'b' : 'a', [178, 196, 170, 188, 176][i]]) },
  'thoughts-100': { trip: 6.5, dir: 1, items: Array.from({ length: 10 }, (_, i) => [i % 2 ? 'b' : 'a', [150, 118, 168, 104, 140, 176, 112, 156, 126, 146][i]]) },
};
// Клубок лежит отдельно от панды и лениво перекатывается.
const YARN = { 'interest-0': ['yarn-0', 'left:5.98%;top:65.47%;width:28.95%;transform-origin:54.3% 47.8%'], 'interest-25': ['yarn-25', 'left:65.39%;top:75.12%;width:25.04%;transform-origin:54.8% 50%'] };
const yarn = p => `<img class="yarn" src="img/${YARN[p][0]}.webp" alt="" style="${YARN[p][1]}">`;
const cloudImgs = p => (SKY[p]?.items || []).map(([k, w]) => `<img class="cl" src="img/cloud-${k}.webp" alt="" style="width:${w / 12.54}%">`).join('');
function startSky() {
  const box = $('.poses'), all = [...box.querySelectorAll('.pose')].filter(e => SKY[e.dataset.p]).map(e => ({ e, k: SKY[e.dataset.p], c: [...e.querySelectorAll('.cl')], seen: 0 }));
  let W = box.clientWidth;
  const put = t => all.forEach(o => {
    if (o.e.classList.contains('on')) o.seen = t; else if (t && t - o.seen > .4) return; // уходящая поза доигрывает, пока гаснет
    o.c.forEach((c, i) => {
      let x, y, f = 1, tilt = 0;
      if (o.k.float) { const [cx, cy, ax, ay, T] = o.k.float, a = t / T * Math.PI * 2; x = cx + Math.sin(a) * ax; y = cy + Math.sin(a * 2 + 1) * ay; }
      else {
        let u = ((i + .5) / o.c.length + t / o.k.trip) % 1; if (o.k.dir < 0) u = 1 - u;
        const a = (192 - u * 206) * Math.PI / 180, wob = Math.sin(t * 1.7 + i * 2.4) * 9;
        x = 616 + Math.cos(a) * (478 + wob); y = 474 - Math.sin(a) * (382 + wob); tilt = (u - .5) * 34;
        const s = Math.min(1, Math.min(u, 1 - u) / .13); f = s * s * (3 - 2 * s); // у концов дуги облачко появляется и тает
      }
      c.style.opacity = f; c.style.transform = `translate(${x / 1254 * W}px,${y / 1254 * W}px) translate(-50%,-50%) rotate(${tilt}deg) scale(${.55 + f * .45})`;
    });
  });
  put(0); if (calm.matches) return;
  let last = 0, t = 0;
  requestAnimationFrame(function step(now) { if (!box.isConnected) return; if (box.clientWidth) W = box.clientWidth; t += last ? Math.min(.05, (now - last) / 1000) : 0; last = now; put(t); requestAnimationFrame(step); });
}

// ---- Линейка: ползунок на пружине, деления поднимаются волной вокруг него ----
let ru = null, drag = false;
function startRuler(r) {
  const el = $('.ruler');
  ru = { el, r, s: C.SCALES.find(x => x.id === r.id), ticks: [...el.querySelectorAll('i')], thumb: el.querySelector('.thumb'), pos: r.val ?? 50, to: r.val ?? 50, vel: 0, lift: r.val == null ? 0 : 1, liftTo: r.val == null ? 0 : 1, num: r.val, raf: 0, t: 0 };
  paint();
}
function paint() {
  const { ticks, thumb, pos, lift } = ru;
  ticks.forEach((t, i) => { const d = (i * 2.5 - pos) / 7, w = Math.exp(-d * d) * lift; t.style.transform = `scaleY(${1 + w * (i % 10 ? 1.5 : .55)})`; t.style.opacity = (i % 10 ? .55 : .75) + w * .45; });
  thumb.style.left = pos + '%'; thumb.style.opacity = lift; thumb.style.transform = `scaleY(${.6 + lift * .4})`;
}
function frame(t) {
  if (!ru || !ru.el.isConnected) { ru = null; return; }
  const dt = Math.min(.032, (t - (ru.t || t - 16)) / 1000); ru.t = t;
  const k = drag ? 900 : 260, c = drag ? 58 : 25; // под пальцем почти без отставания, после отпускания мягкая посадка
  for (let i = 0; i < 2; i++) { const h = dt / 2; ru.vel += ((ru.to - ru.pos) * k - ru.vel * c) * h; ru.pos += ru.vel * h; }
  ru.lift += (ru.liftTo - ru.lift) * Math.min(1, dt * 14);
  let busyNum = false;
  if (ru.r.val != null) { const n = ru.num ?? ru.r.val; ru.num = Math.abs(ru.r.val - n) < .6 ? ru.r.val : n + (ru.r.val - n) * Math.min(1, dt * 16); busyNum = ru.num !== ru.r.val; $('#num').textContent = Math.round(ru.num) + '%'; }
  const rest = !drag && !busyNum && Math.abs(ru.to - ru.pos) < .03 && Math.abs(ru.vel) < .3 && Math.abs(ru.liftTo - ru.lift) < .01;
  if (rest) { ru.pos = ru.to; ru.vel = 0; ru.lift = ru.liftTo; ru.raf = 0; ru.t = 0; paint(); } else { paint(); ru.raf = requestAnimationFrame(frame); }
}
function wake() { if (calm.matches) { ru.pos = ru.to; ru.lift = ru.liftTo; ru.num = ru.r.val; $('#num').textContent = ru.r.val + '%'; paint(); } else if (!ru.raf) ru.raf = requestAnimationFrame(frame); }
function setScale(v) {
  const { r, s, el } = ru; ru.liftTo = 1; if (r.val === v) return;
  r.val = v; const w = $('#word'); w.textContent = C.word(s, v); play(w, 'in-word');
  el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', C.word(s, v));
  el.querySelectorAll('span').forEach(x => x.classList.toggle('on', +x.dataset.p === v));
  document.querySelectorAll('.pose').forEach(x => x.classList.toggle('on', x.dataset.p === C.pose(s.id, v)));
  $('[data-a=scaleOk]').disabled = false;
}
function rulerAt(ev, first) {
  const b = ru.el.getBoundingClientRect(), p = Math.max(0, Math.min(100, (ev.clientX - b.left) / b.width * 100));
  if (first && ru.r.val == null) ru.pos = p; // первое касание: ползунок появляется под пальцем
  ru.to = p; setScale(Math.round(p / 25) * 25); wake();
}
document.addEventListener('pointerdown', ev => { if (ru && ev.target.closest('.ruler')) { drag = true; rulerAt(ev, true); } else hover(ev); });
document.addEventListener('pointermove', ev => { if (drag && ru) rulerAt(ev); else if (ev.pointerType === 'mouse' || ev.buttons) hover(ev); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { if (drag && ru) { ru.to = ru.r.val; drag = false; wake(); } drag = false; });
document.addEventListener('touchstart', () => {}, { passive: true }); // включает отклик на нажатие в Safari
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && !$('#sheet').hidden) return closeSheet();
  if (!ev.target.closest('.ruler')) return; const d = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25 }[ev.key]; if (!d) return;
  ev.preventDefault(); setScale(Math.max(0, Math.min(100, (route().val ?? 50) + d))); ru.to = ru.r.val; wake();
});
// Возврат в приложение: новый день, правки из другой вкладки. Открытую форму не трогаем.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  try { const was = S.day; await reload(); S.day = today(); if (['form', 'med', 'scale'].includes(route().v) || !$('#sheet').hidden) return; if (was !== S.day && S.stack.length === 1) tab(S.stack[0].v); else render(); } catch (e) { fail(e); }
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (route().v === 'history') drawCharts(route()); } });

(async () => {
  try { await reload(); S.day = today(); applyTheme(); render(); S.persisted = await navigator.storage?.persisted?.().catch(() => null); }
  catch (e) { console.error(e); $('#app').innerHTML = '<p class="boot">Не открылась база на телефоне. Закрой приложение и открой снова. Если открыто в приватном окне, открой в обычном.</p>'; return; }
  for (const id in C.ART) for (const v of C.ART[id]) new Image().src = `img/${id}-${v}.webp`;
  if (!framed && 'serviceWorker' in navigator) {
    let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => asked && location.reload());
    const offer = w => toast('Есть обновление', 'Обновить', () => { asked = true; w.postMessage('update'); }, 12000);
    try { const reg = await navigator.serviceWorker.register('sw.js'); if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => w.state === 'installed' && navigator.serviceWorker.controller && offer(w)); }); } catch (e) { console.warn('Офлайн-режим не включился', e); }
  }
})();
