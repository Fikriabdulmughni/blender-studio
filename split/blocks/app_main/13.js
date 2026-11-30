      function applySubdivision(m, p) {
        let cur = normalizeMesh(m);
        const levels = Math.max(0, Math.floor(p.levels));
        for (let i = 0; i < levels; i++) cur = subdivideOnce(cur);
        return cur;
      }

      const MOD_APPLY = { mirror: applyMirror, array: applyArray, solidify: applySolidify, subdivision: applySubdivision };

      // Jalankan semua modifier aktif berurutan. Base tidak pernah dimutasi.
      function evaluateModifierStack(base, mods) {
        let cur = normalizeMesh(base);
        for (const mod of mods || []) {
          if (!mod.enabled) continue;
          const fn = MOD_APPLY[mod.type];
          if (!fn) throw new Error('Unknown modifier: ' + mod.type);
          cur = fn(cur, mod.params);
        }
        return cur;
      }

      // Pecah polygon jadi segitiga untuk ditampilkan. Tiap sudut membawa uv dari face-nya.
      function triangulateMesh(m) {
        const tris = [];
        m.faces.forEach((f, fi) => {
          const u = m.uv[fi];
          for (let i = 1; i < f.length - 1; i++) {
            const idx = [0, i, i + 1];
            tris.push(idx.map(k => ({ v: f[k], uv: u ? u[k] : null })));
          }
        });
        return tris;
      }

      function applyMirrorOrArray(obj, mod) {
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        if (obj.skin || obj.mesh.geometry.attributes.skinIndex || (obj.rigging && obj.rigging.armatureId)) {
          showToast('Modifier belum mendukung mesh ber-skin / ber-rig'); return;
        }
        if (!isPolyObj(obj) || !obj.poly) obj.poly = buildPlainPolyFromGeometry(obj.mesh.geometry);
        obj.modifiers = obj.modifiers || [];
        obj.modifiers.push(makeModifier(mod, 'm' + Date.now().toString(36) + obj.modifiers.length));
        syncPolyToGeometry(obj);
        refreshWireAndVertHelpers(obj);
        renderModifierStack();
        updateViewportStats();
        showToast(({ mirror: 'Mirror X', array: 'Array X', solidify: 'Solidify', subdivision: 'Subdivision' }[mod]) + ' ditambahkan ke stack (non-destruktif)');
      }

      // Shade Smooth: rata-ratakan normal vertex yang posisinya sama. Shade Flat: normal per segitiga.
      function setShadeMode(o, smooth) {
        setObjShadeSmooth(o, smooth);
        const g = o.mesh.geometry;
        g.computeVertexNormals();
        if (!smooth) return;
        const p = g.attributes.position, n = g.attributes.normal;
        const key = (i) => p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4);
        const acc = new Map();
        for (let i = 0; i < p.count; i++) {
          const k = key(i);
          const a = acc.get(k) || [0, 0, 0];
          a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i);
          acc.set(k, a);
        }
        for (let i = 0; i < p.count; i++) {
          const a = acc.get(key(i));
          const len = Math.hypot(a[0], a[1], a[2]) || 1;
          n.setXYZ(i, a[0] / len, a[1] / len, a[2] / len);
        }
        n.needsUpdate = true;
      }

      // Pintasan keyboard ala Blender (jika keyboard terpasang)
      window.addEventListener('keydown', (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
        const k = e.key.toLowerCase();
        const inEdit = state.interactionMode === 'edit';
        if (bvl.on) { if (k === 'escape') bvlCancel(); else if (k === 'enter') bvlConfirm(); return; }
        if (extr.on) { if (k === 'escape') extrCancel(); else if (k === 'enter') extrCommit(); return; }
        const click = (sel) => { const el = document.querySelector(sel); if (el) el.click(); };
        if (loopState.on) {
          if (k === 'escape') { toggleLoopCut(false); return; }
          if (k === 'arrowup') { e.preventDefault(); loopSetCuts(loopState.cuts + 1); return; }
          if (k === 'arrowdown') { e.preventDefault(); loopSetCuts(loopState.cuts - 1); return; }
        }
        // Select (seperti Blender): A = All, Alt+A = None, Ctrl+I = Invert (timeline punya seleksinya sendiri)
        if (!tlHover) {
          if (e.altKey && k === 'a') { e.preventDefault(); if (inEdit) editSelectNone(); else objSelectNone(); return; }
          if ((e.ctrlKey || e.metaKey) && k === 'i') { e.preventDefault(); if (inEdit) editSelectInvert(); else objSelectInvert(); return; }
          if (k === 'a' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) { e.preventDefault(); if (inEdit) editSelectAll(); else objSelectAll(); return; }
          if (inEdit && (e.ctrlKey || e.metaKey)) {
            if (e.key === '+' || e.key === '=') { e.preventDefault(); editSelectMoreLess(true); return; }
            if (e.key === '-' || e.key === '_') { e.preventDefault(); editSelectMoreLess(false); return; }
            if (k === 'l') { e.preventDefault(); editSelectLinked(); return; }
          }
        }
        if ((e.ctrlKey || e.metaKey) && k === 'b' && inEdit) { e.preventDefault(); bevelModalStart(); return; }
        if ((e.ctrlKey || e.metaKey) && k === 'r' && inEdit) { e.preventDefault(); toggleLoopCut(true); return; }
        if (e.ctrlKey || e.metaKey) {
          if (k === 'z' && e.shiftKey) { e.preventDefault(); redoAction(); }
          else if (k === 'z') { e.preventDefault(); undoAction(); }
          else if (k === 'p') { e.preventDefault(); document.getElementById('btn-set-parent').click(); }
          else if (k === 'y') { e.preventDefault(); redoAction(); }
          else if (k === 'j') { e.preventDefault(); joinVisibleMeshes(); }
          else if (k === 's') { e.preventDefault(); saveProjectJSON(); }
          else if (k === 'n') { e.preventDefault(); executeAction('new-scene'); }
          else if (k === 'a') { e.preventDefault(); executeAction('apply-transforms'); }
          return;
        }
        if (e.key === 'F3') { e.preventDefault(); openQuickSearch(); }
        else if (e.shiftKey && k === 'a' && !inEdit) {
          e.preventDefault();
          const addPanel = document.getElementById('add-menu');
          document.querySelectorAll('.dropdown-panel').forEach(p => p.classList.remove('open'));
          addPanel.style.left = Math.min(state.mousePos.x, window.innerWidth - 225) + 'px';
          addPanel.style.top = Math.min(state.mousePos.y, window.innerHeight - 380) + 'px';
          addPanel.classList.add('open');
        }
        else if (e.key === 'F12') { e.preventDefault(); renderImageF12(); }
        else if (e.key === 'Tab') { e.preventDefault(); setInteractionMode(inEdit ? 'object' : 'edit'); }
        else if (e.code === 'Space') { e.preventDefault(); click('#tl-play-pause'); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) setFrame(state.frameStart); else setFrame(state.currentFrame - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) setFrame(state.frameEnd); else setFrame(state.currentFrame + 1); }
        else if (k === 'g') click('[data-tool="translate"]');
        else if (k === 'r') click('[data-tool="rotate"]');
        else if (k === 's') click('[data-tool="scale"]');
        else if (k === 'q') click('[data-tool="select"]');
        else if (k === 'n') click('#btn-toggle-dock');
        else if (k === 'p') { if (inEdit) showSeparateMenu(); else click('#btn-toggle-ortho'); }
        else if (e.key === 'Delete') {
          if (state.interactionMode === 'edit' && state.editSelection && state.editSelection.poly) polyDeleteSelection('vertices');
          else deleteSelectedObject();
        }
        else if (k === 'x') {
          if (state.interactionMode === 'edit') showEditDeleteMenu();
          else showObjectDeleteMenu();
        }
        else if (e.shiftKey && k === 'd') duplicateSelectedObject();
        else if (k === 'e' && inEdit) extrudeModalStart();
        else if (k === 'i' && !inEdit) insertKeyframe(false);
        else if (k === 'm' && !inEdit) toggleMarker();
        else if (k === 'i' && inEdit) runEditSubElementOperation('inset');
        else if (k === 'm' && inEdit) runEditSubElementOperation('merge');
        else if (k === 'a' && inEdit) click('#btn-edit-select-all');
        else if (k === '1' && inEdit) click('[data-submode="vertex"]');
        else if (k === '2' && inEdit) click('[data-submode="edge"]');
        else if (k === '3' && inEdit) click('[data-submode="face"]');
        else if (k === '.') click('#btn-frame-selected');
        else if (k === '0') click('[data-action="cam-view"]');
      });

      // ----------------------------------------------------------------------
      // BOLA NAVIGASI VIEW (gaya Blender): drag untuk memutar, klik sumbu untuk melihat dari arah itu
      // ----------------------------------------------------------------------
      const vgSvg = document.getElementById('view-gizmo');
      const VG_C = 46, VG_R = 34, VG_NS = 'http://www.w3.org/2000/svg';
      const VG_AXES = [
        { key: '+x', v: new THREE.Vector3(1, 0, 0), col: '#e5484d', lab: 'X' },
        { key: '+y', v: new THREE.Vector3(0, 1, 0), col: '#3dd68c', lab: 'Y' },
        { key: '+z', v: new THREE.Vector3(0, 0, 1), col: '#3b82f6', lab: 'Z' },
        { key: '-x', v: new THREE.Vector3(-1, 0, 0), col: '#e5484d', lab: '' },
        { key: '-y', v: new THREE.Vector3(0, -1, 0), col: '#3dd68c', lab: '' },
        { key: '-z', v: new THREE.Vector3(0, 0, -1), col: '#3b82f6', lab: '' }
      ];
      vgSvg.innerHTML = '';
      const vgBall = document.createElementNS(VG_NS, 'circle');
      vgBall.setAttribute('cx', VG_C); vgBall.setAttribute('cy', VG_C); vgBall.setAttribute('r', VG_R);
      vgBall.setAttribute('fill', 'rgba(30,30,30,0.85)'); vgBall.setAttribute('stroke', '#111');
      vgSvg.appendChild(vgBall);
      VG_AXES.forEach(a => {
        a.g = document.createElementNS(VG_NS, 'g');
        a.c = document.createElementNS(VG_NS, 'circle');
        a.t = document.createElementNS(VG_NS, 'text');
        a.g.appendChild(a.c);
        a.g.appendChild(a.t);
        vgSvg.appendChild(a.g);
      });

      function updateViewGizmo() {
        const inv = activeCamera.quaternion.clone().invert();
        const list = VG_AXES.map(a => {
          const p = a.v.clone().applyQuaternion(inv);
          return { a, x: VG_C + p.x * VG_R, y: VG_C - p.y * VG_R, z: p.z };
        });
        list.sort((p, q) => p.z - q.z);
        list.forEach(it => {
          const a = it.a, pos = a.key[0] === '+', front = it.z >= 0;
          a.c.setAttribute('cx', it.x.toFixed(2));
          a.c.setAttribute('cy', it.y.toFixed(2));
          a.c.setAttribute('r', pos ? 9 : 6.5);
          a.c.setAttribute('fill', pos ? a.col : 'rgba(40,40,40,0.9)');
          a.c.setAttribute('stroke', pos ? '#111' : a.col);
          a.c.setAttribute('stroke-width', pos ? 1 : 1.5);
          a.c.setAttribute('opacity', front ? 1 : 0.45);
          a.t.setAttribute('x', it.x.toFixed(2));
          a.t.setAttribute('y', (it.y + 3.5).toFixed(2));
          a.t.setAttribute('text-anchor', 'middle');
          a.t.setAttribute('font-size', 10);
          a.t.setAttribute('font-weight', '700');
          a.t.setAttribute('fill', '#111');
          a.t.textContent = pos ? a.lab : '';
          vgSvg.appendChild(a.g);
        });
      }

      function orbitRotateBy(dx, dy) {
        const target = orbitControls.target;
        const off = activeCamera.position.clone().sub(target);
        const sph = new THREE.Spherical().setFromVector3(off);
        sph.theta -= dx * 0.012;
        sph.phi = Math.max(0.02, Math.min(Math.PI - 0.02, sph.phi - dy * 0.012));
        off.setFromSpherical(sph);
        activeCamera.position.copy(target).add(off);
        activeCamera.lookAt(target);
        orbitControls.update();
      }

      function snapView(dir) {
        const target = orbitControls.target;
        const dist = Math.max(0.5, activeCamera.position.distanceTo(target));
        if (Math.abs(dir.y) > 0.99) activeCamera.up.set(0, 0, -Math.sign(dir.y));
        else activeCamera.up.set(0, 1, 0);
        activeCamera.position.copy(target).addScaledVector(dir, dist);
        activeCamera.lookAt(target);
        orbitControls.update();
      }

      let vgDrag = null;
      vgSvg.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        vgDrag = { x: e.clientX, y: e.clientY, moved: 0 };
        vgSvg.setPointerCapture(e.pointerId);
      });
      vgSvg.addEventListener('pointermove', (e) => {
        if (!vgDrag) return;
        const dx = e.clientX - vgDrag.x, dy = e.clientY - vgDrag.y;
        vgDrag.x = e.clientX;
        vgDrag.y = e.clientY;
        vgDrag.moved += Math.abs(dx) + Math.abs(dy);
        if (vgDrag.moved > 6) orbitRotateBy(dx, dy);
      });
      vgSvg.addEventListener('pointerup', (e) => {
        if (!vgDrag) return;
        if (vgDrag.moved <= 6) {
          const rect = vgSvg.getBoundingClientRect();
          const lx = e.clientX - rect.left, ly = e.clientY - rect.top;
          let best = null, bd = 14;
          VG_AXES.forEach(a => {
            const d = Math.hypot(lx - parseFloat(a.c.getAttribute('cx')), ly - parseFloat(a.c.getAttribute('cy')));
            if (d < bd) { bd = d; best = a; }
          });
          if (best) snapView(best.v);
        }
        vgDrag = null;
      });

      // Tahan dua jari di viewport (Object Mode) membuka menu, seperti tahan layar di timeline
      const dualPtrs = new Map();
      let dualTimer = null, dualOrigin = null, dualCenter = null;
      const dualCancel = () => { if (dualTimer) clearTimeout(dualTimer); dualTimer = null; dualOrigin = null; };
      renderer.domElement.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        dualPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (dualPtrs.size === 2) {
          dualOrigin = new Map([...dualPtrs].map(([id, p]) => [id, { ...p }]));
          const pts = [...dualPtrs.values()];
          dualCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
          dualCancel();
          dualOrigin = new Map([...dualPtrs].map(([id, p]) => [id, { ...p }]));
          dualTimer = setTimeout(() => {
            dualTimer = null;
            if (!dualOrigin || state.interactionMode !== 'object' || ctxOpen) { dualOrigin = null; return; }
            const obj = getSelectedObject();
            dualOrigin = null;
            if (navigator.vibrate) navigator.vibrate(12);
            openContextMenu(dualCenter.x, dualCenter.y);
          }, prefs.ctxHoldMs);
        } else if (dualPtrs.size > 2) {
          dualCancel();
        }
      }, { capture: true });
      renderer.domElement.addEventListener('pointermove', (e) => {
        if (!dualPtrs.has(e.pointerId)) return;
        dualPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (dualOrigin) {
          const o = dualOrigin.get(e.pointerId);
          if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > 12) dualCancel();
        }
      });
      const dualEnd = (e) => {
        dualPtrs.delete(e.pointerId);
        if (dualPtrs.size < 2) dualCancel();
      };
      renderer.domElement.addEventListener('pointerup', dualEnd);
      renderer.domElement.addEventListener('pointercancel', dualEnd);

      // ----------------------------------------------------------------------
      // MENU OUTLINER: klik kanan, dan tahan layar (sentuh) pada baris atau area kosong
      // ----------------------------------------------------------------------
      function outlinerMenuItems(obj) {
        if (!obj) {
          return [
            { label: 'Add Cube', act: () => createMeshObject('cube', { x: 0, y: 0, z: 0 }, false, null, 'Cube') },
            { label: 'Add Light', act: () => createMeshObject('light', { x: 4, y: 5, z: 4 }, false, null, 'Light') },
            { label: 'Add Bone', act: () => createMeshObject('armature', { x: 0, y: 0.2, z: 0 }, false, null, 'Bone') },
            { label: 'Expand all branches', act: () => { state.objects.forEach(o => { o.collapsed = false; }); updateOutliner(); } },
            { label: 'Collapse all branches', act: () => { state.objects.forEach(o => { o.collapsed = true; }); updateOutliner(); } },
            { label: 'Cancel', act: null }
          ];
        }
        const sel = () => selectObject(obj.id);
        const kids = state.objects.filter(c => c.parentId === obj.id);
        const items = [
          { label: 'Select', act: sel },
          { label: 'Focus (Frame)', act: () => { sel(); document.getElementById('btn-frame-selected').click(); } },
          { label: 'Rename', act: () => {
            askText('Rename', obj.name, (n) => { pushHistory(); obj.name = n; updateOutliner(); });
          } },
          { label: 'Duplicate', act: () => { sel(); duplicateSelectedObject(); } },
          { label: obj.visible ? 'Hide' : 'Show', act: () => {
            pushHistory(); obj.visible = !obj.visible; applyShadingToObject(obj); updateOutliner();
          } },
          { label: 'Parent to previous active object', act: () => { sel(); document.getElementById('btn-set-parent').click(); } },
          { label: 'Clear parent', act: () => { sel(); document.getElementById('btn-clear-parent').click(); } }
        ];
        if (kids.length) {
          items.push({ label: 'Select all children', act: () => { kids.forEach(k => { if (k.visible) k.visible = true; }); selectObject(kids[0].id); } });
          items.push({ label: obj.collapsed ? 'Expand branch' : 'Collapse branch', act: () => { obj.collapsed = !obj.collapsed; updateOutliner(); } });
        }
        items.push({ label: 'Delete', act: () => { sel(); deleteSelectedObject(); } });
        items.push({ label: 'Cancel', act: null });
        return items;
      }
      function openOutlinerMenu(x, y, row) {
        const id = row && row.dataset ? row.dataset.objId : null;
        const obj = id ? state.objects.find(o => String(o.id) === id) : null;
        if (navigator.vibrate) navigator.vibrate(12);
        state.mousePos = { x, y };
        showPopupMenu(obj ? obj.name : 'Scene Collection', outlinerMenuItems(obj));
      }
      const outlinerTreeEl = document.getElementById('outliner-tree');
      outlinerTreeEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openOutlinerMenu(e.clientX, e.clientY, e.target.closest('.outliner-row'));
      });
      let olTimer = null, olStart = null, olFired = false;
      const olCancel = () => { if (olTimer) clearTimeout(olTimer); olTimer = null; olStart = null; };
      outlinerTreeEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        olStart = { id: e.pointerId, x: e.clientX, y: e.clientY, row: e.target.closest('.outliner-row') };
        olTimer = setTimeout(() => {
          const st = olStart;
          olTimer = null; olStart = null;
          if (!st) return;
          olFired = true;
          openOutlinerMenu(st.x, st.y, st.row);
        }, prefs.ctxHoldMs);
      });
      outlinerTreeEl.addEventListener('pointermove', (e) => {
        if (olStart && e.pointerId === olStart.id && Math.hypot(e.clientX - olStart.x, e.clientY - olStart.y) > 10) olCancel();
      });
      outlinerTreeEl.addEventListener('pointerup', olCancel);
      outlinerTreeEl.addEventListener('pointercancel', olCancel);
      // Setelah tahan layar, klik pada baris itu tidak ikut memilih objek
      outlinerTreeEl.addEventListener('click', (e) => {
        if (olFired) { olFired = false; e.stopPropagation(); e.preventDefault(); }
      }, { capture: true });

      // Dialog teks dengan gaya yang sama seperti menu popup
      function askText(title, value, onOk) {
        const bd = document.createElement('div');
        bd.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10001;display:flex;align-items:center;justify-content:center;';
        const card = document.createElement('div');
        card.style.cssText = 'background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:6px;padding:12px;width:min(90vw,300px);font:13px sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.6);';
        const head = document.createElement('div');
        head.style.cssText = 'font-weight:700;margin-bottom:8px;';
        head.textContent = title;
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = value;
        inp.style.cssText = 'width:100%;box-sizing:border-box;padding:6px;background:#2a2a2a;color:#eee;border:1px solid #444;border-radius:4px;font:13px sans-serif;';
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px;';
        const mk = (label, primary) => {
          const b = document.createElement('button');
          b.textContent = label;
          b.style.cssText = 'padding:6px 12px;border-radius:4px;border:1px solid #444;font:13px sans-serif;cursor:pointer;background:' + (primary ? '#3d5678' : '#2a2a2a') + ';color:#eee;';
          return b;
        };
        const okBtn = mk('OK', true), noBtn = mk('Cancel', false);
        const close = () => bd.remove();
        const confirm = () => { const v = inp.value.trim(); close(); if (v) onOk(v); };
        okBtn.addEventListener('click', confirm);
        noBtn.addEventListener('click', close);
        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') confirm();
          else if (ev.key === 'Escape') close();
        });
        bd.addEventListener('pointerdown', (ev) => { if (ev.target === bd) close(); });
        row.append(noBtn, okBtn);
        card.append(head, inp, row);
        bd.appendChild(card);
        document.body.appendChild(bd);
        setTimeout(() => { inp.focus(); inp.select(); }, 0);
      }

      // ----- Output: wiring -----
      function updateOutSizeInfo() { const c = readOutCfg(); document.getElementById('out-size-info').textContent = `${c.w} × ${c.h}`; }
      ['out-res-x', 'out-res-y', 'out-scale'].forEach(id => document.getElementById(id).addEventListener('input', updateOutSizeInfo));
      document.getElementById('out-fps').addEventListener('change', (e) => {
        state.fps = Math.max(1, parseInt(e.target.value, 10) || 24);
        e.target.value = state.fps;
        document.getElementById('tl-fps').value = state.fps;
      });
      document.getElementById('tl-fps').addEventListener('change', (e) => { document.getElementById('out-fps').value = state.fps; });
      document.getElementById('btn-download-seq').addEventListener('click', downloadFrameSequence);
      updateOutSizeInfo();

      // Operator Quick Search (F3)
      const qSearchModal = document.getElementById('quick-search-modal');
      const qSearchInput = document.getElementById('qsearch-input');
      const qSearchResults = document.getElementById('qsearch-results');
      const allOperators = [
        { label: 'Import 3D / Rig (.fbx/.glb/.obj/.stl)', act: 'import-model' },
        { label: 'Import Image As Material UV Texture', act: 'import-image-tex' },
        { label: 'Import Image As Reference Plane', act: 'import-image-plane' },
        { label: 'Export Autodesk FBX 7.4 (.fbx)', act: 'export-fbx' },
        { label: 'Export glTF Binary + Rig (.glb)', act: 'export-glb' },
        { label: 'Add Armature Bone (Rig)', act: 'add-armature' },
        { label: 'Bind Rigging + Auto Weights', act: 'bind-rigging' },
        { label: 'Add Suzanne (Monkey)', act: 'add-suzanne' },
        { label: 'Add 3D Mechanical Gear', act: 'add-gear' },
        { label: 'Apply All Transforms (Ctrl+A)', act: 'apply-transforms' },
        { label: 'Render Image (F12)', act: 'render-image' },
        { label: 'Render Animation Sequence', act: 'render-animation' }
      ];

      const EXPORT_FORMATS = {
        glb: { label: 'glTF Binary + Rig (.glb)', ext: '.glb', run: () => exportGLTF(true) },
        gltf: { label: 'glTF JSON (.gltf)', ext: '.gltf', run: () => exportGLTF(false) },
        fbx: { label: 'Autodesk FBX 7.4 (.fbx)', ext: '.fbx', run: () => exportFBX() },
        obj: { label: 'Wavefront OBJ (.obj)', ext: '.obj', run: () => exportWavefrontOBJ() },
        stl: { label: 'STL (.stl)', ext: '.stl', run: () => exportSTL() },
        dae: { label: 'Collada (.dae)', ext: '.dae', run: () => exportColladaDAE() },
        usda: { label: 'USD ASCII (.usda)', ext: '.usda', run: () => exportUSDA() },
        project: { label: 'Project (.blend.json)', ext: '.blend.json', run: () => saveProjectJSON() }
      };
      let lastExportName = 'blender_scene';
      function openExportDialog(fmtKey) {
        const dlg = document.getElementById('export-dialog');
        const sel = document.getElementById('exp-format');
        sel.innerHTML = Object.keys(EXPORT_FORMATS).map(k => `<option value="${k}">${EXPORT_FORMATS[k].label}</option>`).join('');
        sel.value = EXPORT_FORMATS[fmtKey] ? fmtKey : 'glb';
        document.getElementById('exp-name').value = lastExportName;
        document.getElementById('exp-picker-note').textContent = canUseSavePicker()
          ? 'Save location can be chosen.'
          : 'This browser cannot choose a location; the file goes to the Downloads folder.';
        dlg.style.display = 'flex';
      }
      function closeExportDialog() { document.getElementById('export-dialog').style.display = 'none'; }
      async function confirmExport() {
        const fmt = EXPORT_FORMATS[document.getElementById('exp-format').value];
        const base = (document.getElementById('exp-name').value || '').trim().replace(/[\\/:*?"<>|]+/g, '_') || 'blender_scene';
        lastExportName = base;
        const fileName = base + fmt.ext;
        let handle = null;
        if (canUseSavePicker()) {
          try {
            handle = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: fmt.label, accept: { 'application/octet-stream': [fmt.ext] } }] });
          } catch (e) {
            if (e && e.name === 'AbortError') return; // dibatalkan pengguna
            handle = null;
          }
        }
        closeExportDialog();
        pendingExport = { name: fileName, handle };
        setTimeout(() => { if (pendingExport && pendingExport.name === fileName) pendingExport = null; }, 60000);
        try { fmt.run(); }
        catch (e) { console.error(e); pendingExport = null; showToast('Export gagal'); }
      }
      document.getElementById('exp-cancel').addEventListener('click', closeExportDialog);
      document.getElementById('exp-save').addEventListener('click', confirmExport);

      function renderQuickSearchList(query = '') {
        qSearchResults.innerHTML = '';
        allOperators.filter(op => op.label.toLowerCase().includes(query.toLowerCase())).forEach(op => {
          const item = document.createElement('div');
          item.className = 'dropdown-item';
          item.textContent = op.label;
          item.addEventListener('click', () => {
            qSearchModal.classList.remove('open');
            executeAction(op.act);
          });
          qSearchResults.appendChild(item);
        });
      }

      function openQuickSearch() {
        qSearchInput.value = '';
        renderQuickSearchList('');
        qSearchModal.classList.add('open');
        setTimeout(() => qSearchInput.focus(), 50);
      }

      document.getElementById('btn-quick-search').addEventListener('click', openQuickSearch);
      document.getElementById('btn-close-qsearch').addEventListener('click', () => qSearchModal.classList.remove('open'));
      qSearchInput.addEventListener('input', (e) => renderQuickSearchList(e.target.value));

      // MP4 hanya kalau browser bisa merekam H.264 di HP ini; kalau tidak, pakai WebM dan beri tahu
      function pickRecorderType(want) {
        if (typeof MediaRecorder === 'undefined') return null;
        if (want === 'mp4') {
          const mp4 = ['video/mp4;codecs=avc1.42E01E', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
          if (mp4) return { mime: mp4, ext: 'mp4' };
          showToast('MP4 belum didukung HP ini, memakai WebM');
        }
        if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) return { mime: 'video/webm;codecs=vp9', ext: 'webm' };
        return { mime: 'video/webm', ext: 'webm' };
      }
      async function downloadOgvHelper() {
        const cfg = readOutCfg();
        const txt = [
          'Urutan frame sudah diunduh sebagai PNG (' + (animFramesCache.length) + ' frame, ' + cfg.fps + ' fps).',
          'Di PC dengan ffmpeg, jalankan dari folder unduhan:',
          '',
          'ffmpeg -framerate ' + cfg.fps + ' -start_number ' + cfg.start + ' -i ' + cfg.prefix + '_%04d.' + (cfg.format === 'jpeg' ? 'jpg' : 'png') + ' -c:v libtheora -q:v 8 ' + cfg.prefix + '.ogv',
          '',
          'Godot 4 memutar file .ogv secara bawaan (VideoStreamTheora). File WebM juga bisa diputar Godot 4.'
        ].join('\n');
        downloadBlob(new Blob([txt], { type: 'text/plain' }), cfg.prefix + '_ffmpeg.txt');
        await downloadFrameSequence();
      }
      async function downloadAnimationWebm() {
        if (!animFramesCache.length) return;
        const want = document.getElementById('out-video').value;
        if (want === 'ogv') { await downloadOgvHelper(); return; }
        if (typeof MediaRecorder === 'undefined') { showToast('Browser ini tidak mendukung rekaman video'); return; }
        const rt = pickRecorderType(want);
        if (!rt) return;
        showToast('Merekam video...');
        const imgs = await Promise.all(animFramesCache.map(src => new Promise(res => {
          const im = new Image();
          im.onload = () => res(im);
          im.src = src;
        })));
        const cv = document.createElement('canvas');
        cv.width = imgs[0].naturalWidth;
        cv.height = imgs[0].naturalHeight;
        const ctx = cv.getContext('2d');
        const stream = cv.captureStream(readOutCfg().fps);
        const rec = new MediaRecorder(stream, { mimeType: rt.mime });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          const type = rec.mimeType || rt.mime;
          downloadBlob(new Blob(chunks, { type }), `${readOutCfg().prefix}.${rt.ext}`);
          showToast('Video tersimpan');
        };
        rec.start();
        for (const im of imgs) {
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
          await new Promise(r => setTimeout(r, 1000 / readOutCfg().fps));
        }
        rec.stop();
      }

      // =====================================================================
      // VIDEO EDITING (seperti workspace Video Editing di Blender)
      // Layout: File Browser | Preview + Scopes | Properties ; Sequencer (32 channel) ; Side Bar (marker)
      // Strip: gambar, video, audio, render animasi, warna, teks, adjust. Transform, crop, rotasi, speed, volume,
      // transisi, keyframe, slip, snap, marker, waveform, histogram, luma waveform, undo, simpan/muat proyek.
      // =====================================================================
      const seq = { strips: [], files: [], markers: [], snap: true, playhead: 1, selected: null, playing: false, timer: null, nextId: 1, cv: null, ctx: null, tmp: null, busy: false, hist: [], audioCtx: null, audioNodes: [], waveCache: {} };
      const SEQ_PX = 6, SEQ_CH = 32, SEQ_ROW = 40;
      function seqCfg() { const c = readOutCfg(); return { w: c.w, h: c.h, fps: c.fps }; }
      function seqFrameRange() {
        let end = 0;
        seq.strips.forEach(st => { end = Math.max(end, st.start + st.len - 1); });
        return { a: 1, b: Math.max(1, end) };
      }
      function seqSelected() { return seq.strips.find(x => x.id === seq.selected) || null; }
      // ---- undo ----
      function seqSnapshot() {
        return { strips: seq.strips.map(s => Object.assign({}, s, { keys: JSON.parse(JSON.stringify(s.keys || {})), crop: Object.assign({ l: 0, r: 0, t: 0, b: 0 }, s.crop || {}) })), markers: seq.markers.slice(), selected: seq.selected };
      }
      function seqPush() { seq.hist.push(seqSnapshot()); if (seq.hist.length > 80) seq.hist.shift(); }
      function seqUndo() {
        const h = seq.hist.pop();
        if (!h) { showToast('Tidak ada yang bisa di-undo'); return; }
        seq.strips = h.strips.map(s => Object.assign({}, s));
        seq.markers = h.markers.slice();
        seq.selected = h.selected;
        seqRefresh();
      }
      // ---- keyframe ----
      function seqKf(st, prop, local, def) {
        const arr = (st.keys && st.keys[prop]) || [];
        if (!arr.length) return def;
        const s = [...arr].sort((a, b) => a.f - b.f);
        if (local <= s[0].f) return s[0].v;
        if (local >= s[s.length - 1].f) return s[s.length - 1].v;
        for (let i = 0; i < s.length - 1; i++) {
          if (local >= s[i].f && local <= s[i + 1].f) {
            const t = (local - s[i].f) / Math.max(1, s[i + 1].f - s[i].f);
            return s[i].v + (s[i + 1].v - s[i].v) * t;
          }
        }
        return def;
      }
      function seqKeyAdd() {
        const st = seqSelected();
        if (!st) return;
        const local = seq.playhead - st.start;
        if (local < 0 || local >= st.len) { showToast('Playhead harus di dalam strip'); return; }
        seqPush();
        st.keys = st.keys || {};
        const vals = { opacity: st.opacity, px: st.px || 0, py: st.py || 0, sc: st.sc || 1, rot: st.rot || 0 };
        Object.keys(vals).forEach(p => { st.keys[p] = (st.keys[p] || []).filter(k => k.f !== local).concat([{ f: local, v: vals[p] }]); });
        seqRefresh();
        showToast('Keyframe di frame ' + (local + 1));
      }
      function seqKeyClear() { const st = seqSelected(); if (!st) return; seqPush(); st.keys = {}; seqRefresh(); }
      // ---- marker ----
      function seqMarkerToggle() {
        seqPush();
        const f = seq.playhead;
        if (seq.markers.includes(f)) seq.markers = seq.markers.filter(x => x !== f);
        else seq.markers.push(f);
        seq.markers.sort((a, b) => a - b);
        seqRefresh();
      }
      // ---- tambah strip ----
      function seqAddStrip(obj) {
        seqPush();
        const st = Object.assign({ id: seq.nextId++, type: 'color', name: 'Strip', track: 0, start: seq.playhead, len: 48, offset: 0, opacity: 1, fadeIn: 0, fadeOut: 0, tr: 'fade', mute: false, color: '#334455', src: null, srcLen: 0, px: 0, py: 0, sc: 1, rot: 0, crop: { l: 0, r: 0, t: 0, b: 0 }, speed: 1, vol: 1, bright: 1, contr: 1, sat: 1, text: 'Teks', fontSize: 64, fontColor: '#ffffff', keys: {}, missing: false }, obj);
        seq.strips.push(st);
        seq.selected = st.id;
        seqRefresh();
        return st;
      }
      function seqLoadImage(file) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
      function seqLoadVideo(file) {
        return new Promise((res, rej) => {
          const v = document.createElement('video');
          v.muted = true; v.playsInline = true; v.preload = 'auto';
          v.onloadeddata = () => res(v); v.onerror = rej; v.src = URL.createObjectURL(file);
        });
      }
      async function seqLoadAudio(file) {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const buf = await ac.decodeAudioData(await file.arrayBuffer());
        ac.close && ac.close();
        return buf;
      }
      async function seqFillMedia(st, file, kind) {
        const fps = seqCfg().fps;
        if (kind === 'image') { st.src = await seqLoadImage(file); st.srcLen = 0; }
        else if (kind === 'video') { const v = await seqLoadVideo(file); st.src = v; st.srcLen = Math.max(1, Math.round((v.duration || 2) * fps)); }
        else if (kind === 'audio') { st.src = await seqLoadAudio(file); st.srcLen = Math.max(1, Math.round(st.src.duration * fps)); }
        st.missing = false;
      }
      // File Browser: daftar media yang sudah diimpor, klik untuk menaruh ke timeline
      async function seqImportFile(file, kind) {
        try {
          seq.files.push({ name: file.name, kind, file });
          seqPush();
          const st = seqAddStrip({ type: kind, name: file.name, len: 48 });
          await seqFillMedia(st, file, kind);
          if (kind === 'video' || kind === 'audio') st.len = Math.min(st.srcLen, 240);
          seqRefresh();
          showToast('Media ditambahkan');
        } catch (e) { showToast('Gagal memuat file'); }
      }
      async function seqPlaceFile(i) {
        const f = seq.files[i];
        if (!f) return;
        seqPush();
        const st = seqAddStrip({ type: f.kind, name: f.name, len: 48 });
        try {
          await seqFillMedia(st, f.file, f.kind);
          if (f.kind === 'video' || f.kind === 'audio') st.len = Math.min(st.srcLen, 240);
          seqRefresh();
        } catch (e) { showToast('Gagal memuat file'); }
      }
      async function seqAddAnimation() {
        if (!animFramesCache.length) { showToast('Render Animation dulu (Output > Render Animation)'); return; }
        const imgs = await Promise.all(animFramesCache.map(src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.src = src; })));
        seqAddStrip({ type: 'frames', name: 'Animasi', src: imgs, srcLen: imgs.length, len: imgs.length });
      }
      function seqSplit() {
        const st = seqSelected();
        if (!st) return;
        const cut = seq.playhead - st.start;
        if (cut <= 0 || cut >= st.len) { showToast('Letakkan playhead di dalam strip'); return; }
        seqPush();
        const right = Object.assign({}, st, { id: seq.nextId++, start: st.start + cut, len: st.len - cut, offset: st.offset + Math.round(cut * (st.speed || 1)), keys: {} });
        st.len = cut; st.fadeOut = 0;
        seq.strips.push(right);
        seq.selected = right.id;
        seqRefresh();
      }
      function seqDelete() {
        const st = seqSelected();
        if (!st) return;
        seqPush();
        seq.strips = seq.strips.filter(x => x.id !== st.id);
        seq.selected = null;
        seqRefresh();
      }
      // ---- gambar frame ----
      function seqDrawFit(src, W, H, st, local) {
        const sw = src.naturalWidth || src.videoWidth || src.width, sh = src.naturalHeight || src.videoHeight || src.height;
        if (!sw || !sh) return;
        const crop = st.crop || { l: 0, r: 0, t: 0, b: 0 };
        const sx = sw * crop.l, sy = sh * crop.t, cw = sw * (1 - crop.l - crop.r), ch = sh * (1 - crop.t - crop.b);
        const sc = Math.min(W / cw, H / ch) * seqKf(st, 'sc', local, st.sc || 1);
        const px = seqKf(st, 'px', local, st.px || 0), py = seqKf(st, 'py', local, st.py || 0);
        const rot = seqKf(st, 'rot', local, st.rot || 0) * Math.PI / 180;
        const dw = cw * sc, dh = ch * sc;
        seq.ctx.save();
        seq.ctx.translate(W / 2 + px, H / 2 + py);
        seq.ctx.rotate(rot);
        seq.ctx.drawImage(src, sx, sy, cw, ch, -dw / 2, -dh / 2, dw, dh);
        seq.ctx.restore();
      }
      async function seqDrawFrame(f) {
        const c = seqCfg();
        if (!seq.cv || seq.cv.width !== c.w || seq.cv.height !== c.h) {
          seq.cv = document.createElement('canvas'); seq.cv.width = c.w; seq.cv.height = c.h; seq.ctx = seq.cv.getContext('2d');
          seq.tmp = document.createElement('canvas'); seq.tmp.width = c.w; seq.tmp.height = c.h;
        }
        const ctx = seq.ctx;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.w, c.h);
        const act = seq.strips.filter(st => st.type !== 'audio' && !st.mute && f >= st.start && f < st.start + st.len).sort((a, b) => a.track - b.track);
        for (const st of act) {
          const local = f - st.start;
          let tp = 1;
          if (st.fadeIn > 0 && local < st.fadeIn) tp = (local + 1) / st.fadeIn;
          if (st.fadeOut > 0 && local >= st.len - st.fadeOut) tp = Math.min(tp, (st.len - local) / st.fadeOut);
          if (st.type === 'adjust') {
            const a = Math.max(0, Math.min(1, seqKf(st, 'opacity', local, st.opacity) * tp));
            if (a <= 0) continue;
            seq.tmp.getContext('2d').clearRect(0, 0, c.w, c.h);
            seq.tmp.getContext('2d').drawImage(seq.cv, 0, 0);
            ctx.save(); ctx.globalAlpha = a;
            ctx.filter = 'brightness(' + st.bright + ') contrast(' + st.contr + ') saturate(' + st.sat + ')';
            ctx.drawImage(seq.tmp, 0, 0);
            ctx.restore();
            continue;
          }
          const op = Math.max(0, Math.min(1, seqKf(st, 'opacity', local, st.opacity)));
          const alpha = op * ((st.tr === 'wipeL' || st.tr === 'slideR') ? 1 : tp);
          if (alpha <= 0) continue;
          const li = Math.max(0, Math.min(st.srcLen > 0 ? st.srcLen - 1 : 0, Math.round(local * (st.speed || 1)) + st.offset));
          ctx.save();
          ctx.globalAlpha = alpha;
          if (st.tr === 'wipeL' && tp < 1) { ctx.beginPath(); ctx.rect(0, 0, c.w * tp, c.h); ctx.clip(); }
          if (st.tr === 'slideR' && tp < 1) { ctx.translate(c.w * (1 - tp), 0); }
          if (st.type === 'color') { ctx.fillStyle = st.color; ctx.fillRect(0, 0, c.w, c.h); }
          else if (st.type === 'text') {
            ctx.fillStyle = st.fontColor || '#fff';
            ctx.font = (st.fontSize || 64) + 'px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(st.text || '', c.w / 2 + (st.px || 0), c.h / 2 + (st.py || 0));
          }
          else if (st.type === 'image' && st.src) { seqDrawFit(st.src, c.w, c.h, st, local); }
          else if (st.type === 'frames' && st.src && st.src[li]) { seqDrawFit(st.src[li], c.w, c.h, st, local); }
          else if (st.type === 'video' && st.src) {
            const v = st.src;
            if (Math.abs(v.currentTime - li / c.fps) > 0.5 / c.fps) {
              await new Promise(res => { const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); v.currentTime = li / c.fps; setTimeout(done, 400); });
            }
            seqDrawFit(v, c.w, c.h, st, local);
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        return seq.cv;
      }
      // Scopes: histogram dan luma waveform dari hasil preview
      function seqDrawScopes(pv) {
        const hist = document.getElementById('seq-hist'), wave = document.getElementById('seq-wave');
        if (!hist || !wave) return;
        const px = pv.getContext('2d').getImageData(0, 0, pv.width, pv.height).data;
        const bins = new Array(256).fill(0);
        const hc = hist.getContext('2d'), wc = wave.getContext('2d');
        wc.fillStyle = '#000'; wc.fillRect(0, 0, wave.width, wave.height);
        const cols = wave.width;
        for (let y = 0; y < pv.height; y += 2) {
          for (let x = 0; x < pv.width; x += 4) {
            const i = (y * pv.width + x) * 4;
            const l = Math.round(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
            bins[l]++;
            const cx = Math.floor(x / pv.width * cols);
            const cy = wave.height - 1 - Math.round(l / 255 * (wave.height - 1));
            wc.fillStyle = 'rgba(120,255,160,0.25)'; wc.fillRect(cx, cy, 1, 1);
          }
        }
        hc.fillStyle = '#000'; hc.fillRect(0, 0, hist.width, hist.height);
        const mx = Math.max(1, ...bins);
        hc.fillStyle = '#aaa';
        for (let b = 0; b < 256; b++) { const h = bins[b] / mx * (hist.height - 2); hc.fillRect(b * hist.width / 256, hist.height - h, hist.width / 256 + 0.5, h); }
      }
      async function seqShowFrame() {
        const cv = await seqDrawFrame(seq.playhead);
        const pv = document.getElementById('seq-preview');
        if (pv) {
          const ctx = pv.getContext('2d');
          pv.width = 480; pv.height = Math.round(480 * cv.height / cv.width);
          ctx.drawImage(cv, 0, 0, pv.width, pv.height);
          seqDrawScopes(pv);
        }
        document.getElementById('seq-frame').textContent = 'Frame ' + seq.playhead + ' / ' + seqFrameRange().b;
      }
      // ---- audio ----
      function seqScheduleAudio(ac, target, st, from, t0) {
        const fps = seqCfg().fps;
        const src = ac.createBufferSource();
        src.buffer = st.src;
        src.playbackRate.value = st.speed || 1;
        const g = ac.createGain();
        g.gain.value = st.vol == null ? 1 : st.vol;
        src.connect(g); g.connect(target);
        let when = t0 + Math.max(0, (st.start - from) / fps);
        let offSec = st.offset / fps;
        if (st.start < from) { offSec += (from - st.start) / fps; when = t0; }
        const dur = Math.max(0, st.len / fps - Math.max(0, from - st.start) / fps);
        try { src.start(when, offSec, dur); } catch (e) { }
        return src;
      }
