// ----------------------------------------------------------------------
// SAFE AREAS dan SHOW SENSOR (overlay di Camera View, seperti Blender)
// Safe Areas: Action Safe (5% tepi) dan Title Safe (10% tepi).
// Show Sensor: garis putus-putus kuning di batas sensor (sama dengan bingkai, sesuai Sensor Fit).
// Data: obj.camera.safe dan obj.camera.vd.sensorShow (diatur di panel Data Kamera).
// ----------------------------------------------------------------------
(function () {
  const wrap = document.getElementById('viewport-container');
  const mk = (css) => {
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;pointer-events:none;display:none;box-sizing:border-box;z-index:5;' + css;
    wrap.appendChild(d);
    return d;
  };
  const actionSafe = mk('border:1px solid rgba(255,255,255,0.55);');
  const titleSafe = mk('border:1px dashed rgba(255,255,255,0.35);');
  const sensor = mk('border:1px dashed rgba(255,204,0,0.9);');

  // r = rect bingkai kamera (px, relatif ke viewport). null = sembunyikan semua.
  function place(r) {
    const obj = window.studio && studio.camView();
    const all = [actionSafe, titleSafe, sensor];
    if (!r || !obj || !obj.camera) { all.forEach(d => { d.style.display = 'none'; }); return; }
    const c = obj.camera, vd = c.vd || {};
    const set = (d, x, y, w, h, show) => {
      d.style.display = show ? 'block' : 'none';
      if (!show) return;
      d.style.left = x.toFixed(1) + 'px';
      d.style.top = y.toFixed(1) + 'px';
      d.style.width = w.toFixed(1) + 'px';
      d.style.height = h.toFixed(1) + 'px';
    };
    const x = r.x, y = r.y, w = r.w, h = r.h;
    set(actionSafe, x + 0.05 * w, y + 0.05 * h, 0.9 * w, 0.9 * h, !!c.safe);
    set(titleSafe, x + 0.10 * w, y + 0.10 * h, 0.8 * w, 0.8 * h, !!c.safe);
    set(sensor, x, y, w, h, !!vd.sensorShow);
  }
  window.camOverlayPlace = place;

  // Hitung ulang dari posisi canvas yang sekarang (dipakai saat checkbox berubah)
  window.camOverlayRefresh = function () {
    const cv = wrap.querySelector('canvas');
    if (!cv || !(window.studio && studio.camView())) return place(null);
    place({
      x: parseFloat(cv.style.left) || 0,
      y: parseFloat(cv.style.top) || 0,
      w: parseFloat(cv.style.width) || cv.clientWidth,
      h: parseFloat(cv.style.height) || cv.clientHeight
    });
  };
  ['cam-safe', 'cam-sensorshow'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => setTimeout(window.camOverlayRefresh, 0));
  });
  // Bingkai kamera mengubah gaya canvas (transisi dan ukuran). Pantau itu supaya overlay ikut bergerak.
  const cv0 = document.getElementById('viewport-canvas');
  if (cv0 && window.MutationObserver) {
    new MutationObserver(() => window.camOverlayRefresh()).observe(cv0, { attributes: true, attributeFilter: ['style'] });
  }
})();
