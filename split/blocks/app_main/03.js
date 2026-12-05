      function setShadingMode(mode) {
        state.shadingMode = mode;
        document.querySelectorAll('[data-shading]').forEach(b => b.classList.toggle('active', b.dataset.shading === mode));
        state.objects.forEach(applyShadingToObject);
      }

      // ----------------------------------------------------------------------
      // OBJECT CREATION & SELECTION
      // ----------------------------------------------------------------------
      // Penamaan ala Blender: nama dasar dulu, lalu .001, .002 (nomor terkecil yang belum dipakai)
      function uniqueBlenderName(base) {
        const used = new Set(state.objects.map(o => o.name));
        if (!used.has(base)) return base;
        for (let i = 1; ; i++) {
          const cand = `${base}.${String(i).padStart(3, '0')}`;
          if (!used.has(cand)) return cand;
        }
      }

      function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }

      // ----------------------------------------------------------------------
      // TAHAP 3: EDIT MODE BERBASIS POLYGON (mesh biasa; mesh ber-tulang tetap jalur lama)
      // ----------------------------------------------------------------------
      const PL = window.PolyLib;

      function isPolyObj(o) {
        return Boolean(o && PL && !o.isLight && !o.isEmpty && !o.isArmature
          && (o.skin || (!(o.rigging && o.rigging.armatureId) && !(o.mesh && o.mesh.geometry && o.mesh.geometry.attributes.skinIndex))));
      }

      function polyTriFaceMap(poly) {
        const map = [];
        poly.faces.forEach((f, fi) => { for (let i = 1; i < f.length - 1; i++) map.push(fi); });
        return map;
      }

      function polyEdgeGeometry(poly) {
        const E = poly.edges();
        const arr = new Float32Array(E.length * 6);
        E.forEach((e, i) => {
          const a = poly.verts[e[0]], b = poly.verts[e[1]];
          arr.set([a[0], a[1], a[2], b[0], b[1], b[2]], i * 6);
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        return g;
      }

      // Buang cache model polygon. Dipanggil setiap geometri diubah di tempat (sculpt, modifier, transform, origin)
      function invalidatePoly(obj) {
        if (!obj) return;
        obj.poly = null;
        obj.polyGeoId = null;
        if (state.editSelection && state.editSelection.objId === obj.id) clearEditSelection();
      }

      // Geometri non-indexed (satu segitiga = tiga titik) untuk algoritma lama yang masih memakai urutan segitiga
      function nonIndexedOf(geo) { return geo.index ? geo.toNonIndexed() : geo; }

      // Model polygon dari geometri apa pun (indexed atau tidak), termasuk UV per sudut
      function buildPlainPolyFromGeometry(geo, keepTris) {
        const src = nonIndexedOf(geo);
        const uvAttr = src.attributes.uv;
        return PL.compactPoly(PL.PolyMesh.fromTriangleSoup(src.attributes.position.array, 1e-5, uvAttr ? uvAttr.array : null, !keepTris));
      }

      // Geometri GPU indexed dari model polygon. Titik unik = kombinasi (posisi, UV). Tanpa UV, dipakai UV proyeksi box.
      function polyToIndexedGeometry(poly) {
        const map = new Map(), pos = [], uvs = [], index = [], gpuVi = [];
        const corner = (fi, k) => {
          const vi = poly.faces[fi][k];
          const p = poly.verts[vi];
          const uv = poly.faceUV[fi] ? poly.faceUV[fi][k] : [(p[0] + p[2]) * 0.5 + 0.5, p[1] * 0.5 + 0.5];
          const key = vi + '|' + uv[0].toFixed(5) + '|' + uv[1].toFixed(5);
          let gi = map.get(key);
          if (gi === undefined) {
            gi = pos.length / 3;
            map.set(key, gi);
            pos.push(p[0], p[1], p[2]);
            uvs.push(uv[0], uv[1]);
            gpuVi.push(vi);
          }
          return gi;
        };
        const fmat = (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : null;
        const groups = [];
        let gStart = 0, gMat = null;
        poly.faces.forEach((f, fi) => {
          const m = fmat ? (fmat[fi] || 0) : 0;
          if (gMat === null) { gMat = m; gStart = index.length; }
          else if (m !== gMat) { groups.push([gStart, index.length - gStart, gMat]); gMat = m; gStart = index.length; }
          for (let i = 1; i < f.length - 1; i++) index.push(corner(fi, 0), corner(fi, i), corner(fi, i + 1));
        });
        if (gMat !== null) groups.push([gStart, index.length - gStart, gMat]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(index.length > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
        groups.forEach(([st, cnt, mi]) => g.addGroup(st, cnt, mi));
        g.computeVertexNormals();
        g.userData.polyVi = gpuVi; // titik GPU -> indeks titik polygon (untuk tulis balik posisi)
        return g;
      }

      // Ganti model polygon objek dengan geometri baru (topologi berubah)
      function adoptPlainGeometry(obj, geo) {
        obj.poly = buildPlainPolyFromGeometry(geo);
        syncPolyToGeometry(obj);
      }

      // Posisi hasil sculpt/modifier/transform ditulis balik ke titik polygon, tanpa membangun ulang topologi
      function syncGeometryToPoly(obj) {
        if (obj.modifiers && obj.modifiers.length) return; // hasil modifier tidak boleh ditulis balik ke base
        const g = obj.mesh.geometry;
        const vmap = g.userData && g.userData.polyVi;
        if (!isPolyObj(obj) || !obj.poly || !vmap || obj.polyGeoId !== g.uuid) { invalidatePoly(obj); return; }
        const pos = g.attributes.position;
        for (let i = 0; i < vmap.length && i < pos.count; i++) {
          obj.poly.verts[vmap[i]] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        }
      }

      // Shade Smooth / Flat sebagai flag material (seperti Blender), bukan duplikasi titik
      function setObjShadeSmooth(o, smooth) {
        if (!o) return;
        o.shadeSmooth = !!smooth;
        [o.pbrMaterial, o.solidMaterial].forEach(m => { if (m) { m.flatShading = !smooth; m.needsUpdate = true; } });
      }

      // Bobot tulang per vertex polygon, diambil dari geometri rest (indeks geometri -> posisi polygon)
      function skinInfFromGeometry(poly, geo, sk) {
        const P = geo.attributes.position, n = P.count;
        const key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
        const map = new Map();
        poly.verts.forEach((v, i) => { const k = key(v[0], v[1], v[2]); if (!map.has(k)) map.set(k, i); });
        const store = poly.verts.map(() => null);
        const nearest = (x, y, z) => {
          let best = -1, bd = Infinity;
          for (let j = 0; j < poly.verts.length; j++) {
            const v = poly.verts[j];
            const d = (v[0] - x) ** 2 + (v[1] - y) ** 2 + (v[2] - z) ** 2;
            if (d < bd) { bd = d; best = j; }
          }
          return best;
        };
        for (let i = 0; i < n; i++) {
          const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
          let vi = map.get(key(x, y, z));
          if (vi === undefined) vi = nearest(x, y, z);
          if (vi < 0 || store[vi]) continue;
          store[vi] = { idx: [sk.indices[i * 4], sk.indices[i * 4 + 1], sk.indices[i * 4 + 2], sk.indices[i * 4 + 3]], w: [sk.weights[i * 4], sk.weights[i * 4 + 1], sk.weights[i * 4 + 2], sk.weights[i * 4 + 3]] };
        }
        // vertex yang tidak terpetakan: pakai tetangga terdekat yang sudah punya bobot
        const have = store.map((s, i) => (s ? i : -1)).filter(i => i >= 0);
        store.forEach((s, i) => {
          if (s || !have.length) return;
          const v = poly.verts[i];
          let best = have[0], bd = Infinity;
          for (const j of have) { const u = poly.verts[j]; const d = (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2; if (d < bd) { bd = d; best = j; } }
          store[i] = store[best];
        });
        return store;
      }

      // Membangun model polygon dari geometri objek (jika belum ada atau geometri sudah berubah)
      function getPoly(obj) {
        const g = obj.mesh.geometry;
        if (!obj.poly || obj.polyGeoId !== g.uuid) {
          // Semua objek termasuk hasil impor: segitiga koplanar yang bersebelahan digabung jadi satu face
          // (Issue #34), supaya dinding persegi di file tidak terpotong jadi beberapa face
          obj.poly = buildPlainPolyFromGeometry(g);
          // Mesh ber-skin yang data skin-nya belum dipasang (masih di tengah impor): jangan ganti geometrinya,
          // karena geometri baru akan kehilangan skinIndex/skinWeight dan mesh terlepas dari tulang
          if (!obj.skin && g.attributes.skinIndex) { obj.polyGeoId = g.uuid; return obj.poly; }
          if (obj.skin && obj.baseGeometry) obj.poly.skinInf = skinInfFromGeometry(obj.poly, obj.baseGeometry, obj.skin);
          syncPolyToGeometry(obj);
        }
        return obj.poly;
      }

      // Geometri tampilan selalu diturunkan dari model polygon
      // Base polygon untuk stack: titik, face, dan UV per sudut dari poly objek
      function polyBaseForStack(poly) {
        return { verts: poly.verts, faces: poly.faces, uv: poly.faces.map((_, fi) => poly.faceUV[fi] || null) };
      }

      // Bangun geometri tampilan dari hasil stack. Titik base tidak lagi dipetakan balik (polyVi = -1),
      // jadi sculpt/tulis balik dinonaktifkan untuk objek ber-modifier (lihat syncGeometryToPoly).
      function stackToGeometry(obj) {
        const r = evaluateModifierStack(polyBaseForStack(obj.poly), obj.modifiers);
        const tris = triangulateMesh(r);
        if (tris.length > 1200000) { showToast('Hasil modifier terlalu besar, turunkan level Subdivision'); return polyToIndexedGeometry(obj.poly); }
        const map = new Map(), pos = [], uvs = [], index = [], gpuVi = [];
        const corner = (vi, uv) => {
          const p = r.verts[vi];
          const u = uv || [(p[0] + p[2]) * 0.5 + 0.5, p[1] * 0.5 + 0.5];
          const key = vi + '|' + u[0].toFixed(5) + '|' + u[1].toFixed(5);
          let gi = map.get(key);
          if (gi === undefined) { gi = pos.length / 3; map.set(key, gi); pos.push(p[0], p[1], p[2]); uvs.push(u[0], u[1]); gpuVi.push(-1); }
          return gi;
        };
        tris.forEach(t => t.forEach(c => index.push(corner(c.v, c.uv))));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(index.length > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
        g.computeVertexNormals();
        g.userData.polyVi = gpuVi;
        return g;
      }

      // Apply: simpan hasil stack sebagai polygon biasa (permanen), stack dikosongkan
      function applyModifierStackPermanently(obj) {
        if (!obj || !obj.modifiers || !obj.modifiers.length) { showToast('Tidak ada modifier untuk diterapkan'); return; }
        pushHistory('Apply Modifiers');
        const r = evaluateModifierStack(polyBaseForStack(obj.poly), obj.modifiers);
        const pm = new window.PolyLib.PolyMesh();
        pm.verts = r.verts.map(v => v.slice());
        pm.faces = r.faces.map(f => f.slice());
        pm.faceUV = r.uv.map(u => (u ? u.map(c => c.slice()) : null));
        obj.poly = pm;
        obj.modifiers = [];
        syncPolyToGeometry(obj);
        refreshWireAndVertHelpers(obj);
        renderModifierStack();
        updateViewportStats();
        showToast('Modifier diterapkan permanen');
      }

      function renderModifierStack() {
        const list = document.getElementById('mod-stack-list');
        if (!list) return;
        const obj = getSelectedObject();
        const mods = (obj && obj.modifiers) || [];
        const LABEL = { mirror: 'Mirror X', array: 'Array X', solidify: 'Solidify', subdivision: 'Subdivision' };
        if (!mods.length) { list.innerHTML = '<div style="color:#888">Belum ada modifier. Tambahkan dari daftar di bawah.</div>'; return; }
        list.innerHTML = mods.map((m, i) =>
          `<div class="mod-row" style="display:flex;align-items:center;gap:4px;margin-bottom:3px;">
            <input type="checkbox" data-mod-act="toggle" data-i="${i}" ${m.enabled ? 'checked' : ''} title="Aktifkan / nonaktifkan">
            <span style="flex:1;${m.enabled ? '' : 'color:#777'}">${i + 1}. ${LABEL[m.type] || m.type}</span>
            ${m.type === 'solidify' ? `<input type="number" step="0.01" min="0.001" value="${m.params.thickness}" data-mod-act="thick" data-i="${i}" title="Tebal" style="width:58px;">` : ''}
            ${m.type === 'subdivision' ? `<input type="number" step="1" min="0" max="3" value="${m.params.levels}" data-mod-act="levels" data-i="${i}" title="Level" style="width:50px;">` : ''}
            <button class="blender-btn" data-mod-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''}>▲</button>
            <button class="blender-btn" data-mod-act="down" data-i="${i}" ${i === mods.length - 1 ? 'disabled' : ''}>▼</button>
            <button class="blender-btn" data-mod-act="del" data-i="${i}">✕</button>
          </div>`).join('');
      }

      function modStackAction(act, i, value) {
        const obj = getSelectedObject();
        if (!obj || !obj.modifiers || !obj.modifiers[i]) return;
        const mods = obj.modifiers;
        const valid = (act === 'toggle') || (act === 'thick' && value > 0) || (act === 'levels' && value >= 0 && value <= 3) || (act === 'up' && i > 0) || (act === 'down' && i < mods.length - 1) || act === 'del';
        if (!valid) return;
        pushHistory('Modifier ' + act); // snapshot SEBELUM perubahan, sama seperti operasi lain
        if (act === 'toggle') mods[i].enabled = !mods[i].enabled;
        else if (act === 'thick') mods[i].params.thickness = value;
        else if (act === 'levels') mods[i].params.levels = Math.round(value);
        else if (act === 'up') [mods[i - 1], mods[i]] = [mods[i], mods[i - 1]];
        else if (act === 'down') [mods[i + 1], mods[i]] = [mods[i], mods[i + 1]];
        else mods.splice(i, 1);
        syncPolyToGeometry(obj);
        refreshWireAndVertHelpers(obj);
        renderModifierStack();
        updateViewportStats();
      }

      function syncPolyToGeometry(obj) {
        const old = obj.mesh.geometry;
        const g0 = polyToIndexedGeometry(obj.poly);
        const g = (obj.modifiers && obj.modifiers.length) ? stackToGeometry(obj) : g0;
        if (obj.skin && !obj.poly.skinInf && obj.baseGeometry && obj.baseGeometry.attributes.skinIndex) {
          obj.poly.skinInf = skinInfFromGeometry(obj.poly, obj.baseGeometry, obj.skin);
        }
        if (obj.skin && obj.poly.skinInf) {
          const vmap = g.userData.polyVi, n = vmap.length;
          const ni = new Uint16Array(n * 4), nw = new Float32Array(n * 4);
          for (let gi = 0; gi < n; gi++) {
            const inf = obj.poly.skinInf[vmap[gi]] || { idx: [0, 0, 0, 0], w: [1, 0, 0, 0] };
            for (let k = 0; k < 4; k++) { ni[gi * 4 + k] = inf.idx[k]; nw[gi * 4 + k] = inf.w[k]; }
          }
          obj.skin.indices = ni;
          obj.skin.weights = nw;
          // PENTING: atribut skin harus ikut di geometri baru, kalau tidak mesh terlepas dari tulang
          g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ni, 4));
          g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(nw, 4));
        }
        obj.mesh.geometry = g;
        old.dispose();
        obj.polyGeoId = g.uuid;
        obj.baseGeometry = g0.clone();
        if (obj.meshData && obj.meshData.vertexGroups) {
          obj.meshData.vertexGroups.forEach(vg => { vg.weights = new Array(g.attributes.position.count).fill(1.0); });
        }
        refreshWireAndVertHelpers(obj);
        updateViewportStats();
      }

      function polySelectedFaces(obj) {
        const poly = getPoly(obj);
        const sel = state.editSelection;
        if (!sel) return [];
        if (sel.faceIndices && sel.faceIndices.length) return sel.faceIndices.slice();
        const vs = new Set(sel.vertIndices);
        const res = [];
        poly.faces.forEach((f, i) => { if (f.length && f.every(v => vs.has(v))) res.push(i); });
        return res;
      }

      function polySize(poly) {
        const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        poly.verts.forEach(p => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } });
        return Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
      }

      window.addEventListener('pointerdown', (e) => {
        window.__altDown = e.altKey;
        window.__pickMods = { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey };
      }, true);

      // ---- Seleksi edit mode ala Blender 3.4 (editmesh_select.cc) ----
      const PICK_PX = 75; // ED_view3d_select_dist_px

      function polyEdgeKey(a, b) { return a < b ? a + ',' + b : b + ',' + a; }

      // Daftar edge unik dari semua face, dengan urutan pasangan asli
      function polyEdgeList(poly) {
        const seen = new Map();
        poly.faces.forEach(f => {
          for (let i = 0; i < f.length; i++) {
            const a = f[i], b = f[(i + 1) % f.length];
            const k = polyEdgeKey(a, b);
            if (!seen.has(k)) seen.set(k, [a, b]);
          }
        });
        return [...seen.values()];
      }

      // Seleksi dalam bentuk set: S.v (vertex), S.e (kunci edge), S.f (index face)
      function polySelFromState(sel) {
        return {
          v: new Set(sel && sel.vertIndices || []),
          f: new Set(sel && sel.faceIndices || []),
          e: new Set((sel && sel.edges || []).filter(p => p && p.length >= 2).map(p => polyEdgeKey(p[0], p[1])))
        };
      }

      // Flush seleksi sesuai mode (BM_mesh_select_flush): elemen yang tergantung ikut terpilih atau gugur
      function polyFlushSelection(poly, mode, S) {
        if (mode === 'vertex') {
          S.e = new Set();
          polyEdgeList(poly).forEach(([a, b]) => { if (S.v.has(a) && S.v.has(b)) S.e.add(polyEdgeKey(a, b)); });
          S.f = new Set();
          poly.faces.forEach((f, i) => { if (f.length && f.every(v => S.v.has(v))) S.f.add(i); });
        } else if (mode === 'edge') {
          S.v = new Set();
          S.e.forEach(k => { const [a, b] = k.split(',').map(Number); S.v.add(a); S.v.add(b); });
          S.f = new Set();
          poly.faces.forEach((f, i) => {
            if (f.length && f.every((v, j) => S.e.has(polyEdgeKey(v, f[(j + 1) % f.length])))) S.f.add(i);
          });
        } else {
          S.v = new Set();
          S.e = new Set();
          S.f.forEach(i => {
            const f = poly.faces[i];
            f.forEach((v, j) => { S.v.add(v); S.e.add(polyEdgeKey(v, f[(j + 1) % f.length])); });
          });
        }
      }

      // Konversi seleksi saat ganti mode (EDBM_selectmode_convert)
      function polyConvertSelection(poly, from, to, S) {
        if (from === to) return;
        if (from === 'vertex') {
          if (to === 'edge') {
            S.e = new Set();
            polyEdgeList(poly).forEach(([a, b]) => { if (S.v.has(a) || S.v.has(b)) S.e.add(polyEdgeKey(a, b)); });
          } else {
            S.f = new Set();
            poly.faces.forEach((f, i) => { if (f.some(v => S.v.has(v))) S.f.add(i); });
          }
        } else if (from === 'edge') {
          if (to === 'face') {
            S.f = new Set();
            poly.faces.forEach((f, i) => { if (f.some((v, j) => S.e.has(polyEdgeKey(v, f[(j + 1) % f.length])))) S.f.add(i); });
          } else {
            const cnt = new Map(), sel = new Map();
            polyEdgeList(poly).forEach(([a, b]) => {
              const k = polyEdgeKey(a, b);
              [a, b].forEach(v => { cnt.set(v, (cnt.get(v) || 0) + 1); if (S.e.has(k)) sel.set(v, (sel.get(v) || 0) + 1); });
            });
            S.v = new Set([...cnt.keys()].filter(v => sel.get(v) === cnt.get(v)));
          }
        } else {
          if (to === 'edge') {
            S.e = new Set();
            S.f.forEach(i => { const f = poly.faces[i]; f.forEach((v, j) => S.e.add(polyEdgeKey(v, f[(j + 1) % f.length]))); });
          } else {
            S.v = new Set();
            S.f.forEach(i => poly.faces[i].forEach(v => S.v.add(v)));
          }
        }
        polyFlushSelection(poly, to, S);
      }

      // Ganti sub-mode Vertex/Edge/Face sambil membawa seleksi (hanya untuk model poly)
      function polySwitchSubMode(newMode) {
        const old = state.editSubMode;
        state.editSubMode = newMode;
        const obj = getSelectedObject();
        if (!obj || !isPolyObj(obj) || !state.editSelection || state.editSelection.objId !== obj.id) return;
        const S = polySelFromState(state.editSelection);
        polyConvertSelection(getPoly(obj), old, newMode, S);
        state.editSelection = polySelectionFromSets(obj, S);
        if (!state.editSelection.vertIndices.length && !state.editSelection.faceIndices.length) clearEditSelection();
        else attachGizmoToEditSelection();
      }

      function polySelectionFromSets(obj, S) {
        return {
          objId: obj.id,
          vertIndices: [...S.v],
          faceIndices: [...S.f],
          poly: true,
          edges: state.editSubMode === 'edge' ? [...S.e].map(k => k.split(',').map(Number)) : undefined
        };
      }

      // Klik di viewport: pilih vertex, edge, atau face pada model polygon (Blender 3.4)
      function polyPick(obj, clientX, clientY) {
        const poly = getPoly(obj);
        const mods = window.__pickMods || {};
        const rect = renderer.domElement.getBoundingClientRect();
        const mode = state.editSubMode;
        obj.mesh.updateMatrixWorld(true);
        const mw = obj.mesh.matrixWorld;
        const toNdc = (x, y) => new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
        const toScreen = (wp) => {
          const p = wp.clone().project(activeCamera);
          return { x: rect.left + (p.x + 1) / 2 * rect.width, y: rect.top + (1 - p.y) / 2 * rect.height };
        };
        const ray = new THREE.Raycaster();
        ray.setFromCamera(toNdc(clientX, clientY), activeCamera);
        const eps = polySize(poly) * 0.002;
        // Elemen terlihat bila tidak terhalangi permukaan mesh ini (pengganti pemilihan buffer Blender)
        const visibleAt = (wp) => {
          const s = toScreen(wp);
          ray.setFromCamera(toNdc(s.x, s.y), activeCamera);
          const h = ray.intersectObject(obj.mesh, false);
          if (!h.length) return true;
          const dPt = wp.clone().sub(ray.ray.origin).dot(ray.ray.direction);
          return h[0].distance >= dPt - eps;
        };
        const wpos = poly.verts.map(v => new THREE.Vector3(...v).applyMatrix4(mw));
        const cur = (state.editSelection && state.editSelection.objId === obj.id) ? state.editSelection : null;
        const S = polySelFromState(cur);
        const clickScr = { x: clientX, y: clientY };

        // Cari elemen yang dipilih
        let pick = null;
        if (mode === 'face') {
          const hits = ray.intersectObject(obj.mesh, false);
          const fi = hits.length ? polyTriFaceMap(poly)[hits[0].faceIndex] : undefined;
          if (fi !== undefined) pick = { t: 'f', id: fi };
        } else if (mode === 'vertex') {
          const cands = [];
          wpos.forEach((wp, vi) => {
            const s = toScreen(wp), d = Math.hypot(s.x - clickScr.x, s.y - clickScr.y);
            if (d <= PICK_PX) cands.push({ d, vi, wp });
          });
          cands.sort((a, b) => a.d - b.d);
          const c = cands.find(c => visibleAt(c.wp));
          if (c) pick = { t: 'v', id: c.vi };
        } else {
          const cands = [];
          polyEdgeList(poly).forEach(([a, b]) => {
            const sa = toScreen(wpos[a]), sb = toScreen(wpos[b]);
            const dx = sb.x - sa.x, dy = sb.y - sa.y, l2 = dx * dx + dy * dy || 1;
            const t = THREE.MathUtils.clamp(((clickScr.x - sa.x) * dx + (clickScr.y - sa.y) * dy) / l2, 0, 1);
            const d = Math.hypot(sa.x + dx * t - clickScr.x, sa.y + dy * t - clickScr.y);
            if (d <= PICK_PX) cands.push({ d, a, b, wp: wpos[a].clone().add(wpos[b]).multiplyScalar(0.5) });
          });
          cands.sort((x, y) => x.d - y.d);
          const c = cands.find(c => visibleAt(c.wp));
          if (c) pick = { t: 'e', id: polyEdgeKey(c.a, c.b), pair: [c.a, c.b] };
        }

        // Operasi seleksi: shift = tambah, shift+ctrl = toggle, lainnya = ganti (SEL_OP_*)
        const editMulti = !!state.editMultiSelect;
        const op = (mods.shiftKey && (mods.ctrlKey || mods.metaKey)) ? 'xor' : ((mods.shiftKey || editMulti) ? 'add' : 'set');
        const has = (p) => p.t === 'v' ? S.v.has(p.id) : p.t === 'e' ? S.e.has(p.id) : S.f.has(p.id);
        const setOn = (p, on) => {
          const set = p.t === 'v' ? S.v : p.t === 'e' ? S.e : S.f;
          if (on) set.add(p.id); else set.delete(p.id);
        };
        if (!pick) {
          // Ketuk area kosong: tutup panel operasi (Issue #14)
          if (window.OpLastPanel) window.OpLastPanel.close();
          if (op === 'set') { S.v.clear(); S.e.clear(); S.f.clear(); }
        } else {
          const selected = has(pick);
          const active = state.editActive && state.editActive.t === pick.t && state.editActive.id === pick.id;
          if (op === 'set') {
            if (!selected) { S.v.clear(); S.e.clear(); S.f.clear(); setOn(pick, true); }
            state.editActive = { t: pick.t, id: pick.id };
          } else if (op === 'add') {
            if (!selected) { setOn(pick, true); state.editActive = { t: pick.t, id: pick.id }; }
            else if (!active) state.editActive = { t: pick.t, id: pick.id };
            else { setOn(pick, false); state.editActive = null; }
          } else {
            if (selected) { setOn(pick, false); state.editActive = null; }
            else { setOn(pick, true); state.editActive = { t: pick.t, id: pick.id }; }
          }
        }
        polyFlushSelection(poly, mode, S);
        if (!S.v.size && !S.f.size && !S.e.size) { clearEditSelection(); return; }
        state.editSelection = polySelectionFromSets(obj, S);
        attachGizmoToEditSelection();
      }

      // Gizmo (move / rotate / scale) pada vertex terpilih, lalu geometri diturunkan ulang
      function polyApplyGizmo(obj) {
        const poly = getPoly(obj);
        obj.mesh.updateMatrixWorld(true);
        const mw = obj.mesh.matrixWorld;
        const inv = mw.clone().invert();
        const center = lastEditAnchorPos.clone();
        let xform;
        if (state.tool === 'rotate') {
          const dq = editGizmoAnchor.quaternion.clone().multiply(lastEditAnchorQuat.clone().invert());
          xform = (w) => center.clone().add(w.clone().sub(center).applyQuaternion(dq));
        } else if (state.tool === 'scale') {
          const r = (a, b) => (Math.abs(b) > 1e-6 ? a / b : 1);
          const f = new THREE.Vector3(r(editGizmoAnchor.scale.x, lastEditAnchorScale.x), r(editGizmoAnchor.scale.y, lastEditAnchorScale.y), r(editGizmoAnchor.scale.z, lastEditAnchorScale.z));
          xform = (w) => { const d = w.clone().sub(center); return center.clone().add(new THREE.Vector3(d.x * f.x, d.y * f.y, d.z * f.z)); };
        } else {
          const dWorld = editGizmoAnchor.position.clone().sub(lastEditAnchorPos);
          xform = (w) => w.clone().add(dWorld);
        }
        [...new Set(state.editSelection.vertIndices)].forEach(vi => {
          const w = new THREE.Vector3(...poly.verts[vi]).applyMatrix4(mw);
          const n = xform(w).applyMatrix4(inv);
          poly.verts[vi] = [n.x, n.y, n.z];
        });
        lastEditAnchorPos.copy(editGizmoAnchor.position);
        lastEditAnchorQuat.copy(editGizmoAnchor.quaternion);
        lastEditAnchorScale.copy(editGizmoAnchor.scale);
        syncPolyToGeometry(obj);
      }

      // Sorotan vertex dan face terpilih untuk model polygon
      function polyUpdateVisuals(obj) {
        const poly = getPoly(obj);
        obj.mesh.updateMatrixWorld(true);
        const mw = obj.mesh.matrixWorld;
        if (editHighlightHelper) { scene.remove(editHighlightHelper); editHighlightHelper.geometry.dispose(); editHighlightHelper.material.dispose(); editHighlightHelper = null; }
        const pts = [];
        [...new Set(state.editSelection.vertIndices)].forEach(vi => {
          const w = new THREE.Vector3(...poly.verts[vi]).applyMatrix4(mw); pts.push(w.x, w.y, w.z);
        });
        if (pts.length) {
          const pg = new THREE.BufferGeometry();
          pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
          editHighlightHelper = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xff7a00, size: 7, sizeAttenuation: false, depthTest: false }));
          editHighlightHelper.renderOrder = 10;
          scene.add(editHighlightHelper);
        }
        // Edge terpilih: pita oranye Blender (#ffa000), tebal 2 px. Posisinya diperbarui tiap frame (updateEdgeRibbon).
        if (editEdgeHelper) { scene.remove(editEdgeHelper); editEdgeHelper.geometry.dispose(); editEdgeHelper.material.dispose(); editEdgeHelper = null; }
        edgeRibbonSegs = [];
        (state.editSelection.edges || []).forEach(pair => {
          if (!pair || pair.length < 2) return;
          edgeRibbonSegs.push([new THREE.Vector3(...poly.verts[pair[0]]).applyMatrix4(mw), new THREE.Vector3(...poly.verts[pair[1]]).applyMatrix4(mw)]);
        });
        if (edgeRibbonSegs.length) {
          const eg = new THREE.BufferGeometry();
          eg.setAttribute('position', new THREE.Float32BufferAttribute(new Array(edgeRibbonSegs.length * 12).fill(0), 3));
          const idx = [];
          for (let i = 0; i < edgeRibbonSegs.length; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
          eg.setIndex(idx);
          editEdgeHelper = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: 0xffa000, side: THREE.DoubleSide, depthTest: false }));
          editEdgeHelper.renderOrder = 9;
          editEdgeHelper.frustumCulled = false;
          editEdgeHelper.userData.editEdge = true;
          scene.add(editEdgeHelper);
          updateEdgeRibbon(activeCamera);
        }
        if (editFaceOverlay) { scene.remove(editFaceOverlay); editFaceOverlay.geometry.dispose(); editFaceOverlay.material.dispose(); editFaceOverlay = null; }
        const fv = [];
        polySelectedFaces(obj).forEach(fi => {
          const f = poly.faces[fi];
          for (let i = 1; i < f.length - 1; i++) {
            [f[0], f[i], f[i + 1]].forEach(vi => { const w = new THREE.Vector3(...poly.verts[vi]).applyMatrix4(mw); fv.push(w.x, w.y, w.z); });
          }
        });
        if (fv.length) {
          const fg = new THREE.BufferGeometry();
          fg.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3));
          // polygonOffset: overlay didorong sedikit ke depan agar tidak bersaing (z-fighting) dengan permukaan asli
          editFaceOverlay = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffa552, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
          editFaceOverlay.renderOrder = 5;
          scene.add(editFaceOverlay);
        }
        // Vertex aktif: titik putih (vertex_active Blender)
        if (editActiveHelper) { scene.remove(editActiveHelper); editActiveHelper.geometry.dispose(); editActiveHelper.material.dispose(); editActiveHelper = null; }
        const act = state.editActive;
        if (act && act.t === 'v' && state.editSubMode === 'vertex' && state.editSelection.vertIndices.includes(act.id)) {
          const aw = new THREE.Vector3(...poly.verts[act.id]).applyMatrix4(mw);
          const ag = new THREE.BufferGeometry();
          ag.setAttribute('position', new THREE.Float32BufferAttribute([aw.x, aw.y, aw.z], 3));
          editActiveHelper = new THREE.Points(ag, new THREE.PointsMaterial({ color: 0xffffff, size: 9, sizeAttenuation: false, depthTest: false }));
          editActiveHelper.renderOrder = 11;
          scene.add(editActiveHelper);
        }
      }

      // Pita edge terpilih: lebar tetap 2 px di layar, selalu tegak lurus pandangan kamera.
      function updateEdgeRibbon(cam) {
        if (!editEdgeHelper || !edgeRibbonSegs.length || !cam) return;
        const pos = editEdgeHelper.geometry.attributes.position;
        const hPx = Math.max(1, renderer.domElement.clientHeight);
        const camPos = cam.getWorldPosition(new THREE.Vector3());
        const viewDir = cam.getWorldDirection(new THREE.Vector3());
        const ortho = !!cam.isOrthographicCamera;
        const halfPx = 1; // 2 px tebal
        edgeRibbonSegs.forEach((seg, i) => {
          const A = seg[0], B = seg[1];
          const mid = A.clone().add(B).multiplyScalar(0.5);
          const d = B.clone().sub(A);
          let worldPerPx;
          let toCam;
          if (ortho) {
            worldPerPx = (cam.top - cam.bottom) / cam.zoom / hPx;
            toCam = viewDir.clone().negate();
          } else {
            const depth = Math.max(0.01, mid.clone().sub(camPos).dot(viewDir));
            worldPerPx = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / hPx;
            toCam = camPos.clone().sub(mid).normalize();
          }
          let side = new THREE.Vector3().crossVectors(d, toCam);
          if (side.lengthSq() < 1e-12) side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
          if (side.lengthSq() < 1e-12) side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(1, 0, 0));
          side.normalize().multiplyScalar(halfPx * worldPerPx);
          const v = [A.clone().sub(side), A.clone().add(side), B.clone().sub(side), B.clone().add(side)];
          v.forEach((p, k) => pos.setXYZ(i * 4 + k, p.x, p.y, p.z));
        });
        pos.needsUpdate = true;
      }

      // Operasi edit di atas model polygon. Mengembalikan false jika tidak ditangani (jatuh ke jalur lama).
      // Tombol mode Edit: Loop Cut minta jumlah lewat popup, Knife jadi alat gambar
      function onEditOp(op) {
        if (op === 'loopcut') {
          toggleLoopCut(true); // seperti Blender: langsung masuk mode Loop Cut, tanpa dialog jumlah
          return;
        }
        if (op === 'knife') { toggleKnifeTool(); return; }
        runEditSubElementOperation(op);
      }


      // ----- Loop Cut seperti Blender -----
      // Fase "pilih": arahkan kursor / jari, loop disorot. Klik / tap = kunci edge, masuk fase "geser".
      // Fase "geser": move the cursor / finger to slide the cut. Click / release = cut.
      // Jumlah potongan: scroll, tombol - dan +, atau panah atas / bawah. Esc / klik kanan = batal.
      let loopState = { on: false, cuts: 1, slide: 0, phase: 'pick', pair: null, lock: null, line: null, gestureLocked: false, hint: null };

      function loopEnsureHint() {
        if (loopState.hint) return loopState.hint;
        const el = document.createElement('div');
        el.id = 'loop-cut-hint';
        el.style.cssText = 'position:absolute;top:44px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:6px;background:rgba(20,20,20,.9);color:#eee;padding:4px 8px;border-radius:6px;font:11px sans-serif;z-index:25;white-space:nowrap;';
        el.innerHTML = '<button data-lc="-" style="width:32px;height:28px;font-size:16px;background:#3a3a3a;color:#fff;border:1px solid #111;border-radius:4px;">&minus;</button>' +
          '<span data-lc="n" style="min-width:76px;text-align:center;"></span>' +
          '<button data-lc="+" style="width:32px;height:28px;font-size:16px;background:#3a3a3a;color:#fff;border:1px solid #111;border-radius:4px;">+</button>' +
          '<span data-lc="tip" style="color:#aaa;margin-left:6px;"></span>';
        el.querySelectorAll('button').forEach(b => {
          b.addEventListener('pointerdown', ev => ev.stopPropagation());
          b.addEventListener('click', ev => { ev.stopPropagation(); loopSetCuts(loopState.cuts + (b.dataset.lc === '+' ? 1 : -1)); });
        });
        viewportContainer.appendChild(el);
        loopState.hint = el;
        return el;
      }
      function loopUpdateHint() {
        const el = loopEnsureHint();
        el.style.display = loopState.on ? 'flex' : 'none';
        el.querySelector('[data-lc="n"]').textContent = 'Potongan: ' + loopState.cuts;
        el.querySelector('[data-lc="tip"]').textContent = loopState.phase === 'pick' ? 'Klik edge' : 'Drag, then click / release';
      }
      function loopClearLine() {
        if (!loopState.line) return;
        scene.remove(loopState.line);
        loopState.line.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        loopState.line = null;
      }
      function loopBuildPreview(obj, a, b, slide) {
        loopClearLine();
        const poly = getPoly(obj);
        const prev = PL.loopCutPreview(poly, a, b, loopState.cuts, slide);
        if (!prev.ok) return;
        const toW = (p) => obj.mesh.localToWorld(new THREE.Vector3(p[0], p[1], p[2]));
        const lp = [], cp = [];
        prev.loop.forEach(([p, q]) => { const A = toW(poly.verts[p]), B = toW(poly.verts[q]); lp.push(A.x, A.y, A.z, B.x, B.y, B.z); });
        prev.segs.forEach(([p, q]) => { const A = toW(p), B = toW(q); cp.push(A.x, A.y, A.z, B.x, B.y, B.z); });
        const mk = (arr, color) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
          const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
          l.renderOrder = 999;
          return l;
        };
        const grp = new THREE.Group();
        grp.add(mk(lp, 0xffd60a));
        grp.add(mk(cp, 0xff8c00));
        scene.add(grp);
        loopState.line = grp;
      }
      function loopRefreshPreview() {
        if (loopState.phase === 'slide' && loopState.lock) loopBuildPreview(loopState.lock.obj, loopState.lock.a, loopState.lock.b, loopState.slide);
        else if (loopState.pair) loopBuildPreview(loopState.pair.obj, loopState.pair.a, loopState.pair.b, 0);
        else loopClearLine();
      }
      // Edge terdekat di layar pada face yang ditunjuk kursor / jari
      function loopPickAt(x, y) {
        const obj = getSelectedObject();
        if (!isPolyObj(obj) || !obj.mesh) return null;
        const poly = getPoly(obj);
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
        const ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, activeCamera);
        const hits = ray.intersectObject(obj.mesh, false);
        const fi = hits.length ? polyTriFaceMap(poly)[hits[0].faceIndex] : undefined;
        if (fi === undefined) return null;
        const f = poly.faces[fi];
        const toS = (vi) => {
          const w = obj.mesh.localToWorld(new THREE.Vector3(poly.verts[vi][0], poly.verts[vi][1], poly.verts[vi][2]));
          w.project(activeCamera);
          return new THREE.Vector2(rect.left + (w.x + 1) / 2 * rect.width, rect.top + (1 - w.y) / 2 * rect.height);
        };
        const pt = new THREE.Vector2(x, y);
        let best = [f[0], f[1]], bd = Infinity;
        for (let i = 0; i < f.length; i++) {
          const A = toS(f[i]), B = toS(f[(i + 1) % f.length]);
          const AB = B.clone().sub(A), L2 = AB.lengthSq();
          const t = L2 ? THREE.MathUtils.clamp(pt.clone().sub(A).dot(AB) / L2, 0, 1) : 0;
          const dd = A.clone().add(AB.multiplyScalar(t)).distanceTo(pt);
          if (dd < bd) { bd = dd; best = [f[i], f[(i + 1) % f.length]]; }
        }
        return { obj, a: best[0], b: best[1] };
      }
      // Posisi geser dari proyeksi kursor / jari ke edge yang dikunci: -1 (ujung a) .. 1 (ujung b)
      function loopSlideFrom(x, y) {
        const L = loopState.lock;
        if (!L) return;
        const poly = getPoly(L.obj);
        const rect = renderer.domElement.getBoundingClientRect();
        const scr = (vi) => {
          const w = L.obj.mesh.localToWorld(new THREE.Vector3(poly.verts[vi][0], poly.verts[vi][1], poly.verts[vi][2]));
          w.project(activeCamera);
          return new THREE.Vector2(rect.left + (w.x + 1) / 2 * rect.width, rect.top + (1 - w.y) / 2 * rect.height);
        };
        const A = scr(L.a), B = scr(L.b);
        const AB = B.clone().sub(A), L2 = AB.lengthSq();
        let t = 0.5;
        if (L2 > 4) t = THREE.MathUtils.clamp(new THREE.Vector2(x - A.x, y - A.y).dot(AB) / L2, 0, 1);
        loopState.slide = (t - 0.5) * 2;
      }
      function loopSetCuts(n) {
        loopState.cuts = Math.max(1, Math.min(30, n));
        loopUpdateHint();
        loopRefreshPreview();
      }
      function toggleLoopCut(force) {
        const on = force === undefined ? !loopState.on : !!force;
        if (on) {
          const o = getSelectedObject();
          if (state.interactionMode !== 'edit' || !isPolyObj(o)) { showToast('Loop Cut: enter Edit Mode and select a mesh first'); return; }
        }
        loopState.on = on;
        loopState.phase = 'pick'; loopState.pair = null; loopState.lock = null; loopState.slide = 0; loopState.gestureLocked = false;
        if (!on) { loopState.cuts = 1; loopClearLine(); }
        orbitControls.enabled = !on;
        loopUpdateHint();
      }
      function loopPointerDown(e) {
        if (e.button !== 0) return;
        if (loopState.phase === 'pick') {
          const hit = loopPickAt(e.clientX, e.clientY);
          if (!hit) { showToast('Arahkan ke edge mesh'); return; }
          loopState.pair = hit; loopState.lock = hit;
          loopState.phase = 'slide';
          loopState.gestureLocked = true; // tap pertama hanya mengunci edge, jangan langsung memotong
        } else {
          loopState.gestureLocked = false;
        }
        loopSlideFrom(e.clientX, e.clientY);
        loopUpdateHint();
        loopRefreshPreview();
      }
      function loopPointerMove(e) {
        if (loopState.phase === 'pick') loopState.pair = loopPickAt(e.clientX, e.clientY);
        else loopSlideFrom(e.clientX, e.clientY);
        loopRefreshPreview();
      }
      function loopPointerUp(e) {
        if (e.button !== 0 || loopState.phase !== 'slide') return;
        if (loopState.gestureLocked) { loopState.gestureLocked = false; return; }
        loopConfirm();
      }
      function loopConfirm() {
        const L = loopState.lock;
        if (!L) return;
        state.editSelection = { objId: L.obj.id, vertIndices: [L.a, L.b], faceIndices: [], poly: true };
        window.__loopCutCount = loopState.cuts;
        window.__loopCutSlide = loopState.slide;
        runEditSubElementOperation('loopcut');
        window.__loopCutCount = 1;
        window.__loopCutSlide = 0;
        toggleLoopCut(false);
      }
      renderer.domElement.addEventListener('wheel', (e) => {
        if (!loopState.on) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        loopSetCuts(loopState.cuts + (e.deltaY < 0 ? 1 : -1));
      }, { capture: true, passive: false });

      // ----- Extrude seperti Blender: tekan E (atau menu tahan), geser untuk jarak,
      // klik / lepas = konfirmasi (Enter juga), Esc / klik kanan = batal -----
      const extr = { on: false, obj: null, faces: null, snap: null, sel: null, hist: 0, anchor: null, base: 0, dist: 0, dirS: null, ppx: 1, scale: 1, hint: null, pid: null, swallow: false, keep: 0 };
      // Bar kecil di atas viewport dengan tombol OK untuk konfirmasi di layar sentuh
      function extrUpdateHint() {
        if (!extr.hint) {
          const el = document.createElement('div');
          el.id = 'extrude-hint';
          el.style.cssText = 'position:absolute;top:44px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:6px;background:rgba(20,20,20,.9);color:#eee;padding:4px 8px;border-radius:6px;font:11px sans-serif;z-index:25;white-space:nowrap;';
          const btn = 'height:28px;padding:0 10px;font-size:11px;background:#3a3a3a;color:#fff;border:1px solid #111;border-radius:4px;touch-action:manipulation;';
          el.innerHTML = '<span data-x="txt"></span>' +
            '<button data-x="ok" style="' + btn + 'background:#4772b3;">OK</button>';
          el.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', ev => ev.stopPropagation()));
          el.querySelector('[data-x="ok"]').addEventListener('click', ev => { ev.stopPropagation(); extrCommit(); });
          viewportContainer.appendChild(el);
          extr.hint = el;
        }
        extr.hint.style.display = extr.on ? 'flex' : 'none';
        extr.hint.querySelector('[data-x="txt"]').textContent = 'Extrude: ' + extr.dist.toFixed(2);
      }
      function extrSetMesh(obj, src) {
        const poly = getPoly(obj);
        poly.verts = JSON.parse(JSON.stringify(src.verts));
        poly.faces = JSON.parse(JSON.stringify(src.faces));
        poly.faceUV = JSON.parse(JSON.stringify(src.faceUV));
        poly.faceMat = src.faceMat ? src.faceMat.slice() : poly.faces.map(() => 0);
      }
      // Ulangi extrude dari keadaan awal dengan jarak d (seperti Blender: tiap gerakan dihitung ulang)
      function extrApply(d) {
        const obj = extr.obj;
        extrSetMesh(obj, extr.snap);
        const poly = getPoly(obj);
        const cap = PL.extrudeFaces(poly, extr.faces, d / extr.scale);
        const oldN = extr.snap.faces.length;
        const baseM = extr.snap.faceMat || extr.snap.faces.map(() => 0);
        const defM = baseM[extr.faces[0]] || 0;
        poly.faceMat = poly.faces.map((f, i) => (i < oldN ? baseM[i] : defM));
        state.editSelection = { objId: obj.id, vertIndices: [...new Set(cap.flatMap(fi => poly.faces[fi]))], faceIndices: cap, poly: true };
        extr.dist = d;
        syncPolyToGeometry(obj);
        attachGizmoToEditSelection();
        extrUpdateHint();
      }
      function extrudeModalStart() {
        const obj = getSelectedObject();
        if (state.interactionMode !== 'edit' || !isPolyObj(obj)) { showToast('Extrude: enter Edit Mode and select a mesh first'); return; }
        if (obj.skin) { showToast('Extrude belum mendukung mesh ber-armature'); return; }
        const faces = polySelectedFaces(obj);
        if (!faces.length) { showToast('Select a face first (Face mode)'); return; }
        const poly = getPoly(obj);
        extr.hist = undoStack.length;
        pushHistory('Extrude Region');
        extr.snap = { verts: poly.verts, faces: poly.faces, faceUV: poly.faceUV, faceMat: (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : poly.faces.map(() => 0) };
        extr.snap = JSON.parse(JSON.stringify(extr.snap));
        extr.sel = state.editSelection ? JSON.parse(JSON.stringify(state.editSelection)) : null;
        extr.obj = obj;
        extr.faces = faces.slice();
        obj.mesh.updateMatrixWorld(true);
        // arah ekstrude = normal rata-rata area terpilih; arahnya di layar menentukan arah geser
        const nl = new THREE.Vector3();
        faces.forEach(fi => { const n = PL.faceNormal(poly, poly.faces[fi]); nl.add(new THREE.Vector3(n[0], n[1], n[2])); });
        if (nl.lengthSq() < 1e-12) nl.set(0, 1, 0);
        nl.normalize();
        const vs = [...new Set(faces.flatMap(fi => poly.faces[fi]))];
        const cLocal = new THREE.Vector3();
        vs.forEach(vi => cLocal.add(new THREE.Vector3(poly.verts[vi][0], poly.verts[vi][1], poly.verts[vi][2])));
        cLocal.divideScalar(vs.length);
        const W = cLocal.clone().applyMatrix4(obj.mesh.matrixWorld);
        const nW = nl.clone().transformDirection(obj.mesh.matrixWorld);
        const rect = renderer.domElement.getBoundingClientRect();
        const toS = (v) => { const w = v.clone().project(activeCamera); return new THREE.Vector2(rect.left + (w.x + 1) / 2 * rect.width, rect.top + (1 - w.y) / 2 * rect.height); };
        const A = toS(W), B = toS(W.clone().add(nW.multiplyScalar(0.5)));
        const dir = B.clone().sub(A);
        extr.dirS = dir.length() > 12 ? dir.normalize() : new THREE.Vector2(0, -1);
        const depth = W.distanceTo(activeCamera.position);
        extr.ppx = activeCamera.isOrthographicCamera
          ? (activeCamera.top - activeCamera.bottom) / activeCamera.zoom / rect.height
          : 2 * depth * Math.tan(THREE.MathUtils.degToRad(activeCamera.fov) / 2) / rect.height;
        extr.scale = obj.mesh.scale.x || 1;
        extr.on = true;
        extr.anchor = { x: state.mousePos.x, y: state.mousePos.y };
        extr.base = 0;
        extr.pid = null;
        orbitControls.enabled = false;
        extrApply(0);
      }
      // Jari / pointer pertama = pengendali geser. Lepas jari itu = konfirmasi.
      // Pointer kedua (jari lain) yang disentuh = batal, seperti klik kanan di mouse.
      // ----- Bevel interaktif (seperti Ctrl+B di Blender) -----
      // PC: Ctrl+B, geser mouse ke kanan = lebar, Shift = halus, klik / Enter = konfirmasi, Esc / klik kanan = batal.
      // HP: tahan layar > Bevel, geser jari ke kanan = lebar, lepas / tombol OK = konfirmasi (tanpa batal, sesuai permintaan).
      const bvl = { on: false, obj: null, pairs: [], snap: null, sel: null, hist: 0, anchor: null, base: 0, width: 0.1, pid: null, hint: null, fine: false, ppx: 1 };
      function bvlHintUpdate() {
        if (!bvl.hint) {
          const el = document.createElement('div');
          el.id = 'bevel-hint';
          el.style.cssText = 'position:absolute;top:44px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:6px;background:rgba(20,20,20,.9);color:#eee;padding:4px 8px;border-radius:6px;font:11px sans-serif;z-index:25;white-space:nowrap;';
          el.innerHTML = '<span data-b="txt"></span><button data-b="ok" style="height:28px;padding:0 10px;font-size:11px;background:#4772b3;color:#fff;border:1px solid #111;border-radius:4px;touch-action:manipulation;">OK</button>';
          el.querySelector('[data-b="ok"]').addEventListener('pointerdown', ev => ev.stopPropagation());
          el.querySelector('[data-b="ok"]').addEventListener('click', ev => { ev.stopPropagation(); bvlConfirm(); });
          [['-', -1], ['+', 1]].forEach(([lbl, d]) => {
            const bt = document.createElement('button');
            bt.textContent = lbl; bt.setAttribute('data-b', 'seg' + d);
            bt.style.cssText = 'height:28px;width:34px;font-size:14px;background:#2b2b2b;color:#eee;border:1px solid #111;border-radius:4px;touch-action:manipulation;';
            bt.addEventListener('pointerdown', ev => ev.stopPropagation());
            bt.addEventListener('click', ev => { ev.stopPropagation(); bvlSetSegs((bvl.segs || 1) + d); });
            el.insertBefore(bt, el.querySelector('[data-b="ok"]'));
          });
          viewportContainer.appendChild(el);
          bvl.hint = el;
        }
        bvl.hint.style.display = bvl.on ? 'flex' : 'none';
        bvl.hint.querySelector('[data-b="txt"]').textContent = 'Bevel: lebar ' + bvl.width.toFixed(3) + ' · seg ' + (bvl.segs || 1) + (bvl.fine ? ' (halus)' : '');
      }
      function bvlRestore() {
        const poly = getPoly(bvl.obj);
        poly.verts = JSON.parse(JSON.stringify(bvl.snap.verts));
        poly.faces = JSON.parse(JSON.stringify(bvl.snap.faces));
        poly.faceUV = JSON.parse(JSON.stringify(bvl.snap.faceUV));
        poly.faceMat = bvl.snap.faceMat.slice();
        poly.faceOrigin = null;
      }
      function bvlApply(w) {
        const obj = bvl.obj;
        bvlRestore();
        const poly = getPoly(obj);
        const res = PL.bevelEdges(poly, JSON.parse(JSON.stringify(bvl.pairs)), w, bvl.segs);
        if (!res.ok) { showToast(res.msg); return; }
        const origin = poly.faceOrigin || poly.faces.map((_, i) => i);
        poly.faceMat = origin.map(o => bvl.snap.faceMat[o] || 0);
        poly.faceOrigin = null;
        bvl.width = w;
        const newFirst = bvl.snap.faces.length;
        const newFi = poly.faces.map((_, i) => i).filter(i => i >= newFirst);
        state.editSelection = { objId: obj.id, vertIndices: [...new Set(newFi.flatMap(i => poly.faces[i]))], faceIndices: newFi, poly: true };
        syncPolyToGeometry(obj);
        attachGizmoToEditSelection();
        bvlHintUpdate();
      }
      function bevelModalStart() {
        const obj = getSelectedObject();
        if (state.interactionMode !== 'edit' || !isPolyObj(obj)) { showToast('Bevel: masuk Edit Mode dan pilih mesh'); return; }
        const sel = state.editSelection;
        if (!sel || !sel.vertIndices || !sel.vertIndices.length) { showToast('Bevel: pilih edge dulu'); return; }
        const poly = getPoly(obj);
        const inSel = new Set(sel.vertIndices);
        const seen = new Set(); const pairs = [];
        poly.faces.forEach(f => f.forEach((v, i) => {
          const w2 = f[(i + 1) % f.length];
          if (!inSel.has(v) || !inSel.has(w2)) return;
          const k = v < w2 ? v + ',' + w2 : w2 + ',' + v;
          if (seen.has(k)) return;
          seen.add(k); pairs.push([v, w2]);
        }));
        if (!pairs.length) { showToast('Bevel: pilih edge (dua titik)'); return; }
        bvl.obj = obj; bvl.pairs = pairs;
        bvl.snap = JSON.parse(JSON.stringify({ verts: poly.verts, faces: poly.faces, faceUV: poly.faceUV,
          faceMat: (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : poly.faces.map(() => 0) }));
        bvl.sel = state.editSelection ? JSON.parse(JSON.stringify(state.editSelection)) : null;
        bvl.hist = undoStack.length;
        pushHistory('Bevel');
        // skala piksel -> satuan dunia di titik pusat edge yang dipilih
        obj.mesh.updateMatrixWorld(true);
        const rect = renderer.domElement.getBoundingClientRect();
        const c = new THREE.Vector3();
        pairs.forEach(([a, b]) => { c.add(new THREE.Vector3(...poly.verts[a])); c.add(new THREE.Vector3(...poly.verts[b])); });
        c.divideScalar(pairs.length * 2).applyMatrix4(obj.mesh.matrixWorld);
        const depth = c.distanceTo(activeCamera.position);
        bvl.ppx = activeCamera.isOrthographicCamera
          ? (activeCamera.top - activeCamera.bottom) / activeCamera.zoom / rect.height
          : 2 * depth * Math.tan(THREE.MathUtils.degToRad(activeCamera.fov) / 2) / rect.height;
        bvl.on = true; bvl.pid = null; bvl.base = 0.1; bvl.segs = state.bevelSegs || 1;
        bvl.anchor = { x: state.mousePos.x, y: state.mousePos.y };
        orbitControls.enabled = false;
        bvlApply(0.1);
      }
      function bvlPointerDown(e) {
        if (bvl.pid === null) {
          if (e.button !== 0) return;
          bvl.pid = e.pointerId;
          bvl.anchor = { x: e.clientX, y: e.clientY };
          bvl.base = bvl.width;
        }
      }
      function bvlPointerMove(e) {
        if (bvl.pid !== null && e.pointerId !== bvl.pid) return;
        const dx = e.clientX - bvl.anchor.x;
        const w = Math.max(0.001, bvl.base + dx * bvl.ppx * 0.3 * (bvl.fine ? 0.1 : 1));
        bvl.fine = e.shiftKey;
        bvlApply(w);
      }
      // Jumlah segmen bevel (1..8). Dipakai bersama tombol +/- di layar (HP) dan tombol +/- keyboard (PC).
      function bvlSetSegs(n) {
        if (!bvl.on) return;
        bvl.segs = Math.max(1, Math.min(8, Math.round(n)));
        state.bevelSegs = bvl.segs;
        bvlApply(bvl.width);
        bvlHintUpdate();
      }
