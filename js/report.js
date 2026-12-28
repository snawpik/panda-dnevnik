// PDF для врача. Библиотека и шрифт лежат рядом с приложением и работают без сети.
import { SCALES, SLEEP_SCALES, TYPES, addDays, byDay, byTime, dayFull, dayName, dayShort, describe, diffDays, doseMarks, freqText, entryDay, plural, series, sleepByDay, stamp, timeOf } from './core.js';

const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Не загрузился модуль PDF')); document.head.append(s); });
const font = async url => { const b = new Uint8Array(await (await fetch(url)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };

export async function makePDF(all, meds, from, to, opt) {
  if (!window.jspdf) await script('lib/jspdf.umd.min.js');
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  for (const [w, st] of [[400, 'normal'], [700, 'bold']]) { doc.addFileToVFS(`n${w}.ttf`, await font(`fonts/nunito-${w}.ttf`)); doc.addFont(`n${w}.ttf`, 'Nunito', st); }
  const L = 16, R = 194, W = R - L, INK = '#2f1240', SOFT = '#6d5a7c', LINE = '#d5c6e4', MAIN = '#7a28b8';
  const drop = new Set([...(opt.notes ? [] : ['event', 'note']), ...(opt.money ? [] : ['expense'])]);
  const list = all.filter(e => entryDay(e) >= from && entryDay(e) <= to && !drop.has(e.type)).sort(byTime)
    .map(e => (!opt.notes && (e.type === 'state' || e.type === 'sleep') ? { ...e, text: '' } : e)); // без заметок личный текст не уходит и из отметок
  let y = 18;
  const set = (size, bold, color = INK) => { doc.setFont('Nunito', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(color); };
  const need = h => { if (y + h > 280) { doc.addPage(); y = 18; } };
  const para = (t, size = 10, bold = false, color = INK, x = L) => { set(size, bold, color); for (const l of doc.splitTextToSize(t, R - x)) { need(size * .5); set(size, bold, color); doc.text(l, x, y); y += size * .46; } };

  para('Дневник состояния', 20, true); y += 1;
  const days = new Set(list.map(entryDay)).size, total = diffDays(from, to) + 1;
  para(`Период: ${dayFull(from)} – ${dayFull(to)}. Дни с записями: ${days} из ${total}.`, 11);
  para('Самонаблюдение, без оценок и выводов приложения. Нет точки значит нет замера, а не ноль. Высокое значение не всегда означает хорошее состояние. Если приём не отмечен, это не значит, что он пропущен. Записи с 00:00 до 04:00 относятся к предыдущему дню, сон записан на дату пробуждения.', 9, false, SOFT);
  y += 5;

  const X0 = L + 42, PW = R - X0, x = d => X0 + (d / total) * PW;
  const ticks = [...Array(total).keys()].filter(i => i % Math.max(1, Math.ceil(total / 10)) === 0);
  const marks = doseMarks(meds, from, to);
  const strip = (name, h, lo, hi, draw) => {
    need(h + 8);
    set(9, true); doc.text(doc.splitTextToSize(name, 34), L, y + 4);
    doc.setLineWidth(.15); doc.setDrawColor(LINE);
    set(7, false, SOFT); doc.text(hi, X0 - 2, y + 1.8, { align: 'right' }); doc.text(lo, X0 - 2, y + h + .6, { align: 'right' });
    for (const g of [0, .5, 1]) doc.line(X0, y + h * g, R, y + h * g);
    draw(y, h);
    if (marks.length) { doc.setDrawColor(INK); doc.setLineWidth(.25); doc.setLineDashPattern([1, .8], 0); for (const m of marks) doc.line(x(diffDays(from, m.day)), y, x(diffDays(from, m.day)), y + h); doc.setLineDashPattern([], 0); }
    y += h + 5.5;
  };
  const axis = () => { set(7, false, SOFT); for (const i of ticks) doc.text(dayShort(addDays(from, i)), x(i + .5), y - 1.5, { align: 'center' }); y += 4; };
  const shown = SCALES.filter(s => series(list, s.id, from, to).pts.length);
  for (const s of shown) strip(s.name, 14, '0', '100', (t, h) => {
    const { pts, segs } = series(list, s.id, from, to), Y = v => t + h - (v / 100) * h;
    doc.setDrawColor(MAIN); doc.setFillColor(MAIN); doc.setLineWidth(.45);
    for (const g of segs) for (let i = 1; i < g.length; i++) doc.line(x(g[i - 1].x), Y(g[i - 1].v), x(g[i].x), Y(g[i].v));
    for (const p of pts) doc.circle(x(p.x), Y(p.v), total > 45 ? .5 : .8, 'F');
  });
  const sl = sleepByDay(list, from, to);
  if (sl.size) strip('Сон, часов', 14, '0', '12', (t, h) => { doc.setFillColor(MAIN); const w = Math.min(4, (PW / total) * .6); for (const [d, m] of sl) { const bh = Math.min(1, m / 720) * h; doc.rect(x(diffDays(from, d) + .5) - w / 2, t + h - bh, w, bh, 'F'); } });
  if (shown.length || sl.size) { axis(); if (marks.length) { y += 1; para('Пунктир: с этого дня записана другая доза. ' + marks.map(m => `${dayShort(m.day)} – ${m.label}`).join('; ') + '.', 8.5, false, SOFT); } }

  const used = meds.filter(m => !m.archived || list.some(e => e.type === 'dose' && e.medId === m.id));
  if (used.length) {
    need(24); y += 3; para('Лекарства', 12, true); y += 1;
    for (const m of used) para(`${m.name}: ${freqText(m).toLowerCase()}` + (m.doses?.some(d => d.text) ? '. Дозы по записям: ' + m.doses.filter(d => d.text).map(d => `${d.text} с ${dayFull(d.from)}`).join(', ') : ''), 9);
  }

  need(60); y += 3; para('Что означают деления шкал', 12, true); y += 1;
  for (const s of [...SCALES, ...SLEEP_SCALES]) para(`${s.name}: ` + s.words.map((w, i) => `${i * 25} – ${w.toLowerCase()}`).join(', '), 8.5, false, SOFT);

  y += 5; need(30); para('Записи по дням', 14, true); y += 1;
  if (!list.length) para('За этот период записей нет.');
  const by = new Map(); for (const e of list) { const d = entryDay(e); by.has(d) ? by.get(d).push(e) : by.set(d, [e]); }
  for (const [d, es] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    need(16); y += 2; para(`${dayName(d)} ${d.slice(0, 4)}`, 11, true); doc.setDrawColor(LINE); doc.setLineWidth(.2); doc.line(L, y - 2.6, R, y - 2.6); y += 1.6;
    for (const e of es.sort(byDay)) {
      set(9, false); const ls = doc.splitTextToSize(describe(e) || '—', W - 50); need(Math.min(ls.length, 3) * 4.3);
      set(9, true); doc.text(timeOf(e) || '—', L, y); set(9, false, SOFT); doc.text(TYPES[e.type], L + 13, y);
      for (const l of ls) { need(4.3); set(9, false); doc.text(l, L + 50, y); y += 4.3; }
      y += .8;
    }
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); set(7.5, false, SOFT); doc.text(`Создано ${dayFull(stamp().slice(0, 10))} · ${plural(list.length, 'запись', 'записи', 'записей')}`, L, 290); doc.text(`${i} / ${n}`, R, 290, { align: 'right' }); }
  return doc.output('blob');
}
