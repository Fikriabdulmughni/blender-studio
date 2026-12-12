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
    var s = {};
    order.forEach(function (id) { s[id] = !!addons[id].enabled; });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* abaikan */ }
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

  window.Addons = {
    register: register,
    enable: enable,
    disable: disable,
    setEnabled: function (id, on) { return on ? enable(id) : disable(id); },
    list: function () {
      return order.map(function (id) {
        var a = addons[id];
        return { id: a.id, name: a.name, desc: a.desc, category: a.category, enabled: a.enabled, error: a.error };
      });
    },
    get: function (id) {
      var a = addons[id];
      return a ? { id: a.id, name: a.name, desc: a.desc, category: a.category, enabled: a.enabled, error: a.error } : null;
    }
  };
})();
