// Чистая логика без экрана и базы: шкалы, даты, расписание, копии.
export const VERSION = '0.6.0';
export const SCHEMA = 2; // 2: дозы, побочные эффекты
export const STEPS = [0, 25, 50, 75, 100];
export const DAY_START_HOUR = 4; // отметка в 02:00 относится к прошедшему дню

export const SCALES = [
  { id: 'mood', name: 'Настроение', words: ['Очень плохое', 'Сниженное', 'Спокойное', 'Приподнятое', 'Очень приподнятое'] },
  { id: 'energy', name: 'Энергия', words: ['Нет сил', 'Мало', 'Как обычно', 'Много', 'Через край'] },
  { id: 'anxiety', name: 'Тревога', words: ['Нет', 'Слабая', 'Заметная', 'Сильная', 'Очень сильная'] },
  { id: 'irritability', name: 'Раздражительность', words: ['Нет', 'Слабая', 'Заметная', 'Сильная', 'Очень сильная'] },
  { id: 'thoughts', name: 'Скорость мыслей', words: ['Очень медленно', 'Медленно', 'Как обычно', 'Быстро', 'Мысли несутся'] },
  { id: 'interest', name: 'Интерес к занятиям', words: ['Нет', 'Слабый', 'Как обычно', 'Сильный', 'Очень сильный'] },
  { id: 'social', name: 'Общительность', words: ['Избегаю людей', 'Меньше обычного', 'Как обычно', 'Больше обычного', 'Очень тянет к людям'] },
  { id: 'impulsivity', name: 'Импульсивность', words: ['Нет', 'Слабая', 'Заметная', 'Сильная', 'Очень сильная'] },
];
export const SLEEP_SCALES = [
  { id: 'rest', name: 'Отдых после сна', words: ['Совсем нет', 'Слабый', 'Средний', 'Хороший', 'Полный'] },
  { id: 'need', name: 'Потребность во сне', words: ['Намного меньше обычной', 'Меньше обычной', 'Как обычно', 'Больше обычной', 'Намного больше обычной'] },
];
export const TYPES = { state: 'Состояние', sleep: 'Сон', dose: 'Приём лекарства', effect: 'Побочный эффект', event: 'Событие', expense: 'Внеплановая трата', note: 'Заметка' };
export const MODES = { daily: 'Ежедневно без времени', schedule: 'По расписанию', prn: 'По необходимости' };

export const EFFECTS = ['Сонливость', 'Тошнота', 'Головная боль', 'Головокружение', 'Тремор', 'Сухость во рту', 'Беспокойство', 'Изменился аппетит'];
export const STRENGTH = ['', 'Слабо', 'Заметно', 'Сильно'];
// Нарисованные позы. Чего здесь нет, показывает спокойная панда. Новую шкалу добавить сюда и в FILES в sw.js.
export const ART = { mood: [0, 25, 50, 75, 100], anxiety: [25, 50, 75, 100], irritability: [25, 50, 75, 100], impulsivity: [25, 50, 75, 100], energy: [0, 25, 75, 100], thoughts: [0, 25, 75, 100], interest: [0, 25, 75, 100], social: [0, 25, 75, 100] };
export const pose = (id, v) => (ART[id]?.includes(v) ? `${id}-${v}` : 'mood-50');
export const word = (scale, v) => scale.words[Math.round(v / 25)] ?? '';
const p2 = n => String(n).padStart(2, '0');

// Дата хранится строкой местного времени, поэтому поездка в другой пояс не сдвигает старые записи.
export const stamp = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const utc = day => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (day, n) => new Date(utc(day) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const weekday = day => (new Date(utc(day)).getUTCDay() + 6) % 7; // 0 = понедельник
export const dayOf = at => (+at.slice(11, 13) < DAY_START_HOUR ? addDays(at.slice(0, 10), -1) : at.slice(0, 10));
export const entryDay = e => (e.type === 'sleep' ? e.at.slice(0, 10) : dayOf(e.at)); // сон пишется на дату пробуждения
export const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const sleepMinutes = (bed, wake) => (bed && wake ? (minutes(wake) - minutes(bed) + 1440) % 1440 : null);
export const sortKey = t => (minutes(t) + 1440 - DAY_START_HOUR * 60) % 1440;
export const timeOf = e => (e.noTime ? '' : e.at.slice(11)); // приём можно отметить без времени, тогда в at стоит полдень
export const byDay = (a, b) => (!!b.noTime - !!a.noTime) || byTime(a, b); // внутри дня записи без времени идут первыми
export const byTime = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.created - b.created);

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_G = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
export const WDS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const monthName = ym => `${MONTHS[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
export const dayName = (day, wd = true) => `${+day.slice(8)} ${MONTHS_G[+day.slice(5, 7) - 1]}${wd ? ', ' + WD[weekday(day)] : ''}`;
export const dayShort = day => `${day.slice(8)}.${day.slice(5, 7)}`;
export const dayFull = day => `${day.slice(8)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
export const duration = m => (m == null ? '—' : `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}`);
export const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
export const addMonths = (ym, n) => { const x = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(x / 12)}-${p2((x % 12) + 1)}`; };

// Что показать в списке лекарств на выбранный день.
export function slotsFor(meds, day) {
  const out = [];
  for (const m of meds) {
    if (m.archived) continue;
    if (m.mode === 'daily') out.push({ med: m, slot: 'day', order: -1 });
    else if (m.mode === 'prn') out.push({ med: m, slot: 'prn', order: 9999 });
    else {
      const f = m.freq, d = f.kind === 'interval' ? diffDays(f.start, day) : 0;
      const on = f.kind === 'daily' || (f.kind === 'weekly' && f.days.includes(weekday(day))) || (f.kind === 'interval' && d >= 0 && d % f.every === 0);
      if (on) for (const t of m.times) out.push({ med: m, slot: t, order: sortKey(t) });
    }
  }
  return out.filter(x => !x.med.skip?.includes(`${day}|${x.slot}`)).sort((a, b) => a.order - b.order || a.med.created - b.med.created);
}
export const freqText = m => (m.mode !== 'schedule' ? MODES[m.mode] : (m.freq.kind === 'daily' ? 'Каждый день' : m.freq.kind === 'weekly' ? m.freq.days.map(d => WDS[d]).join(', ') : `Раз в ${plural(m.freq.every, 'день', 'дня', 'дней')}`) + ' · ' + m.times.join(', '));

// Доза хранится историей: с какой даты какая. Приложение её только показывает и ничего не советует.
export const doseAt = (m, day) => [...(m?.doses || [])].reverse().find(d => d.from <= day)?.text || '';
export const doseMarks = (meds, from, to) => meds.flatMap(m => (m.doses || []).filter(d => d.text && d.from >= from && d.from <= to).map(d => ({ day: d.from, label: `${m.name}: ${d.text}` }))).sort((a, b) => (a.day < b.day ? -1 : 1));
export const medTitle = e => e.medName + (e.dose ? `, ${e.dose}` : '');

// Точки графика. Пропуски остаются пропусками: линия рвётся, если между замерами больше полутора суток.
export function series(entries, metric, from, to) {
  const pts = entries.filter(e => e.type === 'state' && e.values[metric] != null && entryDay(e) >= from && entryDay(e) <= to).sort(byTime)
    .map(e => ({ x: Math.min(diffDays(from, to) + 1, diffDays(from, e.at.slice(0, 10)) + minutes(e.at.slice(11)) / 1440), v: e.values[metric], e }));
  const segs = [];
  pts.forEach((p, i) => (i && p.x - pts[i - 1].x <= 1.5 ? segs.at(-1).push(p) : segs.push([p])));
  return { pts, segs };
}
export function sleepByDay(entries, from, to) {
  const m = new Map();
  for (const e of entries) if (e.type === 'sleep' && e.minutes != null && entryDay(e) >= from && entryDay(e) <= to) m.set(entryDay(e), (m.get(entryDay(e)) || 0) + e.minutes);
  return m;
}

export function describe(e) {
  if (e.type === 'state') return SCALES.filter(s => e.values[s.id] != null).map(s => `${s.name}: ${e.values[s.id]}% (${word(s, e.values[s.id]).toLowerCase()})`).join('; ') + (e.text ? `. ${e.text}` : '');
  if (e.type === 'effect') return [e.effects?.join(', '), STRENGTH[e.strength || 0].toLowerCase(), e.medName && `возможно, ${e.medName}`, e.text].filter(Boolean).join(' · ');
  if (e.type === 'sleep') return [e.minutes != null && duration(e.minutes), e.bed && `${e.bed}–${e.at.slice(11)}`, ...SLEEP_SCALES.map(s => e[s.id] != null && `${s.name.toLowerCase()}: ${word(s, e[s.id]).toLowerCase()}`), e.text].filter(Boolean).join('; ');
  if (e.type === 'dose') return [medTitle(e), doseKind(e), e.noTime && 'без времени', e.text].filter(Boolean).join(' · ');
  if (e.type === 'expense') return [e.text, e.sum != null && `${money(e.sum)} ₽`].filter(Boolean).join(' · ');
  return e.text;
}
export const doseKind = e => (e.slot === 'day' ? MODES.daily : e.slot === 'prn' ? MODES.prn : e.slot ? `По расписанию · ${e.slot}` : 'Вне расписания');
export const money = n => String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ---- Копия ----
export const makeBackup = (entries, meds) => ({ app: 'panda-tracker', schema: SCHEMA, version: VERSION, exportedAt: new Date().toISOString(), entries, meds });

const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(utc(s)) && addDays(s, 0) === s;
const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isAt = s => typeof s === 'string' && s.length === 16 && s[10] === 'T' && isDay(s.slice(0, 10)) && isTime(s.slice(11));
const isId = s => typeof s === 'string' && /^[\w-]{1,64}$/.test(s);
const step = v => Number.isInteger(v) && v >= 0 && v <= 100;
const num = (v, d) => (Number.isFinite(v) ? v : d);
const str = v => (typeof v === 'string' ? v : '');

function cleanEntry(e) {
  if (!e || !isId(e.id) || !Object.hasOwn(TYPES, e.type) || !isAt(e.at)) throw 0;
  const r = { id: e.id, type: e.type, at: e.at, tz: num(e.tz, 0), created: num(e.created, 0), updated: num(e.updated, 0) };
  if (str(e.text)) r.text = e.text;
  if (e.type === 'state') {
    r.values = {};
    for (const s of SCALES) if (e.values?.[s.id] != null) { if (!step(e.values[s.id])) throw 0; r.values[s.id] = e.values[s.id]; }
    if (!Object.keys(r.values).length) throw 0;
  } else if (e.type === 'sleep') {
    if (e.bed) { if (!isTime(e.bed)) throw 0; r.bed = e.bed; }
    if (e.minutes != null) { if (!Number.isInteger(e.minutes) || e.minutes < 0 || e.minutes > 1440) throw 0; r.minutes = e.minutes; }
    for (const s of SLEEP_SCALES) if (e[s.id] != null) { if (!step(e[s.id])) throw 0; r[s.id] = e[s.id]; }
  } else if (e.type === 'dose') {
    if (!str(e.medName)) throw 0;
    if (str(e.dose)) r.dose = e.dose;
    r.medName = e.medName; r.medId = isId(e.medId) ? e.medId : null;
    r.slot = e.slot === 'day' || e.slot === 'prn' || isTime(e.slot) ? e.slot : null;
    if (e.noTime === true) r.noTime = true;
    r.slotDay = isDay(str(e.slotDay)) ? e.slotDay : dayOf(e.at);
  } else if (e.type === 'effect') {
    if (Array.isArray(e.effects) && e.effects.length) { if (!e.effects.every(str)) throw 0; r.effects = [...e.effects]; }
    if (e.strength != null) { if (![1, 2, 3].includes(e.strength)) throw 0; r.strength = e.strength; }
    if (str(e.medName)) { r.medName = e.medName; r.medId = isId(e.medId) ? e.medId : null; }
    if (!r.effects && !r.text) throw 0;
  } else if (e.type === 'expense') { if (e.sum != null) { if (!Number.isFinite(e.sum) || e.sum < 0) throw 0; r.sum = e.sum; } }
  else if (!r.text) throw 0;
  return r;
}
function cleanMed(m) {
  if (!m || !isId(m.id) || !str(m.name) || !Object.hasOwn(MODES, m.mode)) throw 0;
  const r = { id: m.id, name: m.name, mode: m.mode, created: num(m.created, 0), updated: num(m.updated, 0), archived: !!m.archived };
  if (Array.isArray(m.doses) && m.doses.length) { if (!m.doses.every(d => d && isDay(str(d.from)) && typeof d.text === 'string')) throw 0; r.doses = m.doses.map(d => ({ from: d.from, text: d.text })).sort((a, b) => (a.from < b.from ? -1 : 1)); }
  if (Array.isArray(m.skip)) r.skip = m.skip.filter(s => typeof s === 'string' && /^\d{4}-\d\d-\d\d\|(day|prn|\d\d:\d\d)$/.test(s)); // скрыто на отдельные дни
  if (m.mode === 'schedule') {
    const f = m.freq || {};
    if (!Array.isArray(m.times) || !m.times.length || !m.times.every(isTime)) throw 0;
    r.times = [...m.times];
    if (f.kind === 'daily') r.freq = { kind: 'daily' };
    else if (f.kind === 'weekly' && Array.isArray(f.days) && f.days.length && f.days.every(d => Number.isInteger(d) && d >= 0 && d < 7)) r.freq = { kind: 'weekly', days: [...f.days] };
    else if (f.kind === 'interval' && Number.isInteger(f.every) && f.every > 0 && isDay(str(f.start))) r.freq = { kind: 'interval', every: f.every, start: f.start };
    else throw 0;
  }
  return r;
}
// Копия принимается целиком или не принимается вовсе: тихо терять записи нельзя.
export function readBackup(text) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error('Файл не читается. Нужна копия в формате JSON.'); }
  if (o?.app !== 'panda-tracker' || !Array.isArray(o.entries) || !Array.isArray(o.meds)) throw new Error('Это не копия этого приложения.');
  if (!(o.schema <= SCHEMA)) throw new Error('Копия сделана более новой версией. Сначала обнови приложение.');
  const run = (list, f, what) => list.map((x, i) => { try { return f(x); } catch { throw new Error(`Копия повреждена: ${what} №${i + 1}. Ничего не изменено.`); } });
  return { entries: run(o.entries, cleanEntry, 'запись'), meds: run(o.meds, cleanMed, 'лекарство'), exportedAt: str(o.exportedAt) };
}

export function toCSV(entries) {
  const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; };
  const head = ['Дата', 'Время', 'Тип', ...SCALES.map(s => s.name), 'Сон, минут', 'Заснул(а)', ...SLEEP_SCALES.map(s => s.name), 'Препарат', 'Доза', 'Вид приёма', 'Побочные эффекты', 'Сила', 'Сумма, ₽', 'Текст'];
  const rows = [...entries].sort(byTime).map(e => [e.at.slice(0, 10), timeOf(e), TYPES[e.type], ...SCALES.map(s => e.values?.[s.id]), e.minutes, e.bed, ...SLEEP_SCALES.map(s => e[s.id]), e.medName, e.dose, e.type === 'dose' ? doseKind(e) : '', e.effects?.join(', '), STRENGTH[e.strength || 0], e.sum, e.text]);
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n');
}
