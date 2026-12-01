// ===== UV Editing: tata letak seperti Blender (menu header, grid tombol disembunyikan) =====
// Tidak mengubah logika UV. Semua aksi memanggil tombol yang sudah ada lewat teksnya.
(function () {
  'use strict';
  var MENUS = [
    { title: 'View', items: [['Fit', 'Fit'], ['Reset View', 'Reset View']] },
    { title: 'Select', items: [['All', 'All'], ['None', 'None'], ['Vertex', 'Vertex'], ['Face', 'Face'], ['Stretch', 'Stretch'], ['Sync', 'Sync']] },
    { title: 'Image', items: [['Open Image', 'Open Image'], ['Clear Image', 'Clear Image'], ['Use as Texture', 'Use as Texture']] },
    { title: 'UV', items: [
      ['Rotate 90', 'Rotate 90'], ['Flip H', 'Flip H'], ['Flip V', 'Flip V'], ['Scale +', 'Scale +'], ['Scale -', 'Scale -'],
      ['Smart UV', 'Smart UV Project'], ['Planar', 'Planar Projection'], ['Cylindrical', 'Cylinder Projection'],
      ['Mark Seam', 'Mark Seam'], ['Clear Seam', 'Clear Seam']
    ] }
  ];
  function normText(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function clickByText(text) {
    var list = document.querySelectorAll('button');
    for (var i = 0; i < list.length; i++) if (normText(list[i]) === text) { list[i].click(); return true; }
    return false;
  }
  function build(canvas) {
    // 1) sembunyikan grid tombol UV (hanya bila wadahnya tidak memuat canvas)
    var r90 = document.getElementById('uv-rot90');
    if (r90 && r90.parentElement && !r90.parentElement.contains(canvas)) r90.parentElement.style.display = 'none';
    // 2) header menu di atas canvas
    var bar = document.createElement('div');
    bar.id = 'uv-menubar';
    bar.style.cssText = 'display:flex;gap:2px;padding:2px 4px;background:#2b2b2b;color:#ddd;font:11px sans-serif;position:relative;z-index:30;flex-wrap:wrap;';
    MENUS.forEach(function (m) {
      var t = document.createElement('button');
      t.textContent = m.title;
      t.style.cssText = 'background:none;border:none;color:#ddd;padding:3px 6px;font:11px sans-serif;';
      var drop = document.createElement('div');
      drop.style.cssText = 'display:none;position:absolute;background:#262626;border:1px solid #111;border-radius:4px;padding:3px 0;min-width:150px;z-index:40;';
      m.items.forEach(function (it) {
        var b = document.createElement('div');
        b.textContent = it[0];
        b.style.cssText = 'padding:5px 10px;cursor:pointer;';
        b.addEventListener('click', function (e) { e.stopPropagation(); drop.style.display = 'none'; clickByText(it[1]) || clickByText(it[0]); });
        drop.appendChild(b);
      });
      t.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = drop.style.display === 'block';
        document.querySelectorAll('.uv-drop-open').forEach(function (d) { d.style.display = 'none'; d.classList.remove('uv-drop-open'); });
        drop.style.display = open ? 'none' : 'block';
        if (!open) drop.classList.add('uv-drop-open');
      });
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;';
      wrap.appendChild(t); wrap.appendChild(drop);
      bar.appendChild(wrap);
    });
    canvas.parentElement.insertBefore(bar, canvas);
    document.addEventListener('click', function () {
      document.querySelectorAll('.uv-drop-open').forEach(function (d) { d.style.display = 'none'; d.classList.remove('uv-drop-open'); });
    });
  }
  // Tunggu panel UV terpasang di DOM, lalu bangun sekali saja
  var tries = 0;
  var timer = setInterval(function () {
    var canvas = document.getElementById('uv-preview-canvas');
    if (canvas && canvas.parentElement && !document.getElementById('uv-menubar')) {
      clearInterval(timer);
      build(canvas);
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})();
