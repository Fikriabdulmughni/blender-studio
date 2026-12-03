// ===== Panel "Adjust Last Operation" modular (tampil seperti di Blender) =====
// Dipakai oleh semua operator yang punya opsi (Bridge Edge Loops, nanti Spin, Screw, dll).
//
// CARA MENAMBAH PANEL OPERATOR BARU (untuk AI atau pengembang lain):
// 1. Daftarkan panel di file baru di folder app_custom/ (nama bebas, mis. 06_spin_panel.js):
//      OpLastPanel.register({
//        id: 'spin',                       // id unik
//        title: 'Spin',                    // judul di header panel
//        stateKey: 'spinOpts',             // (opsional) tempat menyimpan opsi terakhir di window.studio.state
//        defaults: { steps: 12, angle: 360 },
//        fields: [                         // urutan = urutan tampil di panel, seperti di Blender
//          { key: 'steps', label: 'Steps', type: 'int', min: 1, max: 256 },
//          { key: 'angle', label: 'Angle', type: 'float', min: -3600, max: 3600, step: 1 },
//          { key: 'axis', label: 'Axis', type: 'enum', options: [['x', 'X'], ['y', 'Y'], ['z', 'Z']] },
//          { key: 'flip', label: 'Flip', type: 'bool' }
//        ]
//      });
// 2. Saat operator dijalankan, buka panelnya:
//      OpLastPanel.open({
//        id: 'spin',
//        rerun: function (opts) { ... },   // kembalikan mesh ke kondisi sebelum operator, lalu jalankan lagi dengan opts
//        isValid: function () { return ...; } // false = tutup panel (mesh berubah karena operasi lain, undo, atau keluar Edit Mode)
//      });
//
// Tipe field: 'int' (angka bulat), 'float' (angka desimal, tampil 3 angka di belakang koma), 'bool' (kotak centang),
// 'enum' (dropdown, options berisi pasangan [nilai, label]).
// Nilai yang tidak valid otomatis dikembalikan ke default. Panel tidak punya tombol Close (seperti Blender);
// ia menutup sendiri saat isValid() bernilai false.
(function (root) {
'use strict';
const registry = {};
let box = null, cur = null, collapsed = false;

function register(def) {
  if (!def || !def.id || !Array.isArray(def.fields)) throw new Error('OpLastPanel.register: butuh id dan fields');
  if (!def.defaults) def.defaults = {};
  registry[def.id] = def;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

// Merapikan nilai: tipe dicek, angka dipotong ke min/max, enum yang tidak ada di daftar dikembalikan ke default
function normalize(def, raw) {
  const out = {};
  def.fields.forEach(f => {
    const d = def.defaults[f.key];
    let v = raw ? raw[f.key] : undefined;
    if (f.type === 'bool') {
      v = v === undefined ? !!d : !!v;
    } else if (f.type === 'enum') {
      v = f.options.some(o => o[0] === v) ? v : d;
    } else {
      v = Number(v);
      if (!isFinite(v)) v = d;
      if (f.type === 'int') v = Math.round(v);
      if (f.min != null) v = Math.max(f.min, v);
      if (f.max != null) v = Math.min(f.max, v);
    }
    out[f.key] = v;
  });
  return out;
}

function css() {
  return '#opl-panel{position:fixed;left:8px;bottom:64px;width:270px;max-width:calc(100vw - 16px);z-index:140;' +
    'background:#2d2d2d;border:1px solid #1a1a1a;border-radius:4px;color:#e0e0e0;font:12px sans-serif;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.55);display:none;user-select:none;}' +
    '#opl-panel .opl-head{display:flex;align-items:center;gap:6px;padding:7px 8px;cursor:move;font-weight:600;touch-action:none;}' +
    '#opl-panel .opl-tri{font-size:10px;color:#bbb;width:10px;}' +
    '#opl-panel .opl-body{padding:0 8px 8px 8px;}' +
    '#opl-panel .opl-row{display:grid;grid-template-columns:1fr 1.1fr;align-items:center;gap:8px;margin:4px 0;}' +
    '#opl-panel .opl-lab{text-align:right;color:#cfcfcf;}' +
    '#opl-panel input[type=number],#opl-panel select{width:100%;box-sizing:border-box;height:22px;background:#545454;' +
    'color:#eee;border:0;border-radius:3px;padding:0 6px;text-align:center;font:12px sans-serif;}' +
    '#opl-panel select{text-align:left;}' +
    '#opl-panel input[type=checkbox]{justify-self:start;width:14px;height:14px;margin:0;accent-color:#3d7ad6;}';
}

// Data panel yang disimpan di browser: posisi, lipat/buka, dan nilai terakhir per operator.
// Aman kalau localStorage tidak tersedia (dibungkus try/catch).
const STORE_KEY = 'studio.oplast.v1';
let prefsCache = null;
function prefs() {
  if (!prefsCache) {
    try { prefsCache = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { prefsCache = {}; }
    if (!prefsCache.opts || typeof prefsCache.opts !== 'object') prefsCache.opts = {};
  }
  return prefsCache;
}
function savePrefs() { try { localStorage.setItem(STORE_KEY, JSON.stringify(prefs())); } catch (e) { /* abaikan */ } }

// Posisi dijaga tetap di dalam layar
function clampPos(left, top) {
  const w = box && box.offsetWidth ? box.offsetWidth : 270;
  const h = box && box.offsetHeight ? box.offsetHeight : 40;
  return {
    left: Math.min(Math.max(0, left), Math.max(0, window.innerWidth - w)),
    top: Math.min(Math.max(0, top), Math.max(0, window.innerHeight - h))
  };
}
function setPos(left, top) {
  const c = clampPos(left, top);
  box.style.left = c.left + 'px';
  box.style.top = c.top + 'px';
  box.style.bottom = 'auto';
}
function applySavedPos() {
  const p = prefs().pos;
  if (p && typeof p.left === 'number' && typeof p.top === 'number') setPos(p.left, p.top);
}

function ensureBox() {
  if (box) return box;
  const st = document.createElement('style');
  st.textContent = css();
  document.head.appendChild(st);
  box = document.createElement('div');
  box.id = 'opl-panel';
  box.innerHTML = '<div class="opl-head"><span class="opl-tri"></span><span class="opl-title"></span></div><div class="opl-body"></div>';
  document.body.appendChild(box);
  collapsed = !!prefs().collapsed;
  applySavedPos();
  window.addEventListener('resize', applySavedPos);

  // Seret panel lewat judulnya. Ketuk tanpa geser = lipat atau buka.
  const head = box.querySelector('.opl-head');
  let drag = null;
  head.addEventListener('pointerdown', function (e) {
    const r = box.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false, id: e.pointerId };
    try { head.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
  });
  head.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    drag.moved = true;
    setPos(drag.left + dx, drag.top + dy);
  });
  const end = function (e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (drag.moved) {
      const r = box.getBoundingClientRect();
      prefs().pos = { left: Math.round(r.left), top: Math.round(r.top) };
    } else {
      collapsed = !collapsed;
      prefs().collapsed = collapsed;
      paint();
    }
    savePrefs();
    drag = null;
  };
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', function () { drag = null; });

  box.addEventListener('change', onChange);
  return box;
}

function paint() {
  box.querySelector('.opl-tri').textContent = collapsed ? '▶' : '▼';
  box.querySelector('.opl-body').style.display = collapsed ? 'none' : 'block';
}

function fieldHtml(f, v) {
  let ctl;
  const attr = ' data-key="' + esc(f.key) + '"';
  if (f.type === 'bool') {
    ctl = '<input type="checkbox"' + attr + (v ? ' checked' : '') + '>';
  } else if (f.type === 'enum') {
    ctl = '<select' + attr + '>' + f.options.map(o =>
      '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  } else {
    const shown = f.type === 'float' ? Number(v).toFixed(3) : String(v);
    ctl = '<input type="number"' + attr + ' value="' + shown + '"' +
      (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') +
      ' step="' + (f.step || (f.type === 'float' ? 0.001 : 1)) + '">';
  }
  return '<div class="opl-row"><span class="opl-lab">' + esc(f.label) + '</span>' + ctl + '</div>';
}

function buildBody(def, opts) {
  box.querySelector('.opl-title').textContent = def.title;
  box.querySelector('.opl-body').innerHTML = def.fields.map(f => fieldHtml(f, opts[f.key])).join('');
  paint();
}

// Membaca nilai dari kontrol di panel, lalu dirapikan
function readOpts(def) {
  const raw = {};
  def.fields.forEach(f => {
    const el = box.querySelector('[data-key="' + f.key + '"]');
    if (!el) return;
    raw[f.key] = f.type === 'bool' ? el.checked : el.value;
  });
  return normalize(def, raw);
}

function onChange(e) {
  if (!cur || !e.target.hasAttribute('data-key')) return;
  const def = registry[cur.id];
  if (!def) return;
  const opts = readOpts(def);
  window.studio.state[stateKeyOf(def)] = opts;
  prefs().opts[def.id] = opts;
  savePrefs();
  try { cur.rerun(opts); } catch (err) { console.warn('OpLastPanel: rerun gagal', err); }
}

function stateKeyOf(def) { return def.stateKey || (def.id + 'Opts'); }

function open(info) {
  const def = registry[info.id];
  if (!def) { console.warn('OpLastPanel: panel belum didaftarkan:', info.id); return; }
  ensureBox();
  // Setiap operator yang baru dijalankan membuka isi panelnya, supaya parameternya langsung terlihat.
  // Pengguna tetap bisa melipat dengan mengetuk judul selama panel terbuka.
  collapsed = false;
  prefs().collapsed = false;
  savePrefs();
  const key = stateKeyOf(def);
  // Nilai dari operasi ini didahulukan; kalau belum ada, pakai nilai terakhir yang disimpan
  const saved = window.studio.state[key] || prefs().opts[def.id] || {};
  const opts = normalize(def, Object.assign({}, def.defaults, saved));
  window.studio.state[key] = opts;
  cur = info;
  buildBody(def, opts);
  box.style.display = 'block';
}

function close() {
  if (box) box.style.display = 'none';
  cur = null;
}

// Tutup panel kalau operator sudah tidak berlaku (mesh berubah, undo, atau keluar Edit Mode)
function watch() {
  if (cur && typeof cur.isValid === 'function' && !cur.isValid()) close();
  requestAnimationFrame(watch);
}
requestAnimationFrame(watch);

// Sidik jari transform (posisi, rotasi, skala) untuk mendeteksi perubahan di luar panel
function sig(obj3d) {
  const r = v => Math.round(v * 1e6) / 1e6;
  const p = obj3d.position, q = obj3d.quaternion, sc = obj3d.scale;
  return [p.x, p.y, p.z, q.x, q.y, q.z, q.w, sc.x, sc.y, sc.z].map(r).join(',');
}

root.OpLastPanel = { register: register, open: open, close: close, normalize: normalize, sig: sig };
})(typeof window !== 'undefined' ? window : globalThis);
