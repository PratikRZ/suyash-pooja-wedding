/* Preserve browser-local guest wishes when Firebase returns an incomplete list. */
(function () {
  'use strict';
  if (window.__spWishFetchMergeInstalled) return;
  window.__spWishFetchMergeInstalled = true;
  var nativeFetch = window.fetch.bind(window);
  var localKey = 'sp_wedding_wishes_v1';

  function identity(w) {
    if (w && w.id !== undefined && w.id !== null && String(w.id)) return 'id:' + String(w.id);
    return 'legacy:' + [w && w.name || '', w && w.side || '', w && w.message || '', w && w.created_at || ''].join('|').toLowerCase();
  }

  function asList(value) {
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') return Object.keys(value).map(function (k) { return value[k]; });
    return [];
  }

  function merge(local, remote) {
    var byId = Object.create(null);
    asList(local).concat(asList(remote)).forEach(function (w) {
      if (!w || !w.name || !w.message) return;
      var key = identity(w), previous = byId[key];
      if (!previous || String(w.created_at || '') >= String(previous.created_at || '')) byId[key] = w;
    });
    return Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var request = nativeFetch(input, init);
    if (method !== 'GET' || !/\/wishes\.json(?:[?#]|$)/i.test(url)) return request;

    return request.then(function (response) {
      if (!response.ok) return response;
      return response.clone().json().then(function (remote) {
        var local = [];
        try {
          var raw = localStorage.getItem(localKey);
          if (raw) local = JSON.parse(raw);
        } catch (e) {}
        var combined = merge(local, remote);
        var object = {};
        combined.forEach(function (wish, index) {
          object['merged_' + String(wish.id || index)] = wish;
        });
        var headers = new Headers(response.headers);
        headers.set('Content-Type', 'application/json; charset=utf-8');
        return new Response(JSON.stringify(object), {
          status: response.status,
          statusText: response.statusText,
          headers: headers
        });
      }).catch(function () { return response; });
    });
  };
})();
