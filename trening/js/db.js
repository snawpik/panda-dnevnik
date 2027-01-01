// Локальная база IndexedDB, своя, с дневником не связана. Имя и версию менять только вместе с переносом данных.
const NAME = 'panda-trening', VER = 2; // 2: питание и вес
const KEYS = { log: 'id', food: 'id', own: 'id', weight: 'day' }, LISTS = Object.keys(KEYS), ALL = [...LISTS, 'meta'];
let db;
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error || new Error('База не сохранила запись')); });
const get = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function open() {
  if (db) return db;
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => { const d = r.result, has = n => d.objectStoreNames.contains(n); for (const n of LISTS) if (!has(n)) d.createObjectStore(n, { keyPath: KEYS[n] }); if (!has('meta')) d.createObjectStore('meta'); };
  db = await get(r);
  db.onversionchange = () => { db.close(); db = null; };
  db.onclose = () => { db = null; };
  return db;
}
export async function load() {
  const tx = (await open()).transaction(ALL), m = tx.objectStore('meta');
  const [k, v, ...l] = await Promise.all([get(m.getAllKeys()), get(m.getAll()), ...LISTS.map(n => get(tx.objectStore(n).getAll()))]);
  return { ...Object.fromEntries(LISTS.map((n, i) => [n, l[i]])), meta: Object.fromEntries(k.map((x, i) => [x, v[i]])) };
}
export async function put(store, value, key) { const tx = (await open()).transaction(store, 'readwrite'), end = done(tx); key === undefined ? tx.objectStore(store).put(value) : tx.objectStore(store).put(value, key); await end; }
export async function del(store, key) { const tx = (await open()).transaction(store, 'readwrite'), end = done(tx); tx.objectStore(store).delete(key); await end; }

// Запись тренировки, план и конец текущей тренировки одной операцией.
export async function finish(rec, plan) {
  const tx = (await open()).transaction(['log', 'meta'], 'readwrite'), end = done(tx);
  tx.objectStore('log').put(rec); tx.objectStore('meta').put(plan, 'plan'); tx.objectStore('meta').delete('session');
  await end;
}
// Восстановление одной операцией: либо записалось всё, либо база осталась прежней.
export async function restore(b, replace) {
  const tx = (await open()).transaction(ALL, 'readwrite'), end = done(tx), m = tx.objectStore('meta');
  for (const n of LISTS) {
    const s = tx.objectStore(n), k = KEYS[n];
    if (replace) { s.clear(); b[n].forEach(x => s.put(x)); }
    else { const old = new Map((await get(s.getAll())).map(x => [x[k], x])); for (const x of b[n]) if (!old.has(x[k]) || old.get(x[k]).updated < x.updated) s.put(x); }
  }
  if (replace) { m.put(b.plan, 'plan'); m.put(b.workouts, 'workouts'); m.delete('session'); b.profile ? m.put(b.profile, 'profile') : m.delete('profile'); }
  else if (b.profile && !(await get(m.get('profile')))) m.put(b.profile, 'profile');
  await end;
}
export async function wipe() { const tx = (await open()).transaction(ALL, 'readwrite'), end = done(tx); for (const n of ALL) tx.objectStore(n).clear(); await end; }
