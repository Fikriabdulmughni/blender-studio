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
