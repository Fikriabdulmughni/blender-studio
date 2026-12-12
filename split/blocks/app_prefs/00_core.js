// Sistem add-on (Issue #51). Dimuat sebelum modul lain.
// Add-on mendaftar lewat window.Addons.register({ id, name, desc, defaultOn, setup }).
// setup(api) boleh mengembalikan fungsi teardown, dipanggil saat add-on dimatikan.
// Error di setup/teardown ditangkap: aplikasi tetap jalan, add-on ditandai gagal.
(function () {
  'use strict';
  var STORE_KEY = 'studio.addons.v1';
  var ID_RE = /^[a-z0-9_-]{1,40}$/;
  var addons = {};
  var order = [];

  function readState() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeState() {
    var s = readState(); // gabung: add-on yang belum dimuat tidak ikut terhapus
    order.forEach(function (id) { s[id] = !!addons[id].enabled; });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* abaikan */ }
  }

  var owner = null; // kunci file add-on yang sedang dimuat (null = bawaan)
  function withOwner(key, fn) {
    var prev = owner;
    owner = key;
    try { return fn(); } finally { owner = prev; }
  }

  function enable(id) {
    var a = addons[id];
    if (!a) return false;
    if (a.enabled) return true;
    try {
      var td = a.setup(a.api);
      a.teardown = typeof td === 'function' ? td : null;
      a.enabled = true;
      a.error = null;
    } catch (e) {
      a.teardown = null;
      a.enabled = false;
      a.error = String((e && e.message) || e);
      console.error('Add-on gagal dinyalakan: ' + id, e);
    }
    writeState();
    return a.enabled;
  }

  function disable(id) {
    var a = addons[id];
    if (!a) return false;
    if (a.enabled && a.teardown) {
      try { a.teardown(); } catch (e) { console.error('Add-on gagal dimatikan: ' + id, e); }
    }
    a.teardown = null;
    a.enabled = false;
    a.error = null;
    writeState();
    return true;
  }

  function register(def) {
    if (!def || typeof def.id !== 'string' || !ID_RE.test(def.id)) {
      throw new Error('id add-on tidak valid');
    }
    if (typeof def.setup !== 'function') {
      throw new Error('setup add-on harus berupa fungsi: ' + def.id);
    }
    if (addons[def.id]) disable(def.id); // daftar ulang: lepas dulu, lalu ganti definisi
    var saved = readState();
    var wantOn = (def.id in saved) ? !!saved[def.id] : !!def.defaultOn;
    addons[def.id] = {
      id: def.id,
      name: String(def.name || def.id),
      desc: String(def.desc || ''),
      category: String(def.category || 'Lainnya'),
      source: owner,
      setup: def.setup,
      enabled: false,
      teardown: null,
      error: null,
      api: { id: def.id, log: function (msg) { console.log('[add-on ' + def.id + '] ' + msg); } }
    };
    if (order.indexOf(def.id) < 0) order.push(def.id);
    if (wantOn) enable(def.id);
    return addons[def.id];
  }

  function unregister(id) {
    var a = addons[id];
    if (!a) return false;
    disable(id);
    delete addons[id];
    var i = order.indexOf(id);
    if (i >= 0) order.splice(i, 1);
    writeState();
    return true;
  }

  function info(a) {
    return { id: a.id, name: a.name, desc: a.desc, category: a.category, source: a.source, enabled: a.enabled, error: a.error };
  }

  window.Addons = {
    register: register,
    unregister: unregister,
    withOwner: withOwner,
    enable: enable,
    disable: disable,
    setEnabled: function (id, on) { return on ? enable(id) : disable(id); },
    list: function () {
      return order.map(function (id) {
        var a = addons[id];
        return info(a);
      });
    },
    get: function (id) {
      var a = addons[id];
      return a ? info(a) : null;
    }
  };
})();
