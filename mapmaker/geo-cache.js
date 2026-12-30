const DB_NAME = 'map-maker-3dep-v1';
const STORES = ['samples', 'tiles'];
let databasePromise = null;

export function openGeoDB() {
  if (!('indexedDB' in globalThis)) return Promise.reject(Error('IndexedDB is unavailable; persistent elevation caching cannot be used in this browser.'));
  if (!databasePromise) databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || Error('Could not open the geographic cache.'));
    request.onblocked = () => reject(Error('The geographic cache is blocked by another tab. Close older TOUGE Works tabs and retry.'));
  });
  return databasePromise;
}

export async function cacheGetMany(storeName, keys) {
  if (!keys.length) return new Map();
  const db = await openGeoDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly'), store = transaction.objectStore(storeName), values = new Map();
    for (const key of keys) {
      const request = store.get(key);
      request.onsuccess = () => { if (request.result) values.set(key, request.result); };
    }
    transaction.oncomplete = () => resolve(values);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || Error('Cache read was aborted.'));
  });
}

export async function cachePutMany(storeName, values) {
  if (!values.length) return;
  const db = await openGeoDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite'), store = transaction.objectStore(storeName);
    for (const value of values) store.put(value);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || Error('Cache write was aborted.'));
  });
}

export async function geographicCacheStats() {
  const db = await openGeoDB();
  const count = store => new Promise((resolve, reject) => {
    const request = db.transaction(store, 'readonly').objectStore(store).count();
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  return { samples: await count('samples'), tiles: await count('tiles') };
}

export async function clearGeographicCache(scope = 'all') {
  const db = await openGeoDB(), names = scope === 'all' ? STORES : [scope];
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(names, 'readwrite');
    for (const name of names) transaction.objectStore(name).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
