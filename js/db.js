// Локальная база IndexedDB. Имя и версию менять только вместе с переносом данных.
const NAME = 'panda-tracker', VER = 1;
let db;
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error || new Error('База не сохранила запись')); });
const get = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function open() {
  if (db) return db;
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => {
    const d = r.result;
    if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' });
    if (!d.objectStoreNames.contains('meds')) d.createObjectStore('meds', { keyPath: 'id' });
    if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
  };
  db = await get(r);
  db.onversionchange = () => { db.close(); db = null; };
  db.onclose = () => { db = null; };
  return db;
}
export async function load() {
  const tx = (await open()).transaction(['entries', 'meds', 'meta']);
  const [entries, meds, k, v] = await Promise.all([get(tx.objectStore('entries').getAll()), get(tx.objectStore('meds').getAll()), get(tx.objectStore('meta').getAllKeys()), get(tx.objectStore('meta').getAll())]);
  return { entries, meds, meta: Object.fromEntries(k.map((x, i) => [x, v[i]])) };
}
export async function put(store, value, key) { const tx = (await open()).transaction(store, 'readwrite'); key === undefined ? tx.objectStore(store).put(value) : tx.objectStore(store).put(value, key); await done(tx); }
export async function del(store, key) { const tx = (await open()).transaction(store, 'readwrite'); tx.objectStore(store).delete(key); await done(tx); }

// Восстановление одной операцией: либо записалось всё, либо база осталась прежней.
export async function restore({ entries, meds }, replace) {
  const tx = (await open()).transaction(['entries', 'meds', 'meta'], 'readwrite'), end = done(tx);
  for (const [name, list] of [['entries', entries], ['meds', meds]]) {
    const s = tx.objectStore(name);
    if (replace) { s.clear(); list.forEach(x => s.put(x)); }
    else { const old = new Map((await get(s.getAll())).map(x => [x.id, x])); for (const x of list) if (!old.has(x.id) || old.get(x.id).updated < x.updated) s.put(x); }
  }
  if (replace) tx.objectStore('meta').delete('draft');
  await end;
}
export async function wipe() { const tx = (await open()).transaction(['entries', 'meds', 'meta'], 'readwrite'), end = done(tx); for (const s of ['entries', 'meds', 'meta']) tx.objectStore(s).clear(); await end; }
