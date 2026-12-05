      window.addEventListener('keydown', (e) => {
        if (!bvl.on) return;
        if (e.key === '+' || e.key === '=') { e.preventDefault(); e.stopImmediatePropagation(); bvlSetSegs((bvl.segs || 1) + 1); }
        else if (e.key === '-' || e.key === '_') { e.preventDefault(); e.stopImmediatePropagation(); bvlSetSegs((bvl.segs || 1) - 1); }
      }, true);
      function bvlConfirm() {
        if (!bvl.on) return;
        bvl.on = false; bvl.pid = null;
        state.bevelWidth = bvl.width;
        orbitControls.enabled = true;
        bvlHintUpdate();
        showToast('Bevel ' + bvl.width.toFixed(3));
      }
      function bvlCancel() {
        if (!bvl.on) return;
        bvl.on = false; bvl.pid = null;
        bvlRestore();
        syncPolyToGeometry(bvl.obj);
        if (undoStack.length > bvl.hist) undoStack.length = bvl.hist;
        state.editSelection = bvl.sel;
        if (state.editSelection) attachGizmoToEditSelection(); else clearEditSelection();
        orbitControls.enabled = true;
        bvlHintUpdate();
      }
      function extrPointerDown(e) {
        if (extr.pid === null) {
          if (e.button !== 0) return;
          extr.pid = e.pointerId;
          extr.anchor = { x: e.clientX, y: e.clientY };
          extr.base = extr.dist;
          return;
        }
        // pointer lain (jari kedua) diabaikan: tidak membatalkan dan tidak menggeser

      }
      function extrPointerMove(e) {
        if (extr.pid !== null && e.pointerId !== extr.pid) return;
        const dx = e.clientX - extr.anchor.x, dy = e.clientY - extr.anchor.y;
        extrApply(extr.base + (dx * extr.dirS.x + dy * extr.dirS.y) * extr.ppx);
      }
      function extrCommit() {
        if (!extr.on) return;
        extr.on = false;
        extr.pid = null;
        extr.keep = 40; // tetap perbarui highlight seleksi beberapa frame setelah selesai
        orbitControls.enabled = true;
        extrUpdateHint();
      }
      function extrCancel() {
        if (!extr.on) return;
        extr.on = false;
        extr.pid = null;
        extr.keep = 40;
        extr.swallow = true; // klik kanan membatalkan: pointerup-nya jangan ikut memilih elemen
        extrSetMesh(extr.obj, extr.snap);
        syncPolyToGeometry(extr.obj);
        if (undoStack.length > extr.hist) undoStack.length = extr.hist;
        state.editSelection = extr.sel;
        if (state.editSelection) attachGizmoToEditSelection(); else clearEditSelection();
        orbitControls.enabled = true;
        extrUpdateHint();
      }

      function openCountPicker(title, onPick) {
        const old = document.getElementById('count-picker'); if (old) old.remove();
        const box = document.createElement('div');
        box.id = 'count-picker';
        box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;background:#262626;border:1px solid #555;border-radius:12px;padding:14px;color:#eee;min-width:260px;max-width:92vw;box-shadow:0 10px 30px rgba(0,0,0,.6);';
        const t = document.createElement('div');
        t.textContent = title; t.style.cssText = 'font-weight:600;margin-bottom:10px;font-size:15px;';
        box.appendChild(t);
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;';
        [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].forEach(n => {
          const b = document.createElement('button');
          b.textContent = n; b.className = 'blender-btn';
          b.style.cssText = 'padding:12px 0;font-size:17px;';
          b.addEventListener('click', () => { box.remove(); onPick(n); });
          grid.appendChild(b);
        });
        box.appendChild(grid);
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:6px;margin-top:10px;';
        const inp = document.createElement('input');
        inp.type = 'number'; inp.min = 1; inp.max = 30; inp.placeholder = 'Angka lain (1-30)';
        inp.className = 'blender-input'; inp.style.cssText = 'flex:1;padding:10px;font-size:16px;';
        const ok = document.createElement('button');
        ok.textContent = 'OK'; ok.className = 'blender-btn primary'; ok.style.cssText = 'padding:10px 16px;font-size:16px;';
        const go = () => { const v = Math.round(parseFloat(inp.value)); if (isFinite(v) && v >= 1) { box.remove(); onPick(Math.min(30, v)); } };
        ok.addEventListener('click', go);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        row.appendChild(inp); row.appendChild(ok);
        box.appendChild(row);
        const cancel = document.createElement('button');
        cancel.textContent = 'Cancel'; cancel.className = 'blender-btn';
        cancel.style.cssText = 'width:100%;margin-top:10px;padding:10px;font-size:15px;';
        cancel.addEventListener('click', () => box.remove());
        box.appendChild(cancel);
        document.body.appendChild(box);
      }

      // Alat Knife: tap start point lalu titik akhir di mesh. Bidang potong berisi garis dan arah pandang kamera.
      const knifeTool = { on: false, pts: [], down: null };
      function toggleKnifeTool(force) {
        const o = getSelectedObject();
        if (typeof force !== 'boolean' && (!o || !isPolyObj(o))) { showToast('Enter Edit Mode and select an object first'); return; }
        knifeTool.on = (typeof force === 'boolean') ? force : !knifeTool.on;
        knifeTool.pts = [];
        document.querySelectorAll('[data-editop="knife"]').forEach(b => b.classList.toggle('active', knifeTool.on));
        showToast(knifeTool.on ? 'Knife active: tap start point, then end point. Press Knife again to finish' : 'Knife selesai');
      }
      function knifeTap(clientX, clientY) {
        const o = getSelectedObject();
        if (!o || !isPolyObj(o)) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
        const ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, activeCamera);
        const hits = ray.intersectObject(o.mesh, false);
        if (!hits.length) { showToast('Tap on the object surface'); return; }
        // Snap ke edge terdekat dari face yang diketuk (titik di tengah face tidak bisa jadi ujung potongan)
        const poly = getPoly(o);
        const fi = polyTriFaceMap(poly)[hits[0].faceIndex];
        const Lh = o.mesh.worldToLocal(hits[0].point.clone());
        let best = null, bd = Infinity;
        if (fi !== undefined) {
          const f = poly.faces[fi];
          for (let i = 0; i < f.length; i++) {
            const A = new THREE.Vector3(...poly.verts[f[i]]), B = new THREE.Vector3(...poly.verts[f[(i + 1) % f.length]]);
            const ab = B.clone().sub(A), t = THREE.MathUtils.clamp(Lh.clone().sub(A).dot(ab) / (ab.lengthSq() || 1), 0, 1);
            const Q = A.clone().add(ab.multiplyScalar(t));
            const d = Q.distanceTo(Lh);
            if (d < bd) { bd = d; best = Q; }
          }
        }
        const snapW = best ? o.mesh.localToWorld(best.clone()) : hits[0].point.clone();
        knifeTool.pts.push(snapW);
        if (knifeTool.pts.length === 1) { showToast('Start point set. Tap the end point'); return; }
        const P1 = knifeTool.pts[0], P2 = knifeTool.pts[1];
        knifeTool.pts = [];
        const seg = P2.clone().sub(P1);
        if (seg.length() < 1e-6) { showToast('Start and end points are too close'); return; }
        const view = new THREE.Vector3(); activeCamera.getWorldDirection(view);
        const nW = seg.clone().cross(view);
        if (nW.length() < 1e-9) { showToast('Line is parallel to view direction, rotate the camera first'); return; }
        nW.normalize();
        const inv = o.mesh.matrixWorld.clone().invert();
        const P1l = P1.clone().applyMatrix4(inv), P2l = P2.clone().applyMatrix4(inv);
        const nL = P1.clone().add(nW).applyMatrix4(inv).sub(P1l).normalize();
        const dL = P2l.clone().sub(P1l); const len = dL.length(); dL.normalize();
        // hanya titik yang terlihat dari kamera (bukan sisi belakang)
        const camPos = activeCamera.position.clone();
        const visible = (Xl) => {
          const Xw = o.mesh.localToWorld(new THREE.Vector3(Xl[0], Xl[1], Xl[2]));
          const dist = camPos.distanceTo(Xw);
          const r2 = new THREE.Raycaster(camPos, Xw.clone().sub(camPos).normalize());
          const h2 = r2.intersectObject(o.mesh, false);
          return h2.length > 0 && h2[0].distance >= dist - 0.01 * dist - 1e-3;
        };
        pushHistory('Knife');
        const res = faceMatWrap(o, () => PL.knifeBand(poly, [P1l.x, P1l.y, P1l.z], [nL.x, nL.y, nL.z], [dL.x, dL.y, dL.z], len, visible));
        syncPolyToGeometry(o);
        clearEditSelection();
        knifeTool.on = false;
        document.querySelectorAll('[data-editop="knife"]').forEach(b => b.classList.remove('active'));
        showToast(res.ok ? res.msg + '. Tekan Knife lagi untuk potong lagi' : res.msg);
      }
      const knifePointers = new Set();
      renderer.domElement.addEventListener('pointerdown', (e) => {
        knifePointers.add(e.pointerId);
        knifeTool.down = (knifePointers.size === 1) ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; // dua jari = bukan ketuk
      });
      renderer.domElement.addEventListener('pointercancel', (e) => { knifePointers.delete(e.pointerId); knifeTool.down = null; });
      renderer.domElement.addEventListener('pointerup', (e) => {
        knifePointers.delete(e.pointerId);
        if (!knifeTool.on || !knifeTool.down || knifePointers.size > 0) { knifeTool.down = null; return; }
        const d = Math.hypot(e.clientX - knifeTool.down.x, e.clientY - knifeTool.down.y);
        const dt = performance.now() - knifeTool.down.t;
        knifeTool.down = null;
        if (d > 8 || dt > 400) return; // geser atau tahan = orbit kamera, bukan ketuk
        knifeTap(e.clientX, e.clientY);
      });

      // Operasi edit lanjutan: loop cut, knife, subdivide, fill, duplicate, flip normal, merge by distance
      function polyExtraOp(obj, op) {
        const NEW_OPS = ['loopcut', 'knife', 'subdivide', 'fill', 'duplicate', 'flip', 'merge-dist', 'bevel', 'bridge', 'dissolve-edges', 'limited-dissolve'];
        if (!NEW_OPS.includes(op)) return false;
        const poly = getPoly(obj);
        const sel = state.editSelection;
        const selVerts = sel ? [...new Set(sel.vertIndices)] : [];
        const countIn = (id, dflt) => { const v = parseInt((document.getElementById(id) || {}).value, 10); return isFinite(v) && v >= 1 ? Math.min(v, 30) : dflt; };
        let res = null, newSel = null;
        if (op === 'loopcut') {
          if (selVerts.length !== 2) { showToast('Select one edge first (Edge mode, Alt+click = loop)'); return true; }
          pushHistory('Loop Cut');
          res = PL.loopCut(poly, selVerts[0], selVerts[1], window.__loopCutCount || 1, window.__loopCutSlide || 0);
        } else if (op === 'knife') {
          let p, n;
          if (selVerts.length >= 3) {
            const A = poly.verts[selVerts[0]], B = poly.verts[selVerts[1]], C = poly.verts[selVerts[2]];
            const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
            n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            const len = Math.hypot(...n);
            if (len < 1e-9) { showToast('3 vertex tidak boleh segaris'); return true; }
            n = n.map(x => x / len);
            p = [0, 1, 2].map(k => selVerts.reduce((s, vi) => s + poly.verts[vi][k], 0) / selVerts.length);
          } else {
            const fs = polySelectedFaces(obj);
            if (fs.length !== 1) { showToast('Select 3 vertices or 1 face as the cutting plane'); return true; }
            n = PL.faceNormal(poly, poly.faces[fs[0]]);
            p = PL.faceCentroid(poly, poly.faces[fs[0]]);
          }
          pushHistory('Knife');
          const count = countIn('knife-count', 1);
          if (count === 1) res = PL.knifePlane(poly, p, n);
          else {
            // beberapa potongan merata di seluruh mesh
            const d = poly.verts.map(v => v[0] * n[0] + v[1] * n[1] + v[2] * n[2]);
            const mn = Math.min(...d), mx = Math.max(...d);
            for (let k = 1; k <= count; k++) {
              const t = mn + (mx - mn) * k / (count + 1);
              PL.knifePlane(poly, [n[0] * t, n[1] * t, n[2] * t], n);
            }
            res = { ok: true, msg: `Knife x${count}` };
          }
        } else if (op === 'subdivide') {
          pushHistory('Subdivide');
          res = PL.subdivideCatmullClark(poly);
        } else if (op === 'fill') {
          pushHistory('Fill Boundary');
          res = PL.fillBoundaryLoop(poly, selVerts);
          if (res.ok) { const last = poly.faces[poly.faces.length - 1]; newSel = { vertIndices: last.slice(), faceIndices: [poly.faces.length - 1] }; }
        } else if (op === 'duplicate') {
          const fs = polySelectedFaces(obj);
          if (!fs.length) { showToast('Select a face first (Face mode)'); return true; }
          pushHistory('Duplicate Faces');
          const added = PL.duplicateFaces(poly, fs);
          res = { ok: true, msg: `Duplicate ${added.length} face` };
          const vs = new Set(); added.forEach(fi => poly.faces[fi].forEach(v => vs.add(v)));
          newSel = { vertIndices: [...vs], faceIndices: added };
        } else if (op === 'flip') {
          const fs = polySelectedFaces(obj);
          if (!fs.length) { showToast('Select a face first (Face mode)'); return true; }
          pushHistory('Flip Normals');
          PL.flipFaces(poly, fs);
          res = { ok: true, msg: `Flip ${fs.length} face` };
          newSel = { vertIndices: [...new Set(fs.flatMap(fi => poly.faces[fi]))], faceIndices: fs };
        } else if (op === 'bevel') {
          // edge yang kedua titiknya terpilih (seperti Bevel di Edit Mode Blender)
          const inSel = new Set(selVerts);
          const seen = new Set(); const pairs = [];
          poly.faces.forEach(f => f.forEach((v, i) => {
            const w2 = f[(i + 1) % f.length];
            if (!inSel.has(v) || !inSel.has(w2)) return;
            const k = v < w2 ? v + ',' + w2 : w2 + ',' + v;
            if (seen.has(k)) return;
            seen.add(k); pairs.push([v, w2]);
          }));
          if (!pairs.length) { showToast('Bevel: pilih edge dulu (mode Edge)'); return true; }
          pushHistory('Bevel');
          res = PL.bevelEdges(poly, pairs, state.bevelWidth || 0.1, state.bevelSegs || 1);
        } else if (op === 'bridge') {
          // Bridge Edge Loops: pilih dua loop edge (seperti Bridge Edge Loops di Blender)
          const loops = window.PolyBridge ? window.PolyBridge.findSelectedLoops(poly, selVerts, sel && sel.edges) : [];
          if (loops.length !== 2) { showToast('Bridge: pilih tepat dua loop edge dulu'); return true; }
          pushHistory('Bridge Edge Loops');
          // Jumlah titik boleh berbeda (seperti Blender): sisa titik diisi segitiga
          const bridgeClosed = loops[0].closed && loops[1].closed;
          const bridgeSnap = window.BridgePanel.snapshot(poly);
          res = window.PolyBridge.bridgeLoops(poly, loops[0].verts, loops[1].verts, bridgeClosed, state.bridgeOpts || {});
          if (res && res.ok) window.BridgePanel.open({ obj, poly, snap: bridgeSnap, A: loops[0].verts, B: loops[1].verts, closed: bridgeClosed });
        } else if (op === 'merge-dist') {
          pushHistory('Merge by Distance');
          res = PL.mergeByDistance(poly, polySize(poly) * 1e-4);
        } else if (op === 'dissolve-edges') {
          // Dissolve Edges: edge yang kedua titiknya terpilih (sama dengan aturan Bevel)
          const inSel = new Set(selVerts);
          const seen = new Set(); const pairs = [];
          poly.faces.forEach(f => f.forEach((v, i) => {
            const w2 = f[(i + 1) % f.length];
            if (!inSel.has(v) || !inSel.has(w2)) return;
            const k = v < w2 ? v + ',' + w2 : w2 + ',' + v;
            if (seen.has(k)) return;
            seen.add(k); pairs.push([v, w2]);
          }));
          if (!pairs.length) { showToast('Dissolve Edges: pilih edge dulu (mode Edge)'); return true; }
          pushHistory('Dissolve Edges');
          res = window.PolyDissolve.dissolveEdges(poly, pairs);
        } else if (op === 'limited-dissolve') {
          // Limited Dissolve: face terpilih yang bertetangga dan hampir sebidang digabung
          const fs = polySelectedFaces(obj);
          if (fs.length < 2) { showToast('Limited Dissolve: pilih minimal dua face'); return true; }
          pushHistory('Limited Dissolve');
          res = window.PolyDissolve.limitedDissolve(poly, fs, { angle: state.dissolveAngle || 5 });
        }
        if (!res || !res.ok) showToast((res && res.msg) || 'Operasi gagal');
        else showToast(res.msg);
        syncPolyToGeometry(obj);
        if (newSel) { state.editSelection = { objId: obj.id, vertIndices: newSel.vertIndices, faceIndices: newSel.faceIndices, poly: true }; attachGizmoToEditSelection(); }
        else clearEditSelection();
        return true;
      }

      // Menjaga material per face saat topologi berubah
      function faceMatWrap(obj, fn) {
        const poly = getPoly(obj);
        const oldFaces = poly.faces.slice();
        const oldMat = (poly.faceMat && poly.faceMat.length === oldFaces.length) ? poly.faceMat.slice() : oldFaces.map(() => 0);
        const selF = polySelectedFaces(obj);
        const def = (selF.length && selF[0] < oldMat.length) ? oldMat[selF[0]] : 0;
        const res = fn();
        const p2 = getPoly(obj);
        const origin = (p2.faceOrigin && p2.faceOrigin.length === p2.faces.length) ? p2.faceOrigin : null;
        p2.faceOrigin = null;
        const map = new Map();
        oldFaces.forEach((f, i) => map.set(f, oldMat[i]));
        p2.faceMat = p2.faces.map((f, i) => {
          if (origin) return (origin[i] !== undefined && origin[i] < oldMat.length) ? oldMat[origin[i]] : def;
          return map.has(f) ? map.get(f) : def;
        });
        return res;
      }
      function polyOperation(obj, op) {
        return faceMatWrap(obj, () => polyOperationRaw(obj, op));
      }
      function polyOperationRaw(obj, op) {
        if (polyExtraOp(obj, op)) return true;
        const poly = getPoly(obj);
        const faces = polySelectedFaces(obj);
        if (['extrude', 'inset', 'delete-face'].includes(op) && !faces.length) { showToast('Select a face first (Face mode)'); return true; }
        if (!['extrude', 'inset', 'delete-face', 'merge'].includes(op)) return false;
        if (op === 'merge' && !state.editSelection.vertIndices.length) { showToast('Select vertices first'); return true; }
        pushHistory({ extrude: 'Extrude Region', inset: 'Inset Region', 'delete-face': 'Delete Faces', merge: 'Merge Vertices' }[op] || 'Edit');
        if (op === 'extrude') {
          const cap = PL.extrudeFaces(poly, faces, polySize(poly) * 0.2);
          state.editSelection = { objId: obj.id, vertIndices: [...new Set(cap.flatMap(fi => poly.faces[fi]))], faceIndices: cap, poly: true };
          showToast('Extrude Region');
        } else if (op === 'inset') {
          const cap = PL.insetFaces(poly, faces, 0.2);
          state.editSelection = { objId: obj.id, vertIndices: [...new Set(cap.flatMap(fi => poly.faces[fi]))], faceIndices: cap, poly: true };
          showToast('Inset Region');
        } else if (op === 'delete-face') {
          PL.deleteFaces(poly, faces);
          state.editSelection = null;
          showToast('Deleted Selected Faces');
        } else if (op === 'merge') {
          const vs = [...new Set(state.editSelection.vertIndices)];
          const c = [0, 0, 0];
          vs.forEach(vi => { for (let k = 0; k < 3; k++) c[k] += poly.verts[vi][k] / vs.length; });
          vs.forEach(vi => { poly.verts[vi] = c.slice(); });
          showToast('Merged at Center');
        }
        syncPolyToGeometry(obj);
        if (state.editSelection) attachGizmoToEditSelection();
        else clearEditSelection();
        return true;
      }

      // Menu popup kecil (dipakai menu Delete seperti Blender)
      function showPopupMenu(title, items) {
        let box = document.getElementById('bs-popup-menu');
        if (!box) {
          box = document.createElement('div');
          box.id = 'bs-popup-menu';
          box.style.cssText = 'position:fixed;z-index:10000;background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:6px;padding:3px;min-width:175px;max-height:75vh;overflow-y:auto;font:12px sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.6);display:none;';
          box.addEventListener('click', (ev) => {
            const row = ev.target.closest('.bs-pop-item');
            if (!row) return;
            const it = box._items[Number(row.dataset.i)];
            if (!it) return;
            // submenu: buka tanpa menutup popup (seperti submenu Blender)
            if (it.sub) { box._stack.push({ title: box._title, items: box._raw }); renderPopupItems(box, it.label, it.sub); return; }
            if (it.back) { const prev = box._stack.pop(); if (prev) renderPopupItems(box, prev.title, prev.items); return; }
            box.style.display = 'none';
            if (it.act) it.act();
          });
          document.addEventListener('pointerdown', (ev) => {
            if (box.style.display === 'block' && !box.contains(ev.target)) box.style.display = 'none';
          }, true);
          document.body.appendChild(box);
        }
        box._stack = [];
        renderPopupItems(box, title, items);
        box.style.display = 'block';
      }

      // Render isi popup (dipakai juga untuk submenu). Item dengan .sub membuka submenu, .back kembali.
      function renderPopupItems(box, title, items) {
        box._raw = items;
        if (box._stack && box._stack.length) {
          items = [{ label: '\u2039 Kembali', back: true }, ...items];
        }
        box._title = title;
        box._items = items;
        box.innerHTML = `<div style="padding:4px 8px;color:#888;font-size:11px;">${escapeHtml(title)}</div>` +
          items.map((it, i) => `<div class="bs-pop-item" data-i="${i}" style="padding:5px 9px;border-radius:3px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:16px;white-space:nowrap;">${escapeHtml(it.label)}${it.sc ? '<span style="color:#8a8a8a;font-size:11px">' + escapeHtml(it.sc) + '</span>' : ''}${it.sub ? '<span style="color:#8a8a8a">\u203A</span>' : ''}</div>`).join('');
        box.style.left = Math.min(state.mousePos.x, window.innerWidth - 210) + 'px';
        box.style.top = Math.max(4, Math.min(state.mousePos.y, window.innerHeight - 60 - Math.min(items.length, 12) * 34)) + 'px';
      }

      // Hapus elemen terpilih di Edit Mode: vertices / edges / faces / only faces (seperti Blender)
      function polyDeleteSelection(mode) {
        const obj0 = getSelectedObject();
        if (!isPolyObj(obj0)) return polyDeleteSelectionRaw(mode);
        return faceMatWrap(obj0, () => polyDeleteSelectionRaw(mode));
      }
      function polyDeleteSelectionRaw(mode) {
        const obj = getSelectedObject();
        if (!isPolyObj(obj) || !state.editSelection) { showToast('Select elements first'); return; }
        const poly = getPoly(obj);
        const vs = new Set(state.editSelection.vertIndices);
        let faces = [];
        if (mode === 'vertices') {
          faces = poly.faces.map((f, i) => (f.some(v => vs.has(v)) ? i : -1)).filter(i => i >= 0);
        } else if (mode === 'edges') {
          faces = poly.faces.map((f, i) => {
            for (let k = 0; k < f.length; k++) if (vs.has(f[k]) && vs.has(f[(k + 1) % f.length])) return i;
            return -1;
          }).filter(i => i >= 0);
        } else {
          faces = polySelectedFaces(obj);
        }
        if (!faces.length) { showToast('Nothing to delete'); return; }
        const names = { vertices: 'Delete Vertices', edges: 'Delete Edges', faces: 'Delete Faces', onlyfaces: 'Delete Only Faces' };
        pushHistory(names[mode]);
        if (mode === 'onlyfaces') {
          const del = new Set(faces);
          poly.faces = poly.faces.filter((_, i) => !del.has(i));
          poly.faceUV = poly.faceUV.filter((_, i) => !del.has(i));
        } else {
          PL.deleteFaces(poly, faces);
        }
        state.editSelection = null;
        syncPolyToGeometry(obj);
        clearEditSelection();
        showToast(names[mode]);
      }

      // Menu X di Edit Mode
      function showEditDeleteMenu() {
        showPopupMenu('Delete', [
          { label: 'Vertices', act: () => polyDeleteSelection('vertices') },
          { label: 'Edges', act: () => polyDeleteSelection('edges') },
          { label: 'Faces', act: () => polyDeleteSelection('faces') },
          { label: 'Only Faces', act: () => polyDeleteSelection('onlyfaces') },
          { label: 'Dissolve Edges', act: () => onEditOp('dissolve-edges') },
          { label: 'Limited Dissolve', act: () => onEditOp('limited-dissolve') },
          { label: 'Cancel', act: null }
        ]);
      }

      // Menu X di Object Mode: konfirmasi seperti Blender
      function showObjectDeleteMenu() {
        const obj = getSelectedObject();
        if (!obj) { showToast('Select an object first'); return; }
        showPopupMenu('Delete Object "' + obj.name + '"?', [
          { label: 'Delete', act: () => deleteSelectedObject() },
          { label: 'Delete Hierarchy (+ children)', act: () => deleteHierarchy() },
          { label: 'Cancel', act: null }
        ]);
      }

      // Seperti Delete Hierarchy di Outliner Blender: objek beserta seluruh anaknya dihapus
      function deleteHierarchy() {
        const root = getSelectedObject();
        if (!root) return;
        const ids = new Set([root.id]);
        let grew = true;
        while (grew) {
          grew = false;
          state.objects.forEach(o => {
            if (o.parentId && ids.has(o.parentId) && !ids.has(o.id)) { ids.add(o.id); grew = true; }
          });
        }
        pushHistory('Delete Hierarchy');
        transformControls.detach();
        state.objects.forEach(o => { if (ids.has(o.id)) scene.remove(o.mesh); });
        state.objects = state.objects.filter(o => !ids.has(o.id));
        state.selectedId = state.objects.length ? state.objects[state.objects.length - 1].id : null;
        selectObject(state.selectedId);
        showToast(`Deleted hierarchy ${root.name} (${ids.size} objek)`);
      }

      function getSelectedObject() {
        return state.objects.find(o => o.id === state.selectedId) || null;
      }

      function refreshWireAndVertHelpers(obj) {
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        if (obj.wireOverlay) {
          obj.wireOverlay.geometry.dispose();
          obj.wireOverlay.geometry = (obj.poly && obj.polyGeoId === obj.mesh.geometry.uuid && PL && !(obj.modifiers && obj.modifiers.length))
            ? polyEdgeGeometry(obj.poly)
            : new THREE.WireframeGeometry(obj.mesh.geometry);
        }
        if (obj.vertPoints) {
          obj.vertPoints.geometry.dispose();
          obj.vertPoints.geometry = obj.mesh.geometry.clone();
        }
        // Outline kuning dibangun dari geometri; bangun ulang agar ikut bergeser saat origin/geometri berubah
        if (typeof refreshSelectionOutlines === 'function') refreshSelectionOutlines();
      }

      function buildBoneGeometry(length, dir) {
        const L = Math.max(0.02, length);
        const w = Math.max(0.012, L * 0.1);
        const g = new THREE.OctahedronGeometry(1, 0);
        g.scale(w, L / 2, w);
        g.translate(0, L / 2, 0);
        if (dir && dir.lengthSq() > 1e-8) {
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          // Build ini tidak punya applyQuaternion pada geometri, jadi rotasi dilakukan per vertex
          const pos = g.attributes.position, vq = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) {
            vq.fromBufferAttribute(pos, i).applyQuaternion(q);
            pos.setXYZ(i, vq.x, vq.y, vq.z);
          }
          pos.needsUpdate = true;
          g.computeVertexNormals();
        }
        return g;
      }

      // Rotasi kamera & lampu dari .blend disimpan di ruang three (C × W). Panel menampilkan nilai Blender (XYZ).
      const BL_C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
      const BL_Ct = BL_C.clone().transpose();
      function panelRotDeg(obj) {
        if (!obj.blendFrame) return [obj.mesh.rotation.x, obj.mesh.rotation.y, obj.mesh.rotation.z].map(r => THREE.MathUtils.radToDeg(r));
        const R = new THREE.Matrix4().makeRotationFromQuaternion(obj.mesh.quaternion);
        const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(BL_Ct, R), 'XYZ');
        return [e.x, e.y, e.z].map(r => THREE.MathUtils.radToDeg(r));
      }
      function setRotFromPanelDeg(obj, degs) {
        const rad = degs.map(d => THREE.MathUtils.degToRad(d));
        if (!obj.blendFrame) { obj.mesh.rotation.order = 'ZYX'; obj.mesh.rotation.set(rad[0], rad[1], rad[2]); return; }
        const Rb = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rad[0], rad[1], rad[2], 'XYZ'));
        obj.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(BL_C, Rb));
      }

      // ----- Kamera & lampu: data default, gambar frustum, dan pengaturan dari file .blend -----
      function defaultCameraData() {
        return { lens: 50, sensor: 36, clipStart: 0.1, clipEnd: 100, orthoScale: 6, ortho: false, shiftX: 0, shiftY: 0, fit: 'AUTO', unit: 'MM', safe: false, bg: false, vd: { limits: true, mist: false, sensorShow: false, size: 1 }, dof: { on: false, focus: '', dist: 0, fstop: 2.8, blades: 0, brot: 0, bratio: 1 } };
      }
      // Garis frustum dari titik kamera ke bidang gambar (rasio 16:9, panjang 1 satuan)
      function buildCameraFrustum() {
        const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xcccccc }));
        lines.raycast = () => {};
        lines.name = 'CameraFrustum';
        // Segitiga penanda atas yang terisi (seperti kamera Blender)
        const tri = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xcccccc, side: THREE.DoubleSide }));
        tri.raycast = () => {};
        tri.name = 'CameraUpTri';
        lines.add(tri);
        return lines;
      }
      // Warna kamera seperti Blender: oranye saat dipilih, abu-abu saat tidak
      function updateCameraColor(obj) {
        const lines = obj.mesh && obj.mesh.children.find(c => c.name === 'CameraFrustum');
        if (!lines) return;
        const col = obj.id === state.selectedId ? 0xffaf29 : 0xcccccc; // aktif Blender
        lines.material.color.setHex(col);
        if (obj.pbrMaterial && obj.pbrMaterial.color) obj.pbrMaterial.color.setHex(col);
        const tri = lines.children.find(c => c.name === 'CameraUpTri');
        if (tri) tri.material.color.setHex(col);
      }
      // Setengah lebar/tinggi bingkai pada kedalaman tertentu (dipakai gizmo dan Camera View)
      function camHalf(c, depth = 1) {
        const A = camFrameAspect();
        const s = c.ortho ? (c.orthoScale || 6) / 2 : (c.sensor / 2) / c.lens * depth;
        const useV = c.fit === 'VERTICAL' || (c.fit !== 'HORIZONTAL' && A < 1);
        if (useV) { const hh = s; return { hw: hh * A, hh }; }
        const hw = s;
        return { hw, hh: hw / A };
      }
      // Sinkron panel Data Kamera dengan kamera yang dipilih
      let camTabSelId = null;
      // ----- Framework modul properti: tab muncul sesuai jenis objek yang dipilih -----
      // Tambah jenis objek baru cukup dengan satu entri di PROP_MODULES.
      const PROP_MODULES = [
        { tab: 'camdata', matches: (o) => !!(o && o.isCamera && o.camera), fill: (o) => syncCamFill(o), autoOpen: true },
        { tab: 'lightdata', matches: (o) => !!(o && o.isLight && o.lightSource), fill: (o) => syncLightFill(o), autoOpen: true }
      ];
      function syncPropModules() {
        const obj = getSelectedObject();
        PROP_MODULES.forEach(m => {
          const btn = document.querySelector(`.prop-tab-btn[data-proptab="${m.tab}"]`);
          const on = m.matches(obj);
          if (btn) btn.style.display = on ? '' : 'none';
          if (on) m.fill(obj);
          else if (camTabSelId && m.tab === 'camdata') camTabSelId = null;
        });
        const act = document.querySelector('.prop-tab-btn.active');
        if (act && act.style.display === 'none') {
          const ob = document.querySelector('.prop-tab-btn[data-proptab="object"]');
          if (ob) ob.click();
        }
      }
      function syncCamPanel() { syncPropModules(); }

      // Pengisi panel Data Kamera (dipanggil oleh registry modul)
      function syncCamFill(obj) {
        pasangModulPanel('tab-camdata');
        obj.camera = Object.assign(defaultCameraData(), obj.camera);
        const c = obj.camera;
        if (camTabSelId !== obj.id) { camTabSelId = obj.id; const tb = document.querySelector('.prop-tab-btn[data-proptab="camdata"]'); if (tb) tb.click(); }
        const v = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        const ck = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
        const isFov = c.unit === 'FOV';
        v('cam-type', c.ortho ? 'ortho' : 'persp');
        v('cam-unit', c.unit || 'MM');
        document.getElementById('cam-lens-label').textContent = isFov ? 'Field of View' : 'Focal Length';
        v('cam-lens', isFov ? (2 * Math.atan((c.sensor / 2) / c.lens) * 180 / Math.PI).toFixed(1) : (Math.round(c.lens * 10) / 10));
        document.getElementById('cam-lens-row').style.display = c.ortho ? 'none' : '';
        document.getElementById('cam-ortho-row').style.display = c.ortho ? '' : 'none';
        v('cam-ortho', c.orthoScale);
        v('cam-shiftx', c.shiftX || 0);
        v('cam-shifty', c.shiftY || 0);
        v('cam-clip-s', c.clipStart);
        v('cam-clip-e', c.clipEnd);
        v('cam-fit', c.fit || 'AUTO');
        v('cam-sensor', c.sensor);
        ck('cam-safe', c.safe);
        ck('cam-bg', c.bg);
        const d = c.dof || {};
        ck('cam-dof', d.on);
        const focus = document.getElementById('cam-focus');
        if (focus) {
          focus.innerHTML = '<option value="">None</option>';
          state.objects.forEach(o => { if (o !== obj && !o.isCamera) { const op = document.createElement('option'); op.value = o.id; op.textContent = o.name; focus.appendChild(op); } });
          focus.value = d.focus || '';
        }
        v('cam-dofdist', d.dist ?? 0);
        v('cam-fstop', d.fstop ?? 2.8);
        v('cam-blades', d.blades ?? 0);
        v('cam-brot', d.brot ?? 0);
        v('cam-bratio', d.bratio ?? 1);
        const vd = c.vd || {};
        ck('cam-limits', vd.limits !== false);
        ck('cam-mist', vd.mist);
        ck('cam-sensorshow', vd.sensorShow);
        v('cam-dispsize', vd.size ?? 1);
      }
      // ----- Data Lampu (Point, Sun, Spot, Area) dan ikon lampu di viewport -----
      // Satuan: Point/Spot/Area 1 W = 1/250 intensitas three.js; Sun Strength / 500. Kalibrasi belum final.
      const LIGHT_W_TO_INTENSITY = 250;
      const SUN_STRENGTH_TO_INTENSITY = 500;
      let ltWired = false;

      // Jenis lampu dibaca dari objek three.js-nya (bukan dari nama)
      function lightKindOf(L) {
        if (L.isDirectionalLight) return 'sun';
        if (L.isSpotLight) return (L.userData && L.userData.areaSize) ? 'area' : 'spot';
        return 'point';
      }
      // Sudut setengah kerucut dari ukuran area (perkiraan: area = spot lebar, jarak 2 m)
      function areaAngle(size) {
        const d = 2;
        return Math.min(Math.PI * 0.44, Math.max(0.087, Math.atan(Math.max(size[0], size[1]) / 2 / d)));
      }
      // Membuat sumber cahaya three.js untuk satu jenis. Arah cahaya selalu -Z lokal.
      function makeLightSource(kind, color = 0xfff4d6, intensity = 2.0) {
        let L;
        if (kind === 'sun') {
          L = new THREE.DirectionalLight(color, intensity);
          L.target.position.set(0, 0, -1);
          L.add(L.target);
          const sc = L.shadow.camera;
          sc.left = -10; sc.right = 10; sc.top = 10; sc.bottom = -10; sc.near = 0.5; sc.far = 50;
          sc.updateProjectionMatrix();
          L.shadow.mapSize.set(1024, 1024);
        } else if (kind === 'spot' || kind === 'area') {
          L = new THREE.SpotLight(color, intensity, 30, Math.PI / 4, 0.35);
          L.target.position.set(0, 0, -1);
          L.add(L.target);
        } else {
          L = new THREE.PointLight(color, intensity, 24);
        }
        L.castShadow = true;
        // Bias bayangan: tanpa ini muncul kotak dan garis artefak di permukaan objek
        L.shadow.bias = -0.001; L.shadow.normalBias = 0.05; L.shadow.radius = 1;
        if (kind === 'area') {
          L.userData.areaSize = [2, 2];
          L.penumbra = 1;
          L.angle = areaAngle([2, 2]);
        }
        return L;
      }
      // Ikon lampu di viewport, gaya Blender: garis oranye (lingkaran, kerucut, kotak area, arah)
      function buildLightIcon(L) {
        const kind = lightKindOf(L);
        const g = new THREE.Group();
        g.name = 'lightIcon';
        const pts = [];
        const seg = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        const garis = (x1, y1, z1, x2, y2, z2) => seg(new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2));
        const lingkaran = (r, bidang, n = 24) => {
          let prev = null;
          for (let i = 0; i <= n; i++) {
            const t = i / n * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
            const p = bidang === 'xy' ? new THREE.Vector3(c, s, 0) : bidang === 'xz' ? new THREE.Vector3(c, 0, s) : new THREE.Vector3(0, c, s);
            if (prev) seg(prev, p);
            prev = p;
          }
        };
        const bola = (r) => { lingkaran(r, 'xy'); lingkaran(r, 'xz'); lingkaran(r, 'yz'); };
        const PANJANG_ARAH = 1.6;
        if (kind === 'point') {
          bola(0.25);
        } else if (kind === 'spot') {
          bola(0.2);
          const d = 2.0, rr = Math.tan(L.angle) * d;
          const n = 16; let prev = null;
          for (let i = 0; i <= n; i++) {
            const t = i / n * Math.PI * 2;
            const p = new THREE.Vector3(Math.cos(t) * rr, Math.sin(t) * rr, -d);
            if (prev) seg(prev, p);
            if (i % 4 === 0) seg(new THREE.Vector3(0, 0, 0), p);
            prev = p;
          }
          garis(0, 0, 0, 0, 0, -d);
        } else if (kind === 'sun') {
          bola(0.22);
          for (let i = 0; i < 8; i++) {
            const t = i / 8 * Math.PI * 2;
            garis(Math.cos(t) * 0.3, Math.sin(t) * 0.3, 0, Math.cos(t) * 0.45, Math.sin(t) * 0.45, 0);
          }
          garis(0, 0, 0, 0, 0, -PANJANG_ARAH);
        } else if (kind === 'area') {
          const sz = (L.userData && L.userData.areaSize) || [2, 2];
          const hx = sz[0] / 2, hy = sz[1] / 2;
          garis(-hx, -hy, 0, hx, -hy, 0); garis(hx, -hy, 0, hx, hy, 0);
          garis(hx, hy, 0, -hx, hy, 0); garis(-hx, hy, 0, -hx, -hy, 0);
          garis(0, 0, 0, 0, 0, -PANJANG_ARAH);
          lingkaran(0.12, 'xy');
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffa040 }));
        lines.raycast = () => {};
        g.add(lines);
        return g;
      }
      // Membangun ulang ikon setelah bentuknya berubah (sudut spot, ukuran area, tipe)
      function refreshLightIcon(obj) {
        const mesh = obj.mesh, L = obj.lightSource;
        if (!mesh || !L) return;
        mesh.children.filter(c => c.name === 'lightIcon').forEach(c => {
          mesh.remove(c);
          c.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
        });
        mesh.add(buildLightIcon(L));
      }
      // Ganti jenis lampu (Point/Sun/Spot/Area). Warna, daya, dan bayangan dibawa ke jenis baru.
      function setLightType(obj, kind) {
        const mesh = obj.mesh, old = obj.lightSource;
        if (!mesh || !old || lightKindOf(old) === kind) return;
        pushHistory('Tipe lampu: ' + kind);
        const next = makeLightSource(kind, old.color.getHex(), old.intensity);
        next.castShadow = old.castShadow;
        if (kind !== 'sun' && old.distance !== undefined) next.distance = old.distance;
        if (kind === 'area') next.userData.areaSize = [2, 2];
        mesh.remove(old);
        if (old.target && old.target.parent) old.target.parent.remove(old.target);
        mesh.add(next);
        obj.lightSource = next;
        obj.type = kind === 'sun' ? 'sunlight' : kind === 'area' ? 'arealight' : kind === 'spot' ? 'spotlight' : 'light';
        refreshLightIcon(obj);
        syncLightFill(obj);
      }
      function wireLightFields() {
        if (ltWired) return;
        ltWired = true;
        ['lt-color', 'lt-power', 'lt-custom', 'lt-dist', 'lt-shadow', 'lt-clip', 'lt-bias', 'lt-spot-size', 'lt-spot-blend', 'lt-area-x', 'lt-area-y'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          el.addEventListener('change', () => applyLightField(id, el));
          if (el.type === 'number') el.addEventListener('input', (e) => { if (!e.isTrusted) applyLightField(id, el, true); });
        });
        document.querySelectorAll('[data-lttype]').forEach(b => b.addEventListener('click', () => {
          const o = getSelectedObject();
          if (o && o.isLight) setLightType(o, b.dataset.lttype);
        }));
      }
      // Pengisi panel Data Lampu dari objek yang dipilih
      function syncLightFill(obj) {
        pasangModulPanel('tab-lightdata');
        wireLightFields();
        const L = obj.lightSource;
        if (!L) return;
        const kind = lightKindOf(L);
        const v = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        const ck = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
        const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };
        document.querySelectorAll('[data-lttype]').forEach(b => b.classList.toggle('active', b.dataset.lttype === kind));
        v('lt-color', '#' + L.color.getHexString());
        const isSun = kind === 'sun';
        const lbl = document.getElementById('lt-power-label');
        if (lbl) lbl.textContent = isSun ? 'Strength' : 'Power (W)';
        v('lt-power', isSun ? Math.round(L.intensity * SUN_STRENGTH_TO_INTENSITY) : Math.round(L.intensity * LIGHT_W_TO_INTENSITY));
        show('lt-custom-sec', !isSun);
        if (!isSun) {
          const pakaiJarak = L.distance > 0;
          ck('lt-custom', pakaiJarak);
          v('lt-dist', pakaiJarak ? L.distance : 10);
        }
        ck('lt-shadow', L.castShadow);
        v('lt-clip', L.shadow.camera.near);
        v('lt-bias', L.shadow.bias);
        show('lt-spot-row', kind === 'spot');
        show('lt-area-row', kind === 'area');
        if (kind === 'spot') {
          v('lt-spot-size', (L.angle * 180 / Math.PI).toFixed(1));
          v('lt-spot-blend', L.penumbra);
        }
        if (kind === 'area') {
          v('lt-area-x', L.userData.areaSize[0]);
          v('lt-area-y', L.userData.areaSize[1]);
        }
      }
      // Terapkan satu isian Data Lampu ke lampu yang dipilih (satu perubahan = satu undo)
      function applyLightField(id, el, skipHist = false) {
        const obj = getSelectedObject();
        if (!obj || !obj.isLight || !obj.lightSource) return;
        const L = obj.lightSource;
        const kind = lightKindOf(L);
        const n = parseFloat(el.value);
        const num = Number.isFinite(n);
        const labelMap = { 'lt-color': 'Color', 'lt-power': 'Power', 'lt-custom': 'Custom Distance', 'lt-dist': 'Distance', 'lt-shadow': 'Cast Shadow', 'lt-clip': 'Clip Start', 'lt-bias': 'Bias', 'lt-spot-size': 'Spot Size', 'lt-spot-blend': 'Spot Blend', 'lt-area-x': 'Size X', 'lt-area-y': 'Size Y' };
        if (!skipHist) pushHistory('Lampu: ' + (labelMap[id] || id));
        let bentukBerubah = false;
        switch (id) {
          case 'lt-color': L.color.set(el.value); break;
          case 'lt-power': if (num) L.intensity = Math.max(0, n) / (kind === 'sun' ? SUN_STRENGTH_TO_INTENSITY : LIGHT_W_TO_INTENSITY); break;
          case 'lt-custom':
            if (kind !== 'sun') {
              const d = parseFloat(document.getElementById('lt-dist').value);
              L.distance = el.checked ? Math.max(0.1, Number.isFinite(d) ? d : 10) : 0;
            }
            break;
          case 'lt-dist': if (num && kind !== 'sun' && document.getElementById('lt-custom').checked) L.distance = Math.max(0.1, n); break;
          case 'lt-shadow': L.castShadow = el.checked; break;
          case 'lt-clip': if (num) { L.shadow.camera.near = Math.max(0.01, n); L.shadow.camera.updateProjectionMatrix(); } break;
          case 'lt-bias': if (num) L.shadow.bias = n; break;
          case 'lt-spot-size': if (num && kind === 'spot') { L.angle = Math.min(Math.PI / 2, Math.max(0.01, n) * Math.PI / 180); bentukBerubah = true; } break;
          case 'lt-spot-blend': if (num && kind === 'spot') L.penumbra = Math.min(1, Math.max(0, n)); break;
          case 'lt-area-x':
          case 'lt-area-y':
            if (num && kind === 'area') {
              const sz = L.userData.areaSize.slice();
              if (id === 'lt-area-x') sz[0] = Math.max(0.1, n); else sz[1] = Math.max(0.1, n);
              L.userData.areaSize = sz;
              L.angle = areaAngle(sz);
              bentukBerubah = true;
            }
            break;
        }
        if (bentukBerubah) refreshLightIcon(obj);
      }
      // ----- Modul panel properti: tiap bagian bisa dilipat, isi terkait tetap berkumpul -----
      // Bagian yang dibuka hanya bagian pertama; sisanya terlipat kecuali pernah dibuka pengguna.
      const MODUL_TERLIPAT_AWAL = new Set(['Custom Distance', 'Shadow', 'Depth of Field', 'Viewport Display', 'Motion Blur', 'Sensor']);
