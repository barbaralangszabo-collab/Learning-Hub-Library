/* Piece of Cake Learning Hub – shared progress and "My difficult words" for all apps.
   Load with: <script src="https://barbaralangszabo-collab.github.io/Learning-Hub-Library/shared/lh-progress.js"></script>
   Then: LHP.init({app:'level-up-b1', title:'Level Up! – B1+', units: 12});
         LHP.save('unit-id', {title:'Unit title', score: 8, total: 10, done: true});
         LHP.words.add({word:'reliable', meaning:'…', example:'…'});
   Progress is always kept on the device. When the student opened the app from their personal hub page,
   it is also sent to the hub, so it shows on their dashboard. */
(function () {
  if (window.LHP) return;
  var SB_URL = 'https://qvyqmmmhslrimnozmhha.supabase.co';
  var SB_KEY = 'sb_publishable_0yLz6cSdEZe4Pe7y9GKxUA_fAcsvmrO';
  var TOKEN_KEY = 'lh_student_token', WORDS_KEY = 'lh_words', QUEUE_KEY = 'lh_queue';

  function ls(k, v) {
    try {
      if (v === undefined) { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; }
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  /* the student's token arrives once as ?lht=… (or #lht=…) from the hub, then it is remembered */
  var token = null;
  (function () {
    try {
      var u = new URL(location.href), t = u.searchParams.get('lht');
      if (!t) { var m = location.hash.match(/[#&]lht=([0-9a-f-]{36})/i); if (m) t = m[1]; }
      if (t && /^[0-9a-f-]{36}$/i.test(t)) {
        ls(TOKEN_KEY, t);
        u.searchParams.delete('lht');
        var h = u.hash.replace(/([#&])lht=[0-9a-f-]{36}&?/i, '$1').replace(/[#&]$/, '');
        history.replaceState(history.state, '', u.pathname + u.search + h);
      }
    } catch (e) {}
    token = ls(TOKEN_KEY);
  })();

  function slug(s) { return String(s || '').toLowerCase().replace(/index\.html?$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  var cfg = { app: slug(location.pathname) || slug(location.hostname), title: document.title, units: null };
  var appUrl = (location.origin + location.pathname.replace(/index\.html?$/i, '')).toLowerCase();
  if (!/\/$/.test(appUrl)) appUrl += '/';
  function key() { return 'lhp:' + cfg.app; }
  function store() { return ls(key()) || { units: {} }; }

  function rpc(fn, args) {
    return fetch(SB_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.status === 204 ? null : r.json(); });
  }
  /* calls that failed (offline) wait in a queue and are sent next time */
  function send(fn, args) {
    if (!token) return Promise.resolve();
    args.p_token = token;
    return rpc(fn, args).catch(function () {
      var q = ls(QUEUE_KEY) || []; q.push([fn, args]); ls(QUEUE_KEY, q.slice(-300));
    });
  }
  function flush() {
    var q = ls(QUEUE_KEY); if (!q || !q.length || !token) return;
    ls(QUEUE_KEY, []);
    q.forEach(function (x) { x[1].p_token = token; send(x[0], x[1]); });
  }
  function emit(name, detail) { try { window.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} }

  var words = {
    list: function () { return ls(WORDS_KEY) || []; },
    has: function (w) { w = String(w || '').trim().toLowerCase(); return words.list().some(function (x) { return x.word.toLowerCase() === w; }); },
    add: function (o) {
      if (!o || !String(o.word || '').trim()) return;
      var w = String(o.word).trim(), l = words.list().filter(function (x) { return x.word.toLowerCase() !== w.toLowerCase(); });
      var item = { word: w, meaning: o.meaning || '', example: o.example || '', app: cfg.app, app_title: cfg.title, t: Date.now() };
      l.unshift(item); ls(WORDS_KEY, l.slice(0, 1000)); emit('lhp:words', l);
      send('lh_words_add', { p_word: w, p_meaning: item.meaning || null, p_example: item.example || null, p_app: cfg.app, p_app_title: cfg.title });
    },
    remove: function (w) {
      var l = words.list().filter(function (x) { return x.word.toLowerCase() !== String(w).toLowerCase(); });
      ls(WORDS_KEY, l); emit('lhp:words', l);
      send('lh_words_remove', { p_word: String(w) });
    },
    toggle: function (o) { if (words.has(o.word)) { words.remove(o.word); return false; } words.add(o); return true; },
    /* words saved on another device or in an app on another website */
    sync: function () {
      if (!token) return Promise.resolve(words.list());
      return rpc('lh_words_get', { p_token: token }).then(function (rows) {
        var l = words.list(), seen = {};
        l.forEach(function (x) { seen[x.word.toLowerCase()] = 1; });
        (rows || []).forEach(function (r) {
          if (!seen[r.word.toLowerCase()]) l.push({ word: r.word, meaning: r.meaning || '', example: r.example || '', app: r.app, app_title: r.app_title, t: Date.parse(r.created_at) || 0 });
        });
        ls(WORDS_KEY, l); emit('lhp:words', l); return l;
      }).catch(function () { return words.list(); });
    }
  };

  var LHP = {
    get linked() { return !!token; },
    init: function (o) {
      o = o || {};
      if (o.app) cfg.app = slug(o.app);
      if (o.title) cfg.title = o.title;
      if (o.units != null) cfg.units = Array.isArray(o.units) ? o.units.length : +o.units;
      flush();
      LHP.sync();
      return LHP;
    },
    /* save one unit / task: done = finished; score and total are optional */
    save: function (unit, o) {
      o = o || {};
      unit = String(unit);
      var s = store(), old = s.units[unit] || {};
      var rec = {
        title: o.title || old.title || unit,
        score: Math.max(old.score || 0, o.score || 0),
        total: o.total != null ? o.total : old.total,
        done: !!(old.done || o.done),
        t: Date.now()
      };
      s.units[unit] = rec; ls(key(), s); emit('lhp:progress', { app: cfg.app, unit: unit, rec: rec });
      return send('lh_progress_save', {
        p_app: cfg.app, p_unit: unit, p_app_title: cfg.title, p_unit_title: rec.title, p_app_url: appUrl,
        p_units_total: cfg.units, p_score: o.score != null ? o.score : null, p_total: rec.total != null ? rec.total : null, p_done: !!o.done
      });
    },
    get: function (unit) { return store().units[String(unit)] || null; },
    all: function () { return store().units; },
    doneCount: function () { var u = store().units; return Object.keys(u).filter(function (k) { return u[k].done; }).length; },
    /* bring in progress made on another device */
    sync: function () {
      if (!token) return Promise.resolve(store());
      words.sync();
      return rpc('lh_progress_get', { p_token: token }).then(function (rows) {
        var s = store(), changed = false;
        (rows || []).forEach(function (r) {
          if (r.app !== cfg.app) return;
          var o = s.units[r.unit] || {};
          var n = { title: o.title || r.unit_title || r.unit, score: Math.max(o.score || 0, r.score || 0), total: o.total != null ? o.total : r.total, done: !!(o.done || r.done), t: o.t || Date.parse(r.updated_at) || 0 };
          if (JSON.stringify(n) !== JSON.stringify(o)) { s.units[r.unit] = n; changed = true; }
        });
        if (changed) { ls(key(), s); emit('lhp:progress', { app: cfg.app, synced: true }); }
        return s;
      }).catch(function () { return store(); });
    },
    words: words,
    config: cfg
  };
  window.LHP = LHP;
})();
