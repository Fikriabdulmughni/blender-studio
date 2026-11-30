      const reopenDockTab = document.getElementById('reopen-dock-tab');
      function toggleRightDock() {
        areaLayout.hideRight = !areaLayout.hideRight;
        saveAreaLayout();
        renderAreas();
      }
      document.getElementById('btn-toggle-dock').addEventListener('click', toggleRightDock);
      document.getElementById('btn-collapse-dock').addEventListener('click', toggleRightDock);
      reopenDockTab.addEventListener('click', toggleRightDock);

      document.getElementById('btn-toggle-grid').addEventListener('click', (e) => {
        state.gridVisible = !state.gridVisible;
        gridHelper.visible = state.gridVisible;
        e.target.classList.toggle('active', state.gridVisible);
      });

      document.getElementById('btn-toggle-snap').addEventListener('click', (e) => {
        state.snapEnabled = !state.snapEnabled;
        transformControls.setTranslationSnap(state.snapEnabled ? 0.5 : null);
        transformControls.setRotationSnap(state.snapEnabled ? THREE.MathUtils.degToRad(15) : null);
        e.target.classList.toggle('active', state.snapEnabled);
      });

      // Cursor Tool: tombol aktif/mati; klik tool lain mematikannya
      const cursorToolBtn = document.getElementById('btn-tool-cursor');
      cursorToolBtn.addEventListener('click', () => {
        cursorToolOn = !cursorToolOn;
        cursorToolBtn.classList.toggle('active', cursorToolOn);
        pivotMenu.hidden = true;
        showToast(cursorToolOn ? 'Ketuk viewport untuk taruh 3D Cursor' : 'Cursor Tool mati');
      });
      document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => {
        cursorToolOn = false;
        cursorToolBtn.classList.remove('active');
      }));

      // Pivot Point (seperti Blender) + menu 3D Cursor
      const pivotBtn = document.getElementById('btn-pivot');
      const pivotMenu = document.getElementById('pivot-menu');
      const PIVOT_LABEL = { median: 'Median Point', cursor: '3D Cursor', individual: 'Individual Origins', active: 'Active Element' };
      function refreshPivotMenu() {
        pivotMenu.querySelectorAll('[data-pivot]').forEach(b => b.classList.toggle('active', b.dataset.pivot === state.pivot));
      }
      pivotBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = pivotBtn.getBoundingClientRect();
        pivotMenu.style.left = Math.min(r.right + 8, window.innerWidth - 250) + 'px';
        pivotMenu.style.top = Math.max(8, r.top) + 'px';
        pivotMenu.hidden = !pivotMenu.hidden;
        refreshPivotMenu();
      });
      pivotMenu.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.pivot) {
          state.pivot = b.dataset.pivot;
          showToast('Pivot: ' + PIVOT_LABEL[state.pivot]);
          refreshPivotMenu();
          pivotMenu.hidden = true;
        } else if (b.id === 'btn-cursor-selected') { cursorToSelected(); pivotMenu.hidden = true; }
        else if (b.id === 'btn-cursor-reset') { cursorReset(); pivotMenu.hidden = true; }
      });
      document.addEventListener('pointerdown', (e) => {
        if (!pivotMenu.hidden && !pivotMenu.contains(e.target) && e.target !== pivotBtn) pivotMenu.hidden = true;
      }, true);

      document.getElementById('btn-tool-delete').addEventListener('click', () => {
        if (state.interactionMode === 'edit') showEditDeleteMenu(); else showObjectDeleteMenu();
      });
      document.getElementById('btn-undo').addEventListener('click', undoAction);
      document.getElementById('btn-redo').addEventListener('click', redoAction);

      document.querySelectorAll('[data-axis]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ax = btn.dataset.axis;
          const dist = 8;
          if (ax === 'x') activeCamera.position.set(dist, 0.8, 0);
          else if (ax === 'y') activeCamera.position.set(0, dist, 0.01);
          else activeCamera.position.set(0, 0.8, dist);
          orbitControls.target.set(0, 0.8, 0);
          orbitControls.update();
        });
      });

      document.getElementById('btn-toggle-ortho').addEventListener('click', (e) => {
        if (camViewObj) setCameraView(null);
        state.isOrtho = !state.isOrtho;
        const prevCam = activeCamera;
        activeCamera = state.isOrtho ? orthoCamera : perspCamera;
        activeCamera.position.copy(prevCam.position);
        activeCamera.quaternion.copy(prevCam.quaternion);
        orbitControls.object = activeCamera;
        transformControls.camera = activeCamera;
        e.target.textContent = state.isOrtho ? 'O' : 'P';
        updateViewportStats();
      });

      document.getElementById('btn-frame-selected').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj) return;
        const wp = new THREE.Vector3();
        obj.mesh.getWorldPosition(wp);
        orbitControls.target.copy(wp);
        orbitControls.update();
      });

      // Timeline & Keyframes
      document.getElementById('btn-insert-kf').addEventListener('click', () => insertKeyframe(false));
      document.getElementById('tl-insert-key').addEventListener('click', () => insertKeyframe(false));
      document.getElementById('btn-delete-kf').addEventListener('click', () => {
        const obj = getSelectedObject();
        if (!obj) return;
        obj.keyframes = obj.keyframes.filter(k => k.frame !== state.currentFrame);
        showToast(`Deleted Keyframe at Frame ${state.currentFrame}`);
      });

      document.getElementById('kf-interp').addEventListener('change', (e) => {
        state.kfInterpolation = e.target.value;
        const obj = getSelectedObject();
        if (obj) obj.keyframes.forEach(k => k.interp = state.kfInterpolation);
      });

      document.getElementById('btn-auto-key').addEventListener('click', (e) => {
        state.autoKey = !state.autoKey;
        e.target.classList.toggle('active', state.autoKey);
        showToast(state.autoKey ? 'Auto Keying ON' : 'Auto Keying OFF');
      });

      function setFrameDisplay() {
        const fd = document.getElementById('frame-display');
        if (fd && document.activeElement !== fd) fd.value = state.currentFrame;
      }
      // Lompat ke frame tertentu (dari kolom Frame), boleh di luar rentang Start-End seperti Blender
      function setFrameRaw(f) {
        state.currentFrame = Math.round(f);
        setFrameDisplay();
        evaluateKeyframesAtFrame(state.currentFrame);
        renderTimelineVisuals();
      }
      function setFrame(f) {
        const lo = state.frameStart, hi = state.frameEnd;
        state.currentFrame = Math.min(hi, Math.max(lo, Math.round(f)));
        document.getElementById('timeline-slider').value = state.currentFrame;
        setFrameDisplay();
        evaluateKeyframesAtFrame(state.currentFrame);
        renderTimelineVisuals();
      }
      function syncPlayButton() {
        document.getElementById('tl-play-pause').innerHTML = state.isPlaying ? '&#10074;&#10074;' : '&#9654;';
      }
      let playDir = 1;
      let tlView = { start: 1, end: 250 };
      const kfSel = new Set();
      let tlHover = false;
      let tlDrag = null;
      let tlBox = null;
      let tlClip = [];
      const tlOpen = new Set();
      const tlKeyChans = new Set(KEY_CHANNELS);
      let tlOnlySel = true;
      if (!state.markers) state.markers = [];
      // Objek yang ditampilkan di timeline (Only Show Selected)
      function tlVisible(o) {
        if (o.isLight) return false;
        if (!tlOnlySel) return true;
        const sel = getSelectedObject();
        return !!sel && sel.id === o.id;
      }
      function toggleMarker(frame = state.currentFrame) {
        pushHistory('Marker');
        const i = state.markers.findIndex(m => m.frame === frame);
        if (i >= 0) { state.markers.splice(i, 1); showToast(`Marker dihapus di frame ${frame}`); }
        else { state.markers.push({ frame, name: 'F_' + frame }); state.markers.sort((a, b) => a.frame - b.frame); showToast(`Marker di frame ${frame}`); }
        renderTimelineVisuals();
      }
      function advanceFrame() {
        let n = state.currentFrame + playDir;
        if (n > state.frameEnd) {
          if (state.loop) n = state.frameStart;
          else { state.isPlaying = false; syncPlayButton(); n = state.frameEnd; }
        } else if (n < state.frameStart) {
          if (state.loop) n = state.frameEnd;
          else { state.isPlaying = false; syncPlayButton(); n = state.frameStart; }
        }
        setFrame(n);
      }
      function jumpKeyframe(dir) {
        const obj = getSelectedObject();
        const fr = obj && obj.keyframes ? [...new Set(obj.keyframes.map(k => k.frame))].sort((a, b) => a - b) : [];
        if (!fr.length) { showToast('No keyframes on the selected object'); return; }
        const t = dir > 0 ? fr.find(f => f > state.currentFrame) : [...fr].reverse().find(f => f < state.currentFrame);
        if (t === undefined) { showToast(dir > 0 ? 'Already at the last keyframe' : 'Already at the first keyframe'); return; }
        setFrame(t);
      }
      function tlPct(f) { return ((f - tlView.start) / Math.max(1e-6, tlView.end - tlView.start)) * 100; }
      function tlNiceStep(span) {
        for (const st of [1, 2, 5, 10, 20, 25, 50, 100, 200, 500]) if (span / st <= 12) return st;
        return 1000;
      }
      function tlDiamond(objId, frame, c) {
        const recs = keyRecords(objId || null, frame, c || null);
        const on = recs.length > 0 && recs.every(r => kfSel.has(keyId(r.obj.id, frame, r.kf.c)));
        return `<span class="tl-dia${on ? ' tl-dia-sel' : ''}" data-obj="${objId || ''}" data-frame="${frame}"${c ? ` data-c="${c}"` : ''} style="left:${tlPct(frame)}%"></span>`;
      }
      // Baris timeline: ringkasan, lalu tiap objek; objek yang dibuka menampilkan Location, Rotation, Scale
      function tlLines() {
        const lines = [{ kind: 'sum' }];
        state.objects.forEach(o => {
          if (!tlVisible(o) || !o.keyframes || !o.keyframes.length) return;
          lines.push({ kind: 'obj', o });
          if (tlOpen.has(o.id)) KEY_CHANNELS.forEach(c => lines.push({ kind: 'ch', o, c }));
        });
        return lines;
      }

      function renderTimelineVisuals() {
        const ruler = document.getElementById('tl-ruler'), rows = document.getElementById('tl-rows');
        const chan = document.getElementById('tl-channels'), ph = document.getElementById('tl-playhead');
        if (!ruler || !rows || !chan || !ph) return;
        const v0 = tlView.start, v1 = tlView.end, span = Math.max(1, v1 - v0);
        const step = tlNiceStep(span);
        let rh = '';
        for (let f = Math.ceil(v0 / step) * step; f <= v1; f += step) {
          rh += `<span class="tl-tick" style="left:${tlPct(f)}%"><i></i>${f}</span>`;
        }
        (state.markers || []).forEach(m => { if (m.frame >= v0 - 1 && m.frame <= v1 + 1) rh += `<span class="tl-mk" data-mf="${m.frame}" style="left:${tlPct(m.frame)}%">&#9660;${escapeHtml(m.name || String(m.frame))}</span>`; });
        ruler.innerHTML = rh;

        const sel = getSelectedObject();
        const inView = f => f >= v0 - 1 && f <= v1 + 1;
        let ch = '<div style="height:22px"></div>';
        // area di luar rentang Start-End diredupkan
        let rw = '';
        const sLo = state.frameStart, sHi = state.frameEnd;
        if (tlPct(sLo) > 0) rw += `<div class="tl-shade" style="left:0;width:${Math.min(100, tlPct(sLo))}%"></div>`;
        if (tlPct(sHi) < 100) rw += `<div class="tl-shade" style="left:${Math.max(0, tlPct(sHi))}%;right:0"></div>`;
        tlLines().forEach(L => {
          let d = '';
          if (L.kind === 'sum') {
            ch += '<div class="tl-chan">Summary</div>';
            const frames = new Set();
            state.objects.forEach(o => { if (tlVisible(o)) (o.keyframes || []).forEach(k => frames.add(k.frame)); });
            frames.forEach(f => { if (inView(f)) d += tlDiamond(null, f); });
            rw += `<div class="tl-row tl-row-sum">${d}</div>`;
          } else if (L.kind === 'obj') {
            const o = L.o;
            ch += `<div class="tl-chan${sel && sel.id === o.id ? ' tl-chan-active' : ''}" data-tog="${o.id}"><span class="tl-tog">${tlOpen.has(o.id) ? '&#9662;' : '&#9656;'}</span>${escapeHtml(o.name)}</div>`;
            new Set(o.keyframes.map(k => k.frame)).forEach(f => { if (inView(f)) d += tlDiamond(o.id, f); });
            rw += `<div class="tl-row">${d}</div>`;
          } else {
            ch += `<div class="tl-chan tl-chan-sub">${KEY_CH_LABEL[L.c]}</div>`;
            L.o.keyframes.forEach(k => { if (k.c === L.c && inView(k.frame)) d += tlDiamond(L.o.id, k.frame, L.c); });
            rw += `<div class="tl-row">${d}</div>`;
          }
        });
        chan.innerHTML = ch;
        rows.innerHTML = rw;
        ph.style.left = tlPct(state.currentFrame) + '%';
      }

      function tlDeleteSelectedKeys() {
        if (!kfSel.size) { showToast('Select keyframes first'); return; }
        pushHistory('Delete Keyframes');
        state.objects.forEach(o => {
          if (o.keyframes) o.keyframes = o.keyframes.filter(k => !kfSel.has(keyId(o.id, k.frame, k.c)));
        });
        kfSel.clear();
        renderTimelineVisuals();
        evaluateKeyframesAtFrame(state.currentFrame);
        showToast('Keyframe dihapus');
      }

      (function setupTimeline() {
        const main = document.getElementById('tl-main');
        const ruler = document.getElementById('tl-ruler');
        const rows = document.getElementById('tl-rows');
        const tStart = document.getElementById('tl-start'), tEnd = document.getElementById('tl-end');
        const tFps = document.getElementById('tl-fps'), tLoop = document.getElementById('tl-loop');
        const tInterp = document.getElementById('tl-interp');

        const syncRangeFields = () => { tStart.value = state.frameStart; tEnd.value = state.frameEnd; };
        document.getElementById('tl-jump-start').addEventListener('click', () => setFrame(state.frameStart));
        document.getElementById('tl-jump-end').addEventListener('click', () => setFrame(state.frameEnd));
        document.getElementById('tl-prev-key').addEventListener('click', () => jumpKeyframe(-1));
        document.getElementById('tl-next-key').addEventListener('click', () => jumpKeyframe(1));
        document.getElementById('tl-play-pause').addEventListener('click', () => { playDir = 1; state.isPlaying = !state.isPlaying; syncPlayButton(); });
        document.getElementById('tl-play-rev').addEventListener('click', () => { playDir = -1; state.isPlaying = true; syncPlayButton(); });
        document.getElementById('tl-delete-key').addEventListener('click', () => {
          const obj = getSelectedObject();
          if (!obj) return;
          pushHistory('Delete Keyframe');
          obj.keyframes = obj.keyframes.filter(k => k.frame !== state.currentFrame);
          renderTimelineVisuals();
          evaluateKeyframesAtFrame(state.currentFrame);
        });
        document.getElementById('tl-view-all').addEventListener('click', () => {
          tlView = { start: state.frameStart, end: state.frameEnd + 1 };
          renderTimelineVisuals();
        });
        tStart.addEventListener('change', () => {
          const v = Math.max(1, parseInt(tStart.value, 10) || 1);
          state.frameStart = v;
          if (state.frameEnd <= v) state.frameEnd = v + 1;
          syncRangeFields();
          tlView = { start: state.frameStart, end: state.frameEnd + 1 };
          setFrame(state.currentFrame);
        });
        tEnd.addEventListener('change', () => {
          const v = Math.max(state.frameStart + 1, parseInt(tEnd.value, 10) || state.frameEnd);
          state.frameEnd = v;
          syncRangeFields();
          tlView = { start: state.frameStart, end: state.frameEnd + 1 };
          setFrame(state.currentFrame);
        });
        tFps.addEventListener('change', () => { state.fps = Math.max(1, parseInt(tFps.value, 10) || 24); tFps.value = state.fps; });
        tLoop.addEventListener('change', () => { state.loop = tLoop.checked; });
        tInterp.addEventListener('change', () => {
          state.kfInterpolation = tInterp.value;
          state.objects.forEach(o => (o.keyframes || []).forEach(k => { if (kfSel.has(keyId(o.id, k.frame, k.c))) k.interp = tInterp.value; }));
          evaluateKeyframesAtFrame(state.currentFrame);
        });

        document.getElementById('tl-del-keys').addEventListener('click', tlDeleteSelectedKeys);
        document.getElementById('tl-mark-add').addEventListener('click', () => toggleMarker());
        document.getElementById('tl-only-sel').addEventListener('click', (e) => {
          tlOnlySel = !tlOnlySel;
          e.currentTarget.classList.toggle('active', tlOnlySel);
          renderTimelineVisuals();
        });
        const hdr = document.getElementById('tl-header');
        document.getElementById('tl-hdr-left').addEventListener('click', () => hdr.scrollBy({ left: -140, behavior: 'smooth' }));
        document.getElementById('tl-hdr-right').addEventListener('click', () => hdr.scrollBy({ left: 140, behavior: 'smooth' }));
        // Buka/tutup objek (kanal Location/Rotation/Scale)
        document.getElementById('tl-channels').addEventListener('click', (e) => {
          const t = e.target.closest && e.target.closest('[data-tog]');
          if (!t) return;
          const id = t.dataset.tog;
          if (tlOpen.has(id)) tlOpen.delete(id); else tlOpen.add(id);
          renderTimelineVisuals();
        });
        // Kanal untuk +Key (Loc / Rot / Scl)
        [['tl-ch-pos', 'pos'], ['tl-ch-rot', 'rot'], ['tl-ch-scl', 'scl']].forEach(([bid, c]) => {
          const b = document.getElementById(bid);
          b.classList.toggle('active', tlKeyChans.has(c));
          b.addEventListener('click', () => {
            if (tlKeyChans.has(c)) tlKeyChans.delete(c); else tlKeyChans.add(c);
            b.classList.toggle('active', tlKeyChans.has(c));
          });
        });

        // Scrub di ruler
        let scrubbing = false;
        const scrubTo = (clientX) => {
          const r = ruler.getBoundingClientRect();
          const t = Math.min(1, Math.max(0, (clientX - r.left) / Math.max(1, r.width)));
          setFrame(tlView.start + t * (tlView.end - tlView.start));
        };
        ruler.addEventListener('pointerdown', (e) => {
          const mk = e.target.closest && e.target.closest('.tl-mk');
          if (mk) { setFrame(Number(mk.dataset.mf)); return; }
          scrubbing = true; ruler.setPointerCapture(e.pointerId); scrubTo(e.clientX);
        });
        ruler.addEventListener('pointermove', (e) => { if (scrubbing) scrubTo(e.clientX); });
        ruler.addEventListener('pointerup', () => { scrubbing = false; });
        ruler.addEventListener('pointercancel', () => { scrubbing = false; });

        // Pilih, geser keyframe di area baris
        rows.addEventListener('pointerdown', (e) => {
          const dia = e.target.closest('.tl-dia');
          if (!dia) {
            // area kosong: mulai kotak seleksi (mouse atau sentuh)
            const rr = rows.getBoundingClientRect();
            tlBox = { pid: e.pointerId, x0: e.clientX - rr.left, y0: e.clientY - rr.top, x: e.clientX - rr.left, y: e.clientY - rr.top, shift: e.shiftKey, rect: rr, el: null };
            rows.setPointerCapture(e.pointerId);
            if (!e.shiftKey) kfSel.clear();
            renderTimelineVisuals();
            return;
          }
          const frame = Number(dia.dataset.frame);
          const recs = keyRecords(dia.dataset.obj || null, frame, dia.dataset.c || null);
          const ids = recs.map(r => keyId(r.obj.id, frame, r.kf.c));
          if (e.shiftKey) { const all = ids.every(id => kfSel.has(id)); ids.forEach(id => (all ? kfSel.delete(id) : kfSel.add(id))); }
          else if (!ids.every(id => kfSel.has(id))) { kfSel.clear(); ids.forEach(id => kfSel.add(id)); }
          const items = [];
          kfSel.forEach(id => { const r = keyFromId(id); if (r) items.push({ obj: r.obj, kf: r.kf, frame0: r.kf.frame }); });
          tlDrag = { startX: e.clientX, width: Math.max(1, rows.getBoundingClientRect().width), pid: e.pointerId, items, pushed: false, moved: false };
          rows.setPointerCapture(e.pointerId);
          renderTimelineVisuals();
        });
        rows.addEventListener('pointermove', (e) => {
          const d = tlDrag;
          if (!d || d.pid !== e.pointerId) return;
          const dx = e.clientX - d.startX;
          if (!d.moved && Math.abs(dx) < 3) return;
          if (!d.pushed) { pushHistory('Move Keyframes'); d.pushed = true; }
          d.moved = true;
          const delta = Math.round((dx / d.width) * (tlView.end - tlView.start));
          d.items.forEach(it => { it.kf.frame = Math.max(1, it.frame0 + delta); });
          renderTimelineVisuals();
        });
        // ---- kotak seleksi ----
        const boxRect = (b = tlBox) => {
          const x = Math.min(b.x0, b.x), y = Math.min(b.y0, b.y);
          return { x, y, w: Math.abs(b.x - b.x0), h: Math.abs(b.y - b.y0) };
        };
        const drawBox = () => {
          if (!tlBox.el) { tlBox.el = document.createElement('div'); tlBox.el.className = 'tl-boxsel'; rows.appendChild(tlBox.el); }
          const r = boxRect(tlBox);
          Object.assign(tlBox.el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
        };
        const finishBox = () => {
          const b = tlBox; tlBox = null;
          if (!b) return;
          if (b.el) b.el.remove();
          const r = boxRect(b);
          if (r.w < 4 && r.h < 4) { renderTimelineVisuals(); return; }
          const rect = rows.getBoundingClientRect();
          const hit = [];
          rows.querySelectorAll('.tl-dia').forEach(d => {
            const q = d.getBoundingClientRect();
            const cx = q.left + q.width / 2 - rect.left, cy = q.top + q.height / 2 - rect.top;
            if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) hit.push(d);
          });
          if (!b.shift) kfSel.clear();
          hit.forEach(d => {
            const frame = Number(d.dataset.frame);
            keyRecords(d.dataset.obj || null, frame, d.dataset.c || null).forEach(r => kfSel.add(keyId(r.obj.id, frame, r.kf.c)));
          });
          renderTimelineVisuals();
        };
        rows.addEventListener('pointermove', (e) => {
          if (!tlBox || tlBox.pid !== e.pointerId) return;
          tlBox.x = e.clientX - tlBox.rect.left; tlBox.y = e.clientY - tlBox.rect.top;
          drawBox();
        });
        const endBox = (e) => { if (tlBox && tlBox.pid === e.pointerId) finishBox(); };
        rows.addEventListener('pointerup', endBox);
        rows.addEventListener('pointercancel', endBox);

        // ---- copy / paste / grab ----
        const selectedItems = () => {
          const items = [];
          kfSel.forEach(id => { const r = keyFromId(id); if (r) items.push({ obj: r.obj, kf: r.kf }); });
          return items;
        };
        const copyKeys = () => {
          const items = selectedItems();
          if (!items.length) { showToast('Select keyframes first'); return; }
          const minF = Math.min(...items.map(it => it.kf.frame));
          tlClip = items.map(it => ({ objId: it.obj.id, rel: it.kf.frame - minF, c: it.kf.c, v: [...it.kf.v], interp: it.kf.interp, ease: it.kf.ease, ht: it.kf.ht, hl: JSON.parse(JSON.stringify(it.kf.hl || null)), hr: JSON.parse(JSON.stringify(it.kf.hr || null)) }));
          showToast(`${tlClip.length} keyframe disalin`);
        };
        const pasteKeys = () => {
          if (!tlClip.length) { showToast('Nothing copied yet'); return; }
          pushHistory('Paste Keyframes');
          const base = state.currentFrame;
          kfSel.clear();
          tlClip.forEach(c => {
            const o = state.objects.find(x => x.id === c.objId) || getSelectedObject();
            if (!o) return;
            const f = Math.max(1, base + c.rel);
            o.keyframes = (o.keyframes || []).filter(k => !(k.frame === f && k.c === c.c));
            o.keyframes.push({ frame: f, c: c.c, v: [...c.v], interp: c.interp, ease: c.ease, ht: c.ht, hl: JSON.parse(JSON.stringify(c.hl)), hr: JSON.parse(JSON.stringify(c.hr)) });
            o.keyframes.sort((a, b) => a.frame - b.frame);
            kfSel.add(keyId(o.id, f, c.c));
          });
          evaluateKeyframesAtFrame(state.currentFrame);
          renderTimelineVisuals();
        };
        // Grab: geser keyframe terpilih mengikuti gerak mouse sampai diklik (Esc = batal)
        let tlGrab = null;
        const grabStart = () => {
          const items = selectedItems();
          if (!items.length) { showToast('Select keyframes first'); return; }
          pushHistory('Move Keyframes');
          tlGrab = { items: items.map(it => ({ obj: it.obj, kf: it.kf, frame0: it.kf.frame })), startX: null, width: Math.max(1, rows.getBoundingClientRect().width), pending: true };
          document.getElementById('tl-grab-keys').classList.add('tl-grab-on');
          showToast('Drag, then tap to finish (Esc to cancel)');
        };
        const grabEnd = (cancel) => {
          if (!tlGrab) return;
          if (cancel) tlGrab.items.forEach(it => { it.kf.frame = it.frame0; });
          const newSel = new Set();
          const touched = new Set();
          tlGrab.items.forEach(it => touched.add(it.obj));
          const movedKf = new Set(tlGrab.items.map(it => it.kf));
          touched.forEach(o => cleanupKeys(o, movedKf));
          tlGrab.items.forEach(it => { if (it.obj.keyframes.includes(it.kf)) newSel.add(keyId(it.obj.id, it.kf.frame, it.kf.c)); });
          kfSel.clear(); newSel.forEach(id => kfSel.add(id));
          tlGrab = null;
          document.getElementById('tl-grab-keys').classList.remove('tl-grab-on');
          evaluateKeyframesAtFrame(state.currentFrame);
          renderTimelineVisuals();
        };
        const grabMove = (clientX) => {
          const g = tlGrab;
          if (g.startX === null) g.startX = clientX;
          const dx = clientX - g.startX;
          const delta = Math.round((dx / g.width) * (tlView.end - tlView.start));
          g.items.forEach(it => { it.kf.frame = Math.max(1, it.frame0 + delta); });
          renderTimelineVisuals();
        };
        document.getElementById('tl-select-all').addEventListener('click', () => {
          kfSel.clear();
          state.objects.forEach(o => (o.keyframes || []).forEach(kf => kfSel.add(keyId(o.id, kf.frame, kf.c))));
          renderTimelineVisuals();
        });
        document.getElementById('tl-copy-keys').addEventListener('click', copyKeys);
        document.getElementById('tl-paste-keys').addEventListener('click', pasteKeys);
        document.getElementById('tl-grab-keys').addEventListener('click', () => (tlGrab ? grabEnd(false) : grabStart()));
        window.addEventListener('pointermove', (e) => { if (tlGrab && tlGrab.pending !== undefined) grabMove(e.clientX); });
        window.addEventListener('pointerdown', (e) => {
          if (!tlGrab) return;
          if (e.target.closest && e.target.closest('#tl-grab-keys')) return;
          if (e.target.closest && e.target.closest('#tl-main')) grabEnd(false);
        }, true);

        // ---- menu konteks: klik kanan, atau tahan layar 450 ms (dibatalkan jika jari bergerak / jari kedua) ----
        const TL_HOLD_MOVE = 10;
        let lpTimer = null, lpStart = null, lpFiredAt = 0;
        const lpCancel = () => { if (lpTimer) clearTimeout(lpTimer); lpTimer = null; lpStart = null; };
        const frameAtX = (x) => {
          const r = rows.getBoundingClientRect();
          return Math.max(1, Math.round(tlView.start + ((x - r.left) / Math.max(1, r.width)) * (tlView.end - tlView.start)));
        };
        const targetAt = (x, y) => {
          const el = document.elementFromPoint(x, y);
          const dia = el && el.closest && el.closest('.tl-dia');
          if (dia) return { kind: 'dia', objId: dia.dataset.obj || null, c: dia.dataset.c || null, frame: Number(dia.dataset.frame) };
          const mk = el && el.closest && el.closest('.tl-mk');
          if (mk) return { kind: 'mk', frame: Number(mk.dataset.mf) };
          const chEl = el && el.closest && el.closest('[data-tog]');
          if (chEl) return { kind: 'chan', obj: state.objects.find(o => o.id === chEl.dataset.tog) || null };
          return { kind: 'empty', frame: frameAtX(x) };
        };
        const toggleOnlySel = () => {
          tlOnlySel = !tlOnlySel;
          document.getElementById('tl-only-sel').classList.toggle('active', tlOnlySel);
          renderTimelineVisuals();
        };
        const selectFrame = (f) => {
          kfSel.clear();
          keyRecords(null, f, null).forEach(r => kfSel.add(keyId(r.obj.id, f, r.kf.c)));
          renderTimelineVisuals();
        };
        const setInterp = (mode) => {
          const items = selectedItems();
          if (!items.length) { showToast('Select keyframes first'); return; }
          pushHistory('Interpolation');
          items.forEach(it => { it.kf.interp = mode; });
          evaluateKeyframesAtFrame(state.currentFrame);
          renderTimelineVisuals();
          showToast('Interpolasi: ' + mode);
        };
        const snapSel = () => {
          const items = selectedItems();
          if (!items.length) { showToast('Select keyframes first'); return; }
          pushHistory('Snap Keyframes');
          const cur = state.currentFrame;
          const moved = new Set(items.map(it => it.kf));
          const touched = new Set(items.map(it => it.obj));
          items.forEach(it => { it.kf.frame = cur; });
          touched.forEach(o => cleanupKeys(o, moved));
          kfSel.clear();
          items.forEach(it => { if (it.obj.keyframes.includes(it.kf)) kfSel.add(keyId(it.obj.id, it.kf.frame, it.kf.c)); });
          evaluateKeyframesAtFrame(cur);
          renderTimelineVisuals();
        };
        const invertSel = () => {
          state.objects.forEach(o => {
            if (!tlVisible(o)) return;
            (o.keyframes || []).forEach(k => {
              const id = keyId(o.id, k.frame, k.c);
              if (kfSel.has(id)) kfSel.delete(id); else kfSel.add(id);
            });
          });
          renderTimelineVisuals();
        };
        const selectAllKeys = () => {
          kfSel.clear();
          state.objects.forEach(o => (o.keyframes || []).forEach(k => kfSel.add(keyId(o.id, k.frame, k.c))));
          renderTimelineVisuals();
        };
        const INTERP_MODES = [['Bezier', 'bezier'], ['Linear', 'linear'], ['Constant', 'constant'], ['Ease In', 'easeIn'], ['Ease Out', 'easeOut'], ['Bounce', 'bounce']];
        const openMenu = (title, items, x, y) => { state.mousePos = { x, y }; showPopupMenu(title, items); };
        const tlMenuItems = (t, x, y) => {
          const cancel = { label: 'Cancel', act: null };
          if (t.kind === 'dia') {
            if (!kfSel.size) selectFrame(t.frame);
            return { title: `Keyframe frame ${t.frame}`, items: [
              { label: 'Geser (G)', act: grabStart },
              { label: 'Copy (Ctrl+C)', act: copyKeys },
              { label: 'Paste at this frame', act: () => { setFrame(t.frame); pasteKeys(); } },
              { label: 'Duplicate ke frame ini', act: () => { copyKeys(); setFrame(t.frame); pasteKeys(); } },
              { label: 'Keyframe ▸', act: () => keyStyleMenu(applyKeyStyle, x, y) },
              { label: 'Snap ke frame aktif', act: snapSel },
              { label: 'Select all at this frame', act: () => selectFrame(t.frame) },
              { label: 'Delete', act: tlDeleteSelectedKeys },
              cancel] };
          }
          if (t.kind === 'mk') {
            const m = (state.markers || []).find(mm => mm.frame === t.frame);
            return { title: `Marker ${m ? m.name : t.frame}`, items: [
              { label: 'Ke marker', act: () => setFrame(t.frame) },
              { label: 'Rename', act: () => {
                const mm = (state.markers || []).find(q => q.frame === t.frame);
                if (!mm) return;
                const nm = prompt('Nama marker', mm.name);
                if (nm === null) return;
                pushHistory('Rename Marker');
                mm.name = nm.trim() || mm.name;
                renderTimelineVisuals();
              } },
              { label: 'Delete marker', act: () => toggleMarker(t.frame) },
              cancel] };
          }
          if (t.kind === 'chan' && t.obj) {
            const o = t.obj;
            return { title: o.name, items: [
              { label: 'Select this object', act: () => selectObject(o.id) },
              { label: tlOpen.has(o.id) ? 'Collapse channel' : 'Expand channel', act: () => { if (tlOpen.has(o.id)) tlOpen.delete(o.id); else tlOpen.add(o.id); renderTimelineVisuals(); } },
              { label: 'Select all keyframes of object', act: () => { kfSel.clear(); (o.keyframes || []).forEach(k => kfSel.add(keyId(o.id, k.frame, k.c))); renderTimelineVisuals(); } },
              { label: 'Sisipkan keyframe (kanal aktif)', act: () => { selectObject(o.id); insertKeyframe(false); } },
              { label: 'Only Show Selected: ' + (tlOnlySel ? 'ON' : 'OFF'), act: toggleOnlySel },
              cancel] };
          }
          const f = t.frame;
          return { title: `Frame ${f}`, items: [
            { label: 'Insert keyframe here', act: () => { setFrame(f); insertKeyframe(false); } },
            { label: 'Paste here', act: () => { setFrame(f); pasteKeys(); } },
            { label: 'Add marker here', act: () => toggleMarker(f) },
            { label: 'Go to this frame', act: () => setFrame(f) },
            { label: 'Select All', act: selectAllKeys },
            { label: 'Deselect', act: () => { kfSel.clear(); renderTimelineVisuals(); } },
            { label: 'Invert selection', act: invertSel },
            { label: 'Graph Editor', act: openGraph },
            { label: 'Only Show Selected: ' + (tlOnlySel ? 'ON' : 'OFF'), act: toggleOnlySel },
            cancel] };
        };
        const tlOpenMenuAt = (x, y, t) => {
          const target = t || targetAt(x, y);
          if (navigator.vibrate) navigator.vibrate(12);
          const m = tlMenuItems(target, x, y);
          openMenu(m.title, m.items, x, y);
        };
        document.getElementById('tl-graph-btn').addEventListener('click', openGraph);
        document.getElementById('tl-menu-btn').addEventListener('click', () => {
          const r = rows.getBoundingClientRect();
          tlOpenMenuAt(r.left + r.width / 2, r.top + 12, { kind: 'empty', frame: state.currentFrame });
        });
        const lpBegin = (e) => {
          if (e.pointerType !== 'touch') return;
          if (lpStart) { lpCancel(); return; } // jari kedua: batalkan tahan layar
          lpStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
          lpTimer = setTimeout(() => {
            const st = lpStart;
            lpTimer = null; lpStart = null;
            if (!st) return;
            lpFiredAt = Date.now();
            if (tlDrag && !tlDrag.moved) tlDrag = null;
            if (tlBox) { if (tlBox.el) tlBox.el.remove(); tlBox = null; }
            scrubbing = false;
            tlOpenMenuAt(st.x, st.y);
          }, prefs.ctxHoldMs);
        };
        const lpMove = (e) => {
          if (lpStart && e.pointerId === lpStart.id && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > TL_HOLD_MOVE) lpCancel();
        };
        const lpEnd = (e) => { if (lpStart && e.pointerId === lpStart.id) lpCancel(); };
        [main, document.getElementById('tl-channels')].forEach(el => {
          el.addEventListener('pointerdown', lpBegin);
          el.addEventListener('pointermove', lpMove);
          el.addEventListener('pointerup', lpEnd);
          el.addEventListener('pointercancel', lpEnd);
          el.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (Date.now() - lpFiredAt < 800) return;
            tlOpenMenuAt(e.clientX, e.clientY);
          });
        });

        // ---- sentuh: dua jari = zoom (cubit) dan geser timeline ----
        const tlPtrs = new Map();
        let tlPinch = null;
        const tlPinchStart = () => {
          const [a, b] = [...tlPtrs.values()];
          tlPinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, span0: tlView.end - tlView.start, mid: { x: (a.x + b.x) / 2 } };
          tlDrag = null; if (tlBox && tlBox.el) tlBox.el.remove(); tlBox = null;
        };
        main.addEventListener('pointerdown', (e) => {
          tlPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (tlPtrs.size === 2) tlPinchStart();
        });
        main.addEventListener('pointermove', (e) => {
          if (!tlPtrs.has(e.pointerId)) return;
          tlPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (tlPtrs.size < 2 || !tlPinch) return;
          const [a, b] = [...tlPtrs.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const r = main.getBoundingClientRect();
          const mid = (a.x + b.x) / 2;
          const span = Math.min(5000, Math.max(4, tlPinch.span0 * (tlPinch.d0 / d)));
          const mouseF = tlView.start + ((tlPinch.mid.x - r.left) / Math.max(1, r.width)) * (tlView.end - tlView.start);
          const frac = (tlPinch.mid.x - r.left) / Math.max(1, r.width);
          const shiftPx = mid - tlPinch.mid.x;
          const newStart = mouseF - frac * span - (shiftPx / Math.max(1, r.width)) * span;
          tlView = { start: newStart, end: newStart + span };
          tlPinch.mid = { x: mid };
          tlPinch.span0 = span; tlPinch.d0 = d;
          renderTimelineVisuals();
        });
        const tlPtrEnd = (e) => { tlPtrs.delete(e.pointerId); if (tlPtrs.size < 2) tlPinch = null; };
        main.addEventListener('pointerup', tlPtrEnd);
        main.addEventListener('pointercancel', tlPtrEnd);

        const endRowDrag = (e) => {
          const d = tlDrag;
          if (!d || d.pid !== e.pointerId) return;
          tlDrag = null;
          if (d.moved) {
            const newSel = new Set();
            const touched = new Set();
            d.items.forEach(it => touched.add(it.obj));
            const movedKf = new Set(d.items.map(it => it.kf));
            touched.forEach(o => cleanupKeys(o, movedKf));
            d.items.forEach(it => { if (it.obj.keyframes.includes(it.kf)) newSel.add(keyId(it.obj.id, it.kf.frame, it.kf.c)); });
            kfSel.clear(); newSel.forEach(id => kfSel.add(id));
            evaluateKeyframesAtFrame(state.currentFrame);
          }
          renderTimelineVisuals();
        };
        rows.addEventListener('pointerup', endRowDrag);
        rows.addEventListener('pointercancel', endRowDrag);

        // Zoom (scroll) & geser (Ctrl+scroll)
        main.addEventListener('wheel', (e) => {
          e.preventDefault();
          const span = tlView.end - tlView.start;
          if (e.ctrlKey) {
            const shift = (e.deltaY / 600) * span;
            tlView = { start: tlView.start + shift, end: tlView.end + shift };
          } else {
            const r = main.getBoundingClientRect();
            const mouseF = tlView.start + ((e.clientX - r.left) / Math.max(1, r.width)) * span;
            const k = e.deltaY > 0 ? 1.15 : 0.87;
            const ns = Math.max(4, Math.min(5000, span * k));
            const frac = (mouseF - tlView.start) / span;
            tlView = { start: mouseF - frac * ns, end: mouseF + (1 - frac) * ns };
          }
          renderTimelineVisuals();
        }, { passive: false });
        main.addEventListener('pointerenter', () => { tlHover = true; });
        main.addEventListener('pointerleave', () => { tlHover = false; });

        // Tombol keyboard saat kursor di atas timeline (seperti Blender)
        window.addEventListener('keydown', (e) => {
          if (!tlHover) return;
          if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
          const k = (e.key || '').toLowerCase();
          if (k === 'delete' || k === 'backspace' || k === 'x') {
            e.preventDefault(); e.stopImmediatePropagation(); tlDeleteSelectedKeys();
          } else if (k === 'a' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault(); e.stopImmediatePropagation();
            kfSel.clear();
            state.objects.forEach(o => (o.keyframes || []).forEach(kf => kfSel.add(keyId(o.id, kf.frame, kf.c))));
            renderTimelineVisuals();
          } else if ((k === 'c' || k === 'v') && (e.ctrlKey || e.metaKey)) {
            e.preventDefault(); e.stopImmediatePropagation();
            if (k === 'c') copyKeys(); else pasteKeys();
          } else if (k === 'g' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault(); e.stopImmediatePropagation();
            if (tlGrab) grabEnd(false); else grabStart();
          } else if (k === 'escape') {
            if (tlGrab) { e.preventDefault(); e.stopImmediatePropagation(); grabEnd(true); }
          } else if (k === 'm' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault(); e.stopImmediatePropagation(); toggleMarker();
          } else if (k === 'home') {
            e.preventDefault(); e.stopImmediatePropagation();
            tlView = { start: state.frameStart, end: state.frameEnd + 1 };
            renderTimelineVisuals();
          }
        }, true);

        document.getElementById('timeline-slider').addEventListener('input', (e) => setFrame(parseInt(e.target.value, 10)));
        // Kolom Frame: ketik angka, Enter / keluar kolom = playhead pindah ke frame itu
        const fdInput = document.getElementById('frame-display');
        const applyFrameField = () => {
          const f = parseInt(fdInput.value, 10);
          if (isNaN(f)) { fdInput.value = state.currentFrame; return; }
          setFrameRaw(f);
          fdInput.blur();
        };
        fdInput.addEventListener('change', applyFrameField);
        fdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyFrameField(); } });
        fdInput.addEventListener('focus', () => fdInput.select());
        syncRangeFields();
        renderTimelineVisuals();
        setFrame(state.currentFrame);
      })();

      // ===== Graph Editor: kurva nilai per sumbu, handle Bezier bisa digeser =====
      const GE = { f0: 1, f1: 120, v0: -1, v1: 2, chans: new Set(KEY_CHANNELS), sel: new Map(), drag: null, ptrs: new Map(), pinch: null };
      const GE_COL = ['#e5484d', '#3dd68c', '#3b82f6'];
      const geCanvas = document.getElementById('ge-canvas');
      const geCtx = geCanvas.getContext('2d');
      function geSize() { const r = geCanvas.getBoundingClientRect(); return { w: Math.max(1, r.width), h: Math.max(1, r.height) }; }
      function geX(f) { const { w } = geSize(); return (f - GE.f0) / (GE.f1 - GE.f0) * w; }
      function geY(v) { const { h } = geSize(); return h - (v - GE.v0) / (GE.v1 - GE.v0) * h; }
      function geFr(x) { const { w } = geSize(); return GE.f0 + x / w * (GE.f1 - GE.f0); }
      function geVal(y) { const { h } = geSize(); return GE.v0 + (h - y) / h * (GE.v1 - GE.v0); }
      function geObj() { return getSelectedObject(); }
      function geTracks() {
        const o = geObj(), out = [];
        if (!o || !o.keyframes) return out;
        KEY_CHANNELS.forEach(c => {
          if (!GE.chans.has(c)) return;
          const track = o.keyframes.filter(k => k.c === c);
          if (!track.length) return;
          recalcTrackHandles(track);
          [0, 1, 2].forEach(j => out.push({ c, j, track }));
        });
        return out;
      }
      function gePoints() {
        const pts = [];
        geTracks().forEach(({ j, track }) => track.forEach(kf => pts.push({ kf, j })));
        return pts;
      }
      function geIsSel(kf, j) { return GE.sel.has(kf) && GE.sel.get(kf).has(j); }
      function geAddSel(kf, j) { if (!GE.sel.has(kf)) GE.sel.set(kf, new Set()); GE.sel.get(kf).add(j); }
      function geRemoveSel(kf, j) { const s2 = GE.sel.get(kf); if (s2) { s2.delete(j); if (!s2.size) GE.sel.delete(kf); } }
      function geSelItems() { const out = []; GE.sel.forEach((set, kf) => set.forEach(j => out.push({ kf, j }))); return out; }
      function geSelKfs() { return [...GE.sel.keys()]; }
      function geNice(span) {
        for (const st of [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000]) if (span / st <= 10) return st;
        return 2000;
      }
      // Pilih titik atau handle di bawah jari (handle hanya untuk titik yang dipilih)
      function gePick(x, y) {
        for (const [kf, set] of GE.sel) for (const j of set) {
          if (!kf.hl || !kf.hr) continue;
          for (const [side, hd] of [[-1, kf.hl[j]], [1, kf.hr[j]]]) {
            if (Math.hypot(geX(kf.frame + hd[0]) - x, geY(kf.v[j] + hd[1]) - y) <= 14) return { type: 'handle', kf, j, side };
          }
        }
        let best = null, bd = 18;
        gePoints().forEach(p => {
          const d = Math.hypot(geX(p.kf.frame) - x, geY(p.kf.v[p.j]) - y);
          if (d <= bd) { bd = d; best = p; }
        });
        return best ? { type: 'pt', kf: best.kf, j: best.j } : null;
      }
