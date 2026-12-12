// Lima add-on bawaan untuk animasi karakter (Issue #51).
// Saat ini masih kerangka: nyala/mati dan daftar di Preferences sudah jalan,
// fiturnya belum diisi. Setiap add-on default mati, supaya perilaku aplikasi tidak berubah.
(function () {
  'use strict';
  if (!window.Addons) return;

  function kerangka(nama) {
    return function (api) {
      api.log(nama + ' dinyalakan (kerangka, belum ada fitur)');
      return function () { api.log(nama + ' dimatikan'); };
    };
  }

  window.Addons.register({
    id: 'impor-pmx',
    category: 'Import-Export',
    name: 'Impor model PMX',
    desc: 'Impor model PMX dan PMD (tulang, mesh, material). Kerangka.',
    defaultOn: false,
    setup: kerangka('Impor PMX')
  });
  window.Addons.register({
    id: 'animasi-vmd',
    category: 'Animation',
    name: 'Animasi VMD',
    desc: 'Impor gerakan VMD dan putar ke tulang yang namanya cocok, termasuk IK. Kerangka.',
    defaultOn: false,
    setup: kerangka('Animasi VMD')
  });
  window.Addons.register({
    id: 'fisika-spring',
    category: 'Physics',
    name: 'Fisika spring bone',
    desc: 'Simulasi tulang dengan stiffness, drag, dan gravity. Terhubung ke tab Physics. Kerangka.',
    defaultOn: false,
    setup: kerangka('Fisika spring bone')
  });
  window.Addons.register({
    id: 'pencahayaan',
    category: 'Lighting',
    name: 'Pencahayaan',
    desc: 'Pengaturan lampu untuk scene. Kerangka.',
    defaultOn: false,
    setup: kerangka('Pencahayaan')
  });
  window.Addons.register({
    id: 'shading-toon',
    category: 'Material',
    name: 'Shading toon dan outline',
    desc: 'Shader toon dengan outline untuk tampilan gaya MMD. Kerangka.',
    defaultOn: false,
    setup: kerangka('Shading toon')
  });
})();
