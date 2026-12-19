/* Guest-wishes durability layer.
   - Converts new Firebase POSTs to idempotent PUTs (no duplicate retry records).
   - Queues wishes before network transmission and retries until Firebase confirms.
   - Merges the current browser's cached/queued wishes with Firebase reads.
   - Never treats an unconfirmed write as safely shared.
*/
(function () {
  'use strict';
  if (window.__spWishReliabilityInstalled) return;
  window.__spWishReliabilityInstalled = true;

  var nativeFetch = window.fetch.bind(window);
  var localKey = 'sp_wedding_wishes_v1';
  var queueKey = 'sp_wedding_wishes_pending_v1';
  function dbRoot() { return String(window.FIREBASE_DB_URL || '').replace(/\\/$/, ''); }

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function list(value) {
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') return Object.keys(value).map(function (k) { return value[k]; });
    return [];
  }
  function identity(w) {
    if (w && w.id) return 'id:' + String(w.id);
    return 'legacy:' + [w && w.name || '', w && w.side || '', w && w.message || '', w && w.created_at || ''].join('|').toLowerCase();
  }
  function merge() {
    var map = Object.create(null);
    Array.prototype.slice.call(arguments).forEach(function (source) {
      list(source).forEach(function (w) {
        if (!w || !w.name || !w.message) return;
        var key = identity(w), old = map[key];
        if (!old || String(w.created_at || '') >= String(old.created_at || '')) map[key] = w;
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }
  function setStatus(message) {
    var el = document.getElementById('wishStatusMsg');
    if (el) el.textContent = message;
  }
  function recordUrl(url) {
    return /\\/wishes\\.json(?:[?#]|$)/i.test(url);
  }
  function stableKey(w) {
    return encodeURIComponent(String(w.id || ('w_' + Date.now())).replace(/[.#$\\[\\]\\/]/g, '_'));
  }
  function putWish(w) {
    return nativeFetch(dbRoot() + '/wishes/' + stableKey(w) + '.json', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(w)
    });
  }
  function removeQueued(id) {
    write(queueKey, read(queueKey).filter(function (w) { return String(w.id) !== String(id); }));
  }
  function retryQueue() {
    if (!dbRoot() || !navigator.onLine) return;
    var pending = read(queueKey);
    pending.forEach(function (w) {
      putWish(w).then(function (r) {
        if (r.ok) removeQueued(w.id);
        else setStatus('Your wish is saved on this device, but could not sync. Please try again later.');
      }).catch(function () {
        setStatus('Your wish is saved on this device, but could not sync. Please try again later.');
      });
    });
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();

    if (dbRoot() && recordUrl(url) && method === 'POST') {
      var rawBody = init && init.body;
      var wish;
      try { wish = JSON.parse(rawBody); } catch (e) {}
      if (!wish || !wish.name || !wish.message) return nativeFetch(input, init);
      if (!wish.id) wish.id = 'w_' + Date.now();
      var pending = merge(read(queueKey), [wish]);
      if (!write(queueKey, pending)) {
        setStatus('Could not safely save your wish on this device. Please copy your message and try again.');
        return Promise.reject(new Error('Local pending-wish storage unavailable'));
      }
      return putWish(wish).then(function (response) {
        if (response.ok) {
          removeQueued(wish.id);
          setStatus('Your wish has been saved and shared!');
        } else {
          setStatus('Your wish is saved on this device, but could not sync. Please try again later.');
        }
        return response;
      }).catch(function (error) {
        setStatus('Your wish is saved on this device, but could not sync. Please try again later.');
        throw error;
      });
    }

    var request = nativeFetch(input, init);
    if (method !== 'GET' || !recordUrl(url)) return request;
    return request.then(function (response) {
      if (!response.ok) return response;
      return response.clone().json().then(function (remote) {
        var combined = merge(read(localKey), read(queueKey), remote);
        var object = {};
        combined.forEach(function (w, i) { object['merged_' + String(w.id || i)] = w; });
        var headers = new Headers(response.headers);
        headers.set('Content-Type', 'application/json; charset=utf-8');
        return new Response(JSON.stringify(object), { status: response.status, statusText: response.statusText, headers: headers });
      }).catch(function () { return response; });
    });
  };

  retryQueue();
  window.addEventListener('online', retryQueue);
  window.setInterval(retryQueue, 30000);
})();