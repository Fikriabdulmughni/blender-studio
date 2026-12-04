      const importFileInput = document.getElementById('import-file-input');
      const importImageInput = document.getElementById('import-image-input');
      let imageImportMode = 'texture';

      function applyImageDataUrlToObject(obj, dataUrl, notify = true) {
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        const img = new Image();
        img.onload = () => {
          const tex = new THREE.Texture(img);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.needsUpdate = true;
          if (obj.pbrMaterial.map) obj.pbrMaterial.map.dispose();
          obj.pbrMaterial.map = tex;
          obj.pbrMaterial.needsUpdate = true;
          obj.customImageDataUrl = dataUrl;
          obj.textureType = 'custom_image';
          if (state.shadingMode === 'solid') setShadingMode('material');
          if (notify) showToast(`Applied Image Texture to ${obj.name}`);
        };
        img.src = dataUrl;
      }

      importImageInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const dataUrl = ev.target.result;
          if (imageImportMode === 'plane') {
            const img = new Image();
            img.onload = () => {
              const aspect = Math.max(0.2, Math.min(5, img.width / Math.max(1, img.height)));
              const planeGeo = new THREE.PlaneGeometry(2.2 * aspect, 2.2, 2, 2);
              const planeObj = createMeshObject('plane', { x: 0, y: 1.2, z: 0 }, false, planeGeo, file.name.replace(/\.[^/.]+$/, ''), '#ffffff');
              applyImageDataUrlToObject(planeObj, dataUrl, true);
            };
            img.src = dataUrl;
          } else {
            let target = getSelectedObject();
            if (!target || target.isLight || target.isEmpty || target.isArmature) {
              target = createMeshObject('plane', { x: 0, y: 1.1, z: 0 }, false, null, 'ImagePlane', '#ffffff');
            }
            pushHistory('Import Image');
            applyImageDataUrlToObject(target, dataUrl, true);
          }
          importImageInput.value = '';
        };
        reader.readAsDataURL(file);
      });

      // FBXLoader memakai sanitizeNodeName (membuang titik: "Cube.001" jadi "Cube001").
      // Nama asli dibaca dari baris Model::... pada FBX ASCII, lalu dicocokkan lewat nama tersanitasi.
      function restoreFbxRawNames(group, buf) {
        let text = '';
        try { text = new TextDecoder('utf-8').decode(new Uint8Array(buf)); } catch (err) { return; }
        if (!/^\s*;\s*FBX/.test(text)) return; // FBX biner: nama tidak diubah
        const queues = new Map();
        const re = /Model:\s*\d+\s*,\s*"Model::([^"]*)"/g;
        let m;
        while ((m = re.exec(text))) {
          const raw = m[1];
          const key = THREE.PropertyBinding.sanitizeNodeName(raw);
          if (!queues.has(key)) queues.set(key, []);
          queues.get(key).push(raw);
        }
        group.traverse(node => {
          if (node === group || !node.name) return;
          const q = queues.get(node.name);
          if (q && q.length) node.name = q.shift();
        });
      }

      importFileInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const primary = files.find(f => /\.(fbx|gltf|glb|blend|obj|stl|dae|json)$/i.test(f.name)) || files[0];
        const ext = primary.name.split('.').pop().toLowerCase();

        try {
          if (ext === 'json') {
            const txt = await primary.text();
            restoreSceneSnapshot(txt);
            showToast('Loaded Project (.blend.json)');
          } else if (ext === 'obj') {
            const txt = await primary.text();
            const group = new THREE.OBJLoader().parse(txt);
            importLoadedGroupWithTransforms(group, primary.name);
          } else if (ext === 'stl') {
            const buf = await primary.arrayBuffer();
            const geo = new THREE.STLLoader().parse(buf);
            const g = new THREE.Group();
            g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial()));
            importLoadedGroupWithTransforms(g, primary.name);
          } else if (ext === 'fbx') {
            const buf = await primary.arrayBuffer();
            const fbxGroup = new THREE.FBXLoader().parse(buf, '');
            restoreFbxRawNames(fbxGroup, buf);
            importLoadedGroupWithTransforms(fbxGroup, primary.name);
          } else if (ext === 'dae') {
            const txt = await primary.text();
            const dae = new THREE.ColladaLoader().parse(txt, '');
            importLoadedGroupWithTransforms(dae.scene, primary.name);
          } else if (ext === 'blend') {
            const buf = new Uint8Array(await primary.arrayBuffer());
            const group = blendToThreeGroup(buf);
            const { skipped, firstError } = group.userData;
            if (!group.children.length && skipped) throw new Error(firstError);
            importLoadedGroupWithTransforms(group, primary.name);
            if (skipped) { console.warn('Objek .blend dilewati:', firstError); showToast(skipped + ' objek dilewati (data mesh di file tidak terbaca)'); }
          } else if (ext === 'gltf' || ext === 'glb') {
            // Resource pendamping (.bin, tekstur) yang ikut dipilih dipetakan lewat nama file.
            // Ini membuat .gltf dengan file terpisah bisa dibaca, bukan hanya .glb atau .gltf embedded.
            const resources = new Map(files.filter(f => f !== primary).map(f => [f.name, f]));
            const createdUrls = [];
            const mgr = new THREE.LoadingManager();
            mgr.setURLModifier((url) => {
              const name = decodeURIComponent(String(url).split('?')[0].split('/').pop());
              const f = resources.get(name);
              if (!f) return url;
              const u = URL.createObjectURL(f);
              createdUrls.push(u);
              return u;
            });
            const loader = new THREE.GLTFLoader(mgr);
            const data = ext === 'gltf' ? await primary.text() : await primary.arrayBuffer();
            loader.parse(data, '', (gltf) => {
              createdUrls.forEach(u => URL.revokeObjectURL(u));
              importLoadedGroupWithTransforms(gltf.scene, primary.name);
            }, (err) => {
              createdUrls.forEach(u => URL.revokeObjectURL(u));
              console.error(err);
              showToast('Failed to parse glTF/GLB: ' + (err && err.message ? err.message : 'file tidak valid'));
            });
          }
        } catch (err) {
          console.error(err);
          showToast('Failed to import 3D file: ' + err.message);
        }
        importFileInput.value = '';
      });

      // ----------------------------------------------------------------------
      // RADIAL PIE MENU (HOLD + DRAG) & CONTEXT MENU
      // ----------------------------------------------------------------------
      const pieOverlay = document.getElementById('radial-pie-overlay');
      const contextMenuEl = document.getElementById('context-floating-menu');
      const holdRipple = document.getElementById('hold-ripple');
      let longPressTimer = null;
      let pointerDownPos = { x: 0, y: 0 };
      let pieCenter = { x: 0, y: 0 };
      let activePieAction = null;

      const PIE_MASTER = [
        { id: 'add-cube', label: 'Add Cube', action: () => createMeshObject('cube') },
        { id: 'add-bone', label: 'Add Bone', action: () => createMeshObject('armature', { x: 0, y: 0.2, z: 0 }) },
        { id: 'edit', label: 'Edit Mode', action: () => setInteractionMode(state.interactionMode === 'edit' ? 'object' : 'edit') },
        { id: 'object', label: 'Object Mode', action: () => setInteractionMode('object') },
        { id: 'sculpt', label: 'Sculpt Mode', action: () => setInteractionMode('sculpt') },
        { id: 'weight', label: 'Weight Paint', action: () => setInteractionMode('weight') },
        { id: 'duplicate', label: 'Duplicate', action: () => duplicateSelectedObject() },
        { id: 'delete', label: 'Delete', action: () => deleteSelectedObject() },
        { id: 'frame', label: 'Frame Selected', action: () => document.getElementById('btn-frame-selected').click() },
        { id: 'apply', label: 'Apply Transforms', action: () => applyAllTransforms() },
        { id: 'smooth', label: 'Shade Smooth', action: () => executeAction('shade-smooth') },
        { id: 'flat', label: 'Shade Flat', action: () => executeAction('shade-flat') },
        { id: 'join', label: 'Join Meshes', action: () => joinVisibleMeshes() },
        { id: 'undo', label: 'Undo', action: () => undoAction() },
        { id: 'redo', label: 'Redo', action: () => redoAction() },
        { id: 'search', label: 'Search (F3)', action: () => openQuickSearch() }
      ];
      const PIE_DEFAULT = ['add-cube', 'add-bone', 'edit', 'weight', 'duplicate', 'delete', 'sculpt', 'search'];
      const prefs = { ctxHoldEnabled: true, ctxHoldMs: 500, pieSel: [...PIE_DEFAULT] };
      let pieItems = [];

      function openRadialPieMenu(cx, cy) {
        pieMenuOpen = true;
        pieCenter = { x: cx, y: cy };
        activePieAction = null;
        pieOverlay.innerHTML = '';
        const radius = 84;
        pieItems.forEach((item, idx) => {
          const rad = THREE.MathUtils.degToRad(item.angle);
          const btn = document.createElement('div');
          btn.className = 'pie-slice-btn';
          btn.dataset.idx = idx;
          btn.textContent = item.label;
          btn.style.left = (cx + Math.cos(rad) * radius) + 'px';
          btn.style.top = (cy + Math.sin(rad) * radius) + 'px';
          pieOverlay.appendChild(btn);
        });
        pieOverlay.classList.add('open');
      }

      function updateRadialPieHover(mx, my) {
        if (!pieMenuOpen) return;
        const dist = Math.hypot(mx - pieCenter.x, my - pieCenter.y);
        const slices = pieOverlay.querySelectorAll('.pie-slice-btn');
        slices.forEach(s => s.classList.remove('highlighted'));
        activePieAction = null;
        if (dist < 22) return;

        const deg = THREE.MathUtils.radToDeg(Math.atan2(my - pieCenter.y, mx - pieCenter.x));
        let bestIdx = 0, bestDiff = 999;
        pieItems.forEach((item, idx) => {
          let diff = Math.abs(deg - item.angle);
          if (diff > 180) diff = 360 - diff;
          if (diff < bestDiff) { bestDiff = diff; bestIdx = idx; }
        });
        slices[bestIdx].classList.add('highlighted');
        activePieAction = pieItems[bestIdx].action;
      }

      function closeRadialPieMenu() {
        if (!pieMenuOpen) return;
        pieMenuOpen = false;
        pieOverlay.classList.remove('open');
        if (activePieAction) activePieAction();
        activePieAction = null;
      }

      function clearLongPressTimer() {
        clearTimeout(longPressTimer);
        longPressTimer = null;
        holdRipple.style.display = 'none';
      }

      renderer.domElement.addEventListener('pointerdown', (e) => {
        extr.swallow = false;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        if (ctxOpen) closeContextMenu();
        if (pieMenuOpen) return;
        if (bvl.on) { bvlPointerDown(e); return; }
        if (extr.on) { extrPointerDown(e); return; }
        if (loopState.on) { loopPointerDown(e); return; }

        if (e.button === 0 && prefs.ctxHoldEnabled && !loopState.on && !extr.on && !bvl.on && !transformControls.dragging && state.interactionMode !== 'sculpt' && state.interactionMode !== 'weight') {
          holdRipple.style.left = e.clientX + 'px';
          holdRipple.style.top = e.clientY + 'px';
          holdRipple.style.display = 'block';
          longPressTimer = setTimeout(() => {
            holdRipple.style.display = 'none';
            ctxJustOpened = true;
            openContextMenu(e.clientX, e.clientY);
          }, prefs.ctxHoldMs);
        }

        if (state.interactionMode === 'sculpt' && e.button === 0) {
          pushHistory('Sculpt Stroke');
          isSculpting = true;
          orbitControls.enabled = false;
          performSculptStroke(e.clientX, e.clientY);
        } else if (state.interactionMode === 'weight' && e.button === 0) {
          pushHistory('Weight Paint');
          isSculpting = true;
          orbitControls.enabled = false;
          performWeightPaintStroke(e.clientX, e.clientY);
        }
      });

      renderer.domElement.addEventListener('pointermove', (e) => {
        state.mousePos = { x: e.clientX, y: e.clientY };
        if (bvl.on) { bvlPointerMove(e); return; }
        if (extr.on) { extrPointerMove(e); return; }
        if (loopState.on) { loopPointerMove(e); return; }
        if (pieMenuOpen) {
          updateRadialPieHover(e.clientX, e.clientY);
          return;
        }
        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 9) {
          clearLongPressTimer();
        }
        if (isSculpting) {
          if (state.interactionMode === 'weight') performWeightPaintStroke(e.clientX, e.clientY);
          else performSculptStroke(e.clientX, e.clientY);
        }
      });

      window.addEventListener('pointerup', (e) => {
        if (extr.swallow) return;
        clearLongPressTimer();
        if (bvl.on) { if (e.target === renderer.domElement && e.pointerId === bvl.pid && e.button === 0) bvlConfirm(); return; }
        if (extr.on) { if (e.target === renderer.domElement && e.pointerId === extr.pid && e.button === 0) extrCommit(); return; }
        if (loopState.on) { if (e.target === renderer.domElement) loopPointerUp(e); return; }
        if (ctxJustOpened) { ctxJustOpened = false; return; }
        if (pieMenuOpen) {
          updateRadialPieHover(e.clientX, e.clientY);
          closeRadialPieMenu();
          orbitControls.enabled = true;
          return;
        }
        if (isSculpting) {
          isSculpting = false;
          orbitControls.enabled = true;
          return;
        }
        // Tap select object or Edit sub-element
        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) < 7 && e.target === renderer.domElement && !transformControls.dragging && !cursorToolOn) {
          if (state.interactionMode === 'edit') {
            pickEditSubElement(e.clientX, e.clientY);
          } else if (state.interactionMode === 'object') {
            const rect = renderer.domElement.getBoundingClientRect();
            const ndc = new THREE.Vector2(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1
            );
            const ray = new THREE.Raycaster();
            ray.setFromCamera(ndc, activeCamera);
            const meshes = state.objects.filter(o => o.visible).map(o => o.mesh);
            const hits = ray.intersectObjects(meshes, false);
            if (hits.length) {
              const found = state.objects.find(o => o.mesh === hits[0].object);
              if (found) selectObject(found.id);
            }
          }
        }
      });

      // ----------------------------------------------------------------------
      // OUTLINER, PROPERTIES SYNC, UV CANVAS & QUICK SEARCH
      // ----------------------------------------------------------------------
      // Posisi scroll yang diinginkan pengguna. Hanya diperbarui saat pengguna sendiri menggeser (sentuh/roda),
      // supaya lompatan akibat isi outliner yang dibangun ulang saat undo tidak ikut tersimpan.
      var olWanted = 0, olUserGesture = false, olUserTimer = null, olHooked = false;
      // Teks "Skin: ..." di viewport mengikuti objek yang ada sekarang, bukan teks sekali saat impor
      function updateSkinHud() {
        const el = document.getElementById('hud-skin-info');
        if (!el) return;
        const skinNow = state.objects.filter(o => o.skin);
        el.textContent = skinNow.length
          ? `Skin: ${skinNow.length} mesh, joint terhubung ${skinNow.reduce((a, o) => a + o.skin.jointObjs.filter(Boolean).length, 0)}/${skinNow.reduce((a, o) => a + o.skin.jointObjs.length, 0)}`
          : '';
      }
      function updateOutliner() {
        if (isRestoringHistory) return; // dibangun sekali di akhir restore, bukan per objek
        const treeEl = document.getElementById('outliner-tree');
        if (treeEl && !olHooked) {
          olHooked = true;
          const mark = () => {
            olUserGesture = true;
            if (olUserTimer) clearTimeout(olUserTimer);
            olUserTimer = setTimeout(() => { olUserGesture = false; }, 1200);
          };
          treeEl.addEventListener('pointerdown', mark, { passive: true });
          treeEl.addEventListener('wheel', mark, { passive: true });
          treeEl.addEventListener('pointerup', mark, { passive: true });
          treeEl.addEventListener('scroll', () => { if (olUserGesture) olWanted = treeEl.scrollTop; }, { passive: true });
        }
        renderOutlinerTree();
        updateSkinHud();
        if (treeEl) {
          treeEl.scrollTop = olWanted;
          requestAnimationFrame(() => { treeEl.scrollTop = olWanted; });
        }
      }
      // Multi-select outliner seperti Blender:
      // klik = pilih satu, Ctrl/Cmd+klik = tambah / buang (objek ini jadi aktif), Shift+klik = rentang.
      // Di layar sentuh: tombol "Select+" menyalakan mode pilih banyak, setiap ketukan menambah / membuang.
      let outlinerSel = new Set();
      let outlinerMultiMode = false;
      let outlinerSelecting = false;
      function outlinerClick(obj, ev) {
        const multi = outlinerMultiMode || ev.ctrlKey || ev.metaKey;
        const ids = state.objects.map(o => o.id);
        const pick = (id) => { outlinerSelecting = true; selectObject(id); outlinerSelecting = false; };
        if (ev.shiftKey && state.selectedId != null) {
          const a = ids.indexOf(state.selectedId), b = ids.indexOf(obj.id);
          if (a >= 0 && b >= 0) {
            const lo = Math.min(a, b), hi = Math.max(a, b);
            for (let i = lo; i <= hi; i++) outlinerSel.add(ids[i]);
          }
          pick(obj.id);
          return;
        }
        if (!multi) { outlinerSel = new Set([obj.id]); pick(obj.id); return; }
        if (outlinerSel.has(obj.id)) {
          outlinerSel.delete(obj.id);
          if (state.selectedId === obj.id) {
            const rest = [...outlinerSel];
            if (rest.length) pick(rest[rest.length - 1]);
          }
          updateOutliner();
        } else {
          outlinerSel.add(obj.id);
          pick(obj.id);
        }
      }
      document.getElementById('outliner-multi-btn').addEventListener('click', (e) => {
        outlinerMultiMode = !outlinerMultiMode;
        e.currentTarget.classList.toggle('active', outlinerMultiMode);
        showToast(outlinerMultiMode ? 'CTRL aktif: ketukan menambah pilihan' : 'CTRL mati');
      });

      // Interaksi outliner ala Godot mobile:
      // - ketuk = pilih (highlight redup)
      // - ketuk lagi pada objek aktif = biru dan langsung ganti nama
      // - tahan (sekitar 0,45 detik) = panel aksi objek
      // - geser objek aktif = biru, lalu lepas di atas objek lain untuk dijadikan anak, atau di luar / header untuk unparented from parent
      let outlinerEdit = null;   // objek yang sedang diganti namanya
      let outlinerDragId = null; // objek yang sedang digeser
      let outlinerTapped = null; // objek yang terakhir diketuk
      function outlinerStartRename(obj) {
        outlinerEdit = obj.id;
        updateOutliner();
        const inp = document.querySelector('#outliner-tree .outliner-row[data-obj-id="' + obj.id + '"] input');
        if (inp) { inp.focus(); inp.select(); }
      }
      function outlinerCommitRename(obj, value, ok) {
        if (outlinerEdit !== obj.id) return;
        outlinerEdit = null;
        if (ok && value.trim()) {
          let nm = value.trim();
          const taken = (n) => state.objects.some(o => o !== obj && o.name === n);
          if (taken(nm)) {
            const base = nm.replace(/\.\d{3}$/, '');
            let i = 1;
            while (taken(base + '.' + String(i).padStart(3, '0'))) i++;
            nm = base + '.' + String(i).padStart(3, '0');
          }
          obj.name = nm;
          syncPropertiesFromSelected();
        }
        updateOutliner();
      }
      function outlinerTap(obj, mods) {
        const ctrl = outlinerMultiMode || mods.ctrlKey || mods.metaKey;
        if (!ctrl && !mods.shiftKey && state.selectedId === obj.id && outlinerTapped === obj.id) {
          outlinerStartRename(obj); // ketukan kedua pada objek aktif: biru dan ganti nama
          return;
        }
        outlinerTapped = obj.id;
        outlinerClick(obj, mods);
        updateOutliner();
      }
      function outlinerHoldMenu(obj, x, y) {
        outlinerSelecting = true; selectObject(obj.id); outlinerSelecting = false;
        outlinerTapped = obj.id;
        state.mousePos = { x, y };
        showPopupMenu(obj.name, [
          { label: 'Rename', act: () => outlinerStartRename(obj) },
          { label: 'Duplicate', act: () => duplicateSelectedObject() },
          { label: 'Delete', act: () => deleteSelectedObject() },
          { label: 'Parent ke sebelumnya', act: () => document.getElementById('btn-set-parent').click() },
          { label: 'Clear parent', act: () => document.getElementById('btn-clear-parent').click() },
          { label: 'Cancel', act: null }
        ]);
      }
      function outlinerDropRowAt(x, y) {
        const el = document.elementFromPoint(x, y);
        return el ? el.closest('#outliner-tree .outliner-row[data-obj-id]') : null;
      }
      function outlinerDrop(obj, x, y) {
        const row = outlinerDropRowAt(x, y);
        if (row) {
          const target = state.objects.find(o => String(o.id) === row.dataset.objId);
          if (!target || target.id === obj.id) return;
          // target tidak boleh keturunan dari objek yang digeser (akan jadi lingkaran)
          let p = target, guard = 0;
          while (p && guard++ < 1000) {
            if (p.id === obj.id) { showToast('Cannot be a child of its own descendant'); return; }
            p = state.objects.find(o => o.id === p.parentId);
          }
          pushHistory('Set Parent');
          target.mesh.attach(obj.mesh);
          obj.parentId = target.id;
          showToast(obj.name + ' became a child of ' + target.name);
          updateOutliner();
          return;
        }
        const el = document.elementFromPoint(x, y);
        if (el && el.closest('#outliner-tree') && obj.parentId) {
          pushHistory('Clear Parent');
          scene.attach(obj.mesh);
          obj.parentId = null;
          showToast(obj.name + ' unparented from parent');
          updateOutliner();
        }
      }
      function outlinerRowPointer(obj, ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        outlinerDragId = null; // sisa status geser dari sentuhan sebelumnya
        const pid = ev.pointerId, sx = ev.clientX, sy = ev.clientY;
        const mods = { ctrlKey: ev.ctrlKey, metaKey: ev.metaKey, shiftKey: ev.shiftKey };
        let mode = 'tap', ghost = null;
        const holdT = setTimeout(() => {
          if (mode !== 'tap') return;
          mode = 'hold';
          if (navigator.vibrate) navigator.vibrate(12);
          outlinerHoldMenu(obj, sx, sy);
        }, 450);
        const endAll = () => {
          clearTimeout(holdT);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onCancel);
          if (ghost) { ghost.remove(); ghost = null; }
          document.querySelectorAll('#outliner-tree .outliner-row.drop').forEach(r => r.classList.remove('drop'));
          const wasDrag = outlinerDragId !== null;
          outlinerDragId = null;
          if (wasDrag) updateOutliner();
        };
        const onMove = (m) => {
          if (m.pointerId !== pid || mode === 'hold') return;
          if (mode === 'tap' && Math.hypot(m.clientX - sx, m.clientY - sy) > 10) {
            clearTimeout(holdT);
            if (obj.id !== state.selectedId) { mode = 'scroll'; return; } // objek lain: biarkan outliner di-scroll
            mode = 'drag';
            outlinerDragId = obj.id;
            updateOutliner();
            ghost = document.createElement('div');
            ghost.textContent = obj.name;
            ghost.style.cssText = 'position:fixed;pointer-events:none;z-index:10050;background:#4772b3;color:#fff;padding:3px 8px;border-radius:4px;font:11px sans-serif;opacity:.9;';
            document.body.appendChild(ghost);
          }
          if (mode !== 'drag') return;
          ghost.style.left = (m.clientX + 14) + 'px';
          ghost.style.top = (m.clientY + 10) + 'px';
          document.querySelectorAll('#outliner-tree .outliner-row.drop').forEach(r => r.classList.remove('drop'));
          const t = outlinerDropRowAt(m.clientX, m.clientY);
          if (t) t.classList.add('drop');
        };
        const onUp = (u) => {
          if (u.pointerId !== pid) return;
          const m = mode;
          endAll();
          if (m === 'drag') outlinerDrop(obj, u.clientX, u.clientY);
          else if (m === 'tap') outlinerTap(obj, mods);
        };
        const onCancel = (c) => { if (c.pointerId === pid) endAll(); };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
      }

      function renderOutlinerTree() {
        refreshSelectionOutlines();
        const tree = document.getElementById('outliner-tree');
        tree.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'outliner-row';
        header.style.fontWeight = '700';
        header.innerHTML = `<span>&#128193; Scene Collection (${state.objects.length})</span>`;
        tree.appendChild(header);

        function renderNode(obj, depth) {
          const kids = state.objects.filter(c => c.parentId === obj.id);
          const row = document.createElement('div');
          const isActive = obj.id === state.selectedId;
          const isMulti = !isActive && outlinerSel.has(obj.id);
          const isBlue = outlinerEdit === obj.id || outlinerDragId === obj.id;
          row.className = 'outliner-row' + (isActive ? (isBlue ? ' editing' : ' selected') : '') + (isMulti ? ' multi' : '');
          if (isActive) row.style.touchAction = 'none'; // objek aktif bisa digeser tanpa men-scroll outliner
          row.dataset.objId = String(obj.id);
          row.style.paddingLeft = (6 + Math.min(depth, 8) * 7) + 'px';
          const icon = obj.isArmature ? '&#129460;' : (obj.isEmpty ? '&#10011;' : (obj.isLight ? '&#128161;' : '&#9635;'));
          const toggle = kids.length
            ? `<span class="outliner-toggle" style="display:inline-block;width:12px;cursor:pointer;">${obj.collapsed ? '&#9656;' : '&#9662;'}</span>`
            : `<span style="display:inline-block;width:12px;"></span>`;
          const nameHtml = outlinerEdit === obj.id
            ? '<input class="outliner-name-input" value="' + escapeHtml(obj.name) + '">'
            : escapeHtml(obj.name);
          row.innerHTML = `
            <span style="white-space: nowrap;">${toggle}${icon} ${nameHtml}</span>
            <span class="eye-btn" style="opacity: ${obj.visible ? 1 : 0.35}; padding: 0 3px; margin-left: 8px;">&#128065;</span>
          `;
          row.addEventListener('click', (ev) => {
            if (ev.target.classList.contains('outliner-toggle')) {
              obj.collapsed = !obj.collapsed;
              updateOutliner();
              return;
            }
            if (ev.target.classList.contains('eye-btn')) {
              obj.visible = !obj.visible;
              applyShadingToObject(obj);
              updateOutliner();
            }
          });
          if (outlinerEdit === obj.id) {
            const inp = row.querySelector('input');
            inp.addEventListener('pointerdown', (e) => e.stopPropagation());
            inp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') { e.preventDefault(); outlinerCommitRename(obj, inp.value, true); }
              else if (e.key === 'Escape') { outlinerCommitRename(obj, inp.value, false); }
            });
            inp.addEventListener('blur', () => outlinerCommitRename(obj, inp.value, true));
          }
          row.addEventListener('pointerdown', (ev) => {
            if (ev.target.closest('.outliner-toggle, .eye-btn, input')) return;
            outlinerRowPointer(obj, ev);
          });
          tree.appendChild(row);
          if (!obj.collapsed) kids.forEach(child => renderNode(child, depth + 1));
        }
        state.objects.filter(o => !o.parentId || !state.objects.some(p => p.id === o.parentId)).forEach(rootObj => renderNode(rootObj, 0));
      }

      function syncPropertiesFromSelected() {
        const obj = getSelectedObject();
        syncCamPanel();
        renderModifierStack();
        const parentSel = document.getElementById('prop-parent-select');
        parentSel.innerHTML = '<option value="">None (Root)</option>';
        state.objects.forEach(o => {
          if (!obj || o.id !== obj.id) {
            const opt = document.createElement('option');
            opt.value = o.id;
            opt.textContent = o.name;
            parentSel.appendChild(opt);
          }
        });

        if (!obj) return;
        document.getElementById('prop-name').value = obj.name;
        parentSel.value = obj.parentId || '';
        document.getElementById('pos-x').value = obj.mesh.position.x.toFixed(2);
        document.getElementById('pos-y').value = obj.mesh.position.y.toFixed(2);
        document.getElementById('pos-z').value = obj.mesh.position.z.toFixed(2);
        { const pr = panelRotDeg(obj); document.getElementById('rot-x').value = Math.round(pr[0]); document.getElementById('rot-y').value = Math.round(pr[1]); document.getElementById('rot-z').value = Math.round(pr[2]); }
        document.getElementById('scl-x').value = obj.mesh.scale.x.toFixed(2);
        document.getElementById('scl-y').value = obj.mesh.scale.y.toFixed(2);
        document.getElementById('scl-z').value = obj.mesh.scale.z.toFixed(2);

        if (!obj.isLight && !obj.isEmpty && !obj.isArmature) {
          document.getElementById('mat-color').value = '#' + obj.pbrMaterial.color.getHexString();
          document.getElementById('mat-metallic').value = obj.pbrMaterial.metalness;
          document.getElementById('mat-roughness').value = obj.pbrMaterial.roughness;
          document.getElementById('mat-emission').value = obj.pbrMaterial.emissiveIntensity;
          document.getElementById('mat-emission-color').value = '#' + obj.pbrMaterial.emissive.getHexString();
          document.getElementById('mat-doublesided').checked = obj.pbrMaterial.side === THREE.DoubleSide;
          document.getElementById('mat-alpha').value = obj.pbrMaterial.opacity;
          if (typeof refreshImgTexUI === 'function') refreshImgTexUI();
          if (typeof refreshSlotUI === 'function') refreshSlotUI();
          toPhysical(obj);
          syncMatExtra(obj.pbrMaterial);
          const vg = obj.meshData && obj.meshData.vertexGroups[0];
          if (vg) document.getElementById('vgroup-info').textContent = `Group: ${vg.name} (${vg.weights.length} verts)`;
        }
      }

      // Outline seperti Blender: objek terpilih oranye, objek aktif lebih terang. Hanya di Object Mode.
      function refreshSelectionOutlines() {
        state.objects.forEach(o => {
          if (o.selOrigin) {
            o.mesh.remove(o.selOrigin);
            o.selOrigin.geometry.dispose();
            o.selOrigin.material.dispose();
            o.selOrigin = null;
          }
          if (o.selOutline) {
            o.mesh.remove(o.selOutline);
            // Geometri yang dipakai bersama dengan mesh objek tidak boleh di-dispose
            if (!o.selOutline.userData.sharedGeom) o.selOutline.geometry.dispose();
            o.selOutline.material.dispose();
            o.selOutline = null;
          }
          if (state.interactionMode !== 'object' || o.isLight || o.isEmpty || o.isArmature || !o.mesh.geometry || !o.visible) return;
          const isAct = o.id === state.selectedId;
          if (!isAct && !outlinerSel.has(o.id)) return;
          // Outline siluet seperti Blender (inverted hull): sisi belakang digeser sedikit ke luar, hanya tepinya yang terlihat
          const srcGeo = o.mesh.geometry;
          const hasNormals = !!srcGeo.attributes.normal;
          const hullGeo = hasNormals ? srcGeo : srcGeo.clone();
          if (!hasNormals) hullGeo.computeVertexNormals();
          const hullMat = new THREE.ShaderMaterial({
            uniforms: {
              color: { value: new THREE.Color((typeof transformControls !== 'undefined' && transformControls.dragging) ? 0xffffff : (isAct ? 0xffaa40 : 0xed5700)) },
              thickness: { value: 0.04 }
            },
            vertexShader: 'uniform float thickness; void main() { vec3 p = position + normal * thickness; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
            fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }',
            side: THREE.BackSide
          });
          const hull = new THREE.Mesh(hullGeo, hullMat);
          hull.userData.sharedGeom = hasNormals;
          hull.renderOrder = 998;
          hull.raycast = () => {};
          o.mesh.add(hull);
          o.selOutline = hull;
          // Titik origin (seperti Blender): titik kecil di posisi origin objek yang terpilih
          const dotGeo = new THREE.BufferGeometry();
          dotGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
          const dot = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: isAct ? 0xffd27a : 0xffaa33, size: 9, sizeAttenuation: false, depthTest: false, transparent: true }));
          dot.renderOrder = 999;
          dot.raycast = () => {};
          o.mesh.add(dot);
          o.selOrigin = dot;
        });
      }

      function updateViewportStats() {
        const obj = getSelectedObject();
        if (obj && isPolyObj(obj)) getPoly(obj);
        document.getElementById('hud-view-label').textContent = `${camViewObj ? 'Camera View: ' + camViewObj.name : (state.isOrtho ? 'User Orthographic' : 'User Perspective')}`;
        document.getElementById('hud-active-obj').textContent = `Active: ${obj ? obj.name : 'None'}`;
        const hud = document.getElementById('hud-mesh-stats');
        if (state.interactionMode === 'edit' && obj && isPolyObj(obj)) {
          // Edit Mode: Vertices sel/total | Edges | Faces sel/total | Triangles (seperti Blender)
          const poly = getPoly(obj);
          const edges = new Set();
          poly.faces.forEach(f => f.forEach((v, i) => { const w = f[(i + 1) % f.length]; edges.add(v < w ? v + ',' + w : w + ',' + v); }));
          const selV = state.editSelection && state.editSelection.vertIndices ? new Set(state.editSelection.vertIndices).size : 0;
          const selF = state.editSelection ? polySelectedFaces(obj).length : 0;
          hud.textContent = `Vertices ${selV}/${poly.verts.length} | Edges ${edges.size} | Faces ${selF}/${poly.faces.length} | Triangles ${poly.toTriangles().length}`;
        } else {
          // Object Mode: Objects dipilih/total | Vertices | Faces | Triangles, dihitung dari semua objek mesh yang tampil
          let v = 0, f = 0, t = 0;
          state.objects.forEach(o => {
            if (!o.visible || !isPolyObj(o)) return;
            const p = getPoly(o);
            if (o.modifiers && o.modifiers.length) {
              // Hitung dari hasil evaluasi stack (yang tampil), bukan base
              const g = o.mesh.geometry;
              v += g.attributes.position.count; t += (g.index ? g.index.count : g.attributes.position.count) / 3;
              f += p.faces.length;
            } else {
              v += p.verts.length; f += p.faces.length; t += p.toTriangles().length;
            }
          });
          const selCount = new Set([...outlinerSel, state.selectedId]).size - (state.selectedId == null ? 1 : 0);
          hud.textContent = `Objects ${selCount}/${state.objects.length} | Vertices ${v} | Faces ${f} | Triangles ${t}`;
        }
      }

      // ---------- UV Editor (gaya Blender): pilih, pindah, putar, balik, skala, dan proyeksi ----------
      const uvEd = { mode: 'vertex', sel: new Set(), drag: null, objId: null, zoom: 1, pan: [0, 0], bg: null, bgAlpha: 0.5, stretch: false, sync: true };

      function uvDefault(p) { return [(p[0] + p[2]) * 0.5 + 0.5, p[1] * 0.5 + 0.5]; }
      function uvAt(poly, fi, k) {
        const f = poly.faceUV[fi];
        if (f && f[k]) return [f[k][0], f[k][1]];
        return uvDefault(poly.verts[poly.faces[fi][k]]);
      }
      function uvEnsure(poly, fi) {
        if (!poly.faceUV[fi]) poly.faceUV[fi] = poly.faces[fi].map((_, k) => uvAt(poly, fi, k));
        return poly.faceUV[fi];
      }
      function uvEditObj() {
        const o = getSelectedObject();
        if (!o || o.isLight || o.isEmpty || o.isArmature || !o.mesh) return null;
        return o;
      }
      function uvSelKeys(poly) {
        // hanya pilihan yang masih ada (topologi bisa berubah)
        const out = [];
        for (const key of uvEd.sel) { const [fi, k] = key.split(':').map(Number); if (poly.faces[fi] && k < poly.faces[fi].length) out.push([fi, k]); }
        return out;
      }

      function uvToCanvas(canvas, u, v) {
        const S = Math.min(canvas.width, canvas.height) * 0.86 * uvEd.zoom;
        const ox = canvas.width * 0.5 - S * 0.5 + uvEd.pan[0] * S, oy = canvas.height * 0.5 - S * 0.5 + uvEd.pan[1] * S;
        return [ox + u * S, oy + (1 - v) * S, S];
      }
      function uvFromCanvas(canvas, x, y) {
        const [, , S] = uvToCanvas(canvas, 0, 0);
        const ox = canvas.width * 0.5 - S * 0.5 + uvEd.pan[0] * S, oy = canvas.height * 0.5 - S * 0.5 + uvEd.pan[1] * S;
        return [(x - ox) / S, 1 - (y - oy) / S];
      }

      function drawUVPreview() {
        const canvas = document.getElementById('uv-preview-canvas');
        if (!canvas) return;
        const dpr = window.devicePixelRatio || 1;
        const cw = Math.max(200, Math.round(canvas.clientWidth * dpr)), ch = Math.max(200, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, cw, ch);
        ctx.fillStyle = '#171717'; ctx.fillRect(0, 0, cw, ch);
        // area 0..1
        const [x0, y1, S] = uvToCanvas(canvas, 0, 0);
        const [x1, y0] = uvToCanvas(canvas, 1, 1);
        ctx.fillStyle = '#1f1f1f'; ctx.fillRect(x0, y0, S, S);
        if (uvEd.bg && uvEd.bg.complete && uvEd.bg.naturalWidth) {
          // gambar latar: sisi terpanjang pas 0..1, dengan rasio asli, pojok kiri atas di (0,1)
          const a = uvEd.bg.naturalWidth / uvEd.bg.naturalHeight;
          const bw = a >= 1 ? S : S * a, bh = a >= 1 ? S / a : S;
          ctx.globalAlpha = uvEd.bgAlpha;
          ctx.drawImage(uvEd.bg, x0, y0, bw, bh);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = '#2d2d2d'; ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const t = i / 4;
          ctx.beginPath(); ctx.moveTo(x0 + t * S, y0); ctx.lineTo(x0 + t * S, y0 + S); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x0, y0 + t * S); ctx.lineTo(x0 + S, y0 + t * S); ctx.stroke();
        }
        ctx.strokeStyle = '#555'; ctx.strokeRect(x0, y0, S, S);
        const o = uvEditObj();
        if (!o) { ctx.fillStyle = '#888'; ctx.font = (12 * dpr) + 'px sans-serif'; ctx.fillText('Select a mesh object', 12 * dpr, 24 * dpr); return; }
        const poly = getPoly(o);
        if (uvEd.objId !== o.id) {
          uvEd.objId = o.id; uvEd.sel.clear();
          uvFitView(); // objek baru: pusatkan dan perbesar semua pulau UV
          return;
        }
        if (uvEd.sync) uvEd.sel = uvSelFromMesh(poly, o);
        const selSet = new Set(uvEd.sel);
        const stretchCol = uvEd.stretch ? uvStretchColors(poly) : null;
        // isi face (transparan) dan tepi
        poly.faces.forEach((f, fi) => {
          const pts = f.map((_, k) => { const [u, v] = uvAt(poly, fi, k); return uvToCanvas(canvas, u, v); });
          ctx.beginPath();
          pts.forEach((q, k) => (k === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
          ctx.closePath();
          const faceSel = f.every((_, k) => selSet.has(fi + ':' + k));
          ctx.fillStyle = faceSel ? 'rgba(249,115,22,0.22)' : (stretchCol ? stretchCol[fi] : 'rgba(96,165,250,0.10)');
          ctx.fill();
          ctx.strokeStyle = faceSel ? '#f97316' : '#60a5fa';
          ctx.lineWidth = 1.2 * dpr;
          ctx.stroke();
        });
        // seam (garis merah) seperti Blender
        if (poly.seams && poly.seams.size) {
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5 * dpr;
          poly.faces.forEach((f, fi) => uvEdgeList(poly, fi).forEach(([key, a, b]) => {
            if (!poly.seams.has(key)) return;
            const p = uvToCanvas(canvas, ...uvAt(poly, fi, a)), q = uvToCanvas(canvas, ...uvAt(poly, fi, b));
            ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          }));
        }
        // titik UV terpilih
        poly.faces.forEach((f, fi) => f.forEach((_, k) => {
          if (!selSet.has(fi + ':' + k)) return;
          const [u, v] = uvAt(poly, fi, k); const q = uvToCanvas(canvas, u, v);
          ctx.beginPath(); ctx.arc(q[0], q[1], 4 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15'; ctx.fill();
        }));
        document.getElementById('uv-mode-vert').classList.toggle('active', uvEd.mode === 'vertex');
        document.getElementById('uv-mode-face').classList.toggle('active', uvEd.mode === 'face');
      }

      // Pilih titik UV terdekat (dalam 16 px) atau face yang memuat titik ketuk
      function uvPick(canvas, x, y, poly) {
        const dpr = window.devicePixelRatio || 1;
        if (uvEd.mode === 'vertex') {
          let best = null, bd = (16 * dpr) ** 2;
          poly.faces.forEach((f, fi) => f.forEach((_, k) => {
            const [u, v] = uvAt(poly, fi, k); const q = uvToCanvas(canvas, u, v);
            const d = (q[0] - x) ** 2 + (q[1] - y) ** 2;
            if (d < bd) { bd = d; best = [fi, k]; }
          }));
          return best ? [[best[0] + ':' + best[1]]] : null;
        }
        const [u, v] = uvFromCanvas(canvas, x, y);
        for (let fi = 0; fi < poly.faces.length; fi++) {
          const n = poly.faces[fi].length;
          const P = poly.faces[fi].map((_, k) => uvAt(poly, fi, k));
          let inside = false;
          for (let i = 0, j = n - 1; i < n; j = i++) {
            const [xi, yi] = P[i], [xj, yj] = P[j];
            if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
          }
          if (inside) return [poly.faces[fi].map((_, k) => fi + ':' + k)];
        }
        return null;
      }

      function uvMoveSelection(poly, du, dv) {
        for (const [fi, k] of uvSelKeys(poly)) {
          const f = uvEnsure(poly, fi);
          f[k] = [f[k][0] + du, f[k][1] + dv];
        }
      }
      function uvSelCenter(poly) {
        const keys = uvSelKeys(poly); if (!keys.length) return null;
        let su = 0, sv = 0;
        keys.forEach(([fi, k]) => { const [u, v] = uvAt(poly, fi, k); su += u; sv += v; });
        return [su / keys.length, sv / keys.length];
      }
      function uvTransform(fn) {
        const o = uvEditObj(); if (!o) return;
        const poly = getPoly(o);
        const keys = uvSelKeys(poly); if (!keys.length) { showToast('Select UVs first'); return; }
        pushHistory('UV Edit');
        const c = uvSelCenter(poly);
        for (const [fi, k] of keys) {
          const f = uvEnsure(poly, fi);
          const [u, v] = f[k];
          f[k] = fn(u - c[0], v - c[1]).map((x, i) => x + c[i]);
        }
        syncPolyToGeometry(o);
        drawUVPreview();
      }

      // Proyeksi UV (Planar, Cylindrical, Spherical, Smart) dari posisi vertex, dinormalisasi ke 0..1
      function uvProject(mode) {
        const o = uvEditObj(); if (!o) return;
        const poly = getPoly(o);
        pushHistory('UV Edit');
        let mnx = Infinity, mny = Infinity, mnz = Infinity, mxx = -Infinity, mxy = -Infinity, mxz = -Infinity;
        poly.verts.forEach(p => { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); mnz = Math.min(mnz, p[2]); mxz = Math.max(mxz, p[2]); });
        const rx = (mxx - mnx) || 1, ry = (mxy - mny) || 1, rz = (mxz - mnz) || 1;
        const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = (mnz + mxz) / 2;
        const R = Math.max(rx, ry, rz) / 2 || 1;
        poly.faces.forEach((f, fi) => {
          let nrm = [0, 0, 0];
          if (mode === 'smart') {
            const a = poly.verts[f[0]], b = poly.verts[f[1]], c = poly.verts[f[2]];
            const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          }
          poly.faceUV[fi] = f.map(vi => {
            const p = poly.verts[vi];
            if (mode === 'planar') return [(p[0] - mnx) / rx, (p[2] - mnz) / rz];
            if (mode === 'cylinder') return [Math.atan2(p[2] - cz, p[0] - cx) / (2 * Math.PI) + 0.5, (p[1] - mny) / ry];
            if (mode === 'sphere') {
              const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz; const r = Math.hypot(x, y, z) || 1;
              return [Math.atan2(z, x) / (2 * Math.PI) + 0.5, Math.asin(Math.max(-1, Math.min(1, y / r))) / Math.PI + 0.5];
            }
            // smart: proyeksi box sesuai sumbu normal dominan
            const ax = Math.abs(nrm[0]), ay = Math.abs(nrm[1]), az = Math.abs(nrm[2]);
            if (ax >= ay && ax >= az) return [(p[2] - mnz) / rz, (p[1] - mny) / ry];
            if (ay >= az) return [(p[0] - mnx) / rx, (p[2] - mnz) / rz];
            return [(p[0] - mnx) / rx, (p[1] - mny) / ry];
          });
        });
        syncPolyToGeometry(o);
        uvEd.sel.clear();
        drawUVPreview();
        showToast('UV: ' + mode);
      }

      (function bindUVEditor() {
        const canvas = document.getElementById('uv-preview-canvas');
        if (!canvas) return;
        canvas.addEventListener('pointerdown', (e) => {
          if (uvPointerDown(e)) return;
          const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
          const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
          uvEd.drag = { x0: x, y0: y, x, y, moved: false, started: false };
          canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', (e) => {
          if (uvPointerMove(e)) return;
          if (!uvEd.drag) return;
          const o = uvEditObj(); if (!o) return;
          const poly = getPoly(o);
          const r = canvas.getBoundingClientRect();
          const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
          const d = uvEd.drag;
          if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 6) return;
          d.moved = true;
          if (uvSelKeys(poly).length === 0) return;
          if (!d.started) { pushHistory('UV Edit'); d.started = true; }
          const [u0, v0] = uvFromCanvas(canvas, d.x, d.y), [u1, v1] = uvFromCanvas(canvas, x, y);
          uvMoveSelection(poly, u1 - u0, v1 - v0);
          d.x = x; d.y = y;
          drawUVPreview();
        });
        const finish = (e) => {
          if (uvPointerUp(e)) return;
          if (!uvEd.drag) return;
          const d = uvEd.drag; uvEd.drag = null;
          const o = uvEditObj(); if (!o) return;
          const poly = getPoly(o);
          if (d.moved) {
            if (d.started) syncPolyToGeometry(o);
            drawUVPreview();
            return;
          }
          // ketuk: pilih
          const r = canvas.getBoundingClientRect();
          const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
          const hit = uvPick(canvas, x, y, poly);
          if (!hit) { uvEd.sel.clear(); }
          else {
            const keys = hit[0];
            const allIn = keys.every(k => uvEd.sel.has(k));
            if (e.shiftKey || (window.__uvAdd)) { keys.forEach(k => (allIn ? uvEd.sel.delete(k) : uvEd.sel.add(k))); }
            else { uvEd.sel = new Set(keys); }
          }
          const oo = uvEditObj(); if (oo) uvSyncOut(oo, getPoly(oo));
          drawUVPreview();
        };
        canvas.addEventListener('pointerup', finish);
        canvas.addEventListener('pointercancel', (e) => { uvPtrs.delete(e.pointerId); if (!uvPtrs.size) uvGesture = null; uvEd.drag = null; });
      })();

      // Sinkron: sudut UV yang vertex-nya terpilih di 3D
      function uvSelFromMesh(poly, o) {
        const out = new Set();
        const es = state.editSelection;
        if (!es || es.objId !== o.id) return out;
        const vs = new Set(es.vertIndices);
        poly.faces.forEach((f, fi) => f.forEach((vi, k) => { if (vs.has(vi)) out.add(fi + ':' + k); }));
        return out;
      }
      // Sinkron: vertex 3D = vertex dari sudut UV yang terpilih
      function uvSyncOut(o, poly) {
        if (!uvEd.sync) return;
        const vs = new Set();
        uvSelKeys(poly).forEach(([fi, k]) => vs.add(poly.faces[fi][k]));
        if (!state.editSelection || state.editSelection.objId !== o.id) {
          state.editSelection = { objId: o.id, vertIndices: [], faceIndices: [], poly: true };
        }
        state.editSelection.vertIndices = [...vs];
        state.editSelection.poly = true;
        if (state.interactionMode === 'edit') updateEditSelectionVisuals();
      }

      // Tepi face sebagai [kunci 3D, sudut awal, sudut akhir]
      function uvEdgeList(poly, fi) {
        const f = poly.faces[fi], n = f.length;
        return f.map((vi, k) => {
          const vj = f[(k + 1) % n];
          return [vi < vj ? vi + '|' + vj : vj + '|' + vi, k, (k + 1) % n];
        });
      }
      // Warna stretch: biru = terlalu kecil, hijau = pas, merah = terlalu besar (dibanding median)
      function uvStretchColors(poly) {
        const raw = poly.faces.map((f, fi) => {
          let a3 = 0;
          for (let k = 1; k < f.length - 1; k++) {
            const p0 = poly.verts[f[0]], p1 = poly.verts[f[k]], p2 = poly.verts[f[k + 1]];
            const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
            const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
            a3 += 0.5 * Math.hypot(cx, cy, cz);
          }
          const P = f.map((_, k) => uvAt(poly, fi, k));
          let au = 0;
          for (let k = 0; k < P.length; k++) { const [x0, y0] = P[k], [x1, y1] = P[(k + 1) % P.length]; au += x0 * y1 - x1 * y0; }
          au = Math.abs(au) / 2;
          return a3 > 1e-12 ? Math.sqrt(au / a3) : null;
        });
        const vals = raw.filter(x => x !== null).sort((a, b) => a - b);
        const med = vals.length ? vals[vals.length >> 1] : 1;
        const lerp = (a, b, t) => a + (b - a) * t;
        return raw.map(r => {
          if (r === null) return 'rgba(96,165,250,0.10)';
          const d = Math.log2(Math.max(r / (med || 1), 1e-4));
          const t = Math.min(1, Math.max(0, (d + 1) / 2));
          const blue = [59, 130, 246], green = [34, 197, 94], red = [239, 68, 68];
          const c = t < 0.5 ? [0, 1, 2].map(i => lerp(blue[i], green[i], t * 2)) : [0, 1, 2].map(i => lerp(green[i], red[i], (t - 0.5) * 2));
          return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0.45)`;
        });
      }

      (function bindUVSeams() {
        const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        const edgesOfSel = (poly) => {
          const sel = new Set(uvEd.sel), out = [];
          poly.faces.forEach((f, fi) => uvEdgeList(poly, fi).forEach(([key, a, b]) => {
            if (sel.has(fi + ':' + a) && sel.has(fi + ':' + b)) out.push(key);
          }));
          return out;
        };
        on('uv-seam-mark', () => {
          const o = uvEditObj(); if (!o) return;
          const poly = getPoly(o);
          const keys = edgesOfSel(poly);
          if (!keys.length) { showToast('Select two corners of one edge first'); return; }
          pushHistory('Mark Seam');
          poly.seams = poly.seams || new Set();
          keys.forEach(k => poly.seams.add(k));
          showToast('Seam: ' + keys.length + ' edge');
          refreshSeamOverlay(o);
          drawUVPreview();
        });
        on('uv-seam-clear', () => {
          const o = uvEditObj(); if (!o) return;
          const poly = getPoly(o);
          if (!poly.seams) return;
          const keys = edgesOfSel(poly);
          if (!keys.length) return;
          pushHistory('Clear Seam');
          keys.forEach(k => poly.seams.delete(k));
          refreshSeamOverlay(o);
          drawUVPreview();
        });
        on('uv-sync', () => {
          uvEd.sync = !uvEd.sync;
          document.getElementById('uv-sync').classList.toggle('active', uvEd.sync);
          if (!uvEd.sync) { uvEd.sel = new Set(uvEd.sel); }
          if (uvEd.sync) { const o = uvEditObj(); if (o) uvEd.sel = uvSelFromMesh(getPoly(o), o); }
          drawUVPreview();
        });
        on('uv-stretch', () => {
          uvEd.stretch = !uvEd.stretch;
          document.getElementById('uv-stretch').classList.toggle('active', uvEd.stretch);
          drawUVPreview();
        });
      })();

      // ----- zoom & pan UV seperti Blender: scroll/pinch untuk zoom, tengah-drag atau dua jari untuk geser -----
      const uvPtrs = new Map();
