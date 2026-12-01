// ----------------------------------------------------------------------
// STUDIO KEYS: tombol keyboard di layar untuk HP (Ctrl, Shift, Alt + tombol lain).
// Modul ini hanya mengirim event keydown dan keyup ke window, jadi shortcut yang sudah ada ikut berjalan.
//
// Tombol dikelompokkan otomatis menurut jenisnya: Huruf, Kombinasi (ada Ctrl/Shift/Alt), Angka (0-9, Num .), F-Key, Lainnya.
// Pengguna bisa memilih tombol mana yang tampil lewat menu "Atur". Pilihan disimpan di browser (localStorage).
//
// Menambah tombol dari luar (untuk AI lain):
//   StudioKeys.register({ id: 'nama-unik', label: 'Teks', title: 'Keterangan', key: 'k', mods: ['Ctrl'] });
//   StudioKeys.register({ id: 'nama-unik', label: 'Teks', title: 'Keterangan', action(mods) { /* kode fitur */ } });
//   Opsional: group: 'Lainnya' (kalau tidak diisi, dipilih otomatis), hiddenByDefault: true (tidak tampil sampai diaktifkan di Atur).
//   StudioKeys.press('nama-unik');      // menekan tombol lewat kode
//   StudioKeys.list();                  // daftar tombol terdaftar
// Ctrl, Shift, Alt di panel: sekali ketuk = aktif untuk satu tombol berikutnya, ketuk dua kali = terkunci.
// ----------------------------------------------------------------------
(function () {
  const MOD_NAMES = ['Ctrl', 'Shift', 'Alt'];
  const GROUPS = ['Huruf', 'Kombinasi', 'Angka', 'F-Key', 'Lainnya'];
  const STORE_KEY = 'studio.keys.v2';
  const modState = { Ctrl: 0, Shift: 0, Alt: 0 }; // 0 mati, 1 sekali pakai, 2 terkunci
  const defs = [];
  let panel = null, toggleBtn = null, modRow = null, listEl = null, filtersEl = null;
  let filterGroup = 'Semua';
  let prefsCache = null;

  // Pilihan pengguna: tombol mana yang disembunyikan. Aman kalau localStorage tidak tersedia.
  function prefs() {
    if (!prefsCache) {
      try { prefsCache = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { prefsCache = {}; }
      if (!prefsCache.hidden || typeof prefsCache.hidden !== 'object') prefsCache.hidden = {};
    }
    return prefsCache;
  }
  function savePrefs() { try { localStorage.setItem(STORE_KEY, JSON.stringify(prefs())); } catch (e) { /* abaikan */ } }
  function isHidden(d) {
    const h = prefs().hidden;
    return Object.prototype.hasOwnProperty.call(h, d.id) ? !!h[d.id] : !!d.hiddenByDefault;
  }

  // Kelompok otomatis menurut jenis tombol
  function autoGroup(def) {
    if (def.group) return def.group;
    if (def.mods && def.mods.length) return 'Kombinasi';
    const k = def.key || '';
    if (/^F\d{1,2}$/.test(k)) return 'F-Key';
    if (/^[0-9.]$/.test(k)) return 'Angka';
    if (/^[a-zA-Z]$/.test(k)) return 'Huruf';
    return 'Lainnya';
  }

  function register(def) {
    if (!def || !def.id || (!def.key && typeof def.action !== 'function')) throw new Error('StudioKeys.register butuh id dan (key atau action)');
    const clean = {
      id: def.id, label: def.label || def.key || def.id, key: def.key || null, mods: def.mods || [],
      group: autoGroup(def), hiddenByDefault: !!def.hiddenByDefault, title: def.title || '',
      action: typeof def.action === 'function' ? def.action : null
    };
    const i = defs.findIndex(d => d.id === clean.id);
    if (i >= 0) defs[i] = clean; else defs.push(clean);
    if (panel) renderList();
    return clean;
  }

  function dispatch(key, mods) {
    const shift = !!mods.Shift;
    let k = key;
    if (shift && /^[a-z]$/.test(k)) k = k.toUpperCase();
    const code = k === ' ' ? 'Space' : (/^[a-zA-Z]$/.test(k) ? 'Key' + k.toUpperCase() : k);
    const init = { key: k, code, ctrlKey: !!mods.Ctrl, metaKey: false, shiftKey: shift, altKey: !!mods.Alt, bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent('keydown', init));
    window.dispatchEvent(new KeyboardEvent('keyup', init));
  }

  function press(id) {
    const def = defs.find(d => d.id === id);
    if (!def) return false;
    const mods = { Ctrl: false, Shift: false, Alt: false };
    def.mods.forEach(m => { mods[m] = true; });
    MOD_NAMES.forEach(m => { if (modState[m]) mods[m] = true; });
    if (def.action) {
      try { def.action({ ...mods, id: def.id }); }
      catch (err) { console.error('StudioKeys action error:', err); const t = document.getElementById('toast-msg'); if (t) t.textContent = 'Error: ' + err.message; }
    } else if (def.key) {
      dispatch(def.key, mods);
    }
    MOD_NAMES.forEach(m => { if (modState[m] === 1) modState[m] = 0; }); // sekali pakai habis, yang terkunci tetap
    renderMods();
    // Panel menutup sendiri supaya tidak menghalangi layar, kecuali ada modifier yang masih terkunci
    if (!MOD_NAMES.some(m => modState[m] === 2) && panel) panel.hidden = true;
    return true;
  }

  function list() {
    return defs.map(d => ({ id: d.id, label: d.label, key: d.key, mods: d.mods.slice(), group: d.group, hidden: isHidden(d), hasAction: !!d.action }));
  }

  function renderMods() {
    if (!modRow) return;
    modRow.querySelectorAll('[data-mod]').forEach(b => {
      const s = modState[b.dataset.mod];
      b.classList.toggle('sk-on', s === 1);
      b.classList.toggle('sk-lock', s === 2);
      b.textContent = b.dataset.mod + (s === 2 ? ' 🔒' : '');
    });
  }

  function renderList() {
    if (!listEl || !filtersEl) return;
    const chips = ['Semua', ...GROUPS, 'Atur'];
    if (!chips.includes(filterGroup)) filterGroup = 'Semua';
    filtersEl.innerHTML = '';
    chips.forEach(g => {
      const c = document.createElement('button');
      c.className = 'sk-chip' + (g === filterGroup ? ' sk-chip-on' : '');
      c.dataset.group = g; c.textContent = g;
      filtersEl.appendChild(c);
    });
    listEl.innerHTML = '';
    if (filterGroup === 'Atur') { renderConfig(); return; }
    defs.filter(d => !isHidden(d) && (filterGroup === 'Semua' || d.group === filterGroup)).forEach(d => {
      const b = document.createElement('button');
      b.className = 'sk-btn'; b.dataset.key = d.id; b.title = d.title || d.label; b.textContent = d.label;
      listEl.appendChild(b);
    });
  }

  // Menu Atur: setiap tombol bisa dinyalakan (biru) atau dimatikan (abu) untuk tampil di bar
  function renderConfig() {
    const reset = document.createElement('button');
    reset.className = 'sk-btn'; reset.dataset.reset = '1'; reset.textContent = 'Reset';
    listEl.appendChild(reset);
    GROUPS.forEach(g => {
      const items = defs.filter(d => d.group === g);
      if (!items.length) return;
      const part = document.createElement('div');
      part.className = 'sk-part';
      const lab = document.createElement('span');
      lab.className = 'sk-glabel'; lab.textContent = g;
      part.appendChild(lab);
      items.forEach(d => {
        const b = document.createElement('button');
        b.className = 'sk-btn' + (isHidden(d) ? '' : ' sk-on');
        b.dataset.toggle = d.id; b.title = d.title || d.label; b.textContent = d.label;
        part.appendChild(b);
      });
      listEl.appendChild(part);
    });
  }

  function build() {
    const st = document.createElement('style');
    st.textContent = `
      .sk-toggle { position: fixed; right: 6px; bottom: 6px; z-index: 10000; width: 34px; height: 34px; border-radius: 17px; background: rgba(30,30,34,.45); color: #bdbdbd; border: 1px solid rgba(255,255,255,.1); font-size: 16px; line-height: 1; display: flex; align-items: center; justify-content: center; }
      .sk-panel { position: fixed; left: 0; right: 0; bottom: 0; z-index: 9998; background: rgba(20,20,24,.72); border-top: 1px solid rgba(255,255,255,.08); padding: 4px 46px 4px 6px; font: 11px/1.2 system-ui, sans-serif; color: #ddd; }
      .sk-panel[hidden] { display: none; }
      .sk-row { display: flex; align-items: center; gap: 4px; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
      .sk-row::-webkit-scrollbar { display: none; }
      .sk-part { display: flex; gap: 4px; flex: 0 0 auto; align-items: center; }
      .sk-part + .sk-part { border-left: 1px solid rgba(255,255,255,.12); padding-left: 4px; }
      .sk-glabel { color: #9a9a9a; font-size: 10px; padding: 0 2px; }
      .sk-btn { flex: 0 0 auto; min-width: 44px; height: 32px; box-sizing: border-box; padding: 0 9px; display: inline-flex; align-items: center; justify-content: center; border-radius: 5px; border: 1px solid rgba(255,255,255,.15); background: rgba(60,60,66,.9); color: #eee; font-size: 12px; }
      .sk-filters { display: flex; gap: 4px; overflow-x: auto; white-space: nowrap; scrollbar-width: none; margin-bottom: 4px; }
      .sk-filters::-webkit-scrollbar { display: none; }
      .sk-chip { flex: 0 0 auto; height: 24px; padding: 0 10px; border-radius: 12px; border: 1px solid rgba(255,255,255,.15); background: transparent; color: #bdbdbd; font-size: 11px; line-height: 1; }
      .sk-chip.sk-chip-on { background: #3d6fc4; border-color: #5b8ce0; color: #fff; }
      .sk-btn.sk-on { background: #3d6fc4; border-color: #5b8ce0; color: #fff; }
      .sk-btn.sk-lock { background: #b5581d; border-color: #e07a3a; color: #fff; }
      .sk-close { margin-left: auto; position: sticky; right: 0; }`;
    document.head.appendChild(st);

    toggleBtn = document.createElement('button');
    toggleBtn.className = 'sk-toggle'; toggleBtn.title = 'Tombol keyboard'; toggleBtn.textContent = '⌨';

    panel = document.createElement('div');
    panel.className = 'sk-panel'; panel.hidden = true;
    panel.innerHTML = '<div class="sk-row"></div>';
    filtersEl = document.createElement('div');
    filtersEl.className = 'sk-filters';
    panel.insertBefore(filtersEl, panel.firstChild);
    const head = panel.querySelector('.sk-row');
    modRow = document.createElement('div');
    modRow.className = 'sk-part';
    MOD_NAMES.forEach(m => {
      const b = document.createElement('button');
      b.className = 'sk-btn'; b.dataset.mod = m; b.textContent = m;
      modRow.appendChild(b);
    });
    head.appendChild(modRow);
    listEl = document.createElement('div');
    listEl.className = 'sk-part';
    head.appendChild(listEl);
    const close = document.createElement('button');
    close.className = 'sk-btn sk-close'; close.textContent = '×';
    close.dataset.close = '1';
    head.appendChild(close);

    document.body.append(toggleBtn, panel);

    toggleBtn.addEventListener('click', () => { panel.hidden = !panel.hidden; if (!panel.hidden) renderList(); });
    // Tombol panel tidak boleh mencuri fokus dari canvas
    panel.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.close) { panel.hidden = true; return; }
      if (b.dataset.group) { filterGroup = b.dataset.group; renderList(); return; }
      if (b.dataset.toggle) {
        const d = defs.find(x => x.id === b.dataset.toggle);
        if (d) { prefs().hidden[d.id] = !isHidden(d); savePrefs(); }
        renderList();
        return;
      }
      if (b.dataset.reset) { prefsCache = null; try { localStorage.removeItem(STORE_KEY); } catch (err) { /* abaikan */ } renderList(); return; }
      if (b.dataset.mod) {
        const m = b.dataset.mod;
        modState[m] = (modState[m] + 1) % 3; // 0 -> 1 (sekali) -> 2 (terkunci) -> 0
        renderMods();
        return;
      }
      if (b.dataset.key) press(b.dataset.key);
    });

    renderMods();
    renderList();
  }

  // Tombol bawaan. Home, Ctrl+C, dan Ctrl+V hanya bekerja di timeline, jadi disembunyikan secara default.
  [
    { id: 'g', label: 'G', key: 'g', title: 'Grab / Move' },
    { id: 'r', label: 'R', key: 'r', title: 'Rotate' },
    { id: 's', label: 'S', key: 's', title: 'Scale' },
    { id: 'q', label: 'Q', key: 'q', title: 'Select tool' },
    { id: 'a', label: 'A', key: 'a', title: 'Pilih semua' },
    { id: 'alt-a', label: 'Alt+A', key: 'a', mods: ['Alt'], title: 'Batal pilih semua' },
    { id: 'ctrl-i', label: 'Ctrl+I', key: 'i', mods: ['Ctrl'], title: 'Balik pilihan' },
    { id: 'sel-more', label: 'Ctrl++', key: '+', mods: ['Ctrl'], title: 'Select More (Edit Mode)' },
    { id: 'sel-less', label: 'Ctrl+-', key: '-', mods: ['Ctrl'], title: 'Select Less (Edit Mode)' },
    { id: 'sel-linked', label: 'Ctrl+L', key: 'l', mods: ['Ctrl'], title: 'Select Linked (Edit Mode)' },
    { id: 'x', label: 'X', key: 'x', title: 'Hapus (menu)' },
    { id: 'join', label: 'Ctrl+J', key: 'j', mods: ['Ctrl'], title: 'Gabung mesh terlihat' },
    { id: 'apply', label: 'Ctrl+A', key: 'a', mods: ['Ctrl'], title: 'Apply Transforms' },
    { id: 'del', label: 'Del', key: 'Delete', title: 'Hapus' },
    { id: 'tab', label: 'Tab', key: 'Tab', title: 'Pindah Object / Edit Mode' },
    { id: 'undo', label: 'Ctrl+Z', key: 'z', mods: ['Ctrl'], title: 'Undo' },
    { id: 'redo', label: 'Ctrl+Shift+Z', key: 'z', mods: ['Ctrl', 'Shift'], title: 'Redo' },
    { id: 'copy', label: 'Ctrl+C', key: 'c', mods: ['Ctrl'], hiddenByDefault: true, title: 'Copy (hanya di timeline)' },
    { id: 'paste', label: 'Ctrl+V', key: 'v', mods: ['Ctrl'], hiddenByDefault: true, title: 'Paste (hanya di timeline)' },
    { id: 'dup', label: 'Shift+D', key: 'd', mods: ['Shift'], title: 'Duplikat' },
    { id: 'e', label: 'E', key: 'e', title: 'Extrude' },
    { id: 'i', label: 'I', key: 'i', title: 'Inset / Insert Keyframe' },
    { id: 'm', label: 'M', key: 'm', title: 'Marker / Merge' },
    { id: 'esc', label: 'Esc', key: 'Escape', title: 'Batal' },
    { id: 'enter', label: 'Enter', key: 'Enter', title: 'Konfirmasi' },
    { id: 'home', label: 'Home', key: 'Home', hiddenByDefault: true, title: 'Frame timeline (hanya di timeline)' },
    { id: 'space', label: 'Space', key: ' ', title: 'Putar / berhenti' },
    { id: 'f3', label: 'F3', key: 'F3', title: 'Pencarian cepat' },
    { id: 'f12', label: 'F12', key: 'F12', title: 'Render' },
    { id: 'k1', label: '1', key: '1', title: 'Vertex (Edit Mode)' },
    { id: 'k2', label: '2', key: '2', title: 'Edge (Edit Mode)' },
    { id: 'k3', label: '3', key: '3', title: 'Face (Edit Mode)' },
    { id: 'num-dot', label: 'Num .', key: '.', title: 'Frame Selected (Numpad .)' },
    { id: 'num-0', label: 'Num 0', key: '0', title: 'Camera View (Numpad 0)' }
  ].forEach(register);

  window.StudioKeys = { register, press, list, dispatch };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
