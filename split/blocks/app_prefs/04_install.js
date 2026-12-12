// Pasang add-on dari file .js (Issue #51), seperti "Install from Disk" di Blender.
// File disimpan di IndexedDB dan dimuat ulang saat aplikasi dibuka.
// Peringatan: add-on berjalan sebagai kode di halaman. Pasang hanya file yang dipercaya.
(function () {
  'use strict';
  if (!window.Addons) return;

  var DB_NAME = 'blender-studio-addons';
  var STORE = 'files';
  var memFiles = {};   // cadangan kalau IndexedDB tidak tersedia
  var errors = {};     // kunci file -> pesan error terakhir

  function pesan(msg) {
    if (typeof showToast === 'function') showToast(msg);
    else console.log(msg);
  }

  function bukaDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('IndexedDB tidak tersedia'));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE, { keyPath: 'key' }); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function jalankanDb(mode, kerja) {
    return bukaDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var st = tx.objectStore(STORE);
        var hasil = kerja(st);
        tx.oncomplete = function () { db.close(); resolve(hasil && hasil.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function simpanFile(rec) {
    memFiles[rec.key] = rec;
    return jalankanDb('readwrite', function (st) { return st.put(rec); }).catch(function () { /* cadangan memori */ });
  }

  function hapusFileDb(key) {
    delete memFiles[key];
    return jalankanDb('readwrite', function (st) { return st.delete(key); }).catch(function () { /* abaikan */ });
  }

  function semuaFile() {
    return jalankanDb('readonly', function (st) { return st.getAll(); })
      .then(function (daftar) { return daftar || []; })
      .catch(function () { return Object.keys(memFiles).map(function (k) { return memFiles[k]; }); });
  }

  // Jalankan kode add-on. Semua add-on yang didaftarkan selama kode ini dicatat sebagai milik file.
  function jalankan(rec) {
    try {
      window.Addons.withOwner(rec.key, function () {
        (new Function(rec.text))();
      });
      var punya = window.Addons.list().filter(function (a) { return a.source === rec.key; });
      if (!punya.length) throw new Error('file tidak mendaftarkan add-on');
      delete errors[rec.key];
      return true;
    } catch (e) {
      errors[rec.key] = String((e && e.message) || e);
      console.error('Add-on file gagal: ' + rec.key, e);
      return false;
    }
  }

  function lepasFile(key) {
    window.Addons.list().forEach(function (a) {
      if (a.source === key) window.Addons.unregister(a.id);
    });
    delete errors[key];
  }

  // Zip berisi satu addon.js: di akar, atau di dalam satu folder teratas.
  // JSZip 3.10.1 sudah ikut di HTML (vendor_jszip), jadi berfungsi tanpa internet.
  function muatJsZip() {
    return window.JSZip ? Promise.resolve(window.JSZip) : Promise.reject(new Error('JSZip tidak tersedia'));
  }

  function ambilAddonDariZip(buf) {
    return muatJsZip().then(function (JSZip) {
      return JSZip.loadAsync(buf);
    }).then(function (zip) {
      var cocok = Object.keys(zip.files).filter(function (n) {
        return !zip.files[n].dir && /(^|\/)addon\.js$/.test(n) && n.split('/').length <= 2;
      });
      if (cocok.length !== 1) throw new Error('zip harus berisi addon.js di akar atau di satu folder');
      return zip.files[cocok[0]].async('string');
    });
  }

  function pasang(file) {
    var isJs = /\.js$/i.test(file.name), isZip = /\.zip$/i.test(file.name);
    if (!isJs && !isZip) { pesan('Pilih file .js atau .zip'); return; }
    if (!window.confirm('Pasang add-on "' + file.name + '"?\n\nKode add-on berjalan di aplikasi ini. Pasang hanya file yang Anda percaya.')) return;
    var ambil = isZip ? file.arrayBuffer().then(ambilAddonDariZip) : file.text();
    ambil.then(function (teks) {
      var rec = { key: file.name, name: file.name, text: teks, savedAt: Date.now() };
      lepasFile(rec.key); // ganti: lepas versi lama dulu
      if (!jalankan(rec)) {
        // gagal: add-on yang sempat terdaftar dilepas, pesan error tetap ditampilkan
        var pesanGagal = errors[rec.key];
        window.Addons.list().forEach(function (a) { if (a.source === rec.key) window.Addons.unregister(a.id); });
        errors[rec.key] = pesanGagal;
        pesan('Add-on gagal: ' + pesanGagal);
      } else {
        simpanFile(rec);
        pesan('Add-on terpasang: ' + file.name);
      }
      render();
    }).catch(function (e) { pesan('Gagal membaca file: ' + e.message); });
  }

  function hapus(key) {
    lepasFile(key);
    hapusFileDb(key);
    render();
  }

  function render() {
    if (window.Addons.renderList) window.Addons.renderList();
  }

  // Muat semua file tersimpan saat aplikasi dibuka.
  semuaFile().then(function (daftar) {
    daftar.forEach(function (rec) {
      jalankan(rec);
    });
    render();
  });

  var input = document.getElementById('pref-addon-file');
  var tombol = document.getElementById('pref-addon-install');
  if (input && tombol) {
    tombol.disabled = false;
    tombol.removeAttribute('title');
    tombol.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      input.value = '';
      if (f) pasang(f);
    });
  }

  window.Addons.removeFile = hapus;
  window.Addons.fileErrors = function () { return Object.assign({}, errors); };
})();
