      function geDraw() {
        if (!GE.open) return;
        const { w, h } = geSize();
        const dpr = window.devicePixelRatio || 1;
        if (geCanvas.width !== Math.round(w * dpr) || geCanvas.height !== Math.round(h * dpr)) { geCanvas.width = Math.round(w * dpr); geCanvas.height = Math.round(h * dpr); }
        const c = geCtx;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.fillStyle = '#1d1d1d'; c.fillRect(0, 0, w, h);
        c.font = '10px sans-serif'; c.textBaseline = 'top';
        const fs = tlNiceStep(GE.f1 - GE.f0);
        c.strokeStyle = '#2f2f2f'; c.lineWidth = 1; c.fillStyle = '#777';
        for (let f = Math.ceil(GE.f0 / fs) * fs; f <= GE.f1; f += fs) { const x = Math.round(geX(f)) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.fillText(String(f), x + 2, h - 12); }
        const vs = geNice(GE.v1 - GE.v0);
        for (let v = Math.ceil(GE.v0 / vs) * vs; v <= GE.v1; v += vs) { const y = Math.round(geY(v)) + 0.5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.fillText(String(Number(v.toFixed(3))), 3, y + 2); }
        c.strokeStyle = '#555'; const z = Math.round(geY(0)) + 0.5; c.beginPath(); c.moveTo(0, z); c.lineTo(w, z); c.stroke();
        geTracks().forEach(({ j, track }) => {
          c.strokeStyle = GE_COL[j]; c.lineWidth = 1.6; c.beginPath();
          for (let x = 0; x <= w; x += 2) { const v = sampleKeyTrack(track, geFr(x))[j]; const y = geY(v); if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
          c.stroke();
        });
        GE.sel.forEach((set, kf) => set.forEach(j => {
          if (!kf.hl || !kf.hr) return;
          const px = geX(kf.frame), py = geY(kf.v[j]);
          c.strokeStyle = '#ddd'; c.lineWidth = 1;
          [kf.hl[j], kf.hr[j]].forEach(hd => {
            const hx = geX(kf.frame + hd[0]), hy = geY(kf.v[j] + hd[1]);
            c.beginPath(); c.moveTo(px, py); c.lineTo(hx, hy); c.stroke();
            c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 3.5, 0, Math.PI * 2); c.fill();
          });
        }));
        gePoints().forEach(p => {
          const sel = geIsSel(p.kf, p.j);
          c.fillStyle = sel ? '#fff' : GE_COL[p.j];
          c.beginPath(); c.arc(geX(p.kf.frame), geY(p.kf.v[p.j]), sel ? 5.5 : 4, 0, Math.PI * 2); c.fill();
        });
        const ph = Math.round(geX(state.currentFrame)) + 0.5;
        c.strokeStyle = '#ff8c1a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ph, 0); c.lineTo(ph, h); c.stroke();
        const o = geObj();
        document.getElementById('ge-info').textContent = o ? `${o.name} · ${GE.sel.size} key dipilih` : 'Select an object first';
      }
      function geHome() {
        const pts = gePoints();
        let f0 = 1, f1 = 120, v0 = -1, v1 = 2;
        if (pts.length) {
          f0 = Math.min(...pts.map(p => p.kf.frame)); f1 = Math.max(...pts.map(p => p.kf.frame));
          v0 = Math.min(...pts.map(p => p.kf.v[p.j])); v1 = Math.max(...pts.map(p => p.kf.v[p.j]));
        }
        const fp = Math.max(5, (f1 - f0) * 0.12);
        GE.f0 = f0 - fp; GE.f1 = f1 + fp;
        const vp = Math.max(0.25, (v1 - v0) * 0.15);
        GE.v0 = v0 - vp; GE.v1 = v1 + vp;
        geDraw();
      }
      function geZoom(s, fx, vy) {
        GE.f0 = fx - (fx - GE.f0) * s; GE.f1 = fx + (GE.f1 - fx) * s;
        GE.v0 = vy - (vy - GE.v0) * s; GE.v1 = vy + (GE.v1 - vy) * s;
      }
      // Handle kiri/kanan dipasangkan: Aligned mengikuti arah handle yang digeser
      function mirrorHandle(kf, j, side) {
        if (kf.ht !== 'aligned' || !kf.hl || !kf.hr) return;
        const src = side < 0 ? kf.hl[j] : kf.hr[j];
        const dstArr = side < 0 ? kf.hr : kf.hl;
        const lt = Math.hypot(src[0], src[1]);
        const lo = Math.hypot(dstArr[j][0], dstArr[j][1]);
        if (lt < 1e-9) return;
        dstArr[j] = [-src[0] / lt * lo, -src[1] / lt * lo];
      }
      function afterGeEdit() {
        const o = geObj();
        if (o && o.keyframes) o.keyframes.sort((a, b) => a.frame - b.frame);
        evaluateKeyframesAtFrame(state.currentFrame);
        renderTimelineVisuals();
        geDraw();
      }
      // Terapkan satu properti keyframe (interp / ease / ht) ke keyframe terpilih
      function applyKeyStyle(prop, value, kfs) {
        const list = kfs || [...kfSel].map(id => keyFromId(id)).filter(Boolean).map(r => r.kf);
        if (!list.length) { showToast('Select keyframes first'); return; }
        pushHistory('Keyframe Style');
        list.forEach(kf => { kf[prop] = value; });
        evaluateKeyframesAtFrame(state.currentFrame);
        renderTimelineVisuals();
        geDraw();
        showToast(`${prop}: ${value}`);
      }
      // Menu Keyframe: Interpolasi / Easing / Handle (dipakai timeline dan Graph Editor)
      function keyStyleMenu(applyFn, x, y, kfs) {
        const cancel = { label: 'Cancel', act: null };
        const sub = (title, list) => { state.mousePos = { x, y }; showPopupMenu(title, list.concat([cancel])); };
        state.mousePos = { x, y };
        showPopupMenu('Keyframe', [
          { label: 'Interpolasi ▸', act: () => sub('Interpolasi', INTERP_MODES_ALL.map(([v, l]) => ({ label: l, act: () => applyFn('interp', v, kfs) }))) },
          { label: 'Easing ▸', act: () => sub('Easing', EASE_MODES.map(([v, l]) => ({ label: l, act: () => applyFn('ease', v, kfs) }))) },
          { label: 'Handle ▸', act: () => sub('Handle', HANDLE_TYPES.map(([v, l]) => ({ label: l, act: () => applyFn('ht', v, kfs) }))) },
          cancel
        ]);
      }
      function openGraph() {
        GE.open = true;
        document.getElementById('graph-editor').style.display = 'flex';
        requestAnimationFrame(() => geHome());
      }
      function closeGraph() {
        GE.open = false; GE.drag = null; GE.ptrs.clear(); GE.pinch = null;
        document.getElementById('graph-editor').style.display = 'none';
        renderTimelineVisuals();
      }
      geCanvas.addEventListener('pointerdown', (e) => {
        geCanvas.setPointerCapture(e.pointerId);
        GE.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const r = geCanvas.getBoundingClientRect();
        if (GE.ptrs.size >= 2) {
          const [a, b] = [...GE.ptrs.values()];
          GE.drag = null;
          GE.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, fm: geFr((a.x + b.x) / 2 - r.left), vm: geVal((a.y + b.y) / 2 - r.top), f0: GE.f0, f1: GE.f1, v0: GE.v0, v1: GE.v1 };
          return;
        }
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const hit = gePick(x, y);
        const base = { px: e.clientX, py: e.clientY, moved: false };
        if (hit && hit.type === 'handle') {
          if (!['free', 'aligned'].includes(hit.kf.ht)) hit.kf.ht = 'aligned';
          GE.drag = { ...base, type: 'handle', kf: hit.kf, j: hit.j, side: hit.side };
        } else if (hit) {
          const isSel = geIsSel(hit.kf, hit.j);
          if (e.shiftKey) {
            if (isSel) { geRemoveSel(hit.kf, hit.j); GE.drag = null; } else { geAddSel(hit.kf, hit.j); GE.drag = null; }
          } else {
            if (!isSel) { GE.sel.clear(); geAddSel(hit.kf, hit.j); }
            const items = geSelItems().map(it => ({ kf: it.kf, j: it.j, v0: it.kf.v[it.j] }));
            const kfs = [...new Set(items.map(it => it.kf))].map(kf => ({ kf, f0: kf.frame }));
            GE.drag = { ...base, type: 'pts', items, kfs };
          }
        } else {
          GE.drag = { ...base, type: 'pan', f0: GE.f0, f1: GE.f1, v0: GE.v0, v1: GE.v1 };
        }
        geDraw();
      });
      geCanvas.addEventListener('pointermove', (e) => {
        if (GE.ptrs.has(e.pointerId)) GE.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (GE.pinch && GE.ptrs.size >= 2) {
          const [a, b] = [...GE.ptrs.values()];
          const s2 = GE.pinch.d0 / (Math.hypot(a.x - b.x, a.y - b.y) || 1);
          const p = GE.pinch;
          GE.f0 = p.fm - (p.fm - p.f0) * s2; GE.f1 = p.fm + (p.f1 - p.fm) * s2;
          GE.v0 = p.vm - (p.vm - p.v0) * s2; GE.v1 = p.vm + (p.v1 - p.vm) * s2;
          geDraw();
          return;
        }
        const d = GE.drag;
        if (!d) return;
        const dx = e.clientX - d.px, dy = e.clientY - d.py;
        if (!d.moved && Math.hypot(dx, dy) < 4) return;
        const { w, h } = geSize();
        if (!d.moved) {
          d.moved = true;
          if (d.type === 'pts') pushHistory('Move Keyframes');
          if (d.type === 'handle') pushHistory('Handle');
        }
        if (d.type === 'pan') {
          const sf = d.f1 - d.f0, sv = d.v1 - d.v0;
          GE.f0 = d.f0 - dx / w * sf; GE.f1 = d.f1 - dx / w * sf;
          GE.v0 = d.v0 + dy / h * sv; GE.v1 = d.v1 + dy / h * sv;
          geDraw();
          return;
        }
        if (d.type === 'pts') {
          const dfr = Math.round(dx / w * (GE.f1 - GE.f0));
          const dv = -dy / h * (GE.v1 - GE.v0);
          d.kfs.forEach(o2 => { o2.kf.frame = Math.max(1, o2.f0 + dfr); });
          d.items.forEach(it => { it.kf.v[it.j] = it.v0 + dv; });
        } else if (d.type === 'handle') {
          const r = geCanvas.getBoundingClientRect();
          const f = geFr(e.clientX - r.left), v = geVal(e.clientY - r.top);
          const kf = d.kf, j = d.j, o2 = geObj();
          const track = o2 ? o2.keyframes.filter(k => k.c === kf.c) : [kf];
          const idx = track.indexOf(kf);
          const prevF = idx > 0 ? track[idx - 1].frame : kf.frame - 1e9;
          const nextF = idx < track.length - 1 ? track[idx + 1].frame : kf.frame + 1e9;
          let hx = f - kf.frame;
          hx = d.side < 0 ? Math.max(prevF - kf.frame, Math.min(0, hx)) : Math.min(nextF - kf.frame, Math.max(0, hx));
          const hy = v - kf.v[j];
          if (d.side < 0) kf.hl[j] = [hx, hy]; else kf.hr[j] = [hx, hy];
          mirrorHandle(kf, j, d.side);
        }
        afterGeEdit();
      });
      function geUp(e) {
        GE.ptrs.delete(e.pointerId);
        if (GE.ptrs.size < 2) GE.pinch = null;
        const d = GE.drag;
        if (!d) return;
        GE.drag = null;
        if (d.type === 'pan' && !d.moved) GE.sel.clear();
        const o2 = geObj();
        if (d.type === 'pts' && d.moved && o2 && o2.keyframes) cleanupKeys(o2, new Set(d.kfs.map(x => x.kf)));
        if (o2 && o2.keyframes) {
          const alive = new Set(o2.keyframes);
          [...GE.sel.keys()].forEach(kf => { if (!alive.has(kf)) GE.sel.delete(kf); });
        }
        afterGeEdit();
      }
      geCanvas.addEventListener('pointerup', geUp);
      geCanvas.addEventListener('pointercancel', geUp);
      geCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = geCanvas.getBoundingClientRect();
        geZoom(e.deltaY > 0 ? 1.15 : 0.87, geFr(e.clientX - r.left), geVal(e.clientY - r.top));
        geDraw();
      }, { passive: false });
      document.getElementById('ge-close').addEventListener('click', closeGraph);
      document.getElementById('ge-home').addEventListener('click', geHome);
      document.getElementById('ge-all').addEventListener('click', () => {
        GE.sel.clear(); gePoints().forEach(p => geAddSel(p.kf, p.j)); geDraw();
      });
      document.getElementById('ge-del').addEventListener('click', () => {
        const kfs = geSelKfs(), o2 = geObj();
        if (!kfs.length || !o2) { showToast('Select keyframes first'); return; }
        pushHistory('Delete Keyframes');
        const del = new Set(kfs);
        o2.keyframes = o2.keyframes.filter(k => !del.has(k));
        GE.sel.clear();
        afterGeEdit();
      });
      document.getElementById('ge-style').addEventListener('click', () => {
        const kfs = geSelKfs();
        if (!kfs.length) { showToast('Select keyframes first'); return; }
        const r = document.getElementById('ge-style').getBoundingClientRect();
        keyStyleMenu((prop, value) => applyKeyStyle(prop, value, kfs), r.left, r.bottom + 4);
      });
      [['ge-ch-pos', 'pos'], ['ge-ch-rot', 'rot'], ['ge-ch-scl', 'scl']].forEach(([id, c]) => {
        const b = document.getElementById(id);
        b.addEventListener('click', () => {
          if (GE.chans.has(c)) GE.chans.delete(c); else GE.chans.add(c);
          b.classList.toggle('active', GE.chans.has(c));
          geDraw();
        });
      });
      window.addEventListener('keydown', (e) => { if (GE.open && e.key === 'Escape') closeGraph(); });
      window.addEventListener('resize', () => geDraw());

      // Outliner Parent/Unparent
      document.getElementById('btn-set-parent').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj || state.objects.length < 2) { showToast('Select child, then click +Parent'); return; }
        const parentCandidate = state.objects.find(o => o.id === state.prevSelectedId && o.id !== obj.id);
        if (!parentCandidate) { showToast('Select parent first, then child (like Ctrl+P)'); return; }
        if (parentCandidate) {
          pushHistory('Set Parent');
          parentCandidate.mesh.attach(obj.mesh);
          obj.parentId = parentCandidate.id;
          updateOutliner();
          showToast(`${obj.name} parented to ${parentCandidate.name}`);
        }
      });

      document.getElementById('btn-clear-parent').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj || !obj.parentId) return;
        pushHistory('Clear Parent');
        scene.attach(obj.mesh);
        obj.parentId = null;
        updateOutliner();
        showToast(`Cleared Parent on ${obj.name}`);
      });

      // Global Action Dispatcher
      // Memunculkan kembali panel yang ditutup: ditambahkan ke susunan yang sekarang (sama di HP dan PC)
      function showArea(type) {
        if (!AREA_TYPES[type]) return;
        if (usedAreaTypes().includes(type) && !(areaLayout.hideRight && AREA_HIDEABLE_RIGHT.includes(type))) {
          showToast('Panel ' + AREA_TYPES[type].label + ' sudah terbuka');
          return;
        }
        if (AREA_HIDEABLE_RIGHT.includes(type)) areaLayout.hideRight = false;
        const leaf = leafN(type);
        const r = areaLayout.root;
        areaLayout.root = type === 'timeline'
          ? { t: 'split', dir: 'col', ratio: 0.7, a: r, b: leaf }
          : { t: 'split', dir: 'row', ratio: 0.78, a: r, b: leaf };
        commitAreaLayout();
        showToast('Panel ' + AREA_TYPES[type].label + ' ditampilkan');
      }

      function executeAction(action) {
        if (action.startsWith('show-area:')) { showArea(action.slice('show-area:'.length)); return; }
        switch (action) {
          case 'reset-layout': applyAreaPreset('layout'); break;
          case 'new-scene':
            pushHistory();
            state.objects.forEach(o => scene.remove(o.mesh));
            state.objects = [];
            createMeshObject('cube', { x: 0, y: 0, z: 0 }, true, null, 'Cube');
            createMeshObject('light', { x: 4, y: 5, z: 4 }, true, null, 'Light');
            selectObject(state.objects[0].id);
            // Kembalikan layout workspace (timeline di bawah) meski panel sempat dipindah / ditutup
            applyAreaPreset(AREA_WS_PRESET[state.workspace] || 'layout');
            applyAreaPreset('layout');
            break;
          case 'project-save': saveProjectJSON(); break;
          case 'project-open':
          case 'import-model': importFileInput.click(); break;
          case 'import-fbx': importFileInput.accept = '.fbx'; importFileInput.click(); break;
          case 'import-dae': importFileInput.accept = '.dae'; importFileInput.click(); break;
          case 'import-gltf': importFileInput.accept = '.gltf,.glb'; importFileInput.click(); break;
          case 'import-usd': importFileInput.accept = '.usd,.usda'; importFileInput.click(); break;
          case 'import-obj': importFileInput.accept = '.obj,.mtl'; importFileInput.click(); break;
          case 'import-ply': importFileInput.accept = '.ply'; importFileInput.click(); break;
          case 'import-stl': importFileInput.accept = '.stl'; importFileInput.click(); break;
          case 'import-image-tex': imageImportMode = 'texture'; importImageInput.click(); break;
          case 'import-image-plane': imageImportMode = 'plane'; importImageInput.click(); break;
          case 'export-fbx': openExportDialog('fbx'); break;
          case 'export-glb': openExportDialog('glb'); break;
          case 'export-gltf': openExportDialog('gltf'); break;
          case 'export-usd': openExportDialog('usda'); break;
          case 'export-dae': openExportDialog('dae'); break;
          case 'export-obj': openExportDialog('obj'); break;
          case 'export-stl': openExportDialog('stl'); break;
          case 'add-cube': createMeshObject('cube'); break;
          case 'add-sphere': createMeshObject('sphere'); break;
          case 'add-icosphere': createMeshObject('icosphere'); break;
          case 'add-cylinder': createMeshObject('cylinder'); break;
          case 'add-cone': createMeshObject('cone'); break;
          case 'add-torus': createMeshObject('torus'); break;
          case 'add-plane': createMeshObject('plane'); break;
          case 'add-suzanne': createMeshObject('suzanne'); break;
          case 'add-gear': createMeshObject('gear'); break;
          case 'add-helix': createMeshObject('helix'); break;
          case 'add-arch': createMeshObject('arch'); break;
          case 'add-crystal': createMeshObject('crystal'); break;
          case 'add-armature': createMeshObject('armature', { x: 0, y: 0.2, z: 0 }); break;
          case 'bind-rigging': bindMeshToArmature(); break;
          case 'add-grease-pencil': setInteractionMode('grease'); break;
          case 'add-empty': createMeshObject('empty', { x: 0, y: 0.85, z: 0 }); break;
          case 'add-light': createMeshObject('light', { x: 2.5, y: 3.5, z: 2.5 }); break;
          case 'add-spotlight': createMeshObject('spotlight', { x: 0, y: 4.5, z: 0 }); break;
          case 'add-sun': createMeshObject('sunlight', { x: 0, y: 4.5, z: 0 }); break;
          case 'add-area': createMeshObject('arealight', { x: 0, y: 4.5, z: 0 }); break;
          case 'add-camera': createMeshObject('camera', { x: 0, y: 1.2, z: 5 }); break;
          case 'cam-view': toggleCameraView(); break;
          case 'obj-duplicate': duplicateSelectedObject(); break;
          case 'apply-transforms': applyAllTransforms(); break;
          case 'origin-to-geo': setOriginToGeometry(); break;
          case 'origin-geo-to-origin': setGeometryToOrigin(); break;
          case 'origin-to-cursor': setOriginTo3DCursor(); break;
          case 'origin-com-surface': setOriginToCenterOfMass(false); break;
          case 'origin-com-volume': setOriginToCenterOfMass(true); break;
          case 'clear-transforms': {
            const o = getSelectedObject();
            if (o) { pushHistory('Clear Transforms'); o.mesh.position.set(0, 0, 0); setRotFromPanelDeg(o, [0, 0, 0]); o.mesh.scale.set(1, 1, 1); syncPropertiesFromSelected(); }
            break;
          }
          case 'shade-smooth':
          case 'shade-flat': {
            const o = getSelectedObject();
            if (o && o.mesh && o.mesh.geometry) { pushHistory(action === 'shade-smooth' ? 'Shade Smooth' : 'Shade Flat'); setShadeMode(o, action === 'shade-smooth'); showToast(action === 'shade-smooth' ? 'Shade Smooth' : 'Shade Flat'); }
            break;
          }
          case 'obj-delete': deleteSelectedObject(); break;
          case 'join-meshes': joinVisibleMeshes(); break;
          case 'render-image': renderImageF12(); break;
          case 'render-animation': renderAnimationSequence(); break;
        }
      }

      document.querySelectorAll('[data-action]').forEach(el => {
        el.addEventListener('click', () => {
          document.querySelectorAll('.dropdown-panel').forEach(p => p.classList.remove('open'));
          executeAction(el.dataset.action);
        });
      });

      // ----------------------------------------------------------------------
      // PIE MENU, MENU KONTEKS (TAHAN / KLIK KANAN), PREFERENSI, JOIN, SHADE, PINTASAN
      // ----------------------------------------------------------------------
      let ctxOpen = false;
      let ctxJustOpened = false;

      function rebuildPieItems() {
        const list = PIE_MASTER.filter(p => prefs.pieSel.includes(p.id)).slice(0, 8);
        const n = Math.max(1, list.length);
        pieItems = list.map((p, i) => ({ label: p.label, angle: -90 + i * 360 / n, action: p.action }));
      }
      rebuildPieItems();

      // Menu klik kanan objek: hanya item yang ada di Blender (seperti Object Context Menu)
      const CTX_OBJECT = [
        { label: 'Duplicate Objects', sc: 'Shift D', act: () => duplicateSelectedObject() },
        { label: 'Delete', sc: 'X', act: () => deleteSelectedObject() },
        { label: 'Apply Transforms', sc: 'Ctrl A', act: () => applyAllTransforms() },
        { label: 'Set Origin', sub: [
          { label: 'Geometry to Origin', act: () => setGeometryToOrigin() },
          { label: 'Origin to Geometry', act: () => setOriginToGeometry() },
          { label: 'Origin to 3D Cursor', act: () => setOriginTo3DCursor() },
          { label: 'Origin to Center of Mass (Surface)', act: () => setOriginToCenterOfMass(false) },
          { label: 'Origin to Center of Mass (Volume)', act: () => setOriginToCenterOfMass(true) }
        ]},
        { label: 'Join', sc: 'Ctrl J', act: () => joinVisibleMeshes() },
        { label: 'Separate by Loose Parts', act: () => separateByLooseParts() },
        { label: 'Shade Smooth', act: () => executeAction('shade-smooth') },
        { label: 'Shade Flat', act: () => executeAction('shade-flat') }
      ];
      const CTX_EDIT = [
        { label: 'Select All', act: () => document.getElementById('btn-edit-select-all').click() },
        { label: 'Extrude Region (E)', act: () => runEditSubElementOperation('extrude') },
        { label: 'Inset Region (I)', act: () => runEditSubElementOperation('inset') },
        { label: 'Subdivide', act: () => runEditSubElementOperation('subdivide') },
        { label: 'Collapse (M)', act: () => runEditSubElementOperation('merge') },
        { label: 'Delete Face', act: () => runEditSubElementOperation('delete-face') },
        { label: 'Loop Cut', act: () => onEditOp('loopcut') },
        { label: 'Knife', act: () => onEditOp('knife') },
        { label: 'Fill', act: () => runEditSubElementOperation('fill') },
        { label: 'Duplicate', act: () => runEditSubElementOperation('duplicate') },
        { label: 'Flip Normal', act: () => runEditSubElementOperation('flip') },
        { label: 'Merge by Distance', act: () => runEditSubElementOperation('merge-dist') },
        { label: 'Object Mode', act: () => setInteractionMode('object') }
      ];

      // Invert seleksi vertex (seperti Select > Invert di Blender)
      function editSelectInvert() {
        const obj = getSelectedObject();
        if (!isPolyObj(obj)) { showToast('Invert only for polygon meshes'); return; }
        const poly = getPoly(obj);
        const cur = new Set(state.editSelection ? state.editSelection.vertIndices : []);
        const vs = [];
        for (let i = 0; i < poly.verts.length; i++) if (!cur.has(i)) vs.push(i);
        if (!vs.length) { clearEditSelection(); return; }
        state.editSelection = { objId: obj.id, vertIndices: vs, faceIndices: [], poly: true };
        attachGizmoToEditSelection();
      }

      // Menu hold di Edit Mode, isinya menyesuaikan situasi (seperti klik kanan Blender):
      // - selalu ada: Select, Select Mode, Loop Cut, Knife, Object Mode
      // - saat ada yang terpilih: operasi mesh (Extrude, Inset, Merge, Delete, Normals, dll.)
      function buildEditHoldMenu() {
        const sel = state.editSelection;
        const hasSel = !!(sel && sel.vertIndices && sel.vertIndices.length);
        const subName = { vertex: 'Vertex', edge: 'Edge', face: 'Face' }[state.editSubMode] || 'Vertex';
        const items = [];
        items.push({ label: 'Select', sub: [
          { label: 'All (A)', act: () => document.getElementById('btn-edit-select-all').click() },
          { label: 'None', act: () => clearEditSelection() },
          { label: 'Invert', act: () => editSelectInvert() }
        ]});
        items.push({ label: 'Select Mode: ' + subName, sub: [
          { label: 'Vertex (1)', act: () => document.querySelector('[data-submode="vertex"]').click() },
          { label: 'Edge (2)', act: () => document.querySelector('[data-submode="edge"]').click() },
          { label: 'Face (3)', act: () => document.querySelector('[data-submode="face"]').click() }
        ]});
        if (hasSel) {
          items.push({ label: 'Extrude Region (E)', act: () => extrudeModalStart() });
          items.push({ label: 'Inset Region (I)', act: () => runEditSubElementOperation('inset') });
          items.push({ label: 'Duplicate', act: () => runEditSubElementOperation('duplicate') });
          items.push({ label: 'Subdivide', act: () => runEditSubElementOperation('subdivide') });
          items.push({ label: 'Fill', act: () => runEditSubElementOperation('fill') });
          items.push({ label: 'Merge', sub: [
            { label: 'At Center (M)', act: () => runEditSubElementOperation('merge') },
            { label: 'By Distance', act: () => runEditSubElementOperation('merge-dist') }
          ]});
          items.push({ label: 'Delete', sub: [
            { label: 'Vertices', act: () => polyDeleteSelection('vertices') },
            { label: 'Edges', act: () => polyDeleteSelection('edges') },
            { label: 'Faces', act: () => polyDeleteSelection('faces') },
            { label: 'Only Faces', act: () => polyDeleteSelection('onlyfaces') }
          ]});
          items.push({ label: 'Normals & Shading', sub: [
            { label: 'Flip Normals', act: () => runEditSubElementOperation('flip') },
            { label: 'Shade Smooth', act: () => executeAction('shade-smooth') },
            { label: 'Shade Flat', act: () => executeAction('shade-flat') }
          ]});
        }
        items.push({ label: 'Bevel', act: () => bevelModalStart() });
        items.push({ label: 'Loop Cut', act: () => onEditOp('loopcut') });
        items.push({ label: 'Knife', act: () => onEditOp('knife') });
        items.push({ label: 'Object Mode (Tab)', act: () => setInteractionMode('object') });
        return items;
      }

      // Klik kanan dan tahan layar di viewport: satu tampilan menu (sama dengan outliner dan timeline)
      function openContextMenu(x, y) {
        const edit = state.interactionMode === 'edit';
        const obj = getSelectedObject();
        const items = edit ? buildEditHoldMenu() : CTX_OBJECT.map(it => ({ label: it.label, act: it.act, sub: it.sub, sc: it.sc }));
        if (edit) items.push({ label: 'Cancel', act: null });
        if (navigator.vibrate) navigator.vibrate(12);
        state.mousePos = { x, y };
        showPopupMenu(edit ? 'Edit Mode' : (obj ? obj.name : 'Object'), items);
      }

      function closeContextMenu() {
        contextMenuEl.classList.remove('open');
        ctxOpen = false;
        orbitControls.enabled = true;
      }

      renderer.domElement.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (bvl.on) { bvlCancel(); return; }
        if (extr.on) { extrCancel(); return; }
        if (loopState.on) { toggleLoopCut(false); return; }
        openContextMenu(e.clientX, e.clientY);
      });
      window.addEventListener('pointerdown', (e) => {
        if (ctxOpen && !contextMenuEl.contains(e.target)) closeContextMenu();
      });

      document.getElementById('btn-pie').addEventListener('click', (e) => {
        e.stopPropagation();
        const r = renderer.domElement.getBoundingClientRect();
        openRadialPieMenu(r.left + r.width / 2, r.top + r.height / 2);
      });

      // Preferensi
      const prefsModal = document.getElementById('prefs-modal');
      const prefHold = document.getElementById('pref-ctx-hold');
      const prefHoldVal = document.getElementById('pref-ctx-hold-val');
      const prefPieList = document.getElementById('pref-pie-list');

      function renderPrefs() {
        prefHold.value = (prefs.ctxHoldMs / 1000).toFixed(1);
        prefHoldVal.textContent = (prefs.ctxHoldMs / 1000).toFixed(1) + ' s';
        document.getElementById('pref-ctx-enable').checked = prefs.ctxHoldEnabled;
        prefPieList.innerHTML = '';
        PIE_MASTER.forEach(p => {
          const lab = document.createElement('label');
          lab.style.cssText = 'display: flex; align-items: center; gap: 6px; padding: 4px 0;';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = prefs.pieSel.includes(p.id);
          cb.addEventListener('change', () => {
            if (cb.checked) {
              if (prefs.pieSel.length >= 8) { cb.checked = false; showToast('Maksimal 8 item di pie menu'); return; }
              prefs.pieSel.push(p.id);
            } else {
              prefs.pieSel = prefs.pieSel.filter(id => id !== p.id);
            }
            rebuildPieItems();
          });
          lab.appendChild(cb);
          lab.appendChild(document.createTextNode(p.label));
          prefPieList.appendChild(lab);
        });
      }

      prefHold.addEventListener('input', () => {
        prefs.ctxHoldMs = Math.round(parseFloat(prefHold.value) * 1000);
        prefHoldVal.textContent = (prefs.ctxHoldMs / 1000).toFixed(1) + ' s';
      });
      document.getElementById('btn-open-prefs').addEventListener('click', () => {
        renderPrefs();
        prefsModal.classList.add('open');
      });
      document.getElementById('btn-close-prefs').addEventListener('click', () => prefsModal.classList.remove('open'));
      document.getElementById('pref-ctx-enable').addEventListener('change', (e) => { prefs.ctxHoldEnabled = e.target.checked; });

      // Join Meshes: gabungkan semua mesh yang terlihat (bukan skin) menjadi satu objek
      function joinVisibleMeshes() {
        const targets = state.objects.filter(o => o.visible && !o.isLight && !o.isEmpty && !o.isArmature && o.mesh.geometry && !o.skin && !(o.rigging && o.rigging.armatureId));
        if (targets.length < 2) { showToast('Needs at least 2 visible meshes (not skin)'); return; }
        pushHistory();
        const pos = [], nrm = [], uv = [];
        let allN = true, allUV = true;
        targets.forEach(o => {
          o.mesh.updateMatrixWorld(true);
          const src = o.mesh.geometry.index ? o.mesh.geometry.toNonIndexed() : o.mesh.geometry;
          const m = o.mesh.matrixWorld;
          const nm = new THREE.Matrix3().getNormalMatrix(m);
          const p = src.attributes.position, na = src.attributes.normal, ua = src.attributes.uv;
          if (!na) allN = false;
          if (!ua) allUV = false;
          for (let i = 0; i < p.count; i++) {
            const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m);
            pos.push(v.x, v.y, v.z);
            if (na) {
              const n = new THREE.Vector3(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(nm).normalize();
              nrm.push(n.x, n.y, n.z);
            }
            if (ua) uv.push(ua.getX(i), ua.getY(i));
          }
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        if (allN) geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
        else geo.computeVertexNormals();
        if (allUV) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        else computeBoxUVs(geo);
        const color = '#' + targets[0].pbrMaterial.color.getHexString();

        // Anak dari mesh yang digabung dipindah ke scene agar tidak ikut terhapus
        state.objects.forEach(c => {
          if (!targets.includes(c) && c.parentId && targets.some(t => t.id === c.parentId)) {
            scene.attach(c.mesh);
            c.parentId = null;
          }
        });
        targets.forEach(o => scene.remove(o.mesh));
        state.objects = state.objects.filter(o => !targets.includes(o));
        createMeshObject('imported', { x: 0, y: 0, z: 0 }, true, geo, 'Joined', color);
        updateOutliner();
        showToast(`Joined ${targets.length} mesh`);
      }

      // Gabungkan beberapa geometri dengan transform masing-masing (membalik urutan segitiga bila mencerminkan)
      function combineGeos(parts) {
        const pos = [], nrm = [], uv = [];
        let allN = true, allUV = true;
        parts.forEach(({ geo, m }) => {
          const p = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
          if (!na) allN = false;
          if (!ua) allUV = false;
          const nm = new THREE.Matrix3().getNormalMatrix(m);
          const flip = m.determinant() < 0;
          for (let i = 0; i < p.count; i++) {
            let idx = i;
            if (flip) { const tri = Math.floor(i / 3) * 3, k = i % 3; idx = tri + (k === 1 ? 2 : (k === 2 ? 1 : 0)); }
            const v = new THREE.Vector3(p.getX(idx), p.getY(idx), p.getZ(idx)).applyMatrix4(m);
            pos.push(v.x, v.y, v.z);
            if (na) {
              const n = new THREE.Vector3(na.getX(idx), na.getY(idx), na.getZ(idx)).applyMatrix3(nm).normalize();
              nrm.push(n.x, n.y, n.z);
            }
            if (ua) uv.push(ua.getX(idx), ua.getY(idx));
          }
        });
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        if (allN) out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
        else out.computeVertexNormals();
        if (allUV) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        else computeBoxUVs(out);
        return out;
      }

      // Mirror X: salinan tercermin digabung ke mesh. Array X: tiga salinan berjajar. Keduanya diterapkan langsung.
            // ===== Modifier stack non-destruktif berbasis polygon (fungsi murni, base tidak pernah diubah) =====
      // Mesh : { verts: number[][3][], faces: number[][], uv: ([u,v][] | null)[] }   uv[fi] sejajar faces[fi]
      // Base TIDAK pernah diubah. Setiap modifier mengembalikan mesh baru.

      const MOD_DEFAULTS = {
        mirror: { axis: 0, merge: true, mergeDist: 0.0001 },
        array: { count: 3, relOffset: 1.1, axis: 0 },
        solidify: { thickness: 0.1, offset: -1 },
        subdivision: { levels: 1 }
      };

      function makeModifier(type, id) {
        if (!MOD_DEFAULTS[type]) throw new Error('Unknown modifier: ' + type);
        return { id, type, enabled: true, params: { ...MOD_DEFAULTS[type] } };
      }

      const copyUV = u => (u ? u.map(c => c.slice()) : null);

      function normalizeMesh(m) {
        const faces = m.faces.map(f => f.slice());
        const uv = faces.map((_, fi) => (m.uv && m.uv[fi]) ? copyUV(m.uv[fi]) : null);
        return { verts: m.verts.map(v => v.slice()), faces, uv };
      }

      function boundsOf(verts) {
        const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        for (const v of verts) for (let k = 0; k < 3; k++) { if (v[k] < mn[k]) mn[k] = v[k]; if (v[k] > mx[k]) mx[k] = v[k]; }
        return { mn, mx, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] };
      }

      // Mirror: titik di bidang cermin digabung (merge), sisanya disalin dan dicerminkan.
      function applyMirror(m, p) {
        const src = normalizeMesh(m);
        const verts = src.verts.map(v => v.slice());
        const map = new Array(src.verts.length);
        src.verts.forEach((v, i) => {
          if (p.merge && Math.abs(v[p.axis]) <= p.mergeDist) { map[i] = i; return; }
          const q = v.slice(); q[p.axis] = -q[p.axis];
          map[i] = verts.length; verts.push(q);
        });
        const faces = src.faces.slice(), uv = src.uv.slice();
        src.faces.forEach((f, fi) => {
          faces.push(f.map(v => map[v]).reverse()); // urutan dibalik agar normal tetap keluar
          uv.push(src.uv[fi] ? src.uv[fi].slice().reverse().map(c => c.slice()) : null);
        });
        return { verts, faces, uv };
      }

      // Array: salin mesh count kali, geser relOffset × lebar bbox pada sumbu.
      function applyArray(m, p) {
        const src = normalizeMesh(m);
        const count = Math.max(1, Math.floor(p.count));
        const step = boundsOf(src.verts).size[p.axis] * p.relOffset;
        const nv = src.verts.length;
        const verts = [], faces = [], uv = [];
        for (let c = 0; c < count; c++) {
          src.verts.forEach(v => { const q = v.slice(); q[p.axis] += step * c; verts.push(q); });
          src.faces.forEach((f, fi) => { faces.push(f.map(x => x + c * nv)); uv.push(copyUV(src.uv[fi])); });
        }
        return { verts, faces, uv };
      }

      const ekeyOf = (a, b) => (a < b ? a + ',' + b : b + ',' + a);

      // Solidify: salin permukaan sepanjang normal (offset -1 = ke dalam, seperti Blender).
      // Tepi terbuka dihubungkan dengan rim. Titik 0..n-1 tetap di indeksnya semula.
      function applySolidify(m, p) {
        const src = normalizeMesh(m);
        const V = src.verts, n = V.length;
        // titik dengan posisi sama dianggap satu kelompok (mesh soup dari poly tetap tersambung)
        const groupOf = new Map(), gidOf = new Int32Array(n), rep = [];
        V.forEach((v, i) => {
          const k = v.map(c => c.toFixed(5)).join(',');
          if (!groupOf.has(k)) { groupOf.set(k, rep.length); rep.push(i); }
          gidOf[i] = groupOf.get(k);
        });
        const G = rep.length;
        // normal per kelompok: Newell per face (sudah berbobot luas), dijumlahkan ke titiknya
        const gn = Array.from({ length: G }, () => [0, 0, 0]);
        src.faces.forEach(f => {
          let nx = 0, ny = 0, nz = 0;
          for (let k = 0; k < f.length; k++) {
            const a = V[f[k]], b = V[f[(k + 1) % f.length]];
            nx += (a[1] - b[1]) * (a[2] + b[2]);
            ny += (a[2] - b[2]) * (a[0] + b[0]);
            nz += (a[0] - b[0]) * (a[1] + b[1]);
          }
          for (const v of f) { const g = gn[gidOf[v]]; g[0] += nx; g[1] += ny; g[2] += nz; }
        });
        gn.forEach(g => { const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; });

        const d = p.thickness * (p.offset < 0 ? -1 : 1);
        const front = p.offset < 0;
        const verts = V.map(v => v.slice());
        V.forEach((v, i) => { const g = gn[gidOf[i]]; verts.push([v[0] + g[0] * d, v[1] + g[1] * d, v[2] + g[2] * d]); });

        const faces = [], uv = [];
        src.faces.forEach((f, fi) => {
          const fr = front ? f.slice() : f.slice().reverse();
          const fu = src.uv[fi] ? (front ? copyUV(src.uv[fi]) : copyUV(src.uv[fi]).reverse()) : null;
          faces.push(fr); uv.push(fu);
        });
        src.faces.forEach((f, fi) => {
          const sh = f.map(v => v + n);
          faces.push(front ? sh.slice().reverse() : sh);
          uv.push(src.uv[fi] ? copyUV(src.uv[fi]) : null);
        });
        // tepi terbuka: arah tepi (per kelompok) yang tidak punya pasangan terbalik
        const dir = new Set();
        src.faces.forEach(f => { for (let k = 0; k < f.length; k++) dir.add(gidOf[f[k]] + ',' + gidOf[f[(k + 1) % f.length]]); });
        src.faces.forEach(f => {
          for (let k = 0; k < f.length; k++) {
            const ga = gidOf[f[k]], gb = gidOf[f[(k + 1) % f.length]];
            if (ga === gb || dir.has(gb + ',' + ga)) continue;
            const A = rep[ga], B = rep[gb];
            faces.push(front ? [A, A + n, B + n, B] : [A, B, B + n, A + n]);
            uv.push(null);
          }
        });
        return { verts, faces, uv };
      }

      // Satu langkah Catmull-Clark pada polygon (quad, segitiga, n-gon).
      function subdivideOnce(m) {
        const V = m.verts, F = m.faces, nv = V.length, nf = F.length;
        const edgeFaces = new Map(), edgeList = new Map();
        F.forEach((f, fi) => {
          for (let k = 0; k < f.length; k++) {
            const a = f[k], b = f[(k + 1) % f.length], key = ekeyOf(a, b);
            if (!edgeFaces.has(key)) { edgeFaces.set(key, []); edgeList.set(key, [a, b]); }
            edgeFaces.get(key).push(fi);
          }
        });
        const facePt = F.map(f => {
          const c = [0, 0, 0];
          f.forEach(v => { for (let k = 0; k < 3; k++) c[k] += V[v][k] / f.length; });
          return c;
        });
        const vEdgeMids = Array.from({ length: nv }, () => []);
        const vBoundaryNb = Array.from({ length: nv }, () => []);
        const vFaces = Array.from({ length: nv }, () => []);
        F.forEach((f, fi) => f.forEach(v => vFaces[v].push(fi)));
        const edgePtIdx = new Map();
        const edgePts = [];
        let next = nv + nf;
        for (const [key, fis] of edgeFaces) {
          const [a, b] = edgeList.get(key);
          const A = V[a], B = V[b];
          const mid = [0, 1, 2].map(i => (A[i] + B[i]) / 2);
          let p = mid;
          if (fis.length === 2) p = [0, 1, 2].map(i => (A[i] + B[i] + facePt[fis[0]][i] + facePt[fis[1]][i]) / 4);
          edgePtIdx.set(key, next++); edgePts.push(p);
          vEdgeMids[a].push(mid); vEdgeMids[b].push(mid);
          if (fis.length === 1) { vBoundaryNb[a].push(b); vBoundaryNb[b].push(a); }
        }
        const moved = V.map((P, v) => {
          if (vBoundaryNb[v].length > 0) {
            const nb = vBoundaryNb[v];
            if (nb.length === 2) return [0, 1, 2].map(i => (6 * P[i] + V[nb[0]][i] + V[nb[1]][i]) / 8);
            return P.slice();
          }
          const mids = vEdgeMids[v], fs = vFaces[v], n = mids.length || 1;
          const Fa = [0, 0, 0], R = [0, 0, 0];
          fs.forEach(fi => { for (let i = 0; i < 3; i++) Fa[i] += facePt[fi][i] / fs.length; });
          mids.forEach(md => { for (let i = 0; i < 3; i++) R[i] += md[i] / n; });
          return [0, 1, 2].map(i => (Fa[i] + 2 * R[i] + (n - 3) * P[i]) / n);
        });
        const verts = moved.concat(facePt, edgePts);
        const faces = [], uv = [];
        // satu quad per sudut face: [titik, edge depan, pusat face, edge belakang]
        F.forEach((f, fi) => {
          const L = f.length, base = m.uv[fi];
          const cen = base ? [0, 1].map(k => base.reduce((s, q) => s + q[k], 0) / L) : null;
          for (let i = 0; i < L; i++) {
            const v = f[i];
            faces.push([v, edgePtIdx.get(ekeyOf(v, f[(i + 1) % L])), nv + fi, edgePtIdx.get(ekeyOf(f[(i - 1 + L) % L], v))]);
            if (!base) { uv.push(null); continue; }
            // UV quad: sudut, tengah edge depan, pusat face, tengah edge belakang (interpolasi lokal)
            const a = base[i], b = base[(i + 1) % L], c = base[(i - 1 + L) % L];
            uv.push([a.slice(), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cen, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]]);
          }
        });
        return { verts, faces, uv };
      }

