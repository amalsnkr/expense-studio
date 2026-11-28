/* Device-only statement storage. Wait for the transaction to commit before replacing the view. */
const statementStorage = (() => {
  const name = 'expense-studio-iphone:' + new URL('.', location.href).pathname;
  async function access(mode, operation) {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('statements');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction('statements', mode);
        const request = operation(transaction.objectStore('statements'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error || new Error('Statement storage was interrupted.'));
      });
    } finally {
      db.close();
    }
  }
  return {
    read: () => access('readonly', store => store.get('current')),
    save: (record) => access('readwrite', store => store.put(record, 'current'))
  };
})();

async function prepareOffline() {
  const label = document.getElementById('offlineState');
  if (!window.isSecureContext || !('serviceWorker' in navigator) || location.protocol === 'file:') {
    label.textContent = 'Open the HTTPS installation link in Safari to enable offline use.';
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {scope: './'});
    const worker = registration.installing;
    if (worker) await new Promise((resolve, reject) => {
      function check() {
        if (['installed','activating','activated'].includes(worker.state)) {
          worker.removeEventListener('statechange', check);
          resolve();
        } else if (worker.state === 'redundant') {
          worker.removeEventListener('statechange', check);
          reject(new Error('Incomplete offline installation'));
        }
      }
      worker.addEventListener('statechange', check);
      check();
    });
    await navigator.serviceWorker.ready;
    label.textContent = 'Ready offline';
    label.dataset.ready = 'true';
  } catch {
    label.textContent = 'Offline setup is incomplete. Reopen the app while connected to retry.';
  }
}
