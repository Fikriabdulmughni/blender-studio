// ===== API panel area (AreaPanels): untuk menambah dan mengatur isi panel dari modul lain (termasuk AI) =====
// Pemakaian dari modul lain (app_custom/NN_nama.js):
//   AreaPanels.register('id-panel', {
//     label: 'Nama Panel',                 // tampil di menu pilihan area (setelah integrasi menu)
//     mount(el) { el.innerHTML = '...'; }, // isi panel: dipanggil sekali, saat panel pertama kali dipakai
//     unmount(el) { }                      // opsional: bersih-bersih saat panel dilepas
//   });
//   AreaPanels.mount('id-panel', containerEl);  // tampilkan di elemen mana pun
//   AreaPanels.unmount('id-panel');             // lepas dari tampilan (data dan isi tetap ada)
//   AreaPanels.dispose('id-panel');             // lepas dan hapus pendaftaran
//   AreaPanels.list();                          // [{id, label}]
// Detail dan aturan: split/PANEL_API.md
// Setiap panel punya SATU wadah tetap (wrap). Wadah ini yang dikembalikan ke sistem area
// lewat areaTypeEntries(), jadi aman dipindah-pindah saat layout dibangun ulang.
// Panel ini muncul di menu pilihan area setelah satu baris di app_main/14.js (lihat PANEL_API.md).
(function (root) {
  'use strict';
  const panels = new Map(); // id -> { id, label, mount, unmount, wrap, rendered }
  const ID_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;

  function errBox(el, msg) {
    if (!el) return;
    const d = document.createElement('div');
    d.className = 'area-panel-error';
    d.style.cssText = 'padding:8px;color:#f88;font:12px sans-serif;';
    d.textContent = 'Panel gagal: ' + msg;
    el.appendChild(d);
  }

  function render(p) {
    if (p.rendered) return;
    p.rendered = true; // tandai dulu agar error tidak berulang
    try { p.mount(p.wrap); } catch (e) { console.error('AreaPanels mount', p.id, e); errBox(p.wrap, String(e && e.message || e)); }
  }

  function register(id, def) {
    if (typeof id !== 'string' || !ID_RE.test(id)) throw new Error('AreaPanels: id harus huruf kecil, angka, - atau _ (maks 40 karakter)');
    if (!def || typeof def.mount !== 'function') throw new Error('AreaPanels: def.mount(el) wajib berupa fungsi');
    const label = typeof def.label === 'string' && def.label.trim() ? def.label.trim() : id;
    const prev = panels.get(id);
    if (prev) dispose(id);
    const wrap = document.createElement('div');
    wrap.className = 'area-panel-content area-panel-custom';
    wrap.dataset.panel = id;
    wrap.style.cssText = 'width:100%;height:100%;overflow:auto;box-sizing:border-box;';
    panels.set(id, { id, label, mount: def.mount, unmount: typeof def.unmount === 'function' ? def.unmount : null, wrap, rendered: false });
    return api;
  }

  // Tampilkan panel di container (wadah dipindah ke container). Mengembalikan wadah, atau null.
  function mount(id, container) {
    const p = panels.get(id);
    if (!p || !container) return null;
    container.appendChild(p.wrap);
    render(p);
    return p.wrap;
  }

  // Lepas panel dari tampilan. Isi tetap ada dan bisa ditampilkan lagi.
  function unmount(id) {
    const p = panels.get(id);
    if (!p || !p.wrap.parentNode) return false;
    p.wrap.remove();
    return true;
  }

  function dispose(id) {
    const p = panels.get(id);
    if (!p) return false;
    try { if (p.rendered && p.unmount) p.unmount(p.wrap); } catch (e) { console.error('AreaPanels unmount', id, e); }
    p.wrap.remove();
    return panels.delete(id);
  }

  function list() { return Array.from(panels.values()).map(p => ({ id: p.id, label: p.label })); }
  function get(id) { const p = panels.get(id); return p ? { id: p.id, label: p.label, mounted: !!p.wrap.parentNode } : null; }

  // Entri untuk digabungkan ke AREA_TYPES. el() selalu mengembalikan wadah tetap, dan isinya dibangun saat pertama dipakai.
  function areaTypeEntries() {
    const out = {};
    panels.forEach(p => { out[p.id] = { label: p.label, el: () => { render(p); return p.wrap; } }; });
    return out;
  }

  const api = { version: 2, register, mount, unmount, dispose, list, get, areaTypeEntries };
  root.AreaPanels = api;
})(typeof window !== 'undefined' ? window : globalThis);
