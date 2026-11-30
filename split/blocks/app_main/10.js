      let uvGesture = null;
      function uvCanvasXY(canvas, e) {
        const r = canvas.getBoundingClientRect();
        return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
      }
      function uvBoxS(canvas) { return Math.min(canvas.width, canvas.height) * 0.86 * uvEd.zoom; }
      // zoom dengan titik (cx, cy) tetap di tempatnya
      function uvZoomAt(canvas, factor, cx, cy) {
        const w = canvas.width, h = canvas.height;
        const [u, v] = uvFromCanvas(canvas, cx, cy);
        uvEd.zoom = Math.min(30, Math.max(0.1, uvEd.zoom * factor));
        const S = uvBoxS(canvas);
        uvEd.pan = [(cx - w / 2) / S + 0.5 - u, (cy - h / 2) / S - 0.5 + v];
      }
      function uvPointerDown(e) {
        const canvas = e.currentTarget;
        const [x, y] = uvCanvasXY(canvas, e);
        uvPtrs.set(e.pointerId, [x, y]);
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        if (e.button === 1) { uvEd.drag = { pan: true }; return true; }
        if (uvPtrs.size >= 2) {
          const [a, b] = [...uvPtrs.values()];
          uvGesture = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: uvEd.zoom, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
          uvEd.drag = null;
          return true;
        }
        return false;
      }
      function uvPointerMove(e) {
        const canvas = e.currentTarget;
        if (!uvPtrs.has(e.pointerId)) return false;
        const [x, y] = uvCanvasXY(canvas, e);
        const prev = uvPtrs.get(e.pointerId);
        uvPtrs.set(e.pointerId, [x, y]);
        if (uvGesture && uvPtrs.size >= 2) {
          const [a, b] = [...uvPtrs.values()];
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
          const S = uvBoxS(canvas);
          uvEd.pan = [uvEd.pan[0] + (mid[0] - uvGesture.mid[0]) / S, uvEd.pan[1] + (mid[1] - uvGesture.mid[1]) / S];
          uvGesture.mid = mid;
          const target = Math.min(30, Math.max(0.1, uvGesture.z0 * d / uvGesture.d0));
          uvZoomAt(canvas, target / uvEd.zoom, mid[0], mid[1]);
          drawUVPreview();
          return true;
        }
        if (uvEd.drag && uvEd.drag.pan) {
          const S = uvBoxS(canvas);
          uvEd.pan = [uvEd.pan[0] + (x - prev[0]) / S, uvEd.pan[1] + (y - prev[1]) / S];
          drawUVPreview();
          return true;
        }
        return uvGesture !== null;
      }
      function uvPointerUp(e) {
        const had = uvPtrs.delete(e.pointerId);
        if (!uvPtrs.size) uvGesture = null;
        if (uvEd.drag && uvEd.drag.pan) { uvEd.drag = null; return true; }
        return had && (uvGesture !== null || e.button === 1);
      }

      // ----- scrollbar tipis yang bisa disentuh dan di-swipe, di luar area konten (tidak menutupi tombol) -----
      function makeTouchScroll(scroller) {
        const wrap = document.createElement('div');
        wrap.className = 'sb-wrap';
        if (scroller.parentNode) scroller.parentNode.insertBefore(wrap, scroller);
        wrap.appendChild(scroller);
        scroller.classList.add('sb-scroller');
        const track = document.createElement('div');
        track.className = 'sb-track';
        const thumb = document.createElement('div');
        thumb.className = 'sb-thumb';
        track.appendChild(thumb);
        wrap.appendChild(track);
        const upd = () => {
          const sh = scroller.scrollHeight, ch = scroller.clientHeight;
          if (ch === 0 || sh <= ch + 1) { track.style.visibility = 'hidden'; return; }
          track.style.visibility = 'visible';
          const tH = track.clientHeight, th = Math.max(36, tH * ch / sh);
          thumb.style.height = th + 'px';
          thumb.style.transform = `translateY(${(tH - th) * scroller.scrollTop / (sh - ch)}px)`;
        };
        scroller.addEventListener('scroll', upd, { passive: true });
        new ResizeObserver(upd).observe(scroller);
        new MutationObserver(upd).observe(scroller, { childList: true, subtree: true });
        let drag = null;
        thumb.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          thumb.setPointerCapture(e.pointerId);
          drag = { y: e.clientY, st: scroller.scrollTop };
        });
        thumb.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const sh = scroller.scrollHeight, ch = scroller.clientHeight, tH = track.clientHeight, th = thumb.offsetHeight;
          scroller.scrollTop = drag.st + (e.clientY - drag.y) * (sh - ch) / Math.max(1, tH - th);
        });
        const endThumb = (e) => { drag = null; if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId); };
        thumb.addEventListener('pointerup', endThumb);
        thumb.addEventListener('pointercancel', endThumb);
        track.addEventListener('pointerdown', (e) => {
          if (e.target !== track) return;
          const r = track.getBoundingClientRect();
          scroller.scrollTop = ((e.clientY - r.top) / r.height) * (scroller.scrollHeight - scroller.clientHeight);
        });
        requestAnimationFrame(upd);
        return wrap;
      }

      function uvFitView() {
        const canvas = document.getElementById('uv-preview-canvas');
        const o = uvEditObj(); if (!canvas || !o) return;
        const poly = getPoly(o);
        let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
        poly.faces.forEach((f, fi) => f.forEach((_, k) => { const [u, v] = uvAt(poly, fi, k); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }));
        if (!isFinite(u0)) { uvEd.zoom = 1; uvEd.pan = [0, 0]; drawUVPreview(); return; }
        const ext = Math.max(u1 - u0, v1 - v0, 1e-6);
        const base = Math.min(canvas.width, canvas.height) * 0.86;
        uvEd.zoom = (0.92 / 0.86) / ext;
        const S = base * uvEd.zoom;
        const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
        uvEd.pan = [0.5 - cu, cv - 0.5]; // pan dalam satuan box, jadi tetap benar saat ukuran kanvas berubah
        drawUVPreview();
      }
      (function bindUVImage() {
        const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        const input = document.getElementById('uv-bg-input');
        on('uv-bg-open', () => input && input.click());
        on('uv-bg-clear', () => { uvEd.bg = null; drawUVPreview(); });
        on('uv-bg-as-tex', () => { imageImportMode = 'texture'; importImageInput.click(); });
        if (input) input.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!f) return;
          const img = new Image();
          img.onload = () => { uvEd.bg = img; drawUVPreview(); };
          img.onerror = () => showToast('Image could not be opened');
          img.src = URL.createObjectURL(f);
        });
        const alpha = document.getElementById('uv-bg-alpha');
        if (alpha) alpha.addEventListener('input', () => { uvEd.bgAlpha = parseFloat(alpha.value); drawUVPreview(); });
      })();

      (function bindUVView() {
        const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        on('uv-fit', uvFitView);
        on('uv-home', () => { uvEd.zoom = 1; uvEd.pan = [0, 0]; drawUVPreview(); });
        const canvas = document.getElementById('uv-preview-canvas');
        if (canvas) canvas.addEventListener('wheel', (e) => {
          e.preventDefault();
          const [x, y] = uvCanvasXY(canvas, e);
          uvZoomAt(canvas, e.deltaY < 0 ? 1.15 : 1 / 1.15, x, y);
          drawUVPreview();
        }, { passive: false });
      })();

      (function bindUVButtons() {
        const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
        on('uv-mode-vert', () => { uvEd.mode = 'vertex'; drawUVPreview(); });
        on('uv-mode-face', () => { uvEd.mode = 'face'; drawUVPreview(); });
        on('uv-sel-all', () => { const o = uvEditObj(); if (!o) return; const poly = getPoly(o); uvEd.sel = new Set(); poly.faces.forEach((f, fi) => f.forEach((_, k) => uvEd.sel.add(fi + ':' + k))); uvSyncOut(o, poly); drawUVPreview(); });
        on('uv-sel-none', () => { uvEd.sel.clear(); const o = uvEditObj(); if (o) uvSyncOut(o, getPoly(o)); drawUVPreview(); });
        on('uv-rot90', () => uvTransform((x, y) => [-y, x]));
        on('uv-flip-h', () => uvTransform((x, y) => [-x, y]));
        on('uv-flip-v', () => uvTransform((x, y) => [x, -y]));
        on('uv-scale-up', () => uvTransform((x, y) => [x * 1.1, y * 1.1]));
        on('uv-scale-down', () => uvTransform((x, y) => [x / 1.1, y / 1.1]));
        document.querySelectorAll('[data-uvproj]').forEach(b => b.addEventListener('click', () => {
          const m = b.dataset.uvproj;
          uvProject(m === 'cylindrical' ? 'cylinder' : m === 'spherical' ? 'sphere' : m);
        }));
      })();

      // ----------------------------------------------------------------------
      // RENDER IMAGE (F12) & RENDER ANIMATION
      // ----------------------------------------------------------------------
      let animFramesCache = [];
      let animPreviewTimer = null;

      function readOutCfg() {
        const v = (id, d) => { const el = document.getElementById(id); const n = el ? parseFloat(el.value) : NaN; return Number.isFinite(n) ? n : d; };
        const sc = Math.max(1, v('out-scale', 100)) / 100;
        return {
          w: Math.max(16, Math.round(v('out-res-x', 1920) * sc)),
          h: Math.max(16, Math.round(v('out-res-y', 1080) * sc)),
          format: document.getElementById('out-format').value,
          transparent: document.getElementById('out-transparent').checked,
          prefix: (document.getElementById('out-prefix').value || 'render').trim().replace(/[^\w-]+/g, '_') || 'render',
          start: Math.max(0, Math.round(v('out-frame-start', 1))),
          end: Math.max(0, Math.round(v('out-frame-end', 0))),
          fps: Math.max(1, state.fps || 24)
        };
      }

      function captureCleanRenderFrame() {
        const cfg = readOutCfg();
        const wasGrid = gridHelper.visible;
        const wasAxes = axesHelper.visible;
        const wasGizmo = transformControls.visible;
        const wasCursor = cursorMarker.visible;
        cursorMarker.visible = false;
        gridHelper.visible = false;
        axesHelper.visible = false;
        transformControls.visible = false;
        state.objects.forEach(o => {
          if (o.wireOverlay) o.wireOverlay.visible = false;
          if (o.vertPoints) o.vertPoints.visible = false;
        });

        const prevSize = renderer.getSize(new THREE.Vector2());
        const prevPR = renderer.getPixelRatio();
        const prevBg = scene.background;
        const prevAlpha = renderer.getClearAlpha();
        const prevAspect = perspCamera.aspect;
        renderer.setPixelRatio(1);
        renderer.setSize(cfg.w, cfg.h, false);
        perspCamera.aspect = cfg.w / cfg.h;
        perspCamera.updateProjectionMatrix();
        if (cfg.transparent) { scene.background = null; renderer.setClearAlpha(0); }

        renderWithEngine(renderCameraForFrame(cfg.w / cfg.h), cfg.transparent && state.renderEngine !== 'eevee' && state.renderEngine !== 'studio', state.engineCfg.dof, state.engineCfg.mb, true);
        const dataUrl = renderer.domElement.toDataURL(cfg.format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.92);

        scene.background = prevBg;
        renderer.setClearAlpha(prevAlpha);
        perspCamera.aspect = prevAspect;
        perspCamera.updateProjectionMatrix();
        renderer.setPixelRatio(prevPR);
        renderer.setSize(prevSize.x, prevSize.y, false);

        gridHelper.visible = wasGrid;
        axesHelper.visible = wasAxes;
        transformControls.visible = wasGizmo;
        cursorMarker.visible = wasCursor;
        state.objects.forEach(applyShadingToObject);
        return dataUrl;
      }

      function renderImageF12() {
        clearInterval(animPreviewTimer);
        const url = captureCleanRenderFrame();
        document.getElementById('render-modal-title').textContent = `Render Output`;
        document.getElementById('render-preview-img').src = url;
        document.getElementById('render-anim-controls').style.display = 'none';
        document.getElementById('btn-download-webm').style.display = 'none';
        document.getElementById('btn-download-seq').style.display = 'none';
        document.getElementById('render-modal').classList.add('open');
      }

      function renderAnimationSequence() {
        clearInterval(animPreviewTimer);
        const cfg = readOutCfg();
        let f1 = cfg.end > 0 ? cfg.end : 30;
        if (cfg.end <= 0) state.objects.forEach(o => o.keyframes.forEach(k => { if (k.frame > f1) f1 = k.frame; }));
        const f0 = Math.min(cfg.start, f1);
        animFramesCache = [];
        for (let f = f0; f <= f1; f++) {
          evaluateKeyframesAtFrame(f);
          evaluateArmatureSkinning();
          animFramesCache.push(captureCleanRenderFrame());
        }
        evaluateKeyframesAtFrame(state.currentFrame);
        evaluateArmatureSkinning();
        if (!animFramesCache.length) return;

        const imgEl = document.getElementById('render-preview-img');
        const scrubber = document.getElementById('anim-preview-scrubber');
        const label = document.getElementById('anim-preview-label');
        const playBtn = document.getElementById('btn-anim-play-toggle');
        scrubber.max = animFramesCache.length - 1;
        let idx = 0, playing = true;
        const show = (i) => {
          idx = i;
          imgEl.src = animFramesCache[i];
          scrubber.value = i;
          label.textContent = `${i + f0}/${f1} (${i + 1}/${animFramesCache.length})`;
        };
        scrubber.oninput = () => { playing = false; playBtn.textContent = 'Play'; show(Number(scrubber.value)); };

        document.getElementById('render-modal-title').textContent = `Render Animation (${animFramesCache.length} Frames @ ${cfg.fps} fps)`;
        document.getElementById('render-anim-controls').style.display = 'flex';
        document.getElementById('btn-download-webm').style.display = 'block';
        document.getElementById('btn-download-seq').style.display = 'block';
        document.getElementById('render-modal').classList.add('open');
        show(0);

        animPreviewTimer = setInterval(() => {
          if (!playing) return;
          show(idx);
          idx = (idx + 1) % animFramesCache.length;
        }, Math.round(1000 / cfg.fps));

        playBtn.onclick = (e) => {
          playing = !playing;
          e.target.textContent = playing ? 'Pause' : 'Play';
        };
      }

      async function downloadFrameSequence() {
        if (!animFramesCache.length) return;
        const cfg = readOutCfg();
        const ext = cfg.format === 'jpeg' ? 'jpg' : 'png';
        for (let i = 0; i < animFramesCache.length; i++) {
          const a = document.createElement('a');
          a.href = animFramesCache[i];
          a.download = `${cfg.prefix}_${String(i + cfg.start).padStart(4, '0')}.${ext}`;
          a.click();
          await new Promise(r => setTimeout(r, 150));
        }
        showToast(`${animFramesCache.length} frame diunduh`);
      }

      // ----------------------------------------------------------------------
      // UI EVENT BINDINGS
      // ----------------------------------------------------------------------
      function setInteractionMode(mode) {
        state.interactionMode = mode;
        document.getElementById('interaction-mode').value = mode;
        document.getElementById('edit-submode-group').classList.toggle('visible', mode === 'edit');
        document.getElementById('edit-mode-bar').classList.remove('visible'); // bar bawah dihilangkan (tidak ada di Blender)
        toggleLoopCut(false);
        document.getElementById('sculpt-mode-bar').classList.toggle('visible', mode === 'sculpt');
        document.getElementById('weight-mode-bar').classList.toggle('visible', mode === 'weight');
        document.getElementById('gp-mode-bar').classList.toggle('visible', mode === 'grease');

        clearEditSelection();
        if (mode === 'edit') {
          showRestPoseForEdit();
          const eo = getSelectedObject();
          if (isPolyObj(eo) && eo.mesh.geometry.attributes.position) { getPoly(eo); refreshWireAndVertHelpers(eo); }
        }
        if (mode === 'object') {
          const obj = getSelectedObject();
          if (obj && obj.visible && state.tool !== 'select') {
            transformControls.attach(obj.mesh);
            transformControls.visible = true;
          }
        } else {
          transformControls.detach();
        }
        state.objects.forEach(applyShadingToObject);
        updateViewportStats();
      }

      // Top Dropdowns
      document.querySelectorAll('[data-menu]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.menu;
          const panel = document.getElementById(id);
          const wasOpen = panel.classList.contains('open');
          document.querySelectorAll('.dropdown-panel').forEach(p => p.classList.remove('open'));
          if (!wasOpen) {
            const rect = btn.getBoundingClientRect();
            panel.style.left = Math.min(rect.left, window.innerWidth - 225) + 'px';
            panel.classList.add('open');
          }
        });
      });
      window.addEventListener('click', () => document.querySelectorAll('.dropdown-panel').forEach(p => p.classList.remove('open')));

      // Workspace Tabs
      document.querySelectorAll('.ws-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.ws-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const ws = tab.dataset.ws;
          state.workspace = ws;
          applyAreaPreset(AREA_WS_PRESET[ws] || 'layout');
          if (ws === 'modeling' || ws === 'uv') setInteractionMode('edit');
          else if (ws === 'sculpting') setInteractionMode('sculpt');
          else setInteractionMode('object');
        });
      });

      document.getElementById('btn-close-drawer').addEventListener('click', () => {
        document.getElementById('secondary-editor-drawer').classList.remove('visible');
      });

      // Tool Shelf & Shading
      document.querySelectorAll('[data-tool]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.tool = btn.dataset.tool;
          document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b === btn));
          if (state.tool === 'select') {
            transformControls.detach();
          } else {
            transformControls.setMode(state.tool);
            const obj = getSelectedObject();
            if (obj && obj.visible && state.interactionMode === 'object') {
              transformControls.attach(obj.mesh);
              transformControls.visible = true;
            }
          }
        });
      });

      document.querySelectorAll('[data-shading]').forEach(btn => {
        btn.addEventListener('click', () => setShadingMode(btn.dataset.shading));
      });

      document.getElementById('interaction-mode').addEventListener('change', (e) => setInteractionMode(e.target.value));

      document.querySelectorAll('[data-submode]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.editSubMode = btn.dataset.submode;
          document.querySelectorAll('[data-submode]').forEach(b => b.classList.toggle('active', b === btn));
          state.objects.forEach(applyShadingToObject);
        });
      });

      document.getElementById('btn-edit-select-none').addEventListener('click', () => clearEditSelection());
      document.getElementById('btn-edit-multiselect').addEventListener('click', (e) => {
        state.editMultiSelect = !state.editMultiSelect;
        e.target.classList.toggle('active', state.editMultiSelect);
      });

      document.getElementById('btn-edit-select-all').addEventListener('click', () => editSelectAll());

      document.querySelectorAll('[data-editop]').forEach(btn => {
        btn.addEventListener('click', () => onEditOp(btn.dataset.editop));
      });

      // Sculpt & Weight Paint Controls
      document.querySelectorAll('.sculpt-brush-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.sculptBrush = btn.dataset.brush;
          document.querySelectorAll('.sculpt-brush-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.querySelectorAll('.weight-brush-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.weightBrush = btn.dataset.wbrush;
          document.querySelectorAll('.weight-brush-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btn-weight-normalize').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj || !obj.meshData) return;
        const vg = obj.meshData.vertexGroups[0];
        if (!vg || !vg.weights) return;
        const maxW = Math.max(0.001, ...vg.weights);
        vg.weights = vg.weights.map(w => Math.min(1, w / maxW));
        updateWeightHeatmapColors(obj);
        showToast('Normalized Vertex Weights (0.0 – 1.0)');
      });

      document.getElementById('btn-weight-save').addEventListener('click', () => {
        pushHistory();
        showToast('Vertex weight data saved to object & project!');
      });

      document.getElementById('btn-vgroup-paint').addEventListener('click', () => {
        setInteractionMode('weight');
        showToast('Mode Weight Paint Aktif (Sentuh/Seret pada Mesh)');
      });

      document.getElementById('btn-vgroup-assign').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj || !obj.meshData) return;
        pushHistory();
        obj.meshData.vertexGroups[0].weights.fill(1.0);
        updateWeightHeatmapColors(obj);
        showToast('Assigned Weight 1.0 to All Vertices');
      });

      document.getElementById('btn-rig-weight-mode').addEventListener('click', () => {
        const meshObj = state.objects.find(o => o.rigging && o.rigging.armatureId);
        if (meshObj) selectObject(meshObj.id);
        setInteractionMode('weight');
      });

      document.getElementById('btn-rig-export-weights').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj || !obj.meshData) return;
        const payload = JSON.stringify({ object: obj.name, vertexGroups: obj.meshData.vertexGroups }, null, 2);
        downloadBlob(new Blob([payload], { type: 'application/json' }), `${obj.name}_weights.json`);
        showToast(`Exported Weight Data: ${obj.name}_weights.json`);
      });

      // Properties Tabs
      document.querySelectorAll('.prop-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.prop-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const tab = btn.dataset.proptab;
          document.querySelectorAll('.prop-tab-pane').forEach(p => {
            p.style.display = p.id === `tab-${tab}` ? 'block' : 'none';
          });
        });
      });

      // Transform & Material Inputs
      ['pos-x', 'pos-y', 'pos-z', 'rot-x', 'rot-y', 'rot-z', 'scl-x', 'scl-y', 'scl-z'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
          const obj = getSelectedObject();
          if (!obj) return;
          pushHistory('Set Transform');
          obj.mesh.position.set(
            parseFloat(document.getElementById('pos-x').value) || 0,
            parseFloat(document.getElementById('pos-y').value) || 0,
            parseFloat(document.getElementById('pos-z').value) || 0
          );
          // Urutan Euler seperti Blender (XYZ Blender = ZYX di three.js), supaya hasil rotasi sama
          setRotFromPanelDeg(obj, [parseFloat(document.getElementById('rot-x').value) || 0, parseFloat(document.getElementById('rot-y').value) || 0, parseFloat(document.getElementById('rot-z').value) || 0]);
          obj.mesh.scale.set(
            Math.max(0.01, parseFloat(document.getElementById('scl-x').value) || 1),
            Math.max(0.01, parseFloat(document.getElementById('scl-y').value) || 1),
            Math.max(0.01, parseFloat(document.getElementById('scl-z').value) || 1)
          );
        });
      });

      // ===== MODUL: GESER ANGKA (seperti Blender) =====
      // Tarik horizontal pada kolom angka untuk mengubah nilai. Tanpa digeser = ketik seperti biasa.
      // Selama geser: event 'input' tiruan dikirim tiap gerak; 'change' dikirim sekali saat dilepas.
      // Satu geseran = satu langkah undo (pushHistory dibungkam saat 'change' terakhir).
      // Handler yang ingin live saat geser: dengarkan 'input' dan abaikan jika !e.isTrusted (lihat panel kamera).
      // Konfigurasi di bawah bisa diubah tanpa menyentuh logika.
      const NUM_SCRUB = { threshold: 4, speedRatio: 0.005, minSpeed: 0.5 };
      function initNumberScrub() {
        const st = document.createElement('style');
        st.textContent = 'input[type="number"] { touch-action: none; }';
        document.head.appendChild(st);
        let d = null;
        document.addEventListener('pointerdown', (e) => {
          const el = e.target.closest && e.target.closest('input[type="number"]');
          if (!el || el.disabled || el.readOnly || e.button !== 0) return;
          d = { el, x: e.clientX, v: parseFloat(el.value) || 0, id: e.pointerId, moved: false, snap: false };
        }, true);
        document.addEventListener('pointermove', (e) => {
          if (!d || e.pointerId !== d.id) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) < NUM_SCRUB.threshold) return;
          if (!d.moved) { d.moved = true; d.el.blur(); }
          e.preventDefault();
          if (!d.snap) { pushHistory('Geser ' + (d.el.id || 'angka')); d.snap = true; }
          const step = parseFloat(d.el.step) || 0.1;
          const speed = Math.max(Math.abs(d.v) * NUM_SCRUB.speedRatio, step * NUM_SCRUB.minSpeed);
          const dec = Math.max(0, (String(step).split('.')[1] || '').length);
          let nv = d.v + dx * speed;
          if (d.el.min !== '') nv = Math.max(parseFloat(d.el.min), nv);
          if (d.el.max !== '') nv = Math.min(parseFloat(d.el.max), nv);
          d.el.value = nv.toFixed(dec);
          d.el.dispatchEvent(new Event('input', { bubbles: true }));
        }, { passive: false });
        const end = (e) => {
          if (!d || e.pointerId !== d.id) return;
          const { el, moved } = d;
          d = null;
          if (!moved) return;
          numScrubNoHist = true;
          try { el.dispatchEvent(new Event('change', { bubbles: true })); } finally { numScrubNoHist = false; }
        };
        document.addEventListener('pointerup', end);
        document.addEventListener('pointercancel', end);
      }
      initNumberScrub();

      ['out-res-x', 'out-res-y'].forEach(id => document.getElementById(id).addEventListener('input', () => { if (camViewObj) { applyCamFrame(true); updateCameraViewCam(camViewObj); } }));
      // Panel Data Kamera: setiap isian diterapkan saat selesai diubah
      ['cam-type', 'cam-unit', 'cam-lens', 'cam-ortho', 'cam-shiftx', 'cam-shifty', 'cam-clip-s', 'cam-clip-e', 'cam-fit', 'cam-sensor', 'cam-safe', 'cam-bg', 'cam-dof', 'cam-focus', 'cam-dofdist', 'cam-fstop', 'cam-blades', 'cam-brot', 'cam-bratio', 'cam-limits', 'cam-mist', 'cam-sensorshow', 'cam-dispsize'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', () => applyCamField(id, el));
        if (el && el.type === 'number') el.addEventListener('input', (e) => { if (!e.isTrusted) applyCamField(id, el, true); });
      });

      document.getElementById('prop-name').addEventListener('change', (e) => {
        const obj = getSelectedObject();
        if (!obj) return;
        obj.name = e.target.value.trim() || obj.name;
        obj.mesh.name = obj.name;
        updateOutliner();
        updateViewportStats();
      });

      document.getElementById('prop-parent-select').addEventListener('change', (e) => {
        const obj = getSelectedObject();
        if (!obj) return;
        pushHistory('Set Parent');
        const pid = e.target.value;
        if (!pid) {
          scene.attach(obj.mesh);
          obj.parentId = null;
        } else {
          const parentObj = state.objects.find(o => o.id === pid);
          if (parentObj) {
            parentObj.mesh.attach(obj.mesh);
            obj.parentId = parentObj.id;
          }
        }
        updateOutliner();
      });

      // ---- Principled BSDF lengkap (gaya Blender) ----
      // Properti yang didukung viewer (r128) disimpan di material; sisanya disimpan di userData dan tetap diekspor ke GLB.
      // Skala Blender: Specular IOR Level 0.5 = IOR 1.5 (disimpan sebagai specularIntensity = 1).
      function P(m) {
        if (!m.userData.phys) m.userData.phys = { specularIntensity: 1, specularColor: '#ffffff', anisotropy: 0, anisotropyRotation: 0, sheen: 0, sheenRoughness: 0.5, sheenColor: '#ffffff', subsurface: 0, coatIor: 1.5, coatTint: '#ffffff', thinFilmThickness: 0, thinFilmIor: 1.33 };
        return m.userData.phys;
      }
      const MAT_GROUPS = [
        { title: 'Surface', rows: [
          { key: 'ior', label: 'IOR', min: 1, max: 3, step: 0.01, get: m => m.ior, set: (m, v) => { m.ior = v; } }
        ]},
        { title: 'Specular', rows: [
          { key: 'spec', label: 'Specular IOR Level', min: 0, max: 1, step: 0.01, get: m => P(m).specularIntensity / 2, set: (m, v) => { P(m).specularIntensity = v * 2; } },
          { key: 'spectint', label: 'Specular Tint', type: 'color', get: m => P(m).specularColor, set: (m, v) => { P(m).specularColor = v; } },
          { key: 'aniso', label: 'Anisotropic', min: 0, max: 1, step: 0.01, disabled: true, get: m => P(m).anisotropy, set: (m, v) => { P(m).anisotropy = v; } },
          { key: 'anirot', label: 'Anisotropic Rotation', min: 0, max: 1, step: 0.01, disabled: true, get: m => P(m).anisotropyRotation, set: (m, v) => { P(m).anisotropyRotation = v; } }
        ]},
        { title: 'Subsurface', rows: [
          { key: 'sss', label: 'Subsurface Weight', min: 0, max: 1, step: 0.01, disabled: true, get: m => P(m).subsurface, set: (m, v) => { P(m).subsurface = v; } }
        ]},
        { title: 'Transmission', rows: [
          { key: 'trans', label: 'Transmission Weight', min: 0, max: 1, step: 0.01, get: m => m.transmission, set: (m, v) => { m.transmission = v; } }
        ]},
        { title: 'Coat', rows: [
          { key: 'coat', label: 'Coat Weight', min: 0, max: 1, step: 0.01, get: m => m.clearcoat, set: (m, v) => { m.clearcoat = v; } },
          { key: 'coatr', label: 'Coat Roughness', min: 0, max: 1, step: 0.01, get: m => m.clearcoatRoughness, set: (m, v) => { m.clearcoatRoughness = v; } },
          { key: 'coati', label: 'Coat IOR', min: 1, max: 3, step: 0.01, disabled: true, get: m => P(m).coatIor, set: (m, v) => { P(m).coatIor = v; } },
          { key: 'coatt', label: 'Coat Tint', type: 'color', disabled: true, get: m => P(m).coatTint, set: (m, v) => { P(m).coatTint = v; } }
        ]},
        { title: 'Thin Film', rows: [
          { key: 'tfth', label: 'Thickness (nm)', min: 0, max: 2000, step: 1, disabled: true, get: m => P(m).thinFilmThickness, set: (m, v) => { P(m).thinFilmThickness = v; } },
          { key: 'tfior', label: 'Thin Film IOR', min: 1, max: 3, step: 0.01, disabled: true, get: m => P(m).thinFilmIor, set: (m, v) => { P(m).thinFilmIor = v; } }
        ]},
        { title: 'Sheen', rows: [
          { key: 'sheen', label: 'Sheen Weight', min: 0, max: 1, step: 0.01, get: m => P(m).sheen, set: (m, v) => { P(m).sheen = v; } },
          { key: 'sheenr', label: 'Sheen Roughness', min: 0, max: 1, step: 0.01, get: m => P(m).sheenRoughness, set: (m, v) => { P(m).sheenRoughness = v; } },
          { key: 'sheent', label: 'Sheen Tint', type: 'color', get: m => P(m).sheenColor, set: (m, v) => { P(m).sheenColor = v; } }
        ]}
      ];
      function buildMatExtra() {
        const box = document.getElementById('mat-extra');
        if (!box) return;
        box.innerHTML = '';
        MAT_GROUPS.forEach(g => {
          const t = document.createElement('div');
          t.className = 'prop-section-title'; t.style.marginTop = '8px'; t.textContent = g.title;
          box.appendChild(t);
          g.rows.forEach(r => {
            const row = document.createElement('div');
            row.className = 'prop-row';
            const lab = document.createElement('span');
            lab.className = 'prop-label'; lab.textContent = r.label;
            row.appendChild(lab);
            const push = (v) => { const o = getSelectedObject(); if (o && o.pbrMaterial) { toPhysical(o); r.set(o.pbrMaterial, v); } };
            const markUpdate = () => { const o = getSelectedObject(); if (o && o.pbrMaterial) o.pbrMaterial.needsUpdate = true; };
            if (r.type === 'color') {
              const c = document.createElement('input');
              c.type = 'color'; c.id = 'mp-' + r.key;
              c.style.cssText = 'width:100%;height:22px;border:none;background:transparent;';
              c.addEventListener('input', () => push(c.value));
              row.appendChild(c);
            } else {
              const wrap = document.createElement('div');
              wrap.style.cssText = 'display:flex;gap:4px;align-items:center;width:100%;';
              const s = document.createElement('input');
              s.type = 'range'; s.className = 'blender-slider'; s.id = 'mp-' + r.key;
              s.min = r.min; s.max = r.max; s.step = r.step;
              s.style.flex = '1';
              const n = document.createElement('input');
              n.type = 'number'; n.className = 'blender-input'; n.id = 'mpn-' + r.key;
              n.min = r.min; n.max = r.max; n.step = r.step;
              n.style.width = '70px';
              s.addEventListener('input', () => { n.value = s.value; push(parseFloat(s.value)); });
              s.addEventListener('change', markUpdate);
              n.addEventListener('change', () => {
                let v = parseFloat(n.value); if (!isFinite(v)) return;
                v = Math.min(r.max, Math.max(r.min, v));
                s.value = v; n.value = v; push(v); markUpdate();
              });
              wrap.appendChild(s); wrap.appendChild(n);
              row.appendChild(wrap);
            }
            if (r.disabled) {
              row.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
              row.style.opacity = '0.4';
              row.title = 'Belum didukung three.js (r128) di viewer ini';
            }
            box.appendChild(row);
          });
        });
        const reset = document.createElement('button');
        reset.className = 'blender-btn'; reset.style.marginTop = '6px'; reset.textContent = 'Reset Principled Defaults';
        reset.addEventListener('click', () => {
          const o = getSelectedObject(); if (!o || !o.pbrMaterial) return;
          toPhysical(o);
          applyPhys(o.pbrMaterial, null);
          syncMatExtra(o.pbrMaterial);
          o.pbrMaterial.needsUpdate = true;
        });
        box.appendChild(reset);
      }
      function syncMatExtra(m) {
        MAT_GROUPS.forEach(g => g.rows.forEach(r => {
          const v = r.get(m);
          if (r.type === 'color') { const c = document.getElementById('mp-' + r.key); if (c) c.value = v; return; }
          const s = document.getElementById('mp-' + r.key), n = document.getElementById('mpn-' + r.key);
          if (s) s.value = v;
          if (n) n.value = Math.round(v * 1000) / 1000;
        }));
      }
      // Ringkasan lengkap untuk ekspor dan proyek (nilai skala three.js untuk yang didukung viewer)
      function physOf(m) {
        const d = P(m);
        return {
          ior: m.ior, transmission: m.transmission, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRoughness,
          specularIntensity: d.specularIntensity, specularColor: d.specularColor,
          anisotropy: d.anisotropy, anisotropyRotation: d.anisotropyRotation,
          sheen: d.sheen, sheenRoughness: d.sheenRoughness, sheenColor: d.sheenColor,
          emissive: '#' + m.emissive.getHexString()
        };
      }
      function applyPhys(m, p) {
        p = p || {};
        const f = (k, dflt) => (p[k] !== undefined ? p[k] : dflt);
        m.ior = f('ior', 1.5);
        m.transmission = f('transmission', 0);
        m.clearcoat = f('clearcoat', 0);
        m.clearcoatRoughness = f('clearcoatRoughness', 0.03);
        m.emissive.set(p.emissive || '#000000');
        const d = P(m);
        d.specularIntensity = f('specularIntensity', 1);
        d.specularColor = p.specularColor || '#ffffff';
        d.anisotropy = f('anisotropy', 0);
        d.anisotropyRotation = f('anisotropyRotation', 0);
        d.sheen = f('sheen', 0);
        d.sheenRoughness = f('sheenRoughness', 0.5);
        d.sheenColor = p.sheenColor || '#ffffff';
      }
      // Pastikan material objek adalah MeshPhysicalMaterial (agar properti lengkap tersedia)
      function toPhysical(o) {
        if (!o || !o.pbrMaterial || o.pbrMaterial.isMeshPhysicalMaterial || o.isLight || o.isEmpty || o.isArmature) return;
        const old = o.pbrMaterial;
        const nm = new THREE.MeshPhysicalMaterial({
          color: old.color ? old.color.clone() : new THREE.Color(0xcccccc),
          metalness: old.metalness ?? 0.1,
          roughness: old.roughness ?? 0.45,
          emissive: old.emissive ? old.emissive.clone() : new THREE.Color(0, 0, 0),
          emissiveIntensity: old.emissiveIntensity ?? 0,
          transparent: true,
          opacity: old.opacity ?? 1,
          side: old.side ?? THREE.DoubleSide,
          map: old.map || null,
          flatShading: !!old.flatShading
        });
        if (o.mesh && o.mesh.material === old) o.mesh.material = nm;
        o.pbrMaterial = nm;
        if (o.mesh && o.mesh.material === o.pbrMaterial) o.mesh.material.needsUpdate = true;
      }
      buildMatExtra();
      buildImgTexUI();
      buildSlotUI();

      // Perubahan nilai material masuk undo saat slider / warna dilepas
      ['mat-color', 'mat-metallic', 'mat-roughness', 'mat-emission', 'mat-emission-color', 'mat-alpha', 'mat-doublesided'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('pointerdown', () => pushHistory('Material'));
      });
      document.getElementById('mat-color').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        obj.pbrMaterial.color.set(e.target.value);
      });

      document.getElementById('mat-metallic').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) obj.pbrMaterial.metalness = parseFloat(e.target.value);
      });

      document.getElementById('mat-roughness').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) obj.pbrMaterial.roughness = parseFloat(e.target.value);
      });

      document.getElementById('mat-emission').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) obj.pbrMaterial.emissiveIntensity = parseFloat(e.target.value);
      });

      document.getElementById('mat-emission-color').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) obj.pbrMaterial.emissive.set(e.target.value);
      });

      document.getElementById('mat-doublesided').addEventListener('change', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) {
          obj.pbrMaterial.side = e.target.checked ? THREE.DoubleSide : THREE.FrontSide;
          obj.pbrMaterial.needsUpdate = true;
        }
      });

      document.getElementById('mat-alpha').addEventListener('input', (e) => {
        const obj = getSelectedObject();
        if (obj && obj.pbrMaterial) obj.pbrMaterial.opacity = parseFloat(e.target.value);
      });

      document.getElementById('mat-texture').addEventListener('change', (e) => {
        const obj = getSelectedObject();
        if (obj) applyProceduralTextureToObject(obj, e.target.value);
      });

      document.querySelectorAll('[data-modifier]').forEach(btn => {
        btn.addEventListener('click', () => applyModifierToSelected(btn.dataset.modifier));
      });
      document.getElementById('mod-apply-all').addEventListener('click', () => applyModifierStackPermanently(getSelectedObject()));
      document.getElementById('mod-stack-list').addEventListener('click', e => {
        const b = e.target.closest('[data-mod-act]');
        if (b && b.dataset.modAct !== 'toggle') modStackAction(b.dataset.modAct, Number(b.dataset.i));
      });
      document.getElementById('mod-stack-list').addEventListener('change', e => {
        const c = e.target.closest('[data-mod-act="toggle"]');
        if (c) modStackAction('toggle', Number(c.dataset.i));
        const lv = e.target.closest('[data-mod-act="levels"]');
        if (lv) modStackAction('levels', Number(lv.dataset.i), Number(lv.value));
        const t = e.target.closest('[data-mod-act="thick"]');
        if (t) modStackAction('thick', Number(t.dataset.i), Number(t.value));
      });

      document.getElementById('world-bg-color').addEventListener('input', (e) => scene.background.set(e.target.value));
      document.getElementById('world-sun').addEventListener('input', (e) => { state.sunBase = parseFloat(e.target.value); dirLight.intensity = state.sunBase * (state.lightScale || 1); });
      document.getElementById('world-grid-size').addEventListener('change', (e) => {
        const sz = parseInt(e.target.value, 10) || 100;
        rebuildFloorGrid(sz);
        showToast(`Floor Grid Expanded: ${sz} x ${sz} m`);
      });

      // Dock Hide/Show & Axis Navigation
      const rightSidebar = document.getElementById('right-sidebar');
