// Remembers the last loaded VRM in IndexedDB so it reloads on the next launch.
const DB_NAME = 'vrm-motion-tracker';
const STORE = 'models';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveLastModel(name, buffer) {
  try {
    await run('readwrite', (s) => s.put({ name, buffer }, 'last'));
  } catch (err) {
    console.warn('Could not remember the model:', err);
  }
}

export async function loadLastModel() {
  try {
    return (await run('readonly', (s) => s.get('last'))) ?? null;
  } catch {
    return null;
  }
}

export async function clearLastModel() {
  try {
    await run('readwrite', (s) => s.delete('last'));
  } catch {
    /* ignore */
  }
}
