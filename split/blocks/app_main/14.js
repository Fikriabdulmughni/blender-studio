      function seqAudioStop() { seq.audioNodes.forEach(n => { try { n.stop(); } catch (e) {} }); seq.audioNodes = []; }
      function seqAudioPlay(from) {
        seqAudioStop();
        const audios = seq.strips.filter(st => st.type === 'audio' && !st.mute && st.src);
        if (!audios.length) return;
        seq.audioCtx = seq.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (seq.audioCtx.state === 'suspended') seq.audioCtx.resume();
        const t0 = seq.audioCtx.currentTime + 0.05;
        seq.audioNodes = audios.map(st => seqScheduleAudio(seq.audioCtx, seq.audioCtx.destination, st, from, t0));
      }
      // Waveform: envelope dari buffer audio, ditampilkan di strip audio
      function seqWaveUrl(st) {
        if (st.type !== 'audio' || !st.src) return '';
        const key = st.id + ':' + st.srcLen;
        if (seq.waveCache[key]) return seq.waveCache[key];
        const data = st.src.getChannelData(0);
        const c = document.createElement('canvas'); c.width = 400; c.height = 32;
        const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 400, 32);
        g.fillStyle = 'rgba(255,255,255,0.55)';
        const step = Math.floor(data.length / 400);
        for (let x = 0; x < 400; x++) {
          let mx = 0; for (let j = 0; j < step; j++) { const v = Math.abs(data[x * step + j] || 0); if (v > mx) mx = v; }
          const h = Math.max(1, mx * 30);
          g.fillRect(x, 16 - h / 2, 1, h);
        }
        seq.waveCache[key] = c.toDataURL('image/png');
        return seq.waveCache[key];
      }
      // ---- play ----
      function seqPlay(on) {
        clearInterval(seq.timer);
        seq.playing = on;
        document.getElementById('seq-play').textContent = on ? 'Pause' : 'Play';
        if (!on) { seqAudioStop(); return; }
        const fps = seqCfg().fps;
        seqAudioPlay(seq.playhead);
        seq.timer = setInterval(async () => {
          if (seq.busy) return;
          seq.busy = true;
          const r = seqFrameRange();
          if (seq.playhead >= r.b) { seq.playhead = 1; seqAudioPlay(1); } else seq.playhead++;
          seqRefresh(false);
          await seqShowFrame();
          seq.busy = false;
        }, 1000 / fps);
      }
      // ---- ekspor ----
      async function seqExport() {
        const r = seqFrameRange();
        const want = document.getElementById('out-video').value;
        seqPlay(false);
        showToast('Mengekspor sequencer...');
        if (want === 'ogv' || typeof MediaRecorder === 'undefined') {
          for (let f = r.a; f <= r.b; f++) {
            const cv = await seqDrawFrame(f);
            const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
            downloadBlob(blob, 'seq_' + String(f).padStart(4, '0') + '.png');
            await new Promise(res => setTimeout(res, 120));
          }
          showToast('Urutan frame diunduh (audio tidak ikut)');
          return;
        }
        const rt = pickRecorderType(want);
        const c = seqCfg();
        const cv = await seqDrawFrame(r.a);
        const tracks = [...cv.captureStream(c.fps).getVideoTracks()];
        let ac = null;
        const audios = seq.strips.filter(st => st.type === 'audio' && !st.mute && st.src);
        if (audios.length) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const dest = ac.createMediaStreamDestination();
          const t0 = ac.currentTime + 0.1;
          audios.forEach(st => seqScheduleAudio(ac, dest, st, r.a, t0));
          tracks.push(...dest.stream.getAudioTracks());
        }
        const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: rt.mime });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => { downloadBlob(new Blob(chunks, { type: rec.mimeType || rt.mime }), 'sequencer.' + rt.ext); showToast('Video tersimpan'); if (ac) ac.close && ac.close(); };
        rec.start();
        for (let f = r.a; f <= r.b; f++) { await seqDrawFrame(f); await new Promise(res => setTimeout(res, 1000 / c.fps)); }
        rec.stop();
      }
      // ---- simpan / muat proyek ----
      function seqSaveProject() {
        const data = { version: 3, fps: seqCfg().fps, markers: seq.markers, strips: seq.strips.map(s => { const o = Object.assign({}, s); delete o.src; return o; }) };
        downloadBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), 'sequencer.seq.json');
        showToast('Proyek disimpan (media perlu dipilih ulang saat dimuat)');
      }
      async function seqLoadProject(file) {
        try {
          const d = JSON.parse(await file.text());
          seqPush();
          seq.markers = d.markers || [];
          seq.strips = (d.strips || []).map(s => Object.assign({}, s, { id: seq.nextId++, src: null, missing: (s.type === 'image' || s.type === 'video' || s.type === 'audio') }));
          seq.selected = null;
          seqRefresh();
          showToast('Proyek dimuat. Strip media perlu dipilih ulang');
        } catch (e) { showToast('Berkas proyek tidak valid'); }
      }
      async function seqRelink(st, file) {
        try { seqPush(); await seqFillMedia(st, file, st.type); seqRefresh(); showToast('Media dipasang ulang'); }
        catch (e) { showToast('Gagal memuat file'); }
      }

      // ---- UI: panel (seperti area Blender) ----
      // Setiap bagian Video Editing adalah jenis area sendiri: File Browser, Video Preview, Video Properties,
      // Video Side Bar, dan Video Sequencer. Dipasang lewat dropdown area dan preset workspace "Video Editing".
      const seqEls = {};
      function seqQ(id) { return (seqEls.edit && seqEls.edit.querySelector('#' + id)) || (seqEls.side && seqEls.side.querySelector('#' + id)) || null; }
      function seqBuildPanels() {
        if (seqEls.edit) return;
        const mk = (css) => { const d = document.createElement('div'); d.className = 'area-panel-content'; d.style.cssText = 'height:100%;width:100%;overflow:auto;background:#1a1a1a;color:#ddd;font:12px sans-serif;box-sizing:border-box;' + css; return d; };
        const btn = 'padding:5px 8px;background:#3a3a3a;color:#fff;border:1px solid #111;border-radius:4px;font-size:12px;';
        seqEls.edit = mk('display:flex;flex-direction:column;overflow:hidden;padding:0;');
        seqEls.edit.innerHTML =
          '<div style="display:flex;gap:4px;flex-wrap:wrap;padding:4px;background:#1d1d1d;align-items:center;flex:0 0 auto;">' +
          '<button id="seq-add-img" style="' + btn + '">+ Gambar</button>' +
          '<button id="seq-add-vid" style="' + btn + '">+ Video</button>' +
          '<button id="seq-add-aud" style="' + btn + '">+ Audio</button>' +
          '<button id="seq-add-anim" style="' + btn + '">+ Render Animasi</button>' +
          '<button id="seq-add-col" style="' + btn + '">+ Warna</button>' +
          '<button id="seq-add-txt" style="' + btn + '">+ Teks</button>' +
          '<button id="seq-add-adj" style="' + btn + '">+ Adjust</button>' +
          '<button id="seq-split" style="' + btn + '">Split</button>' +
          '<button id="seq-del" style="' + btn + '">Hapus</button>' +
          '<button id="seq-mark" style="' + btn + '">Marker (M)</button>' +
          '<button id="seq-undo" style="' + btn + '">Undo</button>' +
          '<button id="seq-play" style="' + btn + '">Play</button>' +
          '<button id="seq-save" style="' + btn + '">Simpan</button>' +
          '<button id="seq-load" style="' + btn + '">Muat</button>' +
          '<button id="seq-export" style="' + btn + 'background:#4772b3;">Export</button>' +
          '<input type="file" id="seq-file-img" accept="image/*" style="display:none"><input type="file" id="seq-file-vid" accept="video/*" style="display:none"><input type="file" id="seq-file-aud" accept="audio/*" style="display:none"><input type="file" id="seq-file-proj" accept=".json,application/json" style="display:none"><input type="file" id="seq-file-relink" style="display:none">' +
          '</div>' +
          '<div style="position:relative;flex:1;min-height:0;overflow:auto;background:#161616;">' +
          '<div id="seq-ruler" style="position:sticky;top:0;height:20px;background:#222;z-index:2;"></div>' +
          '<div id="seq-tracks" style="position:relative;min-height:100%;"></div>' +
          '<div id="seq-head" style="position:absolute;top:0;bottom:0;width:2px;background:#ffb020;z-index:3;pointer-events:none;"></div></div>';
        seqEls.browser = mk('padding:6px;');
        seqEls.browser.innerHTML = '<div style="font-weight:bold;margin-bottom:4px;">File Browser</div><div id="seq-filelist"></div>';
        seqEls.preview = mk('display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0e0e0e;padding:6px;');
        seqEls.preview.innerHTML =
          '<canvas id="seq-preview" style="max-width:100%;max-height:60%;background:#000;"></canvas>' +
          '<div style="display:flex;gap:6px;margin-top:4px;align-items:center;flex-wrap:wrap;justify-content:center;"><div id="seq-frame">Frame 1</div>' +
          '<canvas id="seq-hist" width="256" height="60" style="background:#000;"></canvas>' +
          '<canvas id="seq-wave" width="256" height="60" style="background:#000;"></canvas></div>';
        seqEls.props = mk('padding:8px;');
        seqEls.props.innerHTML = '<div id="seq-props"></div>';
        seqEls.side = mk('padding:8px;');
        seqEls.side.innerHTML = '<div style="font-weight:bold;margin-bottom:4px;">Side Bar</div>' +
          '<label><input id="seq-snap" type="checkbox" checked> Snap</label>' +
          '<div style="margin-top:6px;font-weight:bold;">Marker</div><div id="seq-markers"></div>' +
          '<div style="margin-top:6px;opacity:.6;font-size:10px;">Output (format, resolusi, FPS) diatur di tab Output.</div>';
        // ikatan tombol
        const pick = (id, fn) => { const el = seqQ(id); el.onchange = () => { if (el.files[0]) fn(el.files[0]); el.value = ''; }; };
        seqQ('seq-add-img').onclick = () => seqQ('seq-file-img').click();
        seqQ('seq-add-vid').onclick = () => seqQ('seq-file-vid').click();
        seqQ('seq-add-aud').onclick = () => seqQ('seq-file-aud').click();
        pick('seq-file-img', f => seqImportFile(f, 'image'));
        pick('seq-file-vid', f => seqImportFile(f, 'video'));
        pick('seq-file-aud', f => seqImportFile(f, 'audio'));
        pick('seq-file-proj', f => seqLoadProject(f));
        pick('seq-file-relink', f => { const st = seqSelected(); if (st) seqRelink(st, f); });
        seqQ('seq-add-anim').onclick = seqAddAnimation;
        seqQ('seq-add-col').onclick = () => seqAddStrip({ type: 'color', name: 'Warna', color: '#334455', len: 48 });
        seqQ('seq-add-txt').onclick = () => seqAddStrip({ type: 'text', name: 'Teks', text: 'Judul', len: 48 });
        seqQ('seq-add-adj').onclick = () => seqAddStrip({ type: 'adjust', name: 'Adjust', len: 48 });
        seqQ('seq-split').onclick = seqSplit;
        seqQ('seq-del').onclick = seqDelete;
        seqQ('seq-mark').onclick = seqMarkerToggle;
        seqQ('seq-undo').onclick = seqUndo;
        seqQ('seq-play').onclick = () => seqPlay(!seq.playing);
        seqQ('seq-save').onclick = seqSaveProject;
        seqQ('seq-load').onclick = () => seqQ('seq-file-proj').click();
        seqQ('seq-export').onclick = seqExport;
        seqQ('seq-snap').onchange = (e) => { seq.snap = e.target.checked; };
        seqQ('seq-ruler').addEventListener('pointerdown', (e) => {
          const r = seqQ('seq-ruler').getBoundingClientRect();
          seq.playhead = Math.max(1, Math.round((e.clientX - r.left) / SEQ_PX) + 1);
          seqRefresh();
        });
      }
      function seqEnter() { seqBuildPanels(); seqRefresh(); }
      function seqSnapTargets(exceptId) {
        const t = [...seq.markers, seq.playhead];
        seq.strips.forEach(s => { if (s.id !== exceptId) t.push(s.start, s.start + s.len); });
        return t;
      }
      function seqSnapped(v, exceptId) {
        if (!seq.snap) return v;
        let best = v, bd = 4;
        seqSnapTargets(exceptId).forEach(t => { const d = Math.abs(t - v); if (d < bd) { bd = d; best = t; } });
        return best;
      }
      function seqRefresh(redrawPreview = true) {
        const tracks = document.getElementById('seq-tracks');
        const ruler = document.getElementById('seq-ruler');
        if (!tracks) return;
        const r = seqFrameRange();
        const total = Math.max(r.b + 60, 240);
        const maxTrack = Math.min(SEQ_CH, Math.max(4, ...seq.strips.map(s => s.track + 1)));
        tracks.style.width = (total * SEQ_PX) + 'px';
        tracks.style.height = (maxTrack * SEQ_ROW) + 'px';
        tracks.innerHTML = '';
        ruler.style.width = (total * SEQ_PX) + 'px';
        ruler.innerHTML = '';
        for (let f = 1; f <= total; f += 10) {
          const t = document.createElement('div');
          t.textContent = f;
          t.style.cssText = 'position:absolute;left:' + ((f - 1) * SEQ_PX) + 'px;top:2px;font-size:10px;opacity:.7;';
          ruler.appendChild(t);
        }
        seq.markers.forEach(mf => {
          const mk = document.createElement('div');
          mk.style.cssText = 'position:absolute;left:' + ((mf - 1) * SEQ_PX) + 'px;top:0;bottom:0;width:2px;background:#e0c040;';
          ruler.appendChild(mk);
        });
        for (let t = 0; t < maxTrack; t++) {
          const row = document.createElement('div');
          row.style.cssText = 'position:absolute;left:0;right:0;height:' + (SEQ_ROW - 2) + 'px;top:' + (t * SEQ_ROW) + 'px;background:' + (t % 2 ? '#1c1c1c' : '#202020') + ';border-bottom:1px solid #111;';
          tracks.appendChild(row);
        }
        const colorOf = (st) => st.type === 'audio' ? '#6a4a7a' : st.type === 'adjust' ? '#7a6a3a' : st.type === 'color' ? '#4a5a4a' : st.type === 'text' ? '#6a5a4a' : '#3d5678';
        seq.strips.forEach(st => {
          const el = document.createElement('div');
          const sel = st.id === seq.selected;
          const wave = seqWaveUrl(st);
          el.style.cssText = 'position:absolute;top:' + (st.track * SEQ_ROW + 3) + 'px;height:' + (SEQ_ROW - 8) + 'px;left:' + ((st.start - 1) * SEQ_PX) + 'px;width:' + Math.max(4, st.len * SEQ_PX) + 'px;background:' + (sel ? '#4772b3' : colorOf(st)) + (wave ? ' url(' + wave + ') center/100% 100% no-repeat' : '') + ';border-radius:3px;color:#fff;font-size:10px;overflow:hidden;white-space:nowrap;padding:2px 6px;box-sizing:border-box;cursor:grab;touch-action:none;' + (st.missing ? 'outline:1px dashed #f66;' : '');
          el.textContent = st.name + (st.mute ? ' (mute)' : '') + (st.missing ? ' (hilang)' : '') + (st.speed && st.speed !== 1 ? ' x' + st.speed : '');
          el.addEventListener('pointerdown', (e) => seqStripPointer(e, st, 'move'));
          tracks.appendChild(el);
          const hl = document.createElement('div'); hl.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:8px;cursor:ew-resize;';
          const hr = document.createElement('div'); hr.style.cssText = 'position:absolute;right:0;top:0;bottom:0;width:8px;cursor:ew-resize;';
          hl.addEventListener('pointerdown', (e) => { e.stopPropagation(); seqStripPointer(e, st, 'trimL'); });
          hr.addEventListener('pointerdown', (e) => { e.stopPropagation(); seqStripPointer(e, st, 'trimR'); });
          el.appendChild(hl); el.appendChild(hr);
        });
        document.getElementById('seq-head').style.left = ((seq.playhead - 1) * SEQ_PX) + 'px';
        // file browser & side bar
        const fl = document.getElementById('seq-filelist');
        if (fl) {
          fl.innerHTML = '';
          seq.files.forEach((f, i) => {
            const d = document.createElement('div');
            d.style.cssText = 'padding:4px;margin-bottom:3px;background:#262626;border-radius:3px;cursor:pointer;';
            d.textContent = f.name + ' (' + f.kind + ')';
            d.onclick = () => seqPlaceFile(i);
            fl.appendChild(d);
          });
          if (!seq.files.length) fl.innerHTML = '<div style="opacity:.6;">Belum ada file. Pakai tombol + di atas.</div>';
        }
        const mlist = document.getElementById('seq-markers');
        if (mlist) {
          mlist.innerHTML = seq.markers.length ? seq.markers.map(mf => '<div>Frame ' + mf + ' <a href="#" data-mf="' + mf + '" style="color:#f88;">hapus</a></div>').join('') : '<div style="opacity:.6;">Belum ada marker</div>';
          mlist.querySelectorAll('a').forEach(a => a.onclick = (e) => { e.preventDefault(); seqPush(); seq.markers = seq.markers.filter(x => x !== Number(a.dataset.mf)); seqRefresh(); });
        }
        seqRenderProps();
        if (redrawPreview) seqShowFrame();
      }
      function seqStripPointer(e, st, mode) {
        e.preventDefault();
        seq.selected = st.id;
        seqPush();
        const slip = e.altKey && mode === 'move';
        const x0 = e.clientX, y0 = e.clientY, s0 = st.start, l0 = st.len, o0 = st.offset, t0 = st.track;
        const move = (m) => {
          const df = Math.round((m.clientX - x0) / SEQ_PX);
          if (slip) {
            const maxOff = st.srcLen > 0 ? Math.max(0, st.srcLen - l0) : 1e6;
            st.offset = Math.max(0, Math.min(maxOff, o0 - df));
          } else if (mode === 'move') {
            st.start = Math.max(1, seqSnapped(s0 + df, st.id));
            st.track = Math.max(0, Math.min(SEQ_CH - 1, t0 + Math.round((m.clientY - y0) / SEQ_ROW)));
          } else if (mode === 'trimL') {
            const nd = Math.min(l0 - 1, Math.max(-(s0 - 1), df));
            st.start = s0 + nd; st.len = l0 - nd; st.offset = Math.max(0, o0 + nd);
          } else if (mode === 'trimR') {
            const maxLen = st.srcLen > 0 ? st.srcLen - o0 : 100000;
            st.len = Math.max(1, Math.min(maxLen, l0 + df));
          }
          seqRefresh(false);
        };
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); seqRefresh(); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      }
      function seqRenderProps() {
        const box = document.getElementById('seq-props');
        const st = seqSelected();
        if (!st) { box.innerHTML = '<div style="opacity:.6;">Pilih strip untuk mengatur transform, crop, rotasi, speed, volume, transisi, dan keyframe.</div>'; return; }
        const num = (id, label, v, step, min, max) => '<label style="display:block;margin-top:4px;">' + label + '<input id="' + id + '" type="number" step="' + step + '" min="' + min + '" max="' + max + '" value="' + v + '" style="width:100%;"></label>';
        const c = st.crop || { l: 0, r: 0, t: 0, b: 0 };
        const trOpts = [['fade', 'Fade'], ['dissolve', 'Dissolve'], ['wipeL', 'Wipe kiri-kanan'], ['slideR', 'Slide dari kanan']].map(([v, t]) => '<option value="' + v + '"' + (st.tr === v ? ' selected' : '') + '>' + t + '</option>').join('');
        let html = '<div style="margin-bottom:6px;"><b>' + String(st.name).replace(/</g, '') + '</b><div style="opacity:.6;">' + st.type + ', channel ' + (st.track + 1) + (st.missing ? ', media hilang' : '') + '</div></div>';
        if (st.missing && st.type !== 'frames') html += '<button id="sp-relink" style="width:100%;margin-bottom:6px;">Pilih ulang file</button>';
        html += num('sp-tk', 'Channel (1-32)', st.track + 1, 1, 1, SEQ_CH);
        if (st.type !== 'audio') {
          html += '<div style="margin-top:6px;font-weight:bold;">Transform</div>' +
            num('sp-px', 'Posisi X', st.px || 0, 1, -4000, 4000) + num('sp-py', 'Posisi Y', st.py || 0, 1, -4000, 4000) +
            num('sp-sc', 'Skala', st.sc || 1, 0.05, 0.05, 10) + num('sp-rot', 'Rotasi (derajat)', st.rot || 0, 1, -360, 360) +
            num('sp-op', 'Opacity', st.opacity, 0.05, 0, 1) +
            '<div style="margin-top:6px;font-weight:bold;">Crop (0-0.49)</div>' +
            num('sp-cl', 'Kiri', c.l, 0.01, 0, 0.49) + num('sp-cr', 'Kanan', c.r, 0.01, 0, 0.49) +
            num('sp-ct', 'Atas', c.t, 0.01, 0, 0.49) + num('sp-cb', 'Bawah', c.b, 0.01, 0, 0.49) +
            '<div style="margin-top:6px;font-weight:bold;">Transisi</div>' +
            num('sp-fi', 'Fade in (frame)', st.fadeIn, 1, 0, 999) + num('sp-fo', 'Fade out (frame)', st.fadeOut, 1, 0, 999) +
            '<label style="display:block;margin-top:4px;">Tipe<select id="sp-tr" style="width:100%;">' + trOpts + '</select></label>';
        }
        if (st.type === 'audio' || st.type === 'video') {
          html += '<div style="margin-top:6px;font-weight:bold;">Audio & Speed</div>' +
            num('sp-vol', 'Volume', st.vol == null ? 1 : st.vol, 0.05, 0, 3) +
            num('sp-spd', 'Speed (x)', st.speed || 1, 0.05, 0.1, 4);
        }
        if (st.type === 'adjust') html += '<div style="margin-top:6px;font-weight:bold;">Color</div>' + num('sp-br', 'Brightness', st.bright, 0.05, 0, 3) + num('sp-ct2', 'Contrast', st.contr, 0.05, 0, 3) + num('sp-sa', 'Saturation', st.sat, 0.05, 0, 3);
        if (st.type === 'color') html += '<label style="display:block;margin-top:4px;">Warna <input id="sp-col" type="color" value="' + st.color + '"></label>';
        if (st.type === 'text') html += '<div style="margin-top:6px;font-weight:bold;">Teks</div><label style="display:block;">Isi<input id="sp-txt" type="text" value="' + String(st.text || '').replace(/"/g, '&quot;') + '" style="width:100%;"></label>' + num('sp-fs', 'Ukuran (px)', st.fontSize || 64, 1, 8, 400) + '<label style="display:block;margin-top:4px;">Warna <input id="sp-fc" type="color" value="' + (st.fontColor || '#ffffff') + '"></label>';
        html += '<label style="display:block;margin-top:6px;"><input id="sp-mute" type="checkbox" ' + (st.mute ? 'checked' : '') + '> Mute</label>' +
          '<div style="margin-top:8px;display:flex;gap:4px;"><button id="sp-key">+ Keyframe</button><button id="sp-keyclr">Hapus Keyframe</button></div>' +
          '<div style="font-size:10px;opacity:.6;margin-top:4px;">Alt+drag strip = slip (geser isi tanpa memindah strip). Snap aktif menempel ke marker, playhead, dan tepi strip lain.</div>';
        box.innerHTML = html;
        const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, (e) => { seqPush(); fn(e.target); seqRefresh(); }); };
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        on('sp-tk', 'change', el => st.track = clamp((parseInt(el.value) || 1) - 1, 0, SEQ_CH - 1));
        on('sp-px', 'change', el => st.px = parseFloat(el.value) || 0);
        on('sp-py', 'change', el => st.py = parseFloat(el.value) || 0);
        on('sp-sc', 'change', el => st.sc = Math.max(0.05, parseFloat(el.value) || 1));
        on('sp-rot', 'change', el => st.rot = parseFloat(el.value) || 0);
        on('sp-op', 'change', el => st.opacity = clamp(parseFloat(el.value) || 0, 0, 1));
        on('sp-cl', 'change', el => st.crop = Object.assign({}, c, { l: clamp(parseFloat(el.value) || 0, 0, 0.49) }));
        on('sp-cr', 'change', el => st.crop = Object.assign({}, c, { r: clamp(parseFloat(el.value) || 0, 0, 0.49) }));
        on('sp-ct', 'change', el => st.crop = Object.assign({}, c, { t: clamp(parseFloat(el.value) || 0, 0, 0.49) }));
        on('sp-cb', 'change', el => st.crop = Object.assign({}, c, { b: clamp(parseFloat(el.value) || 0, 0, 0.49) }));
        on('sp-fi', 'change', el => st.fadeIn = Math.max(0, parseInt(el.value) || 0));
        on('sp-fo', 'change', el => st.fadeOut = Math.max(0, parseInt(el.value) || 0));
        on('sp-tr', 'change', el => st.tr = el.value);
        on('sp-vol', 'change', el => st.vol = Math.max(0, parseFloat(el.value) || 0));
        on('sp-spd', 'change', el => st.speed = clamp(parseFloat(el.value) || 1, 0.1, 4));
        on('sp-br', 'change', el => st.bright = parseFloat(el.value) || 1);
        on('sp-ct2', 'change', el => st.contr = parseFloat(el.value) || 1);
        on('sp-sa', 'change', el => st.sat = parseFloat(el.value) || 1);
        on('sp-col', 'change', el => st.color = el.value);
        on('sp-txt', 'change', el => st.text = el.value);
        on('sp-fs', 'change', el => st.fontSize = parseInt(el.value) || 64);
        on('sp-fc', 'change', el => st.fontColor = el.value);
        on('sp-mute', 'change', el => st.mute = el.checked);
        const key = document.getElementById('sp-key'); if (key) key.onclick = seqKeyAdd;
        const keyc = document.getElementById('sp-keyclr'); if (keyc) keyc.onclick = seqKeyClear;
        const rl = document.getElementById('sp-relink'); if (rl) rl.onclick = () => {
          const f = document.getElementById('seq-file-relink');
          f.accept = st.type === 'video' ? 'video/*' : st.type === 'audio' ? 'audio/*' : 'image/*';
          f.click();
        };
      }
      document.querySelectorAll('.ws-tab[data-ws="video"]').forEach(t => t.addEventListener('click', () => setTimeout(seqEnter, 0)));
      document.getElementById('btn-open-seq').addEventListener('click', () => {
        const t = document.querySelector('.ws-tab[data-ws="video"]');
        if (t) t.click();
      });
      window.addEventListener('keydown', (e) => {
        if (state.workspace !== 'video') return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); seqUndo(); return; }
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key === 'm' || e.key === 'M') { seqMarkerToggle(); return; }
        if (e.key === ' ') { e.preventDefault(); seqPlay(!seq.playing); }
        if (e.key === 'ArrowRight') { seq.playhead++; seqRefresh(); }
        if (e.key === 'ArrowLeft') { seq.playhead = Math.max(1, seq.playhead - 1); seqRefresh(); }
      }, true);

      // Render Modal Buttons
      document.getElementById('btn-download-webm').addEventListener('click', downloadAnimationWebm);
      document.getElementById('btn-close-render').addEventListener('click', () => {
        clearInterval(animPreviewTimer);
        document.getElementById('render-modal').classList.remove('open');
      });
      document.getElementById('btn-download-render').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = document.getElementById('render-preview-img').src;
        a.download = `${readOutCfg().prefix}.${document.getElementById('out-format').value === 'jpeg' ? 'jpg' : 'png'}`;
        a.click();
      });

      ['out-res-x', 'out-res-y', 'out-scale'].forEach(id => document.getElementById(id).addEventListener('input', () => { if (camViewObj && !camTween) applyCamFrame(true); }));

      // Resize Handler
      function onWindowResize() {
        const w = viewportContainer.clientWidth;
        const h = Math.max(1, viewportContainer.clientHeight);
        perspCamera.aspect = w / h;
        perspCamera.updateProjectionMatrix();
        orthoCamera.left = -frustumSize * (w / h) / 2;
        orthoCamera.right = frustumSize * (w / h) / 2;
        orthoCamera.updateProjectionMatrix();
        if (camViewObj && !camTween) applyCamFrame(true); else if (!camViewObj && !camTween) renderer.setSize(w, h);
      }
      window.addEventListener('resize', onWindowResize);
      if (window.ResizeObserver) new ResizeObserver(() => onWindowResize()).observe(viewportContainer);

      // ---------- AREA LAYOUT: panel bisa di-dock, dibagi, dan diganti jenisnya seperti Blender ----------
      const AREA_TYPES = {
        viewport: { label: '3D Viewport', el: () => document.getElementById('viewport-container') },
        uv: { label: 'UV Editor', el: () => areaWraps.uv },
        outliner: { label: 'Outliner', el: () => document.getElementById('outliner-panel') },
        properties: { label: 'Properties', el: () => document.getElementById('properties-panel') },
        shading: { label: 'Shading', el: () => areaWraps.shading },
        compositing: { label: 'Compositing', el: () => areaWraps.compositing },
        timeline: { label: 'Timeline', el: () => timelineBody },
      };
      Object.assign(AREA_TYPES, {
        seqEdit: { label: 'Video Sequencer', el: () => { seqBuildPanels(); return seqEls.edit; } },
        seqBrowser: { label: 'File Browser', el: () => { seqBuildPanels(); return seqEls.browser; } },
        seqPreview: { label: 'Video Preview', el: () => { seqBuildPanels(); return seqEls.preview; } },
        seqProps: { label: 'Video Properties', el: () => { seqBuildPanels(); return seqEls.props; } },
        seqSide: { label: 'Video Side Bar', el: () => { seqBuildPanels(); return seqEls.side; } },
      });
      if (window.AreaPanels) Object.assign(AREA_TYPES, window.AreaPanels.areaTypeEntries()); // panel AreaPanels di menu area
      const AREA_HIDEABLE_RIGHT = ['outliner', 'properties'];
      const AREA_WS_PRESET = { layout: 'layout', modeling: 'modeling', sculpting: 'sculpting', uv: 'uv', animation: 'animation', shading: 'shading', compositing: 'compositing', video: 'video' };
      const leafN = (type) => ({ t: 'leaf', type });
      const AREA_PRESETS = {
        layout: () => ({ t: 'split', dir: 'col', ratio: 0.87, a: { t: 'split', dir: 'row', ratio: 0.82, a: leafN('viewport'), b: { t: 'split', dir: 'col', ratio: 0.34, a: leafN('outliner'), b: leafN('properties') } }, b: leafN('timeline') }),
        uv: () => ({ t: 'split', dir: 'row', ratio: 0.5, a: leafN('uv'), b: { t: 'split', dir: 'row', ratio: 0.7, a: leafN('viewport'), b: { t: 'split', dir: 'col', ratio: 0.36, a: leafN('outliner'), b: leafN('properties') } } }),
        shading: () => ({ t: 'split', dir: 'col', ratio: 0.6, a: leafN('viewport'), b: { t: 'split', dir: 'row', ratio: 0.5, a: leafN('shading'), b: leafN('properties') } }),
        compositing: () => ({ t: 'split', dir: 'col', ratio: 0.6, a: leafN('viewport'), b: leafN('compositing') }),
        video: () => ({ t: 'split', dir: 'col', ratio: 0.5, a: { t: 'split', dir: 'row', ratio: 0.2, a: leafN('seqBrowser'), b: { t: 'split', dir: 'row', ratio: 0.62, a: leafN('seqPreview'), b: leafN('seqProps') } }, b: { t: 'split', dir: 'row', ratio: 0.86, a: leafN('seqEdit'), b: leafN('seqSide') } }),
        modeling: () => ({ t: 'split', dir: 'row', ratio: 0.74, a: leafN('viewport'), b: { t: 'split', dir: 'col', ratio: 0.42, a: leafN('outliner'), b: leafN('properties') } }),
        sculpting: () => ({ t: 'split', dir: 'row', ratio: 0.74, a: leafN('viewport'), b: leafN('properties') }),
        animation: () => ({ t: 'split', dir: 'col', ratio: 0.66, a: { t: 'split', dir: 'row', ratio: 0.72, a: leafN('viewport'), b: { t: 'split', dir: 'col', ratio: 0.36, a: leafN('outliner'), b: leafN('properties') } }, b: leafN('timeline') }),
      };

      // Penyimpanan tersembunyi: isi panel dipindah ke sini sebelum layout dibangun ulang
      const areaStash = document.createElement('div');
      areaStash.style.display = 'none';
      document.getElementById('app-shell').appendChild(areaStash);

      // Isi panel UV / Shading / Compositing diambil dari drawer lama
      const areaBodies = {};
      [['uv', 'drawer-uv-content'], ['shading', 'drawer-shading-content'], ['compositing', 'drawer-comp-content']].forEach(([k, id]) => {
        const d = document.createElement('div');
        d.className = 'area-panel-content';
        const src = document.getElementById(id);
        src.style.display = 'block';
        d.appendChild(src);
        areaBodies[k] = d;
      });

      // Timeline jadi jenis area seperti editor lain (bisa diganti lewat dropdown di header area)
      const timelineBody = document.createElement('div');
      timelineBody.className = 'area-panel-content';
      const timelineBar = document.getElementById('timeline-bar');
      timelineBar.style.height = '100%';
      timelineBar.style.width = '100%';
      timelineBar.style.borderTop = 'none';
      timelineBar.style.zIndex = 'auto';
      timelineBody.appendChild(timelineBar);

      const areaWraps = {};
      ['uv', 'shading', 'compositing'].forEach(k => { areaWraps[k] = makeTouchScroll(areaBodies[k]); });
      makeTouchScroll(document.getElementById('outliner-tree'));
      document.querySelectorAll('.prop-content-area').forEach(el => makeTouchScroll(el));

      const AREA_STORE_KEY = 'studioAreaLayout.v3'; // v2: layout bawaan sekarang sudah memuat timeline di bawah
      let areaLayout = null;
      try { const s = JSON.parse(localStorage.getItem(AREA_STORE_KEY) || 'null'); if (s && s.root) areaLayout = s; } catch (e) {}
      if (!areaLayout) areaLayout = { root: AREA_PRESETS.layout(), hideRight: false };
      function saveAreaLayout() { try { localStorage.setItem(AREA_STORE_KEY, JSON.stringify(areaLayout)); } catch (e) {} }

      function collectAreaLeaves(node, out = []) {
        if (node.t === 'leaf') out.push(node); else { collectAreaLeaves(node.a, out); collectAreaLeaves(node.b, out); }
        return out;
      }
      function usedAreaTypes() { return collectAreaLeaves(areaLayout.root).map(l => l.type); }
      function removeAreaNode(node, target) {
        if (node.t === 'leaf') return node;
        if (node.a === target) return node.b;
        if (node.b === target) return node.a;
        node.a = removeAreaNode(node.a, target);
        node.b = removeAreaNode(node.b, target);
        return node;
      }
      function pruneAreaNode(node) {
        if (node.t === 'leaf') return (areaLayout.hideRight && AREA_HIDEABLE_RIGHT.includes(node.type)) ? null : node;
        const a = pruneAreaNode(node.a), b = pruneAreaNode(node.b);
        if (!a) return b;
        if (!b) return a;
        return { ...node, a, b, ref: node };
      }

      function commitAreaLayout() { saveAreaLayout(); renderAreas(); }
      function applyAreaPreset(name) {
        areaLayout.root = (AREA_PRESETS[name] || AREA_PRESETS.layout)();
        commitAreaLayout();
      }
      function setAreaType(leaf, type) {
        if (type !== 'empty') {
          const other = collectAreaLeaves(areaLayout.root).find(l => l !== leaf && l.type === type);
          if (other) other.type = leaf.type; // jenis yang sama tidak boleh ganda: tukar seperti Blender
        }
        leaf.type = type;
        commitAreaLayout();
      }
      function splitArea(leaf, dir) {
        const used = usedAreaTypes();
        const free = Object.keys(AREA_TYPES).find(t => !used.includes(t)) || 'empty';
        const keep = leaf.type;
        leaf.t = 'split'; leaf.dir = dir; leaf.ratio = 0.5;
        leaf.a = leafN(keep); leaf.b = leafN(free);
        delete leaf.type;
        commitAreaLayout();
      }
      function closeArea(leaf) {
        if (areaLayout.root === leaf) return;
        areaLayout.root = removeAreaNode(areaLayout.root, leaf);
        commitAreaLayout();
      }

      let areaResizeQueued = false;
      function scheduleAreaResize() {
        if (areaResizeQueued) return;
        areaResizeQueued = true;
        requestAnimationFrame(() => {
          areaResizeQueued = false;
          onWindowResize();
          if (usedAreaTypes().includes('uv')) drawUVPreview();
        });
      }
      const areaRO = new ResizeObserver(() => scheduleAreaResize());

      function buildAreaDom(node) {
        if (node.t === 'split') {
          const wrap = document.createElement('div');
          // di layar sempit (HP) area yang bersebelahan ditumpuk ke bawah; pembagian tersimpan tidak berubah
          const eff = (node.dir === 'row' && isNarrowArea()) ? 'col' : node.dir;
          wrap.className = 'area-split area-split-' + eff;
          const a = buildAreaDom(node.a), b = buildAreaDom(node.b);
          const div = document.createElement('div');
          div.className = 'area-divider area-divider-' + eff;
          const ref = node.ref || node;
          const setFlex = (r) => { a.style.flex = `${r} 1 0`; b.style.flex = `${1 - r} 1 0`; };
          setFlex(ref.ratio);
          div.addEventListener('pointerdown', (e) => { div.setPointerCapture(e.pointerId); e.preventDefault(); });
          div.addEventListener('pointermove', (e) => {
            if (!div.hasPointerCapture(e.pointerId)) return;
            const rc = wrap.getBoundingClientRect();
            const r = eff === 'row' ? (e.clientX - rc.left) / rc.width : (e.clientY - rc.top) / rc.height;
            ref.ratio = Math.min(0.9, Math.max(0.1, r));
            setFlex(ref.ratio);
          });
          const endDrag = (e) => { if (div.hasPointerCapture(e.pointerId)) div.releasePointerCapture(e.pointerId); saveAreaLayout(); };
          div.addEventListener('pointerup', endDrag);
          div.addEventListener('pointercancel', endDrag);
          wrap.append(a, div, b);
          return wrap;
        }
        const leaf = document.createElement('div');
        leaf.className = 'area-leaf';
        const head = document.createElement('div');
        head.className = 'area-head';
        const cur = AREA_TYPES[node.type] ? node.type : 'empty';
        const sel = document.createElement('select');
        sel.title = 'Jenis editor';
        Object.keys(AREA_TYPES).concat(['empty']).forEach(t => {
          const o = document.createElement('option');
          o.value = t;
          o.textContent = t === 'empty' ? 'Empty' : AREA_TYPES[t].label;
          if (t === cur) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener('change', () => setAreaType(node, sel.value));
        const mk = (label, title, fn) => { const b = document.createElement('button'); b.textContent = label; b.title = title; b.addEventListener('click', fn); return b; };
        head.append(sel,
          mk('\u2194', 'Split side', () => splitArea(node, 'row')),
          mk('\u2195', 'Split down', () => splitArea(node, 'col')),
          mk('\u2715', 'Close area', () => closeArea(node)));
        const body = document.createElement('div');
        body.className = 'area-body';
        if (AREA_TYPES[cur]) body.appendChild(AREA_TYPES[cur].el());
        else { const p = document.createElement('div'); p.className = 'area-empty'; p.textContent = 'Choose an editor type above'; body.appendChild(p); }
        leaf.append(head, body);
        leaf._areaNode = node;
        head.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button')) return;
          areaDrag = { leaf: node, el: leaf, pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, target: null, zone: null };
        });
        head.addEventListener('pointermove', (e) => {
          const d = areaDrag;
          if (!d || d.pid !== e.pointerId) return;
          if (!d.moved) {
            if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) return;
            d.moved = true;
            leaf.style.opacity = '0.5';
            head.setPointerCapture(e.pointerId);
          }
          const under = document.elementFromPoint(e.clientX, e.clientY);
          const tl = under && under.closest('.area-leaf');
          const hint = areaHint();
          if (!tl || tl === leaf || !tl._areaNode) { d.target = null; hint.style.display = 'none'; return; }
          const z = areaDropZone(tl, e.clientX, e.clientY);
          d.target = tl._areaNode; d.zone = z.zone;
          Object.assign(hint.style, { display: 'block', left: z.rect.x + 'px', top: z.rect.y + 'px', width: z.rect.w + 'px', height: z.rect.h + 'px' });
        });
        const endDrag = (e) => {
          const d = areaDrag;
          if (!d || d.pid !== e.pointerId) return;
          areaDrag = null;
          if (head.hasPointerCapture(e.pointerId)) head.releasePointerCapture(e.pointerId);
          leaf.style.opacity = '';
          areaHint().style.display = 'none';
          if (d.moved && d.target && d.zone) moveAreaTo(d.leaf, d.target, d.zone);
        };
        head.addEventListener('pointerup', endDrag);
        head.addEventListener('pointercancel', endDrag);
        return leaf;
      }

      // ----- seret header area untuk dock ulang (seperti Blender) -----
      let areaDrag = null;
      function areaHint() {
        let hint = document.getElementById('area-drop-hint');
        if (!hint) {
          hint = document.createElement('div');
          hint.id = 'area-drop-hint';
          hint.style.cssText = 'position:fixed;display:none;pointer-events:none;z-index:200;background:rgba(96,165,250,0.30);border:2px solid #60a5fa;border-radius:4px;box-sizing:border-box;';
          document.body.appendChild(hint);
        }
        return hint;
      }
      function areaDropZone(el, x, y) {
        const r = el.getBoundingClientRect();
        const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
        const dists = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy };
        const [zone, dist] = Object.entries(dists).sort((a, b) => a[1] - b[1])[0];
        if (dist > 0.25) return { zone: 'center', rect: { x: r.left, y: r.top, w: r.width, h: r.height } };
        const half = {
          left: { x: r.left, y: r.top, w: r.width / 2, h: r.height },
          right: { x: r.left + r.width / 2, y: r.top, w: r.width / 2, h: r.height },
          top: { x: r.left, y: r.top, w: r.width, h: r.height / 2 },
          bottom: { x: r.left, y: r.top + r.height / 2, w: r.width, h: r.height / 2 },
        };
        return { zone, rect: half[zone] };
      }
      function moveAreaTo(src, dst, zone) {
        if (src === dst) return;
        if (zone === 'center') {
          const t = src.type; src.type = dst.type; dst.type = t;
          commitAreaLayout();
          return;
        }
        const dir = (zone === 'left' || zone === 'right') ? 'row' : 'col';
        const first = (zone === 'left' || zone === 'top');
        // lepas src dari posisinya, lalu bagi dst menjadi dua
        areaLayout.root = removeAreaNode(areaLayout.root, src);
        const dstCopy = { t: 'leaf', type: dst.type };
        dst.t = 'split'; dst.dir = dir; dst.ratio = 0.5;
        dst.a = first ? src : dstCopy;
        dst.b = first ? dstCopy : src;
        delete dst.type;
        commitAreaLayout();
      }

      function isNarrowArea() { return window.matchMedia('(max-width: 719px)').matches; }
      try { window.matchMedia('(max-width: 719px)').addEventListener('change', () => renderAreas()); } catch (e) {}

      function renderAreas() {
        const wm = document.getElementById('workspace-main');
        const reopen = document.getElementById('reopen-dock-tab');
        // 1. kosongkan area lama dengan memindah isinya ke penyimpanan dulu (canvas 3D tetap hidup)
        Object.values(AREA_TYPES).forEach(t => { const el = t.el(); if (el && el.parentNode !== areaStash) areaStash.appendChild(el); });
        const rightSidebar = document.getElementById('right-sidebar');
        if (rightSidebar && rightSidebar.parentNode !== areaStash) areaStash.appendChild(rightSidebar);
        Array.from(wm.children).forEach(c => { if (c !== reopen) c.remove(); });
        // 2. bangun ulang pohon area
        const root = buildAreaDom(pruneAreaNode(areaLayout.root) || leafN('empty'));
        root.style.flex = '1 1 0';
        root.style.minWidth = '0';
        root.style.minHeight = '0';
        wm.prepend(root);
        if (reopen) reopen.style.display = areaLayout.hideRight ? 'block' : 'none';
        areaRO.disconnect();
        root.querySelectorAll('.area-body').forEach(b => areaRO.observe(b));
        scheduleAreaResize();
      }
      renderAreas();

      // ----------------------------------------------------------------------
      // INITIALIZE DEFAULT SCENE & ANIMATION LOOP
      // ----------------------------------------------------------------------
      createMeshObject('cube', { x: 0, y: 0, z: 0 }, true, null, 'Cube');
      createMeshObject('light', { x: 4, y: 5, z: 4 }, true, null, 'Light');
      selectObject(state.objects[0].id);

      let frameTick = 0;
      let lastHudKey = '';
      let lastTlKey = '';
      // ----- Geser penanda segitiga kamera (atas-bawah) untuk mengubah lensa / FOV -----
      let camLensDrag = null;
      function camTriScreenPos(obj) {
        const lines = obj.mesh && obj.mesh.children.find(c => c.name === 'CameraFrustum');
        const c = obj.camera;
        if (!lines || !c || c.ortho) return null;
        const halfH = ((c.sensor / 2) / c.lens) * 9 / 16;
        obj.mesh.updateMatrixWorld(true);
        const world = new THREE.Vector3(0, halfH * 1.2, -1).applyMatrix4(obj.mesh.matrixWorld);
        const v = world.clone().project(activeCamera);
        const r = renderer.domElement.getBoundingClientRect();
        return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height, behind: v.z > 1 };
      }
      // Tangkap sentuhan di atas penanda sebelum orbit/seleksi memprosesnya
      viewportContainer.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || camViewObj) return;
        const sel = getSelectedObject();
        if (!sel || !sel.isCamera || !sel.camera) return;
        const p = camTriScreenPos(sel);
        if (!p || p.behind) return;
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 36) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        pushHistory('Lensa kamera');
        camLensDrag = { obj: sel, id: e.pointerId, startY: e.clientY, startLens: sel.camera.lens };
      }, true);
      window.addEventListener('pointermove', (e) => {
        if (!camLensDrag || e.pointerId !== camLensDrag.id) return;
        const c = camLensDrag.obj.camera;
        const dy = e.clientY - camLensDrag.startY;
        // geser ke atas = zoom in (lensa naik), ke bawah = zoom out
        c.lens = Math.round(Math.min(300, Math.max(4, camLensDrag.startLens * Math.exp(-dy * 0.008))) * 10) / 10;
        updateCameraGizmo(camLensDrag.obj);
        if (camLensDrag.obj === getSelectedObject()) syncCamPanel();
        if (camViewObj === camLensDrag.obj) updateCameraViewCam(camViewObj);
        e.preventDefault();
      }, { passive: false });
      const endCamLensDrag = (e) => { if (camLensDrag && e.pointerId === camLensDrag.id) camLensDrag = null; };
      window.addEventListener('pointerup', endCamLensDrag);
      window.addEventListener('pointercancel', endCamLensDrag);

      function animateLoop() {
        requestAnimationFrame(animateLoop);
        state.objects.forEach(o => { if (o.isCamera) updateCameraColor(o); });
        if (editEdgeHelper && state.interactionMode === 'edit') updateEdgeRibbon(activeCamera);

        if (state.isPlaying) {
          frameTick++;
          if (frameTick % Math.max(1, Math.round(60 / state.fps)) === 0) advanceFrame();
        }

        {
          const sel = getSelectedObject();
          const tk = [state.selectedId, state.currentFrame, state.frameStart, state.frameEnd, sel && sel.keyframes ? sel.keyframes.length : 0].join('|');
          if (tk !== lastTlKey) { lastTlKey = tk; renderTimelineVisuals(); }
        }
        {
          const sel0 = state.editSelection;
          const po = getSelectedObject();
          const hk = [state.interactionMode, state.selectedId, sel0 ? sel0.vertIndices.length : 0, sel0 ? (sel0.faceIndices || []).length : 0, po && po.poly ? po.poly.verts.length + '/' + po.poly.faces.length : '', state.objects.length].join('|');
          if (hk !== lastHudKey) { lastHudKey = hk; updateViewportStats(); }
        }
        if (state.interactionMode === 'edit' && state.editSelection && (extr.on || extr.keep > 0)) {
          updateEditSelectionVisuals();
          if (extr.keep > 0) extr.keep--;
        }
        if (state.interactionMode === 'edit' && state.editSelection && transformControls.dragging) {
          updateEditSelectionVisuals();
        }

        evaluateArmatureSkinning();
        stepCamTween();
        transformControls.update();
        updateCursorMarker();
        updateViewGizmo();
        updateCameraViewCam();
        // Saat Camera View aktif, orientasi kamera dikunci ke objek kamera (OrbitControls akan lookAt ke titik orbit)
        if (!camTween && !camViewObj) orbitControls.update();
        renderWithEngine(activeCamera, state.shadingMode === 'solid' || state.shadingMode === 'wireframe');
      }
      // ----------------------------------------------------------------------
      // SELECT (seperti Blender) + panel "Adjust Last Operation"
      // Object Mode: All, None, Invert, Random, Pattern, By Type
      // Edit Mode:   All, None, Invert, Random, More, Less, Linked
      // Setiap operasi menyimpan snapshot seleksi sebelumnya, jadi panel bisa menjalankan ulang dengan parameter baru.
      // ----------------------------------------------------------------------
      const SEL_DEFAULTS = {
        random: { ratio: 0.5, seed: 0, action: 'select' },
        pattern: { pattern: '*', caseSensitive: false, extend: true },
        more: { faceStep: true },
        less: { faceStep: true }
      };
      const selLast = { kind: null, params: null, snap: null };

      function mulberry32(a) {
        return function () {
          let t = a += 0x6D2B79F5;
          t = Math.imul(t ^ t >>> 15, t | 1);
          t ^= t + Math.imul(t ^ t >>> 7, t | 61);
          return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
      }
      function patternRegex(pat, cs) {
        const esc = pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
        return new RegExp('^' + esc + '$', cs ? '' : 'i');
      }

      function objSelectApply(ids) {
        const valid = new Set(state.objects.filter(o => o.visible && o.mesh && !o.isArmature).map(o => o.id));
        const list = [...new Set(ids)].filter(id => valid.has(id));
        if (!list.length) {
          outlinerSel = new Set();
          state.selectedId = null;
          transformControls.detach();
        } else {
          const act = list.includes(state.selectedId) ? state.selectedId : list[0];
          outlinerSelecting = true; selectObject(act); outlinerSelecting = false;
          outlinerSel = new Set(list);
        }
        refreshSelectionOutlines();
        updateOutliner();
        updateViewportStats();
      }
      function objTypeOf(o) { return o.isLight ? 'LIGHT' : o.isEmpty ? 'EMPTY' : o.isArmature ? 'ARMATURE' : o.camera ? 'CAMERA' : 'MESH'; }

      function editTarget() {
        const obj = getSelectedObject();
        if (!obj || !isPolyObj(obj)) return null;
        return { obj, poly: getPoly(obj) };
      }
      function editApply(obj, vs, fs) {
        if (!vs.length) { clearEditSelection(); return; }
        state.editSelection = { objId: obj.id, vertIndices: [...vs], faceIndices: [...fs], poly: true };
        attachGizmoToEditSelection();
        updateViewportStats();
      }
      // Adjacency vertex dari face poly (dipakai More, Less, Linked)
      function polyAdjacency(poly) {
        const nb = poly.verts.map(() => new Set());
        poly.faces.forEach(f => {
          for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; nb[a].add(b); nb[b].add(a); }
        });
        return nb;
      }

      // Hitung hasil seleksi object mode dari seleksi dasar (base)
      function objComputeIds(kind, p, base) {
        const vis = state.objects.filter(o => o.visible && o.mesh && !o.isArmature);
        const allIds = vis.map(o => o.id);
        const byId = (id) => state.objects.find(o => o.id === id);
        if (kind === 'all') return allIds;
        if (kind === 'none') return [];
        if (kind === 'invert') return allIds.filter(id => !base.has(id));
        if (kind === 'random') {
          const rnd = mulberry32(p.seed >>> 0);
          const pick = new Set(allIds.filter(() => rnd() < p.ratio));
          return p.action === 'deselect' ? [...base].filter(id => !pick.has(id)) : [...new Set([...base, ...pick])];
        }
        if (kind === 'pattern') {
          const re = patternRegex(p.pattern || '*', !!p.caseSensitive);
          const hits = allIds.filter(id => re.test(byId(id).name));
          return p.extend ? [...new Set([...base, ...hits])] : hits;
        }
        if (kind.startsWith('type-')) {
          const k = kind.slice(5);
          return allIds.filter(id => objTypeOf(byId(id)) === k);
        }
        return [...base];
      }

      // Hitung hasil seleksi edit mode (poly) dari seleksi dasar
      function editComputeSel(kind, p, poly, base) {
        const allV = poly.verts.map((_, i) => i), allF = poly.faces.map((_, i) => i);
        const faceMode = state.editSubMode === 'face';
        const bV = new Set(base.vs), bF = new Set(base.fs);
        const faceSel = (vset) => faceMode ? allF.filter(i => poly.faces[i].every(v => vset.has(v))) : [];
        if (kind === 'all') return { vs: allV, fs: faceMode ? allF : [] };
        if (kind === 'none') return { vs: [], fs: [] };
        if (kind === 'invert') return { vs: allV.filter(v => !bV.has(v)), fs: faceMode ? allF.filter(i => !bF.has(i)) : [] };
        if (kind === 'random') {
          const rnd = mulberry32(p.seed >>> 0);
          const pv = new Set(allV.filter(() => rnd() < p.ratio));
          const pf = new Set(allF.filter(() => rnd() < p.ratio));
          if (p.action === 'deselect') return { vs: [...bV].filter(v => !pv.has(v)), fs: [...bF].filter(i => !pf.has(i)) };
          return { vs: [...new Set([...bV, ...pv])], fs: [...new Set([...bF, ...pf])] };
        }
        if (kind === 'more' || kind === 'less') {
          const nb = polyAdjacency(poly);
          let out;
          if (kind === 'more') {
            out = new Set(bV);
            if (p.faceStep) poly.faces.forEach(f => { if (f.some(v => bV.has(v))) f.forEach(v => out.add(v)); });
            else bV.forEach(v => nb[v].forEach(n => out.add(n)));
          } else {
            if (p.faceStep) {
              const bad = new Set();
              poly.faces.forEach(f => { if (f.some(v => !bV.has(v))) f.forEach(v => bad.add(v)); });
              out = new Set([...bV].filter(v => !bad.has(v)));
            } else {
              out = new Set([...bV].filter(v => [...nb[v]].every(n => bV.has(n))));
            }
          }
          return { vs: [...out], fs: faceSel(out) };
        }
        if (kind === 'linked') {
          const nb = polyAdjacency(poly);
          const seen = new Set(bV);
          const stack = [...bV];
          while (stack.length) { const v = stack.pop(); nb[v].forEach(n => { if (!seen.has(n)) { seen.add(n); stack.push(n); } }); }
          return { vs: [...seen], fs: faceSel(seen) };
        }
        return { vs: [...bV], fs: [...bF] };
      }

      function selSnapshot() {
        if (state.interactionMode === 'edit') {
          const es = state.editSelection && state.editSelection.poly ? state.editSelection : null;
          return { mode: 'edit', vs: es ? [...es.vertIndices] : [], fs: es ? [...(es.faceIndices || [])] : [] };
        }
        return { mode: 'object', ids: [...outlinerSel], active: state.selectedId };
      }
      function selRestore(snap) {
        if (snap.mode === 'edit') {
          const obj = getSelectedObject();
          if (!obj) return;
          if (snap.vs.length) { state.editSelection = { objId: obj.id, vertIndices: [...snap.vs], faceIndices: [...snap.fs], poly: true }; attachGizmoToEditSelection(); }
          else clearEditSelection();
        } else {
          state.selectedId = snap.active;
          outlinerSel = new Set(snap.ids);
          objSelectApply(snap.ids);
        }
      }
      function selApply(kind, p) {
        const snap = selLast.snap;
        if (state.interactionMode === 'edit') {
          const t = editTarget();
          if (!t) {
            // Objek non-poly: All memakai semua vertex geometry (perilaku lama)
            if (kind === 'all') {
              const obj = getSelectedObject();
              if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
              state.editSelection = { objId: obj.id, vertIndices: Array.from({ length: obj.mesh.geometry.attributes.position.count }, (_, i) => i) };
              attachGizmoToEditSelection();
            }
            return;
          }
          const r = editComputeSel(kind, p, t.poly, { vs: snap.vs, fs: snap.fs });
          editApply(t.obj, r.vs, r.fs);
        } else {
          const base = new Set([...snap.ids, snap.active].filter(Boolean));
          objSelectApply(objComputeIds(kind, p, base));
        }
      }

      // Jalur tunggal untuk menu, shortcut, dan panel
      function runSelect(kind, params) {
        const p = Object.assign({}, SEL_DEFAULTS[kind] || {}, params || {});
        selLast.kind = kind; selLast.params = p; selLast.snap = selSnapshot();
        selApply(kind, p);
        selPanelRefresh();
      }
      // Panel: ubah parameter, lalu jalankan ulang dari snapshot
      function selRedo(changes) {
        if (!selLast.kind) return;
        Object.assign(selLast.params, changes);
        selRestore(selLast.snap);
        selApply(selLast.kind, selLast.params);
      }

      // Wrapper untuk tombol dan shortcut yang sudah ada
      function objSelectAll() { runSelect('all'); }
      function objSelectNone() { runSelect('none'); }
      function objSelectInvert() { runSelect('invert'); }
      function editSelectAll() { runSelect('all'); }
      function editSelectNone() { runSelect('none'); }
      function editSelectInvert() { runSelect('invert'); }
      function editSelectMoreLess(grow) { runSelect(grow ? 'more' : 'less'); }
      function editSelectLinked() { runSelect('linked'); }

      // Panel "Adjust Last Operation" (kiri bawah)
      const selPanel = document.createElement('div');
      selPanel.id = 'sel-panel'; selPanel.className = 'sel-panel'; selPanel.hidden = true;
      document.body.appendChild(selPanel);
      const SEL_SCHEMA = {
        random: [['ratio', 'Ratio', 'range', 0, 1, 0.01], ['seed', 'Seed', 'number'], ['action', 'Action', 'select', ['select', 'deselect']]],
        pattern: [['pattern', 'Pattern', 'text'], ['caseSensitive', 'Case Sensitive', 'check'], ['extend', 'Extend', 'check']],
        more: [['faceStep', 'Face Step', 'check']],
        less: [['faceStep', 'Face Step', 'check']]
      };
      let selFolded = false;
      function selPanelRefresh() {
        const k = selLast.kind, p = selLast.params;
        const schema = k ? SEL_SCHEMA[k] : null;
        const isEdit = state.interactionMode === 'edit';
        const modeOk = (k === 'pattern') ? !isEdit : ((k === 'more' || k === 'less') ? isEdit : true);
        if (!schema || !modeOk) { selPanel.hidden = true; return; }
        selPanel.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'sel-head';
        const tri = document.createElement('button');
        tri.className = 'sel-tri'; tri.textContent = selFolded ? '▸' : '▾'; tri.dataset.fold = '1';
        const title = document.createElement('span');
        title.className = 'sel-title';
        title.textContent = 'Select ' + k.charAt(0).toUpperCase() + k.slice(1);
        const x = document.createElement('button');
        x.className = 'sel-x'; x.textContent = '×'; x.dataset.close = '1';
        head.append(tri, title, x);
        selPanel.appendChild(head);
        const body = document.createElement('div');
        body.className = 'sel-body';
        body.hidden = selFolded;
        selPanel.appendChild(body);
        schema.forEach(([key, label, type, min, max, step, opts]) => {
          const row = document.createElement('label');
          row.className = 'sel-row';
          const span = document.createElement('span'); span.textContent = label;
          let inp;
          if (type === 'range') { inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = p[key]; }
          else if (type === 'number') { inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.value = p[key]; }
          else if (type === 'text') { inp = document.createElement('input'); inp.type = 'text'; inp.value = p[key]; }
          else if (type === 'check') { inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!p[key]; }
          else { inp = document.createElement('select'); (opts || min).forEach(o => { const op = document.createElement('option'); op.value = o; op.textContent = o; inp.appendChild(op); }); inp.value = p[key]; }
          inp.dataset.key = key;
          row.append(span, inp);
          body.appendChild(row);
        });
        selPanel.hidden = false;
      }
      selPanel.addEventListener('click', (e) => {
        if (e.target.dataset.close) { selPanel.hidden = true; return; }
        if (e.target.dataset.fold) {
          selFolded = !selFolded;
          const body = selPanel.querySelector('.sel-body');
          if (body) body.hidden = selFolded;
          e.target.textContent = selFolded ? '▸' : '▾';
        }
      });
      selPanel.addEventListener('change', (e) => {
        const key = e.target.dataset && e.target.dataset.key;
        if (!key) return;
        let v;
        if (e.target.type === 'checkbox') v = e.target.checked;
        else if (e.target.type === 'range' || e.target.type === 'number') v = Number(e.target.value) || 0;
        else v = e.target.value;
        selRedo({ [key]: v });
      });
      window.addEventListener('keydown', (e) => { if (e.key === 'Tab') setTimeout(selPanelRefresh, 0); }, true);
      // F9: tampilkan/sembunyikan panel Adjust Last Operation (seperti Blender)
      window.addEventListener('keydown', (e) => {
        if (e.key !== 'F9' || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        if (!selPanel.hidden) { selPanel.hidden = true; return; }
        if (!selLast.kind) { showToast('Belum ada operasi yang bisa diatur'); return; }
        selPanelRefresh();
        if (selPanel.hidden) showToast('Panel ini tidak tersedia di mode sekarang');
      });

      // Tombol Select di toolbar: menu muncul dulu
      const selBtn = document.getElementById('btn-tool-select');
      const selMenu = document.getElementById('select-menu');
      selBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = selBtn.getBoundingClientRect();
        selMenu.style.left = Math.min(r.right + 8, window.innerWidth - 250) + 'px';
        selMenu.style.top = Math.max(8, r.top) + 'px';
        selMenu.hidden = !selMenu.hidden;
        const obj = state.interactionMode === 'object';
        selMenu.querySelectorAll('.sel-obj-only').forEach(el => { el.style.display = obj ? '' : 'none'; });
        selMenu.querySelectorAll('.sel-edit-only').forEach(el => { el.style.display = obj ? 'none' : ''; });
      });
      selMenu.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-sel]');
        if (!b) return;
        selMenu.hidden = true;
        runSelect(b.dataset.sel);
      });
      document.addEventListener('pointerdown', (e) => {
        if (!selMenu.hidden && !selMenu.contains(e.target) && e.target !== selBtn) selMenu.hidden = true;
      }, true);

      // API untuk fitur tambahan (blocks/app_custom): akses aman ke state dan fungsi app
      window.studio = {
        get state() { return state; },
        get scene() { return scene; },
        get camera() { return activeCamera; },
        gizmo: transformControls,
        toast: (m) => showToast(m),
        getSelectedObject,
        selectedCount: () => outlinerSel.size,
        showPopupMenu,
        selectObject,
        runSelect,
        pushHistory,
        syncPropertiesFromSelected,
        updateOutliner,
        updateViewportStats,
        refreshSelectionOutlines,
        camView: () => camViewObj,
        getPoly,
        syncPolyToGeometry
      };
      animateLoop();
    });
