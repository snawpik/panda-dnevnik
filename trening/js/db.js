// Локальная база IndexedDB, своя, с дневником не связана. Имя и версию менять только вместе с переносом данных.
const NAME = 'panda-trening', VER = 1;
let db;
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error || new Error('База не сохранила запись')); });
const get = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function open() {
  if (db) return db;
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => { r.result.createObjectStore('log', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  db = await get(r);
  db.onversionchange = () => { db.close(); db = null; };
  db.onclose = () => { db = null; };
  return db;
}
export async function load() {
  const tx = (await open()).transaction(['log', 'meta']), m = tx.objectStore('meta');
  const [log, k, v] = await Promise.all([get(tx.objectStore('log').getAll()), get(m.getAllKeys()), get(m.getAll())]);
  return { log, meta: Object.fromEntries(k.map((x, i) => [x, v[i]])) };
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
export async function restore({ log, plan, workouts }, replace) {
  const tx = (await open()).transaction(['log', 'meta'], 'readwrite'), end = done(tx), s = tx.objectStore('log'), m = tx.objectStore('meta');
  if (replace) { s.clear(); log.forEach(x => s.put(x)); m.put(plan, 'plan'); m.put(workouts, 'workouts'); m.delete('session'); }
  else { const old = new Map((await get(s.getAll())).map(x => [x.id, x])); for (const x of log) if (!old.has(x.id) || old.get(x.id).updated < x.updated) s.put(x); }
  await end;
}
export async function wipe() { const tx = (await open()).transaction(['log', 'meta'], 'readwrite'), end = done(tx); tx.objectStore('log').clear(); tx.objectStore('meta').clear(); await end; }
