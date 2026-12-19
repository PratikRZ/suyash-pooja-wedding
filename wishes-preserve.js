/* Guest-wishes durability layer: Firebase primary + independent Cloudflare D1 backup.
   Browser queues are a short-term retry aid; Cloudflare Worker cron independently reconciles Firebase every 5 minutes.
*/
(function () {
  'use strict';
  if (window.__spWishReliabilityInstalled) return;
  window.__spWishReliabilityInstalled = true;
  var nativeFetch = window.fetch.bind(window);
  var localKey = 'sp_wedding_wishes_v1';
  var queueKey = 'sp_wedding_wishes_pending_v1';
  var backupQueueKey = 'sp_wedding_wishes_backup_pending_v1';
  var backupBase = 'https://suyash-pooja-guestbook-api.prateekzagade.workers.dev';
  function dbRoot() { return String(window.FIREBASE_DB_URL || '').replace(/\/$/, ''); }
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
  function list(value) { if (Array.isArray(value)) return value; if (value && typeof value === 'object') return Object.keys(value).map(function (k) { return value[k]; }); return []; }
  function identity(w) { if (w && w.id) return 'id:' + String(w.id); return 'legacy:' + [w && w.name || '', w && w.side || '', w && w.message || '', w && w.created_at || ''].join('|').toLowerCase(); }
  function merge() {
    var map = Object.create(null);
    Array.prototype.slice.call(arguments).forEach(function (source) {
      list(source).forEach(function (w) {
        if (!w || !w.name || !w.message) return;
        var key = identity(w), old = map[key];
        if (!old || String(w.created_at || '') >= String(old.created_at || '')) map[key] = w;
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  }
  function setStatus(message) { var el = document.getElementById('wishStatusMsg'); if (el) el.textContent = message; }
  function isFirebasePath(url, name) { try { return new URL(url, location.href).pathname.toLowerCase().endsWith('/' + name + '.json'); } catch (e) { return String(url).toLowerCase().indexOf('/' + name + '.json') !== -1; } }
  function stableKey(w) { return encodeURIComponent(String(w.id || ('w_' + Date.now())).replace(/[.#$\[\]\/]/g, '_')); }
  function backupWish(w, key) {
    var item = Object.assign({}, w, { source_id: String(w.id || key || stableKey(w)) });
    return nativeFetch(backupBase + '/api/backup/wishes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) })
      .then(function (r) { if (!r.ok) throw new Error('Cloudflare backup rejected wish'); return r.json(); });
  }
  function backupHearts(n) {
    return nativeFetch(backupBase + '/api/backup/hearts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hearts: n }) })
      .then(function (r) { if (!r.ok) throw new Error('Cloudflare hearts backup failed'); return r.json(); });
  }
  function putFirebaseWish(w) {
    return nativeFetch(dbRoot() + '/wishes/' + stableKey(w) + '.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(w) });
  }
  function removeById(key, id) { write(key, read(key).filter(function (w) { return String(w.id || w.source_id) !== String(id); })); }
  function queueBackup(w) { var q = merge(read(backupQueueKey), [w]); write(backupQueueKey, q); }
  function retryQueue() {
    if (!navigator.onLine) return;
    if (dbRoot()) read(queueKey).forEach(function (w) {
      putFirebaseWish(w).then(function (r) {
        if (!r.ok) throw new Error('Firebase write failed');
        removeById(queueKey, w.id);
        return backupWish(w).then(function () { removeById(backupQueueKey, w.id); }).catch(function () { queueBackup(w); setStatus('Wish saved to Firebase; Cloudflare backup is retrying.'); });
      }).catch(function () { setStatus('Wish is queued on this device and will retry when online.'); });
    });
    read(backupQueueKey).forEach(function (w) {
      backupWish(w).then(function () { removeById(backupQueueKey, w.id); }).catch(function () {});
    });
  }
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    if (dbRoot() && isFirebasePath(url, 'wishes') && method === 'POST') {
      var wish;
      try { wish = JSON.parse(init && init.body); } catch (e) {}
      if (!wish || !wish.name || !wish.message) return nativeFetch(input, init);
      if (!wish.id) wish.id = 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      if (!write(queueKey, merge(read(queueKey), [wish]))) {
        setStatus('Could not safely queue this wish. Please copy it before closing the page.');
        return Promise.reject(new Error('Local wish queue unavailable'));
      }
      return putFirebaseWish(wish).then(function (response) {
        if (!response.ok) throw new Error('Firebase did not confirm the wish');
        removeById(queueKey, wish.id);
        return backupWish(wish).then(function () {
          removeById(backupQueueKey, wish.id);
          setStatus('Your wish is saved and backed up to Cloudflare.');
          return response;
        }).catch(function () {
          queueBackup(wish);
          setStatus('Your wish is saved to Firebase; Cloudflare backup is queued for retry.');
          return response;
        });
      }).catch(function (error) {
        setStatus('Your wish is queued on this device and will retry. Keep this browser data until it syncs.');
        throw error;
      });
    }
    var request = nativeFetch(input, init);
    if (method !== 'GET') return request;
    if (isFirebasePath(url, 'wishes')) {
      return request.then(function (response) {
        if (!response.ok) return response;
        return response.clone().json().then(function (remote) {
          var remoteList = list(remote).filter(function (w) { return w && w.name && w.message; });
          remoteList.forEach(function (w, i) { backupWish(w, Object.keys(remote || {})[i]).catch(function () { queueBackup(w); }); });
          var combined = merge(read(localKey), read(queueKey), remote);
          var object = {};
          combined.forEach(function (w, i) { object['merged_' + String(w.id || i)] = w; });
          var headers = new Headers(response.headers);
          headers.set('Content-Type', 'application/json; charset=utf-8');
          return new Response(JSON.stringify(object), { status: response.status, statusText: response.statusText, headers: headers });
        }).catch(function () { return response; });
      });
    }
    if (isFirebasePath(url, 'hearts')) {
      return request.then(function (response) {
        if (!response.ok) return response;
        return response.clone().json().then(function (n) { if (typeof n === 'number' && n >= 0) backupHearts(n).catch(function () {}); return response; }).catch(function () { return response; });
      });
    }
    return request;
  };
  retryQueue();
  window.addEventListener('online', retryQueue);
  window.setInterval(retryQueue, 30000);
})();
