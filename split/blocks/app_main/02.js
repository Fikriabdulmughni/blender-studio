      class BlenderGizmo {
        constructor() {
          this.group = new THREE.Group();
          this.group.renderOrder = 999;
          scene.add(this.group);
          this.mode = 'translate';
          this.target = null;
          this.pickers = [];
          this.dragging = false;
          this.drag = null;
          this.listeners = {};
          this.snapT = null;
          this.snapR = null;
          this.pxLen = 72;
          this._visible = false;
          this.camera = activeCamera;
          this.raycaster = new THREE.Raycaster();
          this.buildMode('translate');
          this._down = (e) => this.onDown(e);
          this._mv = (e) => this.onMove(e);
          this._up = () => this.onUp();
          renderer.domElement.addEventListener('pointerdown', this._down, { capture: true });
        }
        get visible() { return this._visible; }
        set visible(v) { this._visible = !!v; this.group.visible = this._visible && !!this.target; }
        setSize(v) { this.pxLen = 72 * v; }
        setTranslationSnap(v) { this.snapT = v; }
        setRotationSnap(v) { this.snapR = v; }
        setMode(m) { if (m !== this.mode) this.buildMode(m); }
        addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
        emit(type, value) { (this.listeners[type] || []).forEach(fn => fn({ type, value })); }
        attach(obj) { this.target = obj; this._visible = true; this.update(); }
        detach() { this.target = null; this.group.visible = false; }
        mat(color, opacity = 1) {
          return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthTest: false, depthWrite: false });
        }
        buildMode(mode) {
          while (this.group.children.length) {
            const c = this.group.children.pop();
            c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
          }
          this.pickers = [];
          this.trackHolder = null;
          this.mode = mode;
          const AX = [['x', new THREE.Vector3(1, 0, 0)], ['y', new THREE.Vector3(0, 1, 0)], ['z', new THREE.Vector3(0, 0, 1)]];
          const up = new THREE.Vector3(0, 1, 0);
          if (mode === 'translate') {
            AX.forEach(([k, dir]) => {
              const col = GIZMO_COL[k];
              const shaftM = this.mat(col), headM = this.mat(col);
              const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10), shaftM);
              shaft.position.y = 0.39;
              const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 14), headM);
              head.position.y = 0.9;
              const pickM = this.mat(0xffffff, 0);
              const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 8), pickM);
              pick.position.y = 0.58;
              const holder = new THREE.Group();
              holder.quaternion.setFromUnitVectors(up, dir);
              holder.add(shaft, head, pick);
              this.group.add(holder);
              this.pickers.push({ mesh: pick, type: 'translate', dir, col, mats: [shaftM, headM] });
            });
            // Kotak bidang di antara dua sumbu (seperti Blender): biru = XY, merah = YZ, hijau = XZ
            const PL = [['z', new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 1, 0)], ['x', new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 1)], ['y', new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 1)]];
            PL.forEach(([k, n, off]) => {
              const col = GIZMO_COL[k];
              const m = this.mat(col, 0.5);
              const quad = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), m);
              const pickM = this.mat(0xffffff, 0);
              const pick = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), pickM);
              [quad, pick].forEach(q => {
                q.position.copy(off).multiplyScalar(0.34);
                q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
                q.material.side = THREE.DoubleSide;
              });
              this.group.add(quad, pick);
              this.pickers.push({ mesh: pick, type: 'plane', dir: n, col, mats: [m] });
            });
          } else if (mode === 'rotate') {
            AX.forEach(([k, dir]) => {
              const col = GIZMO_COL[k];
              const ringM = this.mat(col);
              const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 80), ringM);
              const pickM = this.mat(0xffffff, 0);
              const pick = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 48), pickM);
              const holder = new THREE.Group();
              holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
              holder.add(ring, pick);
              this.group.add(holder);
              this.pickers.push({ mesh: pick, type: 'rotate', dir, col, mats: [ringM] });
            });
            // Lingkaran putar layar (seperti Blender): berputar pada sumbu pandang kamera, lebih besar dan mudah disentuh
            const tbM = this.mat(0xffffff);
            const tbRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.04, 8, 96), tbM);
            const tbPickM = this.mat(0xffffff, 0);
            const tbPick = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.1, 6, 64), tbPickM);
            this.trackHolder = new THREE.Group();
            this.trackHolder.add(tbRing, tbPick);
            this.group.add(this.trackHolder);
            this.pickers.push({ mesh: tbPick, type: 'trackball', dir: new THREE.Vector3(0, 0, 1), col: 0xffffff, mats: [tbM] });
          } else {
            AX.forEach(([k, dir]) => {
              const col = GIZMO_COL[k];
              const lineM = this.mat(col), cubeM = this.mat(col);
              const line = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), lineM);
              line.position.y = 0.5;
              const cube = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), cubeM);
              cube.position.y = 1.0;
              const pickM = this.mat(0xffffff, 0);
              const pick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), pickM);
              pick.position.y = 0.65;
              const holder = new THREE.Group();
              holder.quaternion.setFromUnitVectors(up, dir);
              holder.add(line, cube, pick);
              this.group.add(holder);
              this.pickers.push({ mesh: pick, type: 'scale', dir, col, mats: [lineM, cubeM] });
            });
            // Kubus pusat: scale seragam (seperti Blender)
            const cM = this.mat(0xdddddd);
            const cubeC = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), cM);
            const pC = this.mat(0xffffff, 0);
            const pickC = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), pC);
            this.group.add(cubeC, pickC);
            this.pickers.push({ mesh: pickC, type: 'scaleUniform', dir: new THREE.Vector3(1, 1, 1), col: 0xdddddd, mats: [cM] });
          }
          // Gizmo selalu di atas mesh (seperti Blender): digambar terakhir, tanpa depth test
          this.group.traverse(o => {
            o.renderOrder = 999;
            if (o.material) { o.material.transparent = true; o.material.depthTest = false; o.material.depthWrite = false; }
          });
        }
        update() {
          if (!this.target) { this.group.visible = false; return; }
          // Saat digeser, visual gizmo disembunyikan (seperti Blender); pick tetap aktif
          this.group.visible = this._visible && !this.dragging;
          this.target.updateMatrixWorld(true);
          const wp = this.pivotWorld ? this.pivotWorld() : new THREE.Vector3().setFromMatrixPosition(this.target.matrixWorld);
          this.group.position.copy(wp);
          this.group.quaternion.identity();
          if (this.trackHolder) {
            const vd = new THREE.Vector3();
            activeCamera.getWorldDirection(vd);
            this.trackHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vd);
          }
          const ch = Math.max(1, renderer.domElement.clientHeight);
          let worldPerPx;
          if (activeCamera.isOrthographicCamera) {
            worldPerPx = (activeCamera.top - activeCamera.bottom) / ch;
          } else {
            const dist = activeCamera.position.distanceTo(wp);
            worldPerPx = 2 * dist * Math.tan(THREE.MathUtils.degToRad(activeCamera.fov) / 2) / ch;
          }
          this.group.scale.setScalar(Math.max(0.0001, worldPerPx * this.pxLen));
        }
        ndcOf(clientX, clientY) {
          const rect = renderer.domElement.getBoundingClientRect();
          return new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
        }
        screenOf(p) {
          const rect = renderer.domElement.getBoundingClientRect();
          const v = p.clone().project(activeCamera);
          return { x: rect.left + (v.x + 1) / 2 * rect.width, y: rect.top + (1 - v.y) / 2 * rect.height };
        }
        pick(clientX, clientY) {
          this.raycaster.setFromCamera(this.ndcOf(clientX, clientY), activeCamera);
          const hits = this.raycaster.intersectObjects(this.pickers.map(p => p.mesh), false);
          if (!hits.length) return null;
          return this.pickers.find(p => p.mesh === hits[0].object) || null;
        }
        // Parameter s pada garis origin + u*s yang paling dekat dengan sinar kamera
        axisParam(clientX, clientY, origin, u) {
          this.raycaster.setFromCamera(this.ndcOf(clientX, clientY), activeCamera);
          const ro = this.raycaster.ray.origin, rd = this.raycaster.ray.direction;
          const w0 = new THREE.Vector3().subVectors(origin, ro);
          const b = u.dot(rd), d = u.dot(w0), e = rd.dot(w0);
          const denom = 1 - b * b;
          if (Math.abs(denom) < 1e-6) return null;
          return (b * e - d) / denom;
        }
        // Titik potong sinar kamera dengan bidang yang melalui p0 dan tegak lurus n
        rayPlane(clientX, clientY, p0, n) {
          this.raycaster.setFromCamera(this.ndcOf(clientX, clientY), activeCamera);
          const ro = this.raycaster.ray.origin, rd = this.raycaster.ray.direction;
          const denom = n.dot(rd);
          if (Math.abs(denom) < 1e-6) return null;
          const t = n.dot(new THREE.Vector3().subVectors(p0, ro)) / denom;
          return ro.clone().addScaledVector(rd, t);
        }
        setHighlight(pk, on) { pk.mats.forEach(m => m.color.setHex(on ? GIZMO_COL.sel : pk.col)); }
        setWorldPosition(w) {
          const t = this.target;
          if (t.parent) t.position.copy(t.parent.worldToLocal(w.clone()));
          else t.position.copy(w);
        }
        setWorldQuaternion(q) {
          const t = this.target;
          if (t.parent) {
            const pq = t.parent.getWorldQuaternion(new THREE.Quaternion());
            t.quaternion.copy(pq.invert().multiply(q));
          } else {
            t.quaternion.copy(q);
          }
        }
        onDown(e) {
          // Saat extrude sedang berjalan, gizmo tidak boleh menangkap sentuhan (jari kedua pun)
          if (extr.on) return;
          // Cursor Tool aktif: ketukan dipakai untuk menaruh 3D Cursor, bukan menyentuh gizmo
          if (cursorToolOn) return;
          if (e.button !== 0 || !this.target || !this.group.visible) return;
          const pk = this.pick(e.clientX, e.clientY);
          if (!pk) return;
          e.stopImmediatePropagation();
          const t = this.target;
          t.updateMatrixWorld(true);
          const origin = this.pivotWorld ? this.pivotWorld() : new THREE.Vector3().setFromMatrixPosition(t.matrixWorld);
          this.drag = {
            pk, origin,
            startWorldPos: new THREE.Vector3().setFromMatrixPosition(t.matrixWorld),
            startWorldQuat: t.getWorldQuaternion(new THREE.Quaternion()),
            startScale: t.scale.clone(),
            s0: null, p0: null
          };
          if (pk.type === 'translate' || pk.type === 'scale') this.drag.s0 = this.axisParam(e.clientX, e.clientY, origin, pk.dir);
          if (pk.type === 'plane') this.drag.p0 = this.rayPlane(e.clientX, e.clientY, origin, pk.dir);
          if (pk.type === 'scaleUniform') {
            const c = this.screenOf(origin);
            this.drag.c = c;
            this.drag.d0 = Math.hypot(e.clientX - c.x, e.clientY - c.y);
          }
          if (pk.type === 'rotate' || pk.type === 'trackball') {
            this.drag.ax = pk.type === 'trackball' ? activeCamera.getWorldDirection(new THREE.Vector3()) : pk.dir;
            this.drag.p0 = this.rayPlane(e.clientX, e.clientY, origin, this.drag.ax);
          }
          this.dragging = true;
          this.setHighlight(pk, true);
          this.emit('dragging-changed', true);
          window.addEventListener('pointermove', this._mv);
          window.addEventListener('pointerup', this._up);
        }
        onMove(e) {
          if (!this.drag || !this.target) return;
          const d = this.drag, pk = d.pk, t = this.target;
          if (pk.type === 'translate') {
            const s = this.axisParam(e.clientX, e.clientY, d.origin, pk.dir);
            if (s === null || d.s0 === null) return;
            let ds = s - d.s0;
            if (this.snapT) ds = Math.round(ds / this.snapT) * this.snapT;
            this.setWorldPosition(d.startWorldPos.clone().addScaledVector(pk.dir, ds));
          } else if (pk.type === 'rotate' || pk.type === 'trackball') {
            const ax = d.ax;
            const p = this.rayPlane(e.clientX, e.clientY, d.origin, ax);
            if (!p || !d.p0) return;
            const a0 = new THREE.Vector3().subVectors(d.p0, d.origin);
            const a1 = new THREE.Vector3().subVectors(p, d.origin);
            let ang = Math.atan2(new THREE.Vector3().crossVectors(a0, a1).dot(ax), a0.dot(a1));
            if (this.snapR) ang = Math.round(ang / this.snapR) * this.snapR;
            const dq = new THREE.Quaternion().setFromAxisAngle(ax, ang);
            this.setWorldQuaternion(dq.multiply(d.startWorldQuat));
          } else if (pk.type === 'plane') {
            const p = this.rayPlane(e.clientX, e.clientY, d.origin, pk.dir);
            if (!p || !d.p0) return;
            this.setWorldPosition(d.startWorldPos.clone().add(p.sub(d.p0)));
          } else if (pk.type === 'scaleUniform') {
            const dist = Math.hypot(e.clientX - d.c.x, e.clientY - d.c.y);
            // Tekan tepat di pusat: jarak awal diambil dari gerakan pertama yang cukup jauh
            if (!d.d0 || d.d0 < 4) { if (dist >= 4) d.d0 = dist; return; }
            const f = Math.max(0.01, Math.min(50, dist / d.d0));
            t.scale.copy(d.startScale).multiplyScalar(f);
          } else if (pk.type === 'scale') {
            const s = this.axisParam(e.clientX, e.clientY, d.origin, pk.dir);
            if (s === null || d.s0 === null || Math.abs(d.s0) < 1e-4) return;
            const f = Math.max(0.01, Math.min(50, s / d.s0));
            const key = pk.dir.x ? 'x' : (pk.dir.y ? 'y' : 'z');
            t.scale.copy(d.startScale);
            t.scale[key] = d.startScale[key] * f;
          }
          this.emit('change', null);
        }
        onUp() {
          if (!this.drag) return;
          this.setHighlight(this.drag.pk, false);
          this.drag = null;
          this.dragging = false;
          window.removeEventListener('pointermove', this._mv);
          window.removeEventListener('pointerup', this._up);
          this.update();
          this.emit('dragging-changed', false);
        }
      }

      const transformControls = new BlenderGizmo();
      transformControls.setSize(isTouchDevice ? 1.0 : 0.95);

      let pieMenuOpen = false;
      let isSculpting = false;

      // Guard Android touch transitions for OrbitControls
      canvas.addEventListener('touchstart', (e) => {
        if (transformControls.dragging || state.interactionMode === 'sculpt' || state.interactionMode === 'weight' || state.interactionMode === 'grease' || pieMenuOpen) {
          e.stopImmediatePropagation();
        }
      }, { capture: true, passive: false });

      canvas.addEventListener('touchmove', (e) => {
        if (transformControls.dragging || state.interactionMode === 'sculpt' || state.interactionMode === 'weight' || state.interactionMode === 'grease' || pieMenuOpen) {
          e.stopImmediatePropagation();
          return;
        }
        if (e.touches && e.touches.length === 1 && orbitControls._state === 2) {
          e.stopImmediatePropagation();
        }
      }, { capture: true, passive: false });

      transformControls.addEventListener('dragging-changed', (e) => {
        orbitControls.enabled = !e.value;
        // Saat digeser, outline objek terpilih berubah putih (seperti yang diminta)
        if (typeof refreshSelectionOutlines === 'function') refreshSelectionOutlines();
        if (e.value) {
          pushHistory(state.tool === 'rotate' ? 'Rotate' : state.tool === 'scale' ? 'Scale' : 'Move');
        } else {
          syncPropertiesFromSelected();
          if (state.autoKey) insertKeyframe(true);
        }
      });

      // Transform banyak objek (Ctrl + pilih): objek aktif jadi acuan, semua objek terpilih ikut
      // mendapat transformasi yang sama (pivot = origin objek aktif). Hanya di Object Mode.
      // ----------------------------------------------------------------------
      // PIVOT POINT (seperti Blender) + 3D CURSOR
      // Median Point, 3D Cursor, Individual Origins, Active Element
      // ----------------------------------------------------------------------
      let multiXform = null;
      const cursorState = { pos: new THREE.Vector3() };
      function pivotObjects() {
        const ids = new Set([...outlinerSel, state.selectedId]);
        return state.objects.filter(o => ids.has(o.id) && o.mesh && !o.isArmature && o.visible);
      }
      function worldPosOf(o) { o.mesh.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(o.mesh.matrixWorld); }
      function worldMatOf(o) { o.mesh.updateMatrixWorld(true); return o.mesh.matrixWorld.clone(); }
      // Titik pivot untuk saat ini (dipakai posisi gizmo dan saat drag dimulai)
      function computePivotNow() {
        if (state.pivot === 'cursor') return cursorState.pos.clone();
        const act = getSelectedObject();
        if (!act || !act.mesh) return new THREE.Vector3();
        const objs = pivotObjects();
        if ((state.pivot === 'median' || state.pivot === 'individual') && objs.length > 1) {
          const c = new THREE.Vector3();
          objs.forEach(o => c.add(worldPosOf(o)));
          return c.multiplyScalar(1 / objs.length);
        }
        return worldPosOf(act);
      }
      // Posisi gizmo: saat drag pakai pivot yang dikunci di awal drag
      function gizmoPivotWorld() {
        if (multiXform && multiXform.pivot) return multiXform.pivot.clone();
        const t = transformControls.target;
        if (state.interactionMode !== 'object' && t) { t.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(t.matrixWorld); }
        return computePivotNow();
      }
      function buildCursorMarker() {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff3344, depthTest: false, depthWrite: false, transparent: true }));
        const pts = new Float32Array([-0.32,0,0, -0.12,0,0, 0.12,0,0, 0.32,0,0, 0,-0.32,0, 0,-0.12,0, 0,0.12,0, 0,0.32,0]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        const cross = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true }));
        g.add(ring, cross);
        g.traverse(o => { o.renderOrder = 1000; o.raycast = () => {}; });
        scene.add(g);
        return g;
      }
      const cursorMarker = buildCursorMarker();
      function updateCursorMarker() {
        cursorMarker.position.copy(cursorState.pos);
        cursorMarker.quaternion.copy(activeCamera.quaternion);
        const ch = Math.max(1, renderer.domElement.clientHeight);
        let wpp;
        if (activeCamera.isOrthographicCamera) wpp = (activeCamera.top - activeCamera.bottom) / ch;
        else wpp = 2 * activeCamera.position.distanceTo(cursorState.pos) * Math.tan(THREE.MathUtils.degToRad(activeCamera.fov) / 2) / ch;
        cursorMarker.scale.setScalar(Math.max(0.0001, wpp * 90));
      }
      function cursorToSelected() {
        const objs = pivotObjects();
        if (!objs.length) { showToast('Pilih objek dulu'); return; }
        const c = new THREE.Vector3();
        objs.forEach(o => c.add(worldPosOf(o)));
        cursorState.pos.copy(c.multiplyScalar(1 / objs.length));
        updateCursorMarker();
      }
      function cursorReset() { cursorState.pos.set(0, 0, 0); updateCursorMarker(); }

      transformControls.pivotWorld = gizmoPivotWorld;

      // Cursor Tool (untuk HP): saat aktif, ketuk viewport untuk menaruh 3D Cursor di permukaan objek atau lantai
      let cursorToolOn = false;
      const cursorTapRay = new THREE.Raycaster();
      let cursorTapDown = null;
      renderer.domElement.addEventListener('pointerdown', (e) => { cursorTapDown = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
      renderer.domElement.addEventListener('pointerup', (e) => {
        if (!cursorToolOn || !cursorTapDown) return;
        const d = Math.hypot(e.clientX - cursorTapDown.x, e.clientY - cursorTapDown.y);
        cursorTapDown = null;
        if (d <= 8) placeCursorAt(e.clientX, e.clientY);
      });
      function placeCursorAt(cx, cy) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
        cursorTapRay.setFromCamera(ndc, activeCamera);
        const targets = state.objects.filter(o => o.mesh && o.visible && !o.isLight && !o.isEmpty).map(o => o.mesh);
        const hit = cursorTapRay.intersectObjects(targets, false)[0];
        let p = hit ? hit.point.clone() : null;
        if (!p) p = cursorTapRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
        if (!p) { showToast('Ketuk objek atau lantai'); return; }
        cursorState.pos.copy(p);
        updateCursorMarker();
      }

      transformControls.addEventListener('dragging-changed', (e) => {
        if (!e.value) { multiXform = null; return; }
        const act = getSelectedObject();
        if (state.interactionMode !== 'object' || !act || !act.mesh) { multiXform = null; return; }
        const objs = pivotObjects();
        if (objs.length < 2 && state.pivot !== 'cursor') { multiXform = null; return; }
        const a0 = worldMatOf(act);
        const pivot = computePivotNow();
        multiXform = {
          act,
          activeInv: a0.clone().invert(),
          o0: new THREE.Vector3().setFromMatrixPosition(a0),
          pivot,
          items: objs.map(o => ({
            o,
            w0: worldMatOf(o),
            p: state.pivot === 'individual' ? worldPosOf(o) : pivot.clone()
          }))
        };
      });
      // Transformasi objek aktif dipakai ulang untuk semua objek terpilih, dihitung dari pivot yang dipilih
      transformControls.addEventListener('change', () => {
        if (!multiXform || !transformControls.dragging) return;
        const m = multiXform;
        const a1 = worldMatOf(m.act);
        const o1 = new THREE.Vector3().setFromMatrixPosition(a1);
        // Translasi hanya berasal dari gizmo saat menggeser (translate / plane). Saat rotate / scale,
        // posisi objek aktif adalah hasil tulisan handler sebelumnya, jadi tidak boleh dibaca sebagai gerakan.
        const dk = transformControls.drag && transformControls.drag.pk;
        const movesAct = !!dk && (dk.type === 'translate' || dk.type === 'plane');
        const T = movesAct ? o1.clone().sub(m.o0) : new THREE.Vector3();
        const L = a1.clone().multiply(m.activeInv);
        L.elements[12] = 0; L.elements[13] = 0; L.elements[14] = 0;
        m.items.forEach(({ o, w0, p }) => {
          const M = new THREE.Matrix4().makeTranslation(p.x + T.x, p.y + T.y, p.z + T.z)
            .multiply(L)
            .multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
          const w = M.multiply(w0);
          const local = o.mesh.parent ? o.mesh.parent.matrixWorld.clone().invert().multiply(w) : w;
          local.decompose(o.mesh.position, o.mesh.quaternion, o.mesh.scale);
          o.mesh.updateMatrixWorld(true);
        });
      });

      transformControls.addEventListener('change', () => {
        if (transformControls.dragging) {
          if (state.interactionMode === 'edit' && state.editSelection) {
            applyEditGizmoDelta();
          } else {
            syncPropertiesFromSelected();
          }
        }
      });

      const editGizmoAnchor = new THREE.Object3D();
      scene.add(editGizmoAnchor);

      // ----------------------------------------------------------------------
      // PROCEDURAL COMPLEX GEOMETRY BUILDER
      // ----------------------------------------------------------------------
      function computeBoxUVs(geo) {
        const pos = geo.attributes.position;
        if (!pos) return;
        const uvs = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          uvs[i * 2] = (x + z) * 0.5 + 0.5;
          uvs[i * 2 + 1] = y * 0.5 + 0.5;
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      }

      function buildComplexGeometry(type) {
        let g;
        switch (type) {
          case 'sphere': g = new THREE.SphereGeometry(1, 32, 16); break; // UV Sphere: 32 segmen, 16 ring (482 vertex)
          case 'icosphere': g = new THREE.IcosahedronGeometry(1, 1); break; // Ico Sphere subdivisi 2 (42 vertex, 80 face)
          case 'cylinder': g = new THREE.CylinderGeometry(1, 1, 2, 32, 1); break; // 32 vertex per lingkaran
          case 'cone': g = new THREE.ConeGeometry(1, 2, 32, 1, false); break; // 33 vertex, 33 face
          case 'torus': g = new THREE.TorusGeometry(1, 0.25, 12, 48); break; // 48 major x 12 minor
          case 'plane': g = new THREE.PlaneGeometry(2, 2, 1, 1); g.rotateX(-Math.PI / 2); break; // 4 vertex, 1 face
          case 'suzanne': {
            g = new THREE.SphereGeometry(0.75, 20, 16);
            const p = g.attributes.position;
            for (let i = 0; i < p.count; i++) {
              let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
              if (Math.abs(x) > 0.55 && y > -0.1) x *= 1.48; // Ears
              if (z > 0.35 && y < 0.05) { z *= 1.38; y -= 0.08; } // Muzzle
              p.setXYZ(i, x, y, z);
            }
            break;
          }
          case 'gear': {
            const shape = new THREE.Shape();
            const teeth = 12, rIn = 0.52, rOut = 0.78;
            for (let i = 0; i < teeth * 4; i++) {
              const a = (i / (teeth * 4)) * Math.PI * 2;
              const r = (i % 4 === 1 || i % 4 === 2) ? rOut : rIn;
              if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
              else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            g = new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
            g.center();
            break;
          }
          case 'helix': {
            const pts = [];
            for (let i = 0; i <= 80; i++) {
              const t = i / 80;
              const a = t * Math.PI * 8;
              pts.push(new THREE.Vector3(Math.cos(a) * 0.55, (t - 0.5) * 1.8, Math.sin(a) * 0.55));
            }
            g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.11, 10, false);
            break;
          }
          case 'arch': {
            const s = new THREE.Shape();
            s.absarc(0, 0, 0.95, 0, Math.PI, false);
            s.absarc(0, 0, 0.58, Math.PI, 0, true);
            g = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false });
            g.center();
            break;
          }
          case 'crystal': g = new THREE.OctahedronGeometry(0.85, 0); g.scale(0.65, 1.45, 0.65); break;
          default: g = new THREE.BoxGeometry(2, 2, 2, 1, 1, 1); break;
        }
        return g.index ? g.toNonIndexed() : g;
      }

      // ----------------------------------------------------------------------
      // SHADING & PROCEDURAL TEXTURES
      // ----------------------------------------------------------------------
      function buildProceduralTexture(type) {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        if (type === 'checker') {
          for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
              ctx.fillStyle = (x + y) % 2 === 0 ? '#e5e7eb' : '#374151';
              ctx.fillRect(x * 32, y * 32, 32, 32);
            }
          }
        } else if (type === 'wood') {
          ctx.fillStyle = '#854d27';
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#5c3317';
          for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 256, 3);
        } else if (type === 'brick') {
          ctx.fillStyle = '#9ca3af';
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#991b1b';
          for (let r = 0; r < 8; r++) {
            for (let col = 0; col < 4; col++) {
              ctx.fillRect(((col * 64) + (r % 2) * 32) % 256 + 2, r * 32 + 2, 60, 28);
            }
          }
        } else if (type === 'metal') {
          ctx.fillStyle = '#9ca3af';
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          for (let y = 0; y < 256; y += 2) ctx.fillRect(0, y, 256, 1);
        } else {
          ctx.fillStyle = '#f3f4f6';
          ctx.fillRect(0, 0, 256, 256);
          ctx.strokeStyle = '#9ca3af';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, 40); ctx.bezierCurveTo(90, 90, 160, 180, 256, 220);
          ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }


      // ----- Image Texture per channel (seperti node Image Texture di Blender) -----
      // Gambar dari HP / PC dipasang ke channel material. UV yang sudah ada dipakai untuk pemetaan.
      const IMG_CHANNELS = [
        { key: 'map', label: 'Base Color', srgb: true },
        { key: 'roughnessMap', label: 'Roughness', srgb: false },
        { key: 'metalnessMap', label: 'Metallic', srgb: false },
        { key: 'normalMap', label: 'Normal', srgb: false },
        { key: 'emissiveMap', label: 'Emission', srgb: true },
        { key: 'alphaMap', label: 'Alpha', srgb: false }
      ];
      let imgChannel = 'map';
      function imgTexStore(obj) {
        const m = obj.pbrMaterial;
        if (!m.userData.imgTex) m.userData.imgTex = {};
        return m.userData.imgTex;
      }
      function applyImgMapping(tex, mp) {
        tex.offset.set(mp.x, mp.y);
        tex.rotation = THREE.MathUtils.degToRad(mp.rot);
        tex.repeat.set(mp.sx, mp.sy);
        tex.center.set(0.5, 0.5);
        tex.needsUpdate = true;
      }
      function setImageTexture(obj, channel, file) {
        if (!obj || !obj.pbrMaterial || !file) return;
        const def = IMG_CHANNELS.find(c => c.key === channel);
        const url = URL.createObjectURL(file);
        new THREE.TextureLoader().load(url, (tex) => {
          const store = imgTexStore(obj);
          if (store[channel]) store[channel].tex.dispose();
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          if (def.srgb) tex.encoding = THREE.sRGBEncoding;
          const mp = store[channel] ? store[channel].mp : { x: 0, y: 0, rot: 0, sx: 1, sy: 1 };
          applyImgMapping(tex, mp);
          store[channel] = { tex, mp, name: file.name };
          obj.pbrMaterial[channel] = tex;
          if (channel === 'map') obj.textureType = 'image';
          obj.pbrMaterial.needsUpdate = true;
          URL.revokeObjectURL(url);
          refreshImgTexUI();
          showToast(def.label + ': ' + file.name);
        }, undefined, () => { URL.revokeObjectURL(url); showToast('Gagal memuat gambar'); });
      }
      function clearImgTex(obj, channel) {
        if (!obj || !obj.pbrMaterial) return;
        const store = imgTexStore(obj);
        const e = store[channel];
        if (!e) return;
        e.tex.dispose();
        delete store[channel];
        obj.pbrMaterial[channel] = null;
        obj.pbrMaterial.needsUpdate = true;
        refreshImgTexUI();
      }
      function setImgMapping(obj, channel, key, val) {
        if (!obj || !obj.pbrMaterial || !isFinite(val)) return;
        const e = imgTexStore(obj)[channel];
        if (!e) return;
        e.mp[key] = val;
        applyImgMapping(e.tex, e.mp);
        obj.pbrMaterial.needsUpdate = true;
      }
      function buildImgTexUI() {
        const pane = document.getElementById('tab-material');
        if (!pane || document.getElementById('img-tex-box')) return;
        const box = document.createElement('div');
        box.id = 'img-tex-box';
        const numRow = (id, label) => '<div class="prop-row"><span class="prop-label">' + label + '</span>' +
          '<input type="number" step="0.05" id="' + id + '" class="blender-input" style="width:100%;"></div>';
        box.innerHTML =
          '<div class="prop-section-title" style="margin-top:10px;">Image Texture</div>' +
          '<div class="prop-row"><span class="prop-label">Channel</span>' +
          '<select id="img-ch" class="blender-input" style="width:100%;">' +
          IMG_CHANNELS.map(c => '<option value="' + c.key + '">' + c.label + '</option>').join('') + '</select></div>' +
          '<div class="prop-row"><span class="prop-label">Gambar</span>' +
          '<div style="display:flex;gap:4px;width:100%;">' +
          '<label class="blender-btn" style="flex:1;text-align:center;cursor:pointer;">Pilih<input type="file" id="img-file" accept="image/*" style="display:none;"></label>' +
          '<button class="blender-btn" id="img-clear" style="flex:1;">Hapus</button></div></div>' +
          '<div class="prop-row"><span class="prop-label">Nama</span><span id="img-name" style="font-size:10px;opacity:.8;">-</span></div>' +
          numRow('img-x', 'Location X') + numRow('img-y', 'Location Y') + numRow('img-rot', 'Rotation (°)') +
          numRow('img-sx', 'Scale X') + numRow('img-sy', 'Scale Y') +
          '<div style="font-size:10px;opacity:.6;margin-top:4px;">Pemetaan memakai offset, rotasi, dan repeat three.js. Hasilnya mendekati Blender, tidak identik.</div>';
        pane.appendChild(box);
        document.getElementById('img-ch').addEventListener('change', (e) => { imgChannel = e.target.value; refreshImgTexUI(); });
        document.getElementById('img-file').addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (f) setImageTexture(getSelectedObject(), imgChannel, f);
          e.target.value = '';
        });
        document.getElementById('img-clear').addEventListener('click', () => clearImgTex(getSelectedObject(), imgChannel));
        [['img-x', 'x'], ['img-y', 'y'], ['img-rot', 'rot'], ['img-sx', 'sx'], ['img-sy', 'sy']].forEach(([id, key]) => {
          document.getElementById(id).addEventListener('change', (e) => setImgMapping(getSelectedObject(), imgChannel, key, parseFloat(e.target.value)));
        });
        refreshImgTexUI();
      }
      function refreshImgTexUI() {
        const nm = document.getElementById('img-name');
        if (!nm) return;
        const obj = getSelectedObject();
        const e = obj && obj.pbrMaterial && obj.pbrMaterial.userData.imgTex ? obj.pbrMaterial.userData.imgTex[imgChannel] : null;
        const mp = e ? e.mp : { x: 0, y: 0, rot: 0, sx: 1, sy: 1 };
        nm.textContent = e ? e.name : 'Belum ada gambar';
        document.getElementById('img-x').value = mp.x;
        document.getElementById('img-y').value = mp.y;
        document.getElementById('img-rot').value = mp.rot;
        document.getElementById('img-sx').value = mp.sx;
        document.getElementById('img-sy').value = mp.sy;
      }

      // ----- Material Slots (seperti Blender): satu objek bisa punya banyak material, dipasang per face -----
      // Registri material: setiap material punya id tetap supaya undo bisa memakai ulang objek material (termasuk tekstur)
      const matRegistry = new Map();
      let matUidSeq = 0;
      function matUid(m) {
        if (!m.userData.uid) m.userData.uid = 'm' + (++matUidSeq);
        matRegistry.set(m.userData.uid, m);
        return m.userData.uid;
      }
      function matProps(m) {
        return {
          color: '#' + m.color.getHexString(), metalness: m.metalness, roughness: m.roughness,
          emissive: '#' + m.emissive.getHexString(), emissiveIntensity: m.emissiveIntensity,
          opacity: m.opacity, transparent: m.transparent, side: m.side,
          phys: JSON.parse(JSON.stringify(P(m)))
        };
      }
      function applyMatProps(m, pr) {
        m.color.set(pr.color); m.metalness = pr.metalness; m.roughness = pr.roughness;
        m.emissive.set(pr.emissive); m.emissiveIntensity = pr.emissiveIntensity;
        m.opacity = pr.opacity; m.transparent = pr.transparent; m.side = pr.side;
        Object.assign(P(m), pr.phys || {});
        m.needsUpdate = true;
      }
      function ensureSlots(obj) {
        if (!obj.slots) obj.slots = [{ name: 'Material', pbr: obj.pbrMaterial, solid: obj.solidMaterial, xray: obj.xrayMaterial }];
        if (obj.activeSlot === undefined || obj.activeSlot >= obj.slots.length) obj.activeSlot = 0;
        return obj.slots;
      }
      function uniqueSlotName(obj, base) {
        const used = new Set(obj.slots.map(x => x.name));
        if (!used.has(base)) return base;
        for (let i = 1; ; i++) {
          const cand = base + '.' + String(i).padStart(3, '0');
          if (!used.has(cand)) return cand;
        }
      }
      function setActiveSlot(obj, i) {
        ensureSlots(obj);
        if (i < 0 || i >= obj.slots.length) return;
        obj.activeSlot = i;
        const sl = obj.slots[i];
        obj.pbrMaterial = sl.pbr;
        obj.solidMaterial = sl.solid;
        obj.xrayMaterial = sl.xray;
        applyShadingToObject(obj);
        syncPropertiesFromSelected();
        refreshSlotUI();
      }
      function slotObj() {
        const obj = getSelectedObject();
        if (!obj || !isPolyObj(obj)) { showToast('Material slot: pilih mesh dulu'); return null; }
        ensureSlots(obj);
        return obj;
      }
      function addSlot() {
        const obj = slotObj();
        if (!obj) return;
        const pbr = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0xcccccc), metalness: 0.1, roughness: 0.45, transparent: true, opacity: 1, side: THREE.DoubleSide });
        const solid = obj.solidMaterial.clone();
        solid.color.set(0xcccccc);
        const xray = obj.xrayMaterial.clone();
        pushHistory('Add Material Slot');
        obj.slots.push({ name: uniqueSlotName(obj, 'Material'), pbr, solid, xray });
        setActiveSlot(obj, obj.slots.length - 1);
      }
      function removeSlot() {
        const obj = slotObj();
        if (!obj) return;
        if (obj.slots.length < 2) { showToast('Minimal satu material'); return; }
        pushHistory('Remove Material Slot');
        const i = obj.activeSlot;
        const poly = getPoly(obj);
        const fm = (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : poly.faces.map(() => 0);
        poly.faceMat = fm.map(m => (m === i ? 0 : (m > i ? m - 1 : m)));
        obj.slots.splice(i, 1);
        syncPolyToGeometry(obj);
        setActiveSlot(obj, Math.max(0, Math.min(i, obj.slots.length - 1)));
        showToast('Slot dihapus');
      }
      function assignSlot() {
        const obj = slotObj();
        if (!obj) return;
        if (state.interactionMode !== 'edit') { showToast('Assign: masuk Edit Mode dan pilih face'); return; }
        const faces = polySelectedFaces(obj);
        if (!faces.length) { showToast('Pilih face dulu'); return; }
        const poly = getPoly(obj);
        pushHistory('Assign Material');
        if (!poly.faceMat || poly.faceMat.length !== poly.faces.length) poly.faceMat = poly.faces.map(() => 0);
        faces.forEach(fi => { poly.faceMat[fi] = obj.activeSlot; });
        syncPolyToGeometry(obj);
        applyShadingToObject(obj);
        showToast('Assign ke ' + obj.slots[obj.activeSlot].name + ': ' + faces.length + ' face');
      }
      function selectSlotFaces() {
        const obj = slotObj();
        if (!obj) return;
        if (state.interactionMode !== 'edit') { showToast('Select: masuk Edit Mode dulu'); return; }
        const poly = getPoly(obj);
        const fm = (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : poly.faces.map(() => 0);
        const faces = [];
        fm.forEach((m, fi) => { if (m === obj.activeSlot) faces.push(fi); });
        const verts = [...new Set(faces.flatMap(fi => poly.faces[fi]))];
        state.editSelection = { objId: obj.id, vertIndices: verts, faceIndices: faces, poly: true };
        attachGizmoToEditSelection();
        updateViewportStats();
        showToast(faces.length + ' face dengan ' + obj.slots[obj.activeSlot].name);
      }
      function renameActiveSlot(name) {
        const obj = slotObj();
        if (!obj || !name.trim()) return;
        obj.slots[obj.activeSlot].name = uniqueSlotName({ slots: obj.slots.filter((x, i) => i !== obj.activeSlot) }, name.trim());
        refreshSlotUI();
      }
      function buildSlotUI() {
        const pane = document.getElementById('tab-material');
        if (!pane || document.getElementById('slot-box')) return;
        const box = document.createElement('div');
        box.id = 'slot-box';
        box.innerHTML =
          '<div class="prop-section-title" style="margin-top:10px;">Material Slots</div>' +
          '<div id="slot-list" style="display:flex;flex-direction:column;gap:3px;margin-bottom:4px;"></div>' +
          '<div style="display:flex;gap:4px;margin-bottom:4px;">' +
          '<button class="blender-btn" id="slot-add" style="flex:1;">+</button>' +
          '<button class="blender-btn" id="slot-del" style="flex:1;">-</button>' +
          '<button class="blender-btn" id="slot-assign" style="flex:2;">Assign</button>' +
          '<button class="blender-btn" id="slot-select" style="flex:2;">Select</button></div>' +
          '<div class="prop-row"><span class="prop-label">Nama slot</span>' +
          '<input type="text" id="slot-name" class="blender-input" style="width:100%;"></div>';
        pane.insertBefore(box, pane.firstChild);
        document.getElementById('slot-add').addEventListener('click', addSlot);
        document.getElementById('slot-del').addEventListener('click', removeSlot);
        document.getElementById('slot-assign').addEventListener('click', assignSlot);
        document.getElementById('slot-select').addEventListener('click', selectSlotFaces);
        document.getElementById('slot-name').addEventListener('change', (e) => renameActiveSlot(e.target.value));
        refreshSlotUI();
      }
      function refreshSlotUI() {
        const list = document.getElementById('slot-list');
        if (!list) return;
        const obj = getSelectedObject();
        list.innerHTML = '';
        const nm = document.getElementById('slot-name');
        if (!obj || !isPolyObj(obj)) {
          list.innerHTML = '<div style="font-size:10px;opacity:.6;">Pilih mesh untuk mengatur material slot.</div>';
          if (nm) nm.value = '';
          return;
        }
        ensureSlots(obj);
        const poly = getPoly(obj);
        const fm = (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat : poly.faces.map(() => 0);
        obj.slots.forEach((sl, i) => {
          const count = fm.filter(m => m === i).length;
          const row = document.createElement('div');
          row.className = 'outliner-row' + (i === obj.activeSlot ? ' selected' : '');
          row.style.cssText = 'padding:4px 8px;cursor:pointer;';
          row.textContent = (i + 1) + '. ' + sl.name + '  (' + count + ' face)';
          row.addEventListener('click', () => setActiveSlot(obj, i));
          list.appendChild(row);
        });
        if (nm) nm.value = obj.slots[obj.activeSlot].name;
      }
      function applyProceduralTextureToObject(obj, type) {
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        obj.textureType = type;
        if (obj.pbrMaterial && obj.pbrMaterial.userData.imgTex) delete obj.pbrMaterial.userData.imgTex.map; // tekstur gambar warna digantikan prosedural
        if (obj.pbrMaterial.map) { obj.pbrMaterial.map.dispose(); obj.pbrMaterial.map = null; }
        if (type !== 'none') {
          obj.pbrMaterial.map = buildProceduralTexture(type);
          if (state.shadingMode === 'solid') setShadingMode('material');
        }
        obj.pbrMaterial.needsUpdate = true;
      }

      function applyShadingToObject(obj) {
        applyShadingToObjectRaw(obj);
        applySlotMaterials(obj);
      }
      function applySlotMaterials(obj) {
        if (!obj || !obj.slots || obj.slots.length < 2 || !obj.mesh) return;
        const m = obj.mesh.material;
        if (Array.isArray(m)) return;
        const key = m === obj.pbrMaterial ? 'pbr' : m === obj.solidMaterial ? 'solid' : m === obj.xrayMaterial ? 'xray' : null;
        if (!key) return;
        obj.mesh.material = obj.slots.map(sl => sl[key]);
      }
      function applyShadingToObjectRaw(obj) {
        if (!obj) return;
        if (obj.isLight || obj.isEmpty || obj.isArmature) {
          obj.mesh.visible = obj.visible;
          return;
        }
        const mode = state.shadingMode;
        obj.mesh.visible = obj.visible;
        if (obj.wireOverlay) obj.wireOverlay.visible = obj.visible && (mode === 'wireframe' || state.interactionMode === 'edit');
        if (obj.vertPoints) obj.vertPoints.visible = obj.visible && (state.interactionMode === 'edit' && state.editSubMode === 'vertex');

        if (state.interactionMode === 'weight' && obj.id === state.selectedId) {
          updateWeightHeatmapColors(obj);
          obj.mesh.material = obj.weightMaterial;
          return;
        }

        // Solid & Wireframe di Blender tidak menampilkan bayangan secara default (bayangan hanya di Material/Rendered)
        obj.mesh.receiveShadow = (mode === 'material' || mode === 'rendered');
        if (mode === 'wireframe') {
          obj.mesh.material = obj.xrayMaterial;
          if (obj.wireOverlay) {
            obj.wireOverlay.material.color.setHex(obj.id === state.selectedId ? 0xffaf29 : 0xd4d4d4); // aktif Blender
            obj.wireOverlay.material.opacity = obj.id === state.selectedId ? 0.95 : 0.65;
          }
        } else if (mode === 'solid') {
          obj.mesh.material = obj.solidMaterial;
          obj.solidMaterial.color.set(0xcccccc); // Solid selalu warna default; warna material hanya di Material Preview / Rendered
          if (obj.wireOverlay) {
            obj.wireOverlay.material.color.setHex(0x111111);
            obj.wireOverlay.material.opacity = 0.25;
          }
        } else {
          obj.mesh.material = obj.pbrMaterial;
          if (obj.wireOverlay) {
            obj.wireOverlay.material.color.setHex(0xe96a00); // terpilih Blender
            obj.wireOverlay.material.opacity = 0.2;
          }
        }
      }

