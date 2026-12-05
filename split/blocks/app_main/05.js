      function pasangModulPanel(tabId) {
        const pane = document.getElementById(tabId);
        if (!pane || pane.dataset.modul === '1') return;
        pane.dataset.modul = '1';
        [...pane.querySelectorAll(':scope > .prop-section')].forEach((sec, idx) => {
          const judul = sec.querySelector(':scope > .prop-section-title');
          if (!judul) return;
          const nama = judul.textContent.trim();
          const kunci = 'bs_modul_' + tabId + '_' + nama;
          const body = document.createElement('div');
          body.className = 'mod-body';
          [...sec.children].forEach(ch => { if (ch !== judul) body.appendChild(ch); });
          sec.appendChild(body);
          judul.classList.add('mod-head');
          const caret = document.createElement('span');
          caret.className = 'mod-caret';
          caret.textContent = '▾';
          judul.appendChild(caret);
          const simpan = localStorage.getItem(kunci);
          const terbuka = simpan !== null ? simpan === '1' : (idx === 0 || !MODUL_TERLIPAT_AWAL.has(nama));
          const atur = (buka) => {
            body.style.display = buka ? '' : 'none';
            judul.classList.toggle('terlipat', !buka);
          };
          atur(terbuka);
          judul.addEventListener('click', () => {
            const buka = body.style.display === 'none';
            atur(buka);
            try { localStorage.setItem(kunci, buka ? '1' : '0'); } catch (e) {}
          });
        });
      }
      // ----- Menu atas (File, Add, Object, Render): item dikelompokkan per kategori, bisa dilipat -----
      function pasangMenuModul() {
        document.querySelectorAll('.dropdown-panel').forEach(panel => {
          if (panel.dataset.modul === '1') return;
          panel.dataset.modul = '1';
          const items = [...panel.querySelectorAll(':scope > .dropdown-item')];
          const grup = new Map();
          items.forEach(it => {
            const sp = it.querySelector('span');
            if (!sp) return;
            const bagian = sp.innerHTML.split(/&rsaquo;|›/);
            if (bagian.length < 2) return;
            const kepala = bagian[0].trim();
            const sisa = bagian.slice(1).join('›').trim();
            if (!grup.has(kepala)) grup.set(kepala, []);
            grup.get(kepala).push({ it, sp, sisa });
          });
          grup.forEach((daftar, kepala) => {
            const wadah = document.createElement('div');
            wadah.className = 'menu-grup';
            const judul = document.createElement('div');
            judul.className = 'menu-grup-head terlipat';
            judul.innerHTML = '<span></span><span class="mod-caret">▾</span>';
            judul.firstChild.textContent = kepala;
            const isi = document.createElement('div');
            isi.className = 'menu-grup-body';
            isi.style.display = 'none';
            panel.insertBefore(wadah, daftar[0].it);
            daftar.forEach(({ it, sp, sisa }) => { sp.innerHTML = sisa; isi.appendChild(it); });
            wadah.appendChild(judul);
            wadah.appendChild(isi);
            judul.addEventListener('click', (e) => {
              e.stopPropagation();
              const buka = isi.style.display === 'none';
              isi.style.display = buka ? '' : 'none';
              judul.classList.toggle('terlipat', !buka);
            });
          });
        });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangMenuModul);
      else pasangMenuModul();
      // Terapkan satu isian Data Kamera ke objek kamera yang dipilih (satu perubahan = satu undo)
      function applyCamField(id, el, skipHist = false) {
        const obj = getSelectedObject();
        if (!obj || !obj.isCamera || !obj.camera) return;
        const c = obj.camera;
        const n = parseFloat(el.value);
        const num = Number.isFinite(n);
        const labelMap = { 'cam-lens': 'Focal Length', 'cam-ortho': 'Orthographic Scale', 'cam-shiftx': 'Shift X', 'cam-shifty': 'Shift Y', 'cam-clip-s': 'Clip Start', 'cam-clip-e': 'Clip End', 'cam-sensor': 'Sensor Size' };
        if (!skipHist) pushHistory('Kamera: ' + (labelMap[id] || id));
        if (id === 'cam-type') c.ortho = el.value === 'ortho';
        else if (id === 'cam-unit') c.unit = el.value;
        else if (id === 'cam-fit') c.fit = el.value;
        else if (id === 'cam-safe') c.safe = el.checked;
        else if (id === 'cam-bg') c.bg = el.checked;
        else if (id === 'cam-dof') c.dof = Object.assign({}, c.dof, { on: el.checked });
        else if (id === 'cam-limits') c.vd = Object.assign({}, c.vd, { limits: el.checked });
        else if (id === 'cam-mist') c.vd = Object.assign({}, c.vd, { mist: el.checked });
        else if (id === 'cam-sensorshow') c.vd = Object.assign({}, c.vd, { sensorShow: el.checked });
        else if (id === 'cam-dispsize') c.vd = Object.assign({}, c.vd, { size: Math.max(0.1, n) });
        else if (!num && !id.startsWith('cam-focus')) return;
        else if (id === 'cam-lens') {
          const lens = c.unit === 'FOV' ? (c.sensor / 2) / Math.tan(n * Math.PI / 360) : n;
          c.lens = Math.min(300, Math.max(4, lens));
        }
        else if (id === 'cam-ortho') c.orthoScale = Math.max(0.01, n);
        else if (id === 'cam-shiftx') c.shiftX = Math.max(-2, Math.min(2, n));
        else if (id === 'cam-shifty') c.shiftY = Math.max(-2, Math.min(2, n));
        else if (id === 'cam-clip-s') c.clipStart = Math.max(0.001, n);
        else if (id === 'cam-clip-e') c.clipEnd = Math.max((c.clipStart || 0.1) + 0.01, n);
        else if (id === 'cam-sensor') c.sensor = Math.max(1, n);
        else if (id === 'cam-dof') c.dof = Object.assign({}, c.dof, { on: el.checked });
        else if (id === 'cam-focus') c.dof = Object.assign({}, c.dof, { focus: el.value });
        else if (id === 'cam-dofdist') c.dof = Object.assign({}, c.dof, { dist: Math.max(0, n) });
        else if (id === 'cam-fstop') c.dof = Object.assign({}, c.dof, { fstop: Math.max(0.1, n) });
        else if (id === 'cam-blades') c.dof = Object.assign({}, c.dof, { blades: Math.max(0, Math.round(n)) });
        else if (id === 'cam-brot') c.dof = Object.assign({}, c.dof, { brot: n });
        else if (id === 'cam-bratio') c.dof = Object.assign({}, c.dof, { bratio: n });
        if (id === 'cam-focus') c.dof = Object.assign({}, c.dof, { focus: el.value });
        updateCameraGizmo(obj);
        if (camViewObj === obj) updateCameraViewCam(obj);
        syncCamPanel();
        updateViewportStats();
      }
      function updateCameraGizmo(obj) {
        const lines = obj.mesh && obj.mesh.children.find(c => c.name === 'CameraFrustum');
        if (!lines || !obj.camera) return;
        const c = obj.camera;
        const depth = (c.vd && c.vd.size) || 1.0;
        const { hw: halfW, hh: halfH } = camHalf(c, depth);
        const sx = (c.shiftX || 0) * 2 * halfW, sy = (c.shiftY || 0) * 2 * halfW;
        const z = -depth;
        const corners = [[-halfW + sx, -halfH + sy, z], [halfW + sx, -halfH + sy, z], [halfW + sx, halfH + sy, z], [-halfW + sx, halfH + sy, z]];
        const pts = [];
        if (!(c.vd && c.vd.limits === false)) {
          if (c.ortho) {
            const back = corners.map(p => [p[0], p[1], p[2] * 3]);
            corners.forEach((p, i) => pts.push(p[0], p[1], p[2], back[i][0], back[i][1], back[i][2]));
            for (let i = 0; i < 4; i++) {
              const a = back[i], b = back[(i + 1) % 4];
              pts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            }
          } else {
            corners.forEach(p => pts.push(0, 0, 0, p[0], p[1], p[2]));
            for (let i = 0; i < 4; i++) {
              const a = corners[i], b = corners[(i + 1) % 4];
              pts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            }
          }
        }
        lines.geometry.dispose();
        lines.geometry = new THREE.BufferGeometry();
        lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        // Penanda atas: segitiga terisi di atas bingkai, menunjukkan arah atas gambar
        const tri = lines.children.find(c => c.name === 'CameraUpTri');
        if (tri) {
          const tb = [-halfW * 0.35 + sx, halfH + sy, z, halfW * 0.35 + sx, halfH + sy, z, sx, halfH * 1.45 + sy, z];
          tri.geometry.dispose();
          tri.geometry = new THREE.BufferGeometry();
          tri.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tb, 3));
        }
      }
      // Pengaturan lampu dari file: warna dan intensitas (perkiraan dari energi Blender, dibatasi)
      function applyLampData(obj, lamp) {
        obj.lampData = { color: lamp.color, energy: lamp.energy, kind: lamp.kind };
        if (obj.lightSource) {
          obj.lightSource.color.setRGB(lamp.color[0], lamp.color[1], lamp.color[2]);
          obj.lightSource.intensity = Math.min(8, Math.max(0.2, (lamp.energy || 10) / 250));
        }
      }

      function createMeshObject(type, customPos = null, skipHistory = false, customGeo = null, customName = null, customColor = '#cccccc', allowIndex = true) {
        if (!skipHistory) pushHistory('Add ' + type);
        objectCounter++;
        const id = 'obj_' + Date.now() + '_' + objectCounter;
        const isLight = (type === 'light' || type === 'spotlight' || type === 'sunlight' || type === 'arealight');
        const isCamera = (type === 'camera');
        const isEmpty = (type === 'empty') || isCamera;
        const isArmature = (type === 'armature');

        let mesh, pbrMaterial, solidMaterial, xrayMaterial, weightMaterial, wireOverlay, vertPoints, lightSource = null, polyInit = null;

        if (isArmature) {
          const boneGeo = buildBoneGeometry(0.25, null);
          pbrMaterial = new THREE.MeshBasicMaterial({ color: 0x9aa7b8, transparent: true, opacity: 0.9 });
          solidMaterial = pbrMaterial;
          xrayMaterial = pbrMaterial;
          weightMaterial = pbrMaterial;
          mesh = new THREE.Mesh(boneGeo, pbrMaterial);
        } else if (isCamera) {
          const geo = new THREE.BoxGeometry(0.3, 0.2, 0.16);
          geo.translate(0, 0, 0.12); // badan kamera di belakang titik pusat (seperti Blender)
          pbrMaterial = new THREE.MeshBasicMaterial({ color: 0xcccccc, wireframe: true });
          solidMaterial = pbrMaterial;
          xrayMaterial = pbrMaterial;
          weightMaterial = pbrMaterial;
          mesh = new THREE.Mesh(geo, pbrMaterial);
          mesh.add(buildCameraFrustum());
        } else if (isEmpty) {
          const geo = new THREE.OctahedronGeometry(0.22, 0);
          // Empty tampil seperti Plain Axes (Blender): bentuk octahedron disembunyikan, tapi tetap ada untuk seleksi
          pbrMaterial = new THREE.MeshBasicMaterial({ color: 0xffaf29, wireframe: true, visible: false }); // warna objek aktif Blender
          solidMaterial = pbrMaterial;
          xrayMaterial = pbrMaterial;
          weightMaterial = pbrMaterial;
          mesh = new THREE.Mesh(geo, pbrMaterial);
          const emptyAxes = new THREE.AxesHelper(0.55);
          emptyAxes.raycast = () => {};
          mesh.add(emptyAxes);
        } else if (isLight) {
          const geo = new THREE.SphereGeometry(0.24, 14, 10);
          pbrMaterial = new THREE.MeshBasicMaterial({ color: 0xffdd55 });
          solidMaterial = pbrMaterial;
          xrayMaterial = pbrMaterial;
          weightMaterial = pbrMaterial;
          mesh = new THREE.Mesh(geo, pbrMaterial);
          lightSource = makeLightSource(type === 'spotlight' ? 'spot' : type === 'sunlight' ? 'sun' : type === 'arealight' ? 'area' : 'point', 0xfff4d6, type === 'spotlight' ? 2.4 : 2.0);
          mesh.add(lightSource);
          mesh.add(buildLightIcon(lightSource));
        } else {
          let geo = customGeo ? (customGeo.index ? customGeo.toNonIndexed() : customGeo) : buildComplexGeometry(type);
          if (!geo.attributes.normal) geo.computeVertexNormals();
          if (!geo.attributes.uv) computeBoxUVs(geo);
          if (allowIndex && !geo.attributes.skinIndex) {
            polyInit = buildPlainPolyFromGeometry(geo);
            geo = polyToIndexedGeometry(polyInit);
          }

          pbrMaterial = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(customColor),
            metalness: 0.1,
            roughness: 0.45,
            transparent: true,
            opacity: 1.0,
            side: THREE.DoubleSide
          });
          // Phong tanpa specular: diffuse sama dengan Lambert. MeshLambertMaterial tidak mendukung flatShading
          // (normal yang dihaluskan membuat sisi kubus bergradasi), jadi Solid memakai Phong agar sisi rata seperti Blender.
          solidMaterial = new THREE.MeshPhongMaterial({
            color: new THREE.Color(customColor),
            flatShading: true,
            specular: 0x000000,
            shininess: 0,
            transparent: true,
            opacity: 1.0,
            side: THREE.DoubleSide
          });
          xrayMaterial = new THREE.MeshBasicMaterial({
            color: 0x050505,
            transparent: true,
            opacity: 0.08,
            depthWrite: false,
            side: THREE.DoubleSide
          });
          weightMaterial = new THREE.MeshBasicMaterial({
            vertexColors: true,
            side: THREE.DoubleSide
          });

          mesh = new THREE.Mesh(geo, solidMaterial);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          pbrMaterial.flatShading = true;
          solidMaterial.flatShading = true;

          wireOverlay = new THREE.LineSegments(
            new THREE.WireframeGeometry(geo),
            new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.25 })
          );
          wireOverlay.raycast = () => {};
          mesh.add(wireOverlay);

          vertPoints = new THREE.Points(
            geo.clone(),
            new THREE.PointsMaterial({ color: 0xdddddd, size: isTouchDevice ? 5 : 4, sizeAttenuation: false })
          );
          vertPoints.visible = false;
          vertPoints.raycast = () => {};
          mesh.add(vertPoints);
        }

        mesh.rotation.order = 'ZYX'; // urutan Euler seperti Blender
        if (customPos) {
          mesh.position.set(customPos.x, customPos.y, customPos.z);
        } else {
          mesh.position.set(0, 0, 0);
        }

        const labelMap = {
          cube: 'Cube', sphere: 'Sphere', icosphere: 'Icosphere', cylinder: 'Cylinder',
          cone: 'Cone', torus: 'Torus', plane: 'Plane', suzanne: 'Suzanne',
          gear: 'Gear', helix: 'Helix', arch: 'Arch', crystal: 'Crystal',
          armature: 'Armature', empty: 'Empty', light: 'Light', spotlight: 'Spot', sunlight: 'Sun', arealight: 'Area', camera: 'Camera', imported: 'Mesh'
        };
        // Semua nama (termasuk yang diberikan paksa) dicek keunikannya, seperti Blender: Cube, Cube.001, Cube.002
        const name = uniqueBlenderName(customName || labelMap[type] || 'Mesh');
        mesh.name = name;
        scene.add(mesh);

        const vertCount = (!isLight && !isEmpty && !isArmature && mesh.geometry) ? mesh.geometry.attributes.position.count : 0;
        const initWeights = new Array(vertCount).fill(1.0);

        const objData = {
          id,
          name,
          type,
          isLight,
          isEmpty,
          isArmature,
          isCamera,
          camera: isCamera ? defaultCameraData() : null,
          lampData: null,
          visible: true,
          collapsed: false,
          parentId: null,
          mesh,
          baseGeometry: (isLight || isEmpty || isArmature) ? null : mesh.geometry.clone(),
          pbrMaterial,
          solidMaterial,
          xrayMaterial,
          weightMaterial,
          wireOverlay,
          vertPoints,
          lightSource,
          textureType: 'none',
          customImageDataUrl: null,
          rigging: { armatureId: null, restBoneMatrix: null, restMeshMatrix: null },
          meshData: {
            uvMapName: 'UVMap',
            vertexGroups: [{ name: 'BoneWeightGroup', weights: initWeights }],
            activeVGroup: 0,
            shapeKeys: (isLight || isEmpty || isArmature) ? [] : [{ name: 'Basis', positions: Array.from(mesh.geometry.attributes.position.array) }],
            activeShapeKey: 0
          },
          physics: { type: 'none', vy: 0, startPos: null },
          keyframes: [],
          poly: polyInit,
          polyGeoId: polyInit ? mesh.geometry.uuid : null,
          shadeSmooth: false
        };

        state.objects.push(objData);
        if (isCamera) updateCameraGizmo(objData);
        applyShadingToObject(objData);
        selectObject(id);
        updateOutliner();
        return objData;
      }

      function selectObject(id) {
        if (!outlinerSelecting) outlinerSel = new Set([id]);
        if (id !== state.selectedId) state.prevSelectedId = state.selectedId;
        state.selectedId = id;
        const obj = getSelectedObject();
        if (obj && obj.isArmature) state.activeBoneId = obj.id;
        state.objects.forEach(applyShadingToObject);

        if (obj && obj.visible && state.interactionMode === 'object' && state.tool !== 'select') {
          transformControls.attach(obj.mesh);
          transformControls.visible = true;
        } else if (state.interactionMode === 'object') {
          transformControls.detach();
        }
        syncPropertiesFromSelected();
        updateOutliner();
        updateViewportStats();
        drawUVPreview();
      }

      function deleteSelectedObject() {
        if (outlinerSel.size > 1) {
          const ids = [...new Set([...outlinerSel, state.selectedId])].filter(id => state.objects.some(o => o.id === id));
          pushHistory('Delete Objects');
          transformControls.detach();
          ids.forEach(id => {
            const o = state.objects.find(x => x.id === id);
            if (!o) return;
            scene.remove(o.mesh);
            state.objects.forEach(c => { if (c.parentId === id) { scene.attach(c.mesh); c.parentId = null; } });
            state.objects = state.objects.filter(x => x.id !== id);
          });
          outlinerSel = new Set();
          state.selectedId = state.objects.length ? state.objects[state.objects.length - 1].id : null;
          outlinerSelecting = true; selectObject(state.selectedId); outlinerSelecting = false;
          showToast(ids.length + ' objek dihapus');
          return;
        }
        const obj = getSelectedObject();
        if (!obj) return;
        pushHistory('Delete Object');
        transformControls.detach();
        scene.remove(obj.mesh);
        state.objects.forEach(child => {
          if (child.parentId === obj.id) {
            scene.attach(child.mesh);
            child.parentId = null;
          }
        });
        state.objects = state.objects.filter(o => o.id !== obj.id);
        state.selectedId = state.objects.length ? state.objects[state.objects.length - 1].id : null;
        selectObject(state.selectedId);
        showToast(`Deleted ${obj.name}`);
      }

      function duplicateSelectedObject() {
        const obj = getSelectedObject();
        if (!obj) return;
        const geoClone = (!obj.isLight && !obj.isEmpty && !obj.isArmature) ? obj.mesh.geometry.clone() : null;
        const baseName = obj.name.replace(/\.\d{3}$/, '');
        const dup = createMeshObject(
          obj.isArmature ? 'armature' : (obj.isEmpty ? 'empty' : obj.type),
          { x: obj.mesh.position.x, y: obj.mesh.position.y, z: obj.mesh.position.z },
          false,
          geoClone,
          uniqueBlenderName(baseName),
          (obj.isLight || obj.isEmpty || obj.isArmature) ? '#ffdd55' : '#' + obj.pbrMaterial.color.getHexString()
        );
        dup.mesh.rotation.copy(obj.mesh.rotation);
        dup.blendFrame = obj.blendFrame;
        dup.mesh.scale.copy(obj.mesh.scale);
        setObjShadeSmooth(dup, obj.shadeSmooth);
        showToast(`Duplicated ${dup.name}`);
      }

      // ----------------------------------------------------------------------
      // WEIGHT PAINT & ARMATURE RIGGING
      // ----------------------------------------------------------------------
      // ---- Weight paint untuk mesh ber-skin (gaya Blender: tulang aktif + auto normalize) ----
      function activeSkinJoint(obj) {
        if (!obj || !obj.skin) return -1;
        return obj.skin.jointObjs.findIndex(jo => jo && jo.id === state.activeBoneId);
      }
      function skinJointWeight(sk, src, j) {
        for (let k = 0; k < 4; k++) if (sk.indices[src * 4 + k] === j) return sk.weights[src * 4 + k];
        return 0;
      }
      function setSkinJointWeight(sk, src, j, goal) {
        const base = src * 4;
        let slot = -1;
        for (let k = 0; k < 4; k++) if (sk.indices[base + k] === j && sk.weights[base + k] > 0) slot = k;
        if (slot < 0) {
          if (goal <= 0) return;
          let min = Infinity;
          for (let k = 0; k < 4; k++) if (sk.weights[base + k] < min) { min = sk.weights[base + k]; slot = k; }
          sk.indices[base + slot] = j;
          sk.weights[base + slot] = 0;
        }
        sk.weights[base + slot] = Math.max(0, Math.min(1, goal));
        // Auto normalize: total bobot per vertex dijaga sama dengan 1
        let total = 0;
        for (let k = 0; k < 4; k++) total += sk.weights[base + k];
        if (total > 0) for (let k = 0; k < 4; k++) sk.weights[base + k] /= total;
        else sk.weights[base + slot] = 1;
      }
      function paintSkinJointStroke(obj, localHit, j, radius, targetW, mode) {
        const sk = obj.skin;
        const pos = obj.mesh.geometry.attributes.position;
        const index = obj.mesh.geometry.index ? obj.mesh.geometry.index.array : null;
        const v = new THREE.Vector3();
        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          const dist = v.distanceTo(localHit);
          if (dist >= radius) continue;
          const src = index ? index[i] : i;
          const falloff = Math.cos((dist / radius) * (Math.PI / 2)) * 0.35;
          const cur = skinJointWeight(sk, src, j);
          let goal;
          if (mode === 'add') goal = cur + (targetW - cur) * falloff + 0.08 * falloff;
          else if (mode === 'sub') goal = cur - 0.18 * falloff;
          else goal = cur + (0.5 - cur) * falloff;
          setSkinJointWeight(sk, src, j, goal);
          changed = true;
        }
        return changed;
      }

      function updateWeightHeatmapColors(obj) {
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature || !obj.meshData) return;
        const pos = obj.mesh.geometry.attributes.position;
        const jIdx = obj.skin ? activeSkinJoint(obj) : -1;
        const vg = obj.meshData.vertexGroups[obj.meshData.activeVGroup || 0];
        if (!obj.skin) {
          if (!vg) return;
          if (!vg.weights || vg.weights.length !== pos.count) {
            vg.weights = new Array(pos.count).fill(1.0);
          }
        }
        const wAt = (i) => obj.skin
          ? (jIdx < 0 ? 0 : skinJointWeight(obj.skin, obj.mesh.geometry.index ? obj.mesh.geometry.index.array[i] : i, jIdx))
          : (vg.weights[i] ?? 0);
        const cols = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const w = Math.max(0, Math.min(1, wAt(i)));
          let r = 0, g = 0, b = 0;
          if (w < 0.5) {
            const t = w * 2;
            r = 0; g = t; b = 1 - t;
          } else {
            const t = (w - 0.5) * 2;
            r = t; g = 1 - t; b = 0;
          }
          cols[i * 3] = r;
          cols[i * 3 + 1] = g;
          cols[i * 3 + 2] = b;
        }
        obj.mesh.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        obj.mesh.geometry.attributes.color.needsUpdate = true;
      }

      function performWeightPaintStroke(clientX, clientY) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature || !obj.meshData) return;
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1
        );
        const ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, activeCamera);
        const hits = ray.intersectObject(obj.mesh, false);
        if (!hits.length) return;

        const localHit = obj.mesh.worldToLocal(hits[0].point.clone());
        const targetW = parseFloat(document.getElementById('weight-brush-val').value);
        const radius = parseFloat(document.getElementById('weight-brush-rad').value);
        if (obj.skin) {
          const j = activeSkinJoint(obj);
          if (j < 0) { showToast('Select a bone in the outliner first'); return; }
          if (paintSkinJointStroke(obj, localHit, j, radius, targetW, state.weightBrush)) updateWeightHeatmapColors(obj);
          return;
        }
        const pos = obj.mesh.geometry.attributes.position;
        const vg = obj.meshData.vertexGroups[obj.meshData.activeVGroup || 0];
        if (!vg.weights || vg.weights.length !== pos.count) {
          vg.weights = new Array(pos.count).fill(0.0);
        }

        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
          const dist = v.distanceTo(localHit);
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * (Math.PI / 2)) * 0.35;
            const cur = vg.weights[i] ?? 0;
            if (state.weightBrush === 'add') {
              vg.weights[i] = Math.min(1, cur + (targetW - cur) * falloff + 0.08 * falloff);
            } else if (state.weightBrush === 'sub') {
              vg.weights[i] = Math.max(0, cur - 0.18 * falloff);
            } else {
              vg.weights[i] = cur + (0.5 - cur) * falloff;
            }
            changed = true;
          }
        }
        if (changed) updateWeightHeatmapColors(obj);
      }

      function bindMeshToArmature() {
        const meshes = state.objects.filter(o => !o.isLight && !o.isEmpty && !o.isArmature);
        const bones = state.objects.filter(o => o.isArmature);
        if (!meshes.length || !bones.length) {
          showToast('Rigging needs at least 1 Mesh and 1 Armature Bone');
          return;
        }
        const sel = getSelectedObject();
        const targetMesh = (sel && !sel.isArmature && !sel.isLight && !sel.isEmpty) ? sel : meshes[0];
        const targetBone = (sel && sel.isArmature) ? sel : bones[bones.length - 1];

        pushHistory();
        if (targetMesh.mesh.geometry.index) {
          const ng = targetMesh.mesh.geometry.toNonIndexed();
          targetMesh.mesh.geometry.dispose();
          targetMesh.mesh.geometry = ng;
        }
        targetMesh.poly = null;
        targetMesh.polyGeoId = null;
        refreshWireAndVertHelpers(targetMesh);
        targetMesh.mesh.updateMatrixWorld(true);
        targetBone.mesh.updateMatrixWorld(true);

        const pos = targetMesh.mesh.geometry.attributes.position;
        const boneWorldPos = new THREE.Vector3();
        targetBone.mesh.getWorldPosition(boneWorldPos);
        const weights = new Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          const wv = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(targetMesh.mesh.matrixWorld);
          const dist = wv.distanceTo(boneWorldPos);
          weights[i] = Math.max(0.05, Math.min(1.0, 1.0 - (dist / 2.6)));
        }

        targetMesh.meshData.vertexGroups[0] = { name: targetBone.name, weights };
        targetMesh.meshData.activeVGroup = 0;
        targetMesh.baseGeometry = targetMesh.mesh.geometry.clone();
        targetMesh.rigging = {
          armatureId: targetBone.id,
          restBoneMatrix: targetBone.mesh.matrixWorld.clone(),
          restMeshMatrix: targetMesh.mesh.matrixWorld.clone()
        };

        const rigInfo = document.getElementById('rig-status-info');
        if (rigInfo) rigInfo.textContent = `Bound: ${targetMesh.name} -> ${targetBone.name} (${pos.count} verts)`;
        selectObject(targetBone.id);
        showToast(`Rig bound! Move/rotate ${targetBone.name} to deform the mesh`);
      }

      const IDENTITY_ELEMS = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
      const skinScratch = new THREE.Matrix4();

      function buildSkinRuntime(jointObjs, inverseBinds, indices, weights) {
        return {
          jointObjs,
          inverseBinds,
          indices,
          weights,
          elems: new Float64Array(jointObjs.length * 16)
        };
      }

      // Skinning glTF: posisi = jumlah bobot * (matriks joint dunia * inverse bind) * posisi rest
      function evaluateSkinnedObject(obj) {
        const sk = obj.skin;
        const jCount = sk.jointObjs.length;
        const E = sk.elems;
        for (let j = 0; j < jCount; j++) {
          const jo = sk.jointObjs[j];
          if (jo) {
            skinScratch.multiplyMatrices(jo.mesh.matrixWorld, sk.inverseBinds[j]);
            E.set(skinScratch.elements, j * 16);
          } else {
            E.set(IDENTITY_ELEMS, j * 16);
          }
        }

        const pos = obj.mesh.geometry.attributes.position;
        const basePos = obj.baseGeometry.attributes.position;
        const count = Math.min(pos.count, basePos.count);
        const idx = sk.indices, wgt = sk.weights;

        for (let i = 0; i < count; i++) {
          const x = basePos.getX(i), y = basePos.getY(i), z = basePos.getZ(i);
          let wSum = 0;
          for (let k = 0; k < 4; k++) wSum += wgt[i * 4 + k];
          if (wSum <= 0) { pos.setXYZ(i, x, y, z); continue; }

          let ox = 0, oy = 0, oz = 0;
          for (let k = 0; k < 4; k++) {
            const w = wgt[i * 4 + k] / wSum;
            const j = idx[i * 4 + k];
            if (w <= 0 || j >= jCount) continue;
            const off = j * 16;
            ox += w * (E[off] * x + E[off + 4] * y + E[off + 8] * z + E[off + 12]);
            oy += w * (E[off + 1] * x + E[off + 5] * y + E[off + 9] * z + E[off + 13]);
            oz += w * (E[off + 2] * x + E[off + 6] * y + E[off + 10] * z + E[off + 14]);
          }
          pos.setXYZ(i, ox, oy, oz);
        }
        pos.needsUpdate = true;
        obj.mesh.geometry.computeVertexNormals();
      }

      function evaluateArmatureSkinning() {
        if (state.objects.some(o => o.skin)) scene.updateMatrixWorld(true);
        state.objects.forEach(obj => {
          const editingThis = state.interactionMode === 'edit' && obj.id === state.selectedId;
          if (obj.skin) { if (!editingThis) evaluateSkinnedObject(obj); return; }
          if (!obj.rigging || !obj.rigging.armatureId || !obj.baseGeometry) return;
          if (state.interactionMode === 'edit' && obj.id === state.selectedId) return;
          const boneObj = state.objects.find(b => b.id === obj.rigging.armatureId);
          if (!boneObj) return;

          boneObj.mesh.updateMatrixWorld(true);
          obj.mesh.updateMatrixWorld(true);

          const restBoneInv = obj.rigging.restBoneMatrix.clone().invert();
          const deltaBoneWorld = boneObj.mesh.matrixWorld.clone().multiply(restBoneInv);
          const meshWorldInv = obj.mesh.matrixWorld.clone().invert();

          const basePos = obj.baseGeometry.attributes.position;
          const curPos = obj.mesh.geometry.attributes.position;
          const vg = obj.meshData.vertexGroups[obj.meshData.activeVGroup || 0];
          const weights = vg && vg.weights ? vg.weights : null;

          for (let i = 0; i < basePos.count; i++) {
            const w = weights ? (weights[i] ?? 1.0) : 1.0;
            const origWorld = new THREE.Vector3(basePos.getX(i), basePos.getY(i), basePos.getZ(i)).applyMatrix4(obj.rigging.restMeshMatrix);
            const deformedWorld = origWorld.clone().applyMatrix4(deltaBoneWorld);
            const blendedWorld = origWorld.lerp(deformedWorld, w);
            const finalLocal = blendedWorld.applyMatrix4(meshWorldInv);
            curPos.setXYZ(i, finalLocal.x, finalLocal.y, finalLocal.z);
          }
          curPos.needsUpdate = true;
          obj.mesh.geometry.computeVertexNormals();
        });
      }

      // ----------------------------------------------------------------------
      // EDIT MODE (VERTEX / EDGE / FACE SELECTION & GIZMO DEFORMATION)
      // ----------------------------------------------------------------------
      let editHighlightHelper = null;
      let editEdgeHelper = null; // pita sorotan edge terpilih (Blender: #ffa000), mesh tipis 2 px
      let editActiveHelper = null; // titik vertex aktif (Blender: #ffffff)
      let edgeRibbonSegs = [];   // [A, B] tiap edge terpilih, koordinat dunia
      let lastEditAnchorPos = new THREE.Vector3();
      let lastEditAnchorQuat = new THREE.Quaternion();
      let lastEditAnchorScale = new THREE.Vector3(1, 1, 1);

      // Buang semua sorotan vertex/face edit yang tertinggal di scene (termasuk sisa setelah undo)
      function purgeEditOverlays() {
        const dead = [];
        scene.children.forEach(c => {
          const isFaceOverlay = c.isMesh && c.material && c.material.opacity === 0.18 && c.material.transparent;
          const isVertHighlight = c.isPoints && c.material && c.material.color && c.material.color.getHex() === 0xff7a00;
          const isEdgeHighlight = !!(c.userData && c.userData.editEdge);
          const isActiveHighlight = c.isPoints && c.renderOrder === 11;
          if (isFaceOverlay || isVertHighlight || isEdgeHighlight || isActiveHighlight) dead.push(c);
        });
        dead.forEach(c => { scene.remove(c); if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); });
        editFaceOverlay = null;
        editHighlightHelper = null;
        editEdgeHelper = null;
        editActiveHelper = null;
        edgeRibbonSegs = [];
      }

      let seamOverlay = null;
      function refreshSeamOverlay(obj) {
        if (seamOverlay) { scene.remove(seamOverlay); seamOverlay.geometry.dispose(); seamOverlay.material.dispose(); seamOverlay = null; }
        if (!obj || !obj.poly || !obj.poly.seams || !obj.poly.seams.size || state.interactionMode !== 'edit' || !isPolyObj(obj)) return;
        obj.mesh.updateMatrixWorld(true);
        const mw = obj.mesh.matrixWorld, pts = [], v = new THREE.Vector3(), poly = obj.poly;
        poly.faces.forEach((f, fi) => uvEdgeList(poly, fi).forEach(([key, a, b]) => {
          if (!poly.seams.has(key)) return;
          const pa = poly.verts[f[a]], pb = poly.verts[f[b]];
          v.set(pa[0], pa[1], pa[2]).applyMatrix4(mw); pts.push(v.x, v.y, v.z);
          v.set(pb[0], pb[1], pb[2]).applyMatrix4(mw); pts.push(v.x, v.y, v.z);
        }));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        seamOverlay = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xef4444, depthTest: false }));
        seamOverlay.renderOrder = 9;
        scene.add(seamOverlay);
      }

      function clearEditSelection() {
        purgeEditOverlays();
        refreshSeamOverlay(null);
        state.editSelection = null;
        state.editActive = null;
        if (editHighlightHelper) {
          scene.remove(editHighlightHelper);
          editHighlightHelper.geometry.dispose();
          editHighlightHelper.material.dispose();
          editHighlightHelper = null;
        }
        if (state.interactionMode === 'edit') transformControls.detach();
        if (editFaceOverlay) { scene.remove(editFaceOverlay); editFaceOverlay.geometry.dispose(); editFaceOverlay.material.dispose(); editFaceOverlay = null; }
      }

      function findCoincidentVertexIndices(posAttr, refVec, eps = 0.001) {
        const res = [];
        for (let i = 0; i < posAttr.count; i++) {
          const dx = posAttr.getX(i) - refVec.x;
          const dy = posAttr.getY(i) - refVec.y;
          const dz = posAttr.getZ(i) - refVec.z;
          if (dx * dx + dy * dy + dz * dz < eps * eps) res.push(i);
        }
        return res;
      }

      function pickEditSubElement(clientX, clientY) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        if (isPolyObj(obj)) { polyPick(obj, clientX, clientY); return; }
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1
        );
        const ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, activeCamera);
        const hits = ray.intersectObject(obj.mesh, false);
        if (!hits.length) { if (!state.editMultiSelect) clearEditSelection(); return; }

        const hit = hits[0];
        const pos = obj.mesh.geometry.attributes.position;
        const fIdx = hit.faceIndex;
        const i0 = fIdx * 3, i1 = fIdx * 3 + 1, i2 = fIdx * 3 + 2;
        const localHit = obj.mesh.worldToLocal(hit.point.clone());

        let pickedVerts = [];
        if (state.editSubMode === 'vertex') {
          let bestIdx = i0, bestD = Infinity;
          [i0, i1, i2].forEach(idx => {
            const d = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).distanceTo(localHit);
            if (d < bestD) { bestD = d; bestIdx = idx; }
          });
          pickedVerts = findCoincidentVertexIndices(pos, new THREE.Vector3(pos.getX(bestIdx), pos.getY(bestIdx), pos.getZ(bestIdx)));
        } else if (state.editSubMode === 'edge') {
          const pairs = [[i0, i1], [i1, i2], [i2, i0]];
          let bestPair = pairs[0], bestD = Infinity;
          pairs.forEach(([a, b]) => {
            const mid = new THREE.Vector3(
              (pos.getX(a) + pos.getX(b)) * 0.5,
              (pos.getY(a) + pos.getY(b)) * 0.5,
              (pos.getZ(a) + pos.getZ(b)) * 0.5
            );
            const d = mid.distanceTo(localHit);
            if (d < bestD) { bestD = d; bestPair = [a, b]; }
          });
          pickedVerts = [
            ...findCoincidentVertexIndices(pos, new THREE.Vector3(pos.getX(bestPair[0]), pos.getY(bestPair[0]), pos.getZ(bestPair[0]))),
            ...findCoincidentVertexIndices(pos, new THREE.Vector3(pos.getX(bestPair[1]), pos.getY(bestPair[1]), pos.getZ(bestPair[1])))
          ];
        } else {
          pickedVerts = [i0, i1, i2].flatMap(idx => findCoincidentVertexIndices(pos, new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx))));
        }

        const prevSet = (state.editMultiSelect && state.editSelection) ? new Set(state.editSelection.vertIndices) : new Set();
        pickedVerts.forEach(idx => prevSet.add(idx));
        state.editSelection = { objId: obj.id, vertIndices: Array.from(prevSet), faceIndices: [fIdx] };
        attachGizmoToEditSelection();
      }

