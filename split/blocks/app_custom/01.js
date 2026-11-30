// ----------------------------------------------------------------------
// FITUR TAMBAHAN. Tempat AI berikutnya menambah fungsi baru tanpa mengubah file inti.
//
// Cara menambah tombol dengan fungsi:
//   StudioKeys.register({
//     id: 'nama-unik',          // wajib, unik
//     label: 'Teks tombol',     // yang tampil di panel ⌨
//     group: 'Custom',          // nama grup (opsional)
//     title: 'Keterangan',      // opsional
//     action(mods) {            // dijalankan saat tombol ditekan
//       // mods = { Ctrl: bool, Shift: bool, Alt: bool, id }
//       studio.toast('Halo');
//     }
//   });
//
// Akses app lewat objek studio (didefinisikan di blocks/app_main/14.js):
//   studio.state            -> state app (interactionMode, selectedId, objects, ...)
//   studio.scene, studio.camera, studio.gizmo
//   studio.toast(teks)      -> tampilkan notifikasi singkat
//   studio.getSelectedObject(), studio.selectObject(id)
//   studio.runSelect(kind, params)   -> kind: all, none, invert, random, pattern, more, less, linked, type-MESH
//   studio.pushHistory(nama) sebelum mengubah data (agar bisa di-undo)
//   studio.syncPropertiesFromSelected(), studio.updateOutliner(), studio.updateViewportStats()
//
// Aturan: pakai satu fungsi per tombol, jangan ubah blok inti kecuali benar-benar perlu.
// ----------------------------------------------------------------------
(function () {
  // Contoh: pilih semua objek Mesh (menjalankan fungsi Select By Type yang sudah ada)
  StudioKeys.register({
    id: 'custom-sel-mesh',
    label: 'Mesh',
    group: 'Custom',
    title: 'Pilih semua objek Mesh',
    action() {
      window.studio.runSelect('type-MESH');
      window.studio.toast('Mesh terpilih');
    }
  });
})();

// ----------------------------------------------------------------------
// OVERLAY CAMERA VIEW: Safe Areas dan Show Sensor.
// Digambar sebagai elemen DOM di atas bingkai Camera View. Tidak mengubah render.
//   - Safe Areas (cam-safe): dua kotak putus-putus, Action Safe (margin 5%) dan Title Safe (margin 10%).
//   - Show Sensor (cam-sensorshow): garis putus-putus di tepi bingkai dan label ukuran sensor.
// ----------------------------------------------------------------------
(function () {
  let box = null;
  let lastKey = '';

  function getBox() {
    if (box && box.isConnected) return box;
    const vp = document.getElementById('viewport-container');
    if (!vp) return null;
    box = document.createElement('div');
    box.id = 'cam-overlay';
    box.style.cssText = 'position:absolute;pointer-events:none;display:none;z-index:5;';
    vp.appendChild(box);
    return box;
  }

  function rectEl(parent, inset, color, label) {
    const r = document.createElement('div');
    r.style.cssText =
      'position:absolute;box-sizing:border-box;border:1px dashed ' + color + ';' +
      'left:' + inset + '%;top:' + inset + '%;right:' + inset + '%;bottom:' + inset + '%;';
    if (label) {
      const t = document.createElement('span');
      t.textContent = label;
      t.style.cssText = 'position:absolute;left:4px;top:2px;font:11px var(--font-sans, sans-serif);color:' + color + ';';
      r.appendChild(t);
    }
    parent.appendChild(r);
  }

  function update() {
    const b = getBox();
    const s = window.studio;
    const cv = document.querySelector('#viewport-container canvas');
    if (!b || !s || !cv) return;

    const obj = s.camView && s.camView();
    const active = !!(obj && obj.camera) && cv.style.position === 'absolute';
    if (!active) {
      if (lastKey !== '') { b.style.display = 'none'; b.innerHTML = ''; lastKey = ''; }
      return;
    }

    const cam = obj.camera;
    const safe = !!cam.safe;
    const sensor = !!(cam.vd && cam.vd.sensorShow);
    const L = cv.style.left, T = cv.style.top, W = cv.style.width, H = cv.style.height;
    const key = [L, T, W, H, safe, sensor, cam.sensor, cam.fit || 'AUTO'].join('|');
    if (key === lastKey) return;
    lastKey = key;

    b.innerHTML = '';
    b.style.display = 'block';
    b.style.left = L; b.style.top = T; b.style.width = W; b.style.height = H;

    if (safe) {
      rectEl(b, 5, 'rgba(255,255,255,0.55)', '');
      rectEl(b, 10, 'rgba(255,255,255,0.35)', '');
    }
    if (sensor) {
      const fit = cam.fit || 'AUTO';
      const note = 'Sensor ' + cam.sensor + ' mm (' + fit.toLowerCase() + ')';
      const outline = document.createElement('div');
      outline.style.cssText =
        'position:absolute;box-sizing:border-box;inset:-1px;border:1px dashed rgba(255,170,60,0.9);';
      const t = document.createElement('span');
      t.textContent = note;
      t.style.cssText =
        'position:absolute;right:4px;bottom:2px;font:11px var(--font-sans, sans-serif);color:rgba(255,170,60,0.95);';
      outline.appendChild(t);
      b.appendChild(outline);
    }
  }

  function loop() {
    try { update(); } catch (e) { /* overlay tidak boleh menghentikan app */ }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

// ----------------------------------------------------------------------
// MENU IMPORT: satu item "Import ›" di menu File, daftar format muncul sebagai flyout.
// Flyout memakai position: fixed agar tidak terpotong overflow panel menu.
// ----------------------------------------------------------------------
(function () {
  const parent = document.getElementById('menu-import-sub');
  if (!parent) return;
  const sub = parent.querySelector('.dropdown-sub');

  const css = document.createElement('style');
  css.textContent =
    '.dropdown-item.has-sub::after{content:"\\203A";margin-left:auto;padding-left:16px;}' +
    '.dropdown-sub{display:none;position:fixed;background-color:#242424;border:1px solid #111;border-radius:6px;' +
    'box-shadow:0 10px 28px rgba(0,0,0,0.75);min-width:215px;padding:4px;z-index:130;}' +
    '.dropdown-sub.open{display:block;}';
  document.head.appendChild(css);

  // Flyout di kanan item induk; kalau tidak muat di layar (HP), pindah ke kiri; lalu dijepit ke tepi layar
  function placeSub() {
    const r = parent.getBoundingClientRect();
    const w = sub.offsetWidth || 215, h = sub.offsetHeight || 0, pad = 4;
    let left = r.right - 2;
    if (left + w > window.innerWidth - pad) left = r.left - w + 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
    let top = r.top - 5;
    if (top + h > window.innerHeight - pad) top = Math.max(pad, window.innerHeight - h - pad);
    sub.style.left = left + 'px';
    sub.style.top = top + 'px';
  }
  function openSub() { sub.classList.add('open'); placeSub(); }
  function closeSub() { sub.classList.remove('open'); }

  parent.addEventListener('mouseenter', openSub);
  parent.addEventListener('mouseleave', closeSub);
  parent.addEventListener('click', (e) => {
    if (e.target.closest('.dropdown-sub')) return; // klik item format: biarkan dispatch aksi berjalan
    e.stopPropagation(); // jangan tutup panel File saat submenu dibuka (untuk layar sentuh)
    if (sub.classList.contains('open')) closeSub(); else openSub();
  });
  // Saat panel File ditutup, tutup juga flyout-nya
  document.addEventListener('click', (e) => { if (!parent.contains(e.target)) closeSub(); });
})();
