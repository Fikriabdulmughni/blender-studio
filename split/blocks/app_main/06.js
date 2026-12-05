      function attachGizmoToEditSelection() {
        const obj = getSelectedObject();
        if (!obj || !state.editSelection || !state.editSelection.vertIndices.length) return;
        const center = new THREE.Vector3();
        if (state.editSelection.poly) {
          const pl = getPoly(obj);
          state.editSelection.vertIndices.forEach(vi => center.add(new THREE.Vector3(...pl.verts[vi])));
        } else {
          const pos = obj.mesh.geometry.attributes.position;
          state.editSelection.vertIndices.forEach(idx => {
            center.add(new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)));
          });
        }
        center.divideScalar(state.editSelection.vertIndices.length);
        obj.mesh.localToWorld(center);

        editGizmoAnchor.position.copy(center);
        editGizmoAnchor.rotation.set(0, 0, 0);
        editGizmoAnchor.scale.set(1, 1, 1);
        lastEditAnchorPos.copy(center);
        lastEditAnchorQuat.copy(editGizmoAnchor.quaternion);
        lastEditAnchorScale.copy(editGizmoAnchor.scale);
        transformControls.attach(editGizmoAnchor);
        transformControls.visible = true;
        updateEditSelectionVisuals();
      }

      // Move / Rotate / Scale pada vertex terpilih (dan vertex yang posisinya sama, supaya mesh tetap menyambung)
      function applyEditGizmoDelta() {
        const obj = getSelectedObject();
        if (!obj || !state.editSelection) return;
        if (state.editSelection.poly && isPolyObj(obj)) { polyApplyGizmo(obj); return; }
        obj.mesh.updateMatrixWorld(true);
        const mw = obj.mesh.matrixWorld;
        const invMat = mw.clone().invert();
        const pos = obj.mesh.geometry.attributes.position;
        const n = pos.count;
        const keys = new Array(n);
        for (let i = 0; i < n; i++) keys[i] = pos.getX(i).toFixed(4) + ',' + pos.getY(i).toFixed(4) + ',' + pos.getZ(i).toFixed(4);
        const movedKeys = new Set(state.editSelection.vertIndices.map(idx => keys[idx]));
        const center = lastEditAnchorPos.clone();

        let xform;
        if (state.tool === 'rotate') {
          const dq = editGizmoAnchor.quaternion.clone().multiply(lastEditAnchorQuat.clone().invert());
          xform = (w) => center.clone().add(w.clone().sub(center).applyQuaternion(dq));
        } else if (state.tool === 'scale') {
          const ratio = (a, b) => (Math.abs(b) > 1e-6 ? a / b : 1);
          const f = new THREE.Vector3(
            ratio(editGizmoAnchor.scale.x, lastEditAnchorScale.x),
            ratio(editGizmoAnchor.scale.y, lastEditAnchorScale.y),
            ratio(editGizmoAnchor.scale.z, lastEditAnchorScale.z)
          );
          xform = (w) => {
            const r = w.clone().sub(center);
            return center.clone().add(new THREE.Vector3(r.x * f.x, r.y * f.y, r.z * f.z));
          };
        } else {
          const worldDelta = editGizmoAnchor.position.clone().sub(lastEditAnchorPos);
          xform = (w) => w.clone().add(worldDelta);
        }

        const newPos = new Map();
        for (let i = 0; i < n; i++) {
          if (!movedKeys.has(keys[i])) continue;
          const w = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mw);
          newPos.set(i, xform(w).applyMatrix4(invMat));
        }
        newPos.forEach((v, i) => pos.setXYZ(i, v.x, v.y, v.z));

        lastEditAnchorPos.copy(editGizmoAnchor.position);
        lastEditAnchorQuat.copy(editGizmoAnchor.quaternion);
        lastEditAnchorScale.copy(editGizmoAnchor.scale);
        pos.needsUpdate = true;
        obj.mesh.geometry.computeVertexNormals();
        refreshWireAndVertHelpers(obj);
        if (isRigged(obj) && obj.baseGeometry) {
          const bp = obj.baseGeometry.attributes.position;
          if (bp && bp.count === pos.count) { bp.array.set(pos.array); bp.needsUpdate = true; }
        }
      }

      let editFaceOverlay = null;

      function isRigged(o) {
        return Boolean(o && (o.skin || (o.rigging && o.rigging.armatureId)));
      }

      function showRestPoseForEdit() {
        const o = getSelectedObject();
        if (!isRigged(o) || !o.baseGeometry) return;
        const old = o.mesh.geometry;
        o.mesh.geometry = o.baseGeometry.clone();
        old.dispose();
        refreshWireAndVertHelpers(o);
      }

      function updateEditSelectionVisuals() {
        const obj = getSelectedObject();
        if (usedAreaTypes().includes('uv')) requestAnimationFrame(() => drawUVPreview());
        if (obj) refreshSeamOverlay(obj);
        if (!obj || !state.editSelection) return;
        if (state.editSelection.poly && isPolyObj(obj)) { polyUpdateVisuals(obj); return; }
        obj.mesh.updateMatrixWorld(true);
        const pos = obj.mesh.geometry.attributes.position;
        const mw = obj.mesh.matrixWorld;

        // Vertex terpilih: titik oranye dengan ukuran layar tetap
        if (editHighlightHelper) {
          scene.remove(editHighlightHelper);
          editHighlightHelper.geometry.dispose();
          editHighlightHelper.material.dispose();
          editHighlightHelper = null;
        }
        const pts = [];
        state.editSelection.vertIndices.forEach(idx => {
          const wv = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).applyMatrix4(mw);
          pts.push(wv.x, wv.y, wv.z);
        });
        const pg = new THREE.BufferGeometry();
        pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        editHighlightHelper = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xff7a00, size: 7, sizeAttenuation: false, depthTest: false }));
        editHighlightHelper.renderOrder = 10;
        scene.add(editHighlightHelper);

        // Face terpilih: segitiga yang ketiga vertex-nya terpilih, diwarnai oranye transparan
        if (editFaceOverlay) {
          scene.remove(editFaceOverlay);
          editFaceOverlay.geometry.dispose();
          editFaceOverlay.material.dispose();
          editFaceOverlay = null;
        }
        const sel = new Set(state.editSelection.vertIndices);
        const faceVerts = [];
        const tc = Math.floor(pos.count / 3);
        for (let t = 0; t < tc; t++) {
          if (sel.has(3 * t) && sel.has(3 * t + 1) && sel.has(3 * t + 2)) {
            for (let k = 0; k < 3; k++) {
              const wv = new THREE.Vector3(pos.getX(3 * t + k), pos.getY(3 * t + k), pos.getZ(3 * t + k)).applyMatrix4(mw);
              faceVerts.push(wv.x, wv.y, wv.z);
            }
          }
        }
        if (faceVerts.length) {
          const fg = new THREE.BufferGeometry();
          fg.setAttribute('position', new THREE.Float32BufferAttribute(faceVerts, 3));
          editFaceOverlay = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffa552, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
          editFaceOverlay.renderOrder = 5;
          scene.add(editFaceOverlay);
        }
      }

      // Extrude Region / Inset Region: membuat tutup baru dan dinding samping yang tersambung
      function regionOp(kind) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature || !state.editSelection) { showToast('Select a face first'); return; }
        const geo = obj.mesh.geometry.index ? obj.mesh.geometry.toNonIndexed() : obj.mesh.geometry;
        const pos = geo.attributes.position;
        const uvA = geo.attributes.uv;
        const sel = new Set(state.editSelection.vertIndices);
        const triCount = Math.floor(pos.count / 3);
        const region = [];
        for (let t = 0; t < triCount; t++) {
          if (sel.has(3 * t) && sel.has(3 * t + 1) && sel.has(3 * t + 2)) region.push(t);
        }
        if (!region.length) { showToast('Select a face first (Face mode)'); return; }
        pushHistory();

        const V = (i) => new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
        const K = (v) => v.x.toFixed(4) + ',' + v.y.toFixed(4) + ',' + v.z.toFixed(4);
        const regionSet = new Set(region);

        const c = new THREE.Vector3();
        let cnt = 0;
        const nAvg = new THREE.Vector3();
        const bmin = new THREE.Vector3(Infinity, Infinity, Infinity);
        const bmax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
        region.forEach(t => {
          const a = V(3 * t), b = V(3 * t + 1), cc = V(3 * t + 2);
          [a, b, cc].forEach(v => { c.add(v); cnt++; bmin.min(v); bmax.max(v); });
          nAvg.add(new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(cc, a)).normalize());
        });
        c.divideScalar(cnt);
        if (nAvg.lengthSq() < 1e-12) nAvg.set(0, 1, 0);
        nAvg.normalize();
        {
          const mc = new THREE.Vector3();
          new THREE.Box3().setFromBufferAttribute(pos).getCenter(mc);
          if (nAvg.dot(new THREE.Vector3().subVectors(c, mc)) < 0) nAvg.negate();
        }
        const size = Math.max(0.01, bmax.distanceTo(bmin));
        const amt = kind === 'extrude' ? size * 0.2 : 0.2;

        // Posisi baru untuk setiap vertex di region
        const capPos = new Map();
        region.forEach(t => [0, 1, 2].forEach(k => {
          const v = V(3 * t + k);
          const kk = K(v);
          if (!capPos.has(kk)) {
            capPos.set(kk, kind === 'extrude' ? v.clone().addScaledVector(nAvg, amt) : v.clone().lerp(c, amt));
          }
        }));

        // Tepi batas: tepi yang hanya dipakai satu segitiga region
        const edgeCount = new Map();
        const edgeDir = new Map();
        region.forEach(t => {
          const ids = [3 * t, 3 * t + 1, 3 * t + 2];
          for (let e = 0; e < 3; e++) {
            const ia = ids[e], ib = ids[(e + 1) % 3];
            const ka = K(V(ia)), kb = K(V(ib));
            const ek = ka < kb ? ka + '|' + kb : kb + '|' + ka;
            edgeCount.set(ek, (edgeCount.get(ek) || 0) + 1);
            if (!edgeDir.has(ek)) edgeDir.set(ek, { ia, ib });
          }
        });

        const outPos = [], outUV = [];
        const uvOf = (i) => uvA ? [uvA.getX(i), uvA.getY(i)] : [0, 0];
        const srcIdx = [];
        const pushV = (v, uvv, s) => { outPos.push(v.x, v.y, v.z); outUV.push(uvv[0], uvv[1]); srcIdx.push(s); };
        const capIdx = [];

        // Segitiga yang tidak termasuk region tetap di tempatnya
        for (let t = 0; t < triCount; t++) {
          if (regionSet.has(t)) continue;
          for (let k = 0; k < 3; k++) pushV(V(3 * t + k), uvOf(3 * t + k), 3 * t + k);
        }
        // Tutup region yang sudah dipindah
        region.forEach(t => {
          for (let k = 0; k < 3; k++) {
            capIdx.push(outPos.length / 3);
            pushV(capPos.get(K(V(3 * t + k))), uvOf(3 * t + k), 3 * t + k);
          }
        });
        // Dinding samping untuk setiap tepi batas
        edgeCount.forEach((cntE, ek) => {
          if (cntE !== 1) return;
          const d = edgeDir.get(ek);
          const A = V(d.ia), B = V(d.ib);
          const A2 = capPos.get(K(A)), B2 = capPos.get(K(B));
          const uA = uvOf(d.ia), uB = uvOf(d.ib);
          pushV(A, uA, d.ia); pushV(B, uB, d.ib); pushV(B2, uB, d.ib);
          pushV(A, uA, d.ia); pushV(B2, uB, d.ib); pushV(A2, uA, d.ia);
        });

        const ng = new THREE.BufferGeometry();
        ng.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
        if (uvA) ng.setAttribute('uv', new THREE.Float32BufferAttribute(outUV, 2));
        ng.computeVertexNormals();
        if (!uvA) computeBoxUVs(ng);

        // Vertex baru mewarisi bobot tulang dari vertex asalnya (seperti Blender)
        if (obj.skin && obj.skin.indices) {
          const oldI = obj.skin.indices, oldW = obj.skin.weights;
          const nI = new Uint16Array(srcIdx.length * 4), nW = new Float32Array(srcIdx.length * 4);
          srcIdx.forEach((s, i) => {
            for (let k = 0; k < 4; k++) {
              const at = s * 4 + k;
              nI[i * 4 + k] = at < oldI.length ? oldI[at] : 0;
              nW[i * 4 + k] = at < oldW.length ? oldW[at] : 0;
            }
          });
          obj.skin.indices = nI;
          obj.skin.weights = nW;
        }
        const vg0 = obj.meshData && obj.meshData.vertexGroups && obj.meshData.vertexGroups[0];
        if (vg0 && vg0.weights) {
          vg0.weights = srcIdx.map(s => (s < vg0.weights.length ? vg0.weights[s] : 1));
        }

        const old = obj.mesh.geometry;
        obj.mesh.geometry = ng;
        old.dispose();
        obj.baseGeometry = ng.clone();
        state.editSelection = { objId: obj.id, vertIndices: capIdx, faceIndices: [] };
        refreshWireAndVertHelpers(obj);
        attachGizmoToEditSelection();
        updateViewportStats();
        showToast(kind === 'extrude' ? 'Extrude Region' : 'Inset Region');
      }

      function runEditSubElementOperation(op) {
        const o = getSelectedObject();
        if (isPolyObj(o) && o.mesh && (state.editSelection || ['subdivide', 'merge-dist', 'loopcut', 'knife', 'fill', 'duplicate', 'flip', 'bridge', 'dissolve-edges', 'limited-dissolve'].includes(op))) {
          if (polyOperation(o, op)) return;
        }
        runEditSubElementOperationLegacy(op);
        if (o) o.poly = null;
      }

      function runEditSubElementOperationLegacy(op) {
        if (op === 'extrude' || op === 'inset') { regionOp(op); return; }
        const obj = getSelectedObject();
        if (isRigged(obj) && op === 'bevel') { showToast('Bevel for rigged meshes is not available yet'); return; }
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        const geo = nonIndexedOf(obj.mesh.geometry);
        const pos = geo.attributes.position;

        if (op === 'subdivide') {
          const newPos = [], newUV = [];
          const uv = geo.attributes.uv;
          for (let i = 0; i < pos.count; i += 3) {
            const v0 = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
            const v1 = new THREE.Vector3(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1));
            const v2 = new THREE.Vector3(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
            const m01 = v0.clone().add(v1).multiplyScalar(0.5);
            const m12 = v1.clone().add(v2).multiplyScalar(0.5);
            const m20 = v2.clone().add(v0).multiplyScalar(0.5);
            const tris = [[v0, m01, m20], [m01, v1, m12], [m20, m12, v2], [m01, m12, m20]];
            tris.forEach(t => t.forEach(v => {
              newPos.push(v.x, v.y, v.z);
              newUV.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
            }));
          }
          geo.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(newUV, 2));
          geo.computeVertexNormals();
          if (isPolyObj(obj)) adoptPlainGeometry(obj, geo); else refreshWireAndVertHelpers(obj);
          updateViewportStats();
          showToast('Subdivided Mesh');
          return;
        }

        if (!state.editSelection || !state.editSelection.vertIndices.length) {
          showToast('Select a Vertex/Edge/Face first');
          return;
        }

        if (op === 'extrude' || op === 'bevel') {
          const factor = op === 'extrude' ? 0.25 : 0.12;
          state.editSelection.vertIndices.forEach(idx => {
            const v = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
            const n = v.clone().normalize().multiplyScalar(factor);
            pos.setXYZ(idx, v.x + n.x, v.y + n.y, v.z + n.z);
          });
          pos.needsUpdate = true;
          geo.computeVertexNormals();
          refreshWireAndVertHelpers(obj);
          attachGizmoToEditSelection();
          showToast(op === 'extrude' ? 'Extruded Selection' : 'Beveled Selection');
        } else if (op === 'inset' || op === 'merge') {
          const center = new THREE.Vector3();
          state.editSelection.vertIndices.forEach(idx => center.add(new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx))));
          center.divideScalar(state.editSelection.vertIndices.length);
          const blend = op === 'merge' ? 1.0 : 0.35;
          state.editSelection.vertIndices.forEach(idx => {
            const v = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).lerp(center, blend);
            pos.setXYZ(idx, v.x, v.y, v.z);
          });
          pos.needsUpdate = true;
          geo.computeVertexNormals();
          refreshWireAndVertHelpers(obj);
          attachGizmoToEditSelection();
          showToast(op === 'merge' ? 'Merged at Center' : 'Inset Selection');
        } else if (op === 'delete-face') {
          const selSet = new Set(state.editSelection.vertIndices);
          const newPos = [], newUV = [];
          const uv = geo.attributes.uv;
          for (let i = 0; i < pos.count; i += 3) {
            if (selSet.has(i) && selSet.has(i + 1) && selSet.has(i + 2)) continue;
            for (let k = 0; k < 3; k++) {
              newPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
              newUV.push(uv ? uv.getX(i + k) : 0, uv ? uv.getY(i + k) : 0);
            }
          }
          if (newPos.length >= 9) {
            geo.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(newUV, 2));
            geo.computeVertexNormals();
            refreshWireAndVertHelpers(obj);
            clearEditSelection();
            updateViewportStats();
            showToast('Deleted Selected Faces');
          }
        }
      }

      // ----------------------------------------------------------------------
      // SCULPT BRUSHES
      // ----------------------------------------------------------------------
      function performSculptStroke(clientX, clientY) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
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
        const radius = parseFloat(document.getElementById('sculpt-radius').value);
        const strength = parseFloat(document.getElementById('sculpt-strength').value);
        const pos = obj.mesh.geometry.attributes.position;
        const norm = obj.mesh.geometry.attributes.normal;

        let changed = false;
        for (let i = 0; i < pos.count; i++) {
          const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
          const dist = v.distanceTo(localHit);
          if (dist < radius) {
            const falloff = Math.cos((dist / radius) * (Math.PI / 2)) * strength;
            const n = new THREE.Vector3(norm.getX(i), norm.getY(i), norm.getZ(i));
            if (state.sculptBrush === 'draw' || state.sculptBrush === 'inflate') {
              v.addScaledVector(n, falloff * 0.35);
            } else if (state.sculptBrush === 'crease') {
              v.addScaledVector(n, -falloff * 0.35);
            } else if (state.sculptBrush === 'flatten') {
              v.lerp(localHit, falloff * 0.4);
            }
            pos.setXYZ(i, v.x, v.y, v.z);
            changed = true;
          }
        }
        if (changed) {
          pos.needsUpdate = true;
          obj.mesh.geometry.computeVertexNormals();
          syncGeometryToPoly(obj);
          refreshWireAndVertHelpers(obj);
        }
      }

      // ----------------------------------------------------------------------
      // MODIFIERS & OBJECT OPERATIONS
      // ----------------------------------------------------------------------
      function applyModifierToSelected(mod) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        const geo = obj.mesh.geometry;
        const pos = geo.attributes.position;

        if (mod === 'mirror' || mod === 'array' || mod === 'solidify' || mod === 'subdivision') { applyMirrorOrArray(obj, mod); return; }
        if (mod === 'subdivide') {
          runEditSubElementOperation('subdivide');
          return;
        }
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          if (mod === 'twist') {
            const a = y * 1.35;
            const nx = x * Math.cos(a) - z * Math.sin(a);
            const nz = x * Math.sin(a) + z * Math.cos(a);
            x = nx; z = nz;
          } else if (mod === 'taper') {
            const f = Math.max(0.2, 1 - y * 0.45);
            x *= f; z *= f;
          } else if (mod === 'wave') {
            y += Math.sin(x * 4.5 + z * 4.5) * 0.16;
          } else if (mod === 'solidify' || mod === 'extrude') {
            x *= 1.08; y *= 1.08; z *= 1.08;
          } else if (mod === 'mirror') {
            x = Math.abs(x);
          } else if (mod === 'array') {
            x += 0.35;
          }
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        syncGeometryToPoly(obj);
        refreshWireAndVertHelpers(obj);
        showToast(`Applied Modifier: ${mod.toUpperCase()}`);
      }

      function applyAllTransforms() {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        obj.mesh.updateMatrix();
        obj.mesh.geometry.applyMatrix4(obj.mesh.matrix);
        syncGeometryToPoly(obj);
        obj.mesh.position.set(0, 0, 0);
        obj.mesh.rotation.set(0, 0, 0);
        obj.mesh.scale.set(1, 1, 1);
        refreshWireAndVertHelpers(obj);
        syncPropertiesFromSelected();
        showToast('Applied All Transforms (Location, Rotation, Scale)');
      }

      function setOriginToGeometry() {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        obj.mesh.geometry.computeBoundingBox();
        const center = new THREE.Vector3();
        obj.mesh.geometry.boundingBox.getCenter(center);
        // Pakai jalur umum (originShiftTo) agar benar juga untuk objek yang diputar atau diskalakan
        originShiftTo(obj, center);
        showToast('Origin Set to Geometry');
      }

      // Set Origin tambahan (seperti Blender): Geometry to Origin, Origin to 3D Cursor, Center of Mass (Surface / Volume)
      // Semua memakai satu jalur: geometri digeser di ruang lokal, lalu posisi objek dihitung ulang agar dunia tidak bergeser.
      function originShiftTo(obj, Lg) {
        obj.mesh.updateMatrixWorld(true);
        const newWorld = obj.mesh.localToWorld(Lg.clone());
        obj.mesh.geometry.translate(-Lg.x, -Lg.y, -Lg.z);
        const p = obj.mesh.parent ? obj.mesh.parent.worldToLocal(newWorld.clone()) : newWorld;
        obj.mesh.position.copy(p);
        syncGeometryToPoly(obj);
        refreshWireAndVertHelpers(obj);
        syncPropertiesFromSelected();
      }
      function setGeometryToOrigin() {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        obj.mesh.geometry.computeBoundingBox();
        const c = new THREE.Vector3();
        obj.mesh.geometry.boundingBox.getCenter(c);
        obj.mesh.geometry.translate(-c.x, -c.y, -c.z);
        syncGeometryToPoly(obj);
        refreshWireAndVertHelpers(obj);
        syncPropertiesFromSelected();
        showToast('Geometry Moved to Origin');
      }
      function setOriginTo3DCursor() {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        pushHistory();
        obj.mesh.updateMatrixWorld(true);
        const L = obj.mesh.worldToLocal(cursorState.pos.clone());
        originShiftTo(obj, L);
        showToast('Origin Set to 3D Cursor');
      }
      function centerOfMassLocal(geo, volume) {
        const pos = geo.attributes.position, idx = geo.index;
        const n = idx ? idx.count : pos.count;
        let sx = 0, sy = 0, sz = 0, sw = 0;
        const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
        for (let i = 0; i + 2 < n; i += 3) {
          const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
          a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib); c.fromBufferAttribute(pos, ic);
          let w;
          if (volume) w = a.dot(b.clone().cross(c)) / 6;
          else w = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
          const k = volume ? 4 : 3;
          sx += w * (a.x + b.x + c.x) / k; sy += w * (a.y + b.y + c.y) / k; sz += w * (a.z + b.z + c.z) / k;
          sw += w;
        }
        if (Math.abs(sw) < 1e-12) return null;
        return new THREE.Vector3(sx / sw, sy / sw, sz / sw);
      }
      function setOriginToCenterOfMass(volume) {
        const obj = getSelectedObject();
        if (!obj || obj.isLight || obj.isEmpty || obj.isArmature) return;
        const c = centerOfMassLocal(obj.mesh.geometry, volume);
        if (!c) { showToast('Mesh kosong, origin tidak diubah'); return; }
        pushHistory();
        originShiftTo(obj, c);
        showToast(volume ? 'Origin Set to Center of Mass (Volume)' : 'Origin Set to Center of Mass (Surface)');
      }

      // SEPARATE (mode edit, seperti Blender): tekan P. Bagian pertama tetap di objek asal, sisanya jadi objek baru.
      function polySeparateParts(obj, parts) {
        const poly = getPoly(obj);
        const makePoly = faceIdx => {
          const vmap = new Map(), verts = [];
          const faces = faceIdx.map(fi => poly.faces[fi].map(v => {
            if (!vmap.has(v)) { vmap.set(v, verts.length); verts.push(poly.verts[v].slice()); }
            return vmap.get(v);
          }));
          const out = new PL.PolyMesh();
          out.verts = verts; out.faces = faces;
          Object.keys(poly).forEach(k => {
            if (k === 'verts' || k === 'faces' || k === 'skinInf') return;
            const val = poly[k];
            if (Array.isArray(val) && val.length === poly.faces.length) out[k] = faceIdx.map(fi => val[fi]);
            else out[k] = val;
          });
          return out;
        };
        pushHistory('Separate');
        const baseName = obj.name.replace(/\.\d{3}$/, '');
        const pos0 = { x: obj.mesh.position.x, y: obj.mesh.position.y, z: obj.mesh.position.z };
        const colorHex = '#' + obj.pbrMaterial.color.getHexString();
        obj.poly = makePoly(parts[0]);
        syncPolyToGeometry(obj);
        parts.slice(1).forEach(fi => {
          const dup = createMeshObject(obj.type, pos0, false, obj.mesh.geometry.clone(), uniqueBlenderName(baseName), colorHex);
          dup.mesh.rotation.copy(obj.mesh.rotation);
          dup.mesh.scale.copy(obj.mesh.scale);
          setObjShadeSmooth(dup, obj.shadeSmooth);
          dup.poly = makePoly(fi);
          dup.polyGeoId = null;
          syncPolyToGeometry(dup);
        });
        clearEditSelection();
        refreshWireAndVertHelpers(obj);
        syncPropertiesFromSelected();
        showToast(`Dipisah jadi ${parts.length} bagian`);
      }
      function separateSelectedEdit() {
        const obj = getSelectedObject();
        if (!isPolyObj(obj) || !state.editSelection) { showToast('Pilih face dulu'); return; }
        const poly = getPoly(obj);
        const sel = new Set(polySelectedFaces(obj));
        if (!sel.size) { showToast('Pilih face dulu'); return; }
        const rest = poly.faces.map((_, i) => i).filter(i => !sel.has(i));
        if (!rest.length) { showToast('Semua face terpilih, tidak ada yang dipisah'); return; }
        polySeparateParts(obj, [rest, [...sel]]);
      }
      function separateLooseEdit() {
        const obj = getSelectedObject();
        if (!isPolyObj(obj)) { showToast('Pilih objek mesh dulu'); return; }
        const poly = getPoly(obj);
        const par = new Int32Array(poly.verts.length);
        for (let i = 0; i < par.length; i++) par[i] = i;
        const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
        poly.faces.forEach(f => { for (let k = 1; k < f.length; k++) par[find(f[k])] = find(f[0]); });
        const groups = new Map();
        poly.faces.forEach((f, fi) => { const r = find(f[0]); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(fi); });
        if (groups.size < 2) { showToast('Hanya satu bagian, tidak ada yang dipisah'); return; }
        polySeparateParts(obj, [...groups.values()]);
      }
      function separateMaterialEdit() {
        const obj = getSelectedObject();
        if (!isPolyObj(obj)) { showToast('Pilih objek mesh dulu'); return; }
        const poly = getPoly(obj);
        const groups = new Map();
        poly.faces.forEach((_, fi) => { const key = poly.faceMat ? (poly.faceMat[fi] ?? 0) : 0; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(fi); });
        if (groups.size < 2) { showToast('Semua face memakai material yang sama'); return; }
        polySeparateParts(obj, [...groups.values()]);
      }
      function showSeparateMenu() {
        if (!state.interactionMode || state.interactionMode !== 'edit') { showToast('Separate hanya di mode edit'); return; }
        showPopupMenu('Separate', [
          { label: 'By Selection', act: separateSelectedEdit },
          { label: 'By Loose Parts', act: separateLooseEdit },
          { label: 'By Material', act: separateMaterialEdit }
        ]);
      }

      // ----------------------------------------------------------------------
      // UNDO / REDO HISTORY (seluruh scene)
      // ----------------------------------------------------------------------
      // Model polygon -> data ringkas (titik sebagai base64, face sebagai daftar indeks, UV per sudut)
      function packPoly(poly) {
        const v = new Float32Array(poly.verts.length * 3);
        poly.verts.forEach((p, i) => v.set(p, i * 3));
        const uv = [];
        poly.faces.forEach((f, fi) => f.forEach((_, k) => {
          const u = poly.faceUV[fi];
          uv.push(u ? u[k][0] : 0, u ? u[k][1] : 0);
        }));
        return { v: encF32(v), f: poly.faces.map(f => f.slice()), uv: encF32(uv), uvFlag: poly.faceUV.map(x => x !== null), seams: poly.seams ? [...poly.seams] : [], faceMat: (poly.faceMat && poly.faceMat.length === poly.faces.length) ? poly.faceMat.slice() : null };
      }
      function unpackPoly(pk) {
        const v = decF32(pk.v);
        const verts = [];
        for (let i = 0; i < v.length; i += 3) verts.push([v[i], v[i + 1], v[i + 2]]);
        const all = decF32(pk.uv);
        let c = 0;
        const faceUV = pk.f.map((f, fi) => {
          const out = f.map(() => [all[c++], all[c++]]);
          return pk.uvFlag[fi] ? out : null;
        });
        const poly = new PL.PolyMesh();
        poly.verts = verts;
        poly.faces = pk.f.map(f => f.slice());
        poly.faceUV = faceUV;
        poly.seams = new Set(pk.seams || []);
        poly.faceMat = pk.faceMat ? pk.faceMat.slice() : null;
        return poly;
      }

// Penyimpanan ringkas: Float32Array -> base64 (4 byte per angka, jauh lebih kecil dari JSON angka)
      function encF32(arr) {
        const f = arr instanceof Float32Array ? arr : Float32Array.from(arr);
        const u8 = new Uint8Array(f.buffer, f.byteOffset, f.byteLength);
        let s = '';
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return btoa(s);
      }
      function decF32(b64) {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new Float32Array(u8.buffer);
      }
      function packMeshData(md) {
        return {
          ...md,
          vertexGroups: (md.vertexGroups || []).map(vg => ({ ...vg, weights: encF32(vg.weights || []) })),
          shapeKeys: (md.shapeKeys || []).map(k => ({ ...k, positions: encF32(k.positions || []) }))
        };
      }
      // Membaca format baru (base64) maupun format lama (array biasa, dari file .json lama)
      function unpackMeshData(md) {
        const toArr = (v) => (typeof v === 'string' ? Array.from(decF32(v)) : v);
        return {
          ...md,
          vertexGroups: (md.vertexGroups || []).map(vg => ({ ...vg, weights: toArr(vg.weights) })),
          shapeKeys: (md.shapeKeys || []).map(k => ({ ...k, positions: toArr(k.positions) }))
        };
      }

      function captureSceneSnapshot() {
        return JSON.stringify({
          selectedId: state.selectedId,
          markers: (state.markers || []).map(m => ({ frame: m.frame, name: m.name })),
          objects: state.objects.map(o => ({
            id: o.id,
            name: o.name,
            type: o.type,
            isLight: o.isLight,
            isEmpty: Boolean(o.isEmpty),
            isArmature: Boolean(o.isArmature),
            isCamera: Boolean(o.isCamera),
            camera: o.camera || null,
            lamp: o.lampData || null,
            visible: o.visible,
            parentId: o.parentId || null,
            position: o.mesh.position.toArray(),
            rotation: [o.mesh.rotation.x, o.mesh.rotation.y, o.mesh.rotation.z],
            scale: o.mesh.scale.toArray(),
            color: (o.isLight || o.isEmpty || o.isArmature) ? '#ffdd55' : '#' + o.pbrMaterial.color.getHexString(),
            metalness: (o.isLight || o.isEmpty || o.isArmature) ? 0 : o.pbrMaterial.metalness,
            roughness: (o.isLight || o.isEmpty || o.isArmature) ? 0.5 : o.pbrMaterial.roughness,
            emission: (o.isLight || o.isEmpty || o.isArmature) ? 0 : o.pbrMaterial.emissiveIntensity,
            opacity: (o.isLight || o.isEmpty || o.isArmature) ? 1 : o.pbrMaterial.opacity,
            phys: (o.isLight || o.isEmpty || o.isArmature) ? null : (toPhysical(o), physOf(o.pbrMaterial)),
            textureType: o.textureType || 'none',
            slots: (o.slots && isPolyObj(o)) ? o.slots.map(sl => ({ name: sl.name, uid: matUid(sl.pbr), props: matProps(sl.pbr) })) : null,
            activeSlot: o.activeSlot || 0,
            customImageDataUrl: o.customImageDataUrl || null,
            shadeSmooth: !!o.shadeSmooth,
            modifiers: (o.modifiers && o.modifiers.length) ? JSON.parse(JSON.stringify(o.modifiers)) : null,
            meshData: o.meshData ? packMeshData(o.meshData) : null,
            rigging: (o.rigging && o.rigging.armatureId) ? {
              armatureId: o.rigging.armatureId,
              restBoneMatrix: o.rigging.restBoneMatrix ? o.rigging.restBoneMatrix.toArray() : null,
              restMeshMatrix: o.rigging.restMeshMatrix ? o.rigging.restMeshMatrix.toArray() : null
            } : null,
            skin: o.skin ? {
              jointIds: o.skin.jointObjs.map(j => j ? j.id : null),
              inverseBinds: o.skin.inverseBinds.map(m => m.toArray()),
              indices: Array.from(o.skin.indices),
              weights: Array.from(o.skin.weights)
            } : null,
            keyframes: JSON.parse(JSON.stringify(o.keyframes)),
            positions: (o.isLight || o.isEmpty || o.isArmature || isPolyObj(o)) ? null : encF32((o.skin && o.baseGeometry ? o.baseGeometry : o.mesh.geometry).attributes.position.array),
            poly: isPolyObj(o) ? packPoly(getPoly(o)) : null,
            uvs: (!o.isLight && !o.isEmpty && !o.isArmature && !isPolyObj(o) && o.mesh.geometry.attributes.uv) ? encF32(o.mesh.geometry.attributes.uv.array) : null
          }))
        });
      }

      function restoreSceneSnapshot(jsonStr) {
        isRestoringHistory = true;
        const data = JSON.parse(jsonStr);
        const viewName = camViewObj ? camViewObj.name : null;
        exitCameraViewNow();
        state.markers = Array.isArray(data.markers) ? data.markers.map(m => ({ frame: m.frame, name: m.name || ('F_' + m.frame) })) : [];
        transformControls.detach();
        clearEditSelection();
        purgeEditOverlays();
        state.objects.forEach(o => scene.remove(o.mesh));
        state.objects = [];

        const createdMap = new Map();
        (data.objects || []).forEach(item => {
          let customGeo = null;
          if (!item.isLight && !item.isEmpty && !item.isArmature && item.poly) {
            customGeo = polyToIndexedGeometry(unpackPoly(item.poly));
          } else if (!item.isLight && !item.isEmpty && !item.isArmature && item.positions) {
            customGeo = new THREE.BufferGeometry();
            customGeo.setAttribute('position', new THREE.Float32BufferAttribute(typeof item.positions === 'string' ? decF32(item.positions) : item.positions, 3));
            if (item.uvs) customGeo.setAttribute('uv', new THREE.Float32BufferAttribute(typeof item.uvs === 'string' ? decF32(item.uvs) : item.uvs, 2));
            else computeBoxUVs(customGeo);
            // Mesh ber-skin: pulihkan atribut skin agar objek tetap dikenali sebagai mesh ber-skin saat dibuat ulang
            if (item.skin) {
              customGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(item.skin.indices), 4));
              customGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from(item.skin.weights), 4));
            }
            customGeo.computeVertexNormals();
          }
          const created = createMeshObject(
            item.isArmature ? 'armature' : (item.isCamera ? 'camera' : (item.isEmpty ? 'empty' : item.type)),
            { x: item.position[0], y: item.position[1], z: item.position[2] },
            true,
            customGeo,
            item.name,
            item.color,
            !(item.skin || (item.rigging && item.rigging.armatureId))
          );
          if (item.id) created.id = item.id;
          if (item.camera) { created.camera = item.camera; updateCameraGizmo(created); }
          if (item.lamp) applyLampData(created, item.lamp);
          created.mesh.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
          created.mesh.scale.set(item.scale[0], item.scale[1], item.scale[2]);
          created.visible = item.visible !== false;
          created.parentId = item.parentId || null;
          created.mesh.visible = created.visible;
          created.keyframes = migrateKeyframes(item.keyframes);
          if (item.poly && !created.isLight && !created.isEmpty && !created.isArmature) {
            created.modifiers = item.modifiers || null;
            created.poly = unpackPoly(item.poly);
            syncPolyToGeometry(created);
          }
          if (item.slots && item.slots.length && !created.isLight && !created.isEmpty && !created.isArmature) {
            created.slots = item.slots.map(sl => {
              const reg = matRegistry.get(sl.uid);
              const pbr = reg || created.pbrMaterial;
              applyMatProps(pbr, sl.props);
              matRegistry.set(matUid(pbr), pbr);
              const solid = created.solidMaterial.clone();
              solid.color.copy(pbr.color);
              const xray = created.xrayMaterial.clone();
              return { name: sl.name, pbr, solid, xray };
            });
            created.activeSlot = Math.min(item.activeSlot || 0, created.slots.length - 1);
            const act = created.slots[created.activeSlot];
            created.pbrMaterial = act.pbr; created.solidMaterial = act.solid; created.xrayMaterial = act.xray;
            applyShadingToObject(created);
          }
          setObjShadeSmooth(created, item.shadeSmooth);
          if (item.meshData) created.meshData = unpackMeshData(item.meshData);
          if (item.rigging && item.rigging.armatureId) {
            created.rigging = {
              armatureId: item.rigging.armatureId,
              restBoneMatrix: item.rigging.restBoneMatrix ? new THREE.Matrix4().fromArray(item.rigging.restBoneMatrix) : null,
              restMeshMatrix: item.rigging.restMeshMatrix ? new THREE.Matrix4().fromArray(item.rigging.restMeshMatrix) : null
            };
          }
          if (!created.isLight && !created.isEmpty && !created.isArmature) {
            created.pbrMaterial.metalness = item.metalness ?? 0.1;
            created.pbrMaterial.roughness = item.roughness ?? 0.45;
            created.pbrMaterial.emissiveIntensity = item.emission ?? 0;
            created.pbrMaterial.opacity = item.opacity ?? 1;
            applyPhys(created.pbrMaterial, item.phys);
            if (item.customImageDataUrl) applyImageDataUrlToObject(created, item.customImageDataUrl, false);
            else if (item.textureType && item.textureType !== 'none') applyProceduralTextureToObject(created, item.textureType);
          }
          applyShadingToObject(created);
          createdMap.set(item.id, created); // kunci memakai id lama dari snapshot agar tulang & skin bisa dicocokkan
        });

        state.objects.forEach(o => {
          if (o.parentId && createdMap.has(o.parentId)) {
            createdMap.get(o.parentId).mesh.add(o.mesh);
          }
        });

        (data.objects || []).forEach(item => {
          if (!item.skin) return;
          const created = createdMap.get(item.id);
          if (!created) return;
          const jointObjs = item.skin.jointIds.map(jid => (jid && createdMap.get(jid)) || null);
          const inverseBinds = item.skin.inverseBinds.map(arr => new THREE.Matrix4().fromArray(arr));
          created.skin = buildSkinRuntime(jointObjs, inverseBinds, Uint16Array.from(item.skin.indices), Float32Array.from(item.skin.weights));
          created.parentId = null;
          scene.attach(created.mesh);
          created.mesh.position.set(0, 0, 0);
          created.mesh.quaternion.identity();
          created.mesh.scale.set(1, 1, 1);
        });
        // Hitung ulang skinning dengan pose tulang yang sudah dipulihkan, supaya bentuk mesh sama seperti sebelum undo
        scene.updateMatrixWorld(true);
        state.objects.forEach(o => { if (o.skin && o.baseGeometry) evaluateSkinnedObject(o); });
        selectObject(data.selectedId && createdMap.has(data.selectedId) ? data.selectedId : (state.objects[0]?.id || null));
        // Kalau kamera yang sedang dilihat masih ada (berdasarkan nama), kembali ke Camera View dengan kamera itu
        const viewBack = viewName ? state.objects.find(o => o.isCamera && o.name === viewName) : null;
        if (viewBack && viewBack.camera) {
          camViewObj = viewBack; sceneCamObj = viewBack;
          viewBack.mesh.visible = false;
          orbitControls.enabled = false;
          updateCameraViewCam(viewBack);
          activeCamera = camViewCam;
          orbitControls.object = camViewCam;
          transformControls.camera = activeCamera;
        }
        isRestoringHistory = false;
        updateOutliner();
      }

      // Riwayat undo ala Blender: setiap entri = { label, snap }, snap = keadaan SEBELUM aksi
      let numScrubNoHist = false; // diset modul geser angka saat 'change' terakhir (satu geseran = satu undo)
      function pushHistory(label = 'Edit') {
        if (isRestoringHistory || numScrubNoHist) return;
        undoStack.push({ label, snap: captureSceneSnapshot() });
        if (undoStack.length > 32) undoStack.shift();
        // Batasi total ukuran riwayat agar memori HP tidak habis
        let undoChars = 0;
        for (const e of undoStack) undoChars += e.snap.length;
        while (undoChars > 40000000 && undoStack.length > 1) undoChars -= undoStack.shift().snap.length;
        redoStack.length = 0;
        refreshUndoHistoryPanel();
      }

      function undoAction() {
        if (!undoStack.length) { showToast('Nothing to Undo'); return; }
        const entry = undoStack.pop();
        redoStack.push({ label: entry.label, snap: captureSceneSnapshot() });
        restoreSceneSnapshot(entry.snap);
        showToast('Undo: ' + entry.label);
        refreshUndoHistoryPanel();
      }

      function redoAction() {
        if (!redoStack.length) { showToast('Nothing to Redo'); return; }
        const entry = redoStack.pop();
        undoStack.push({ label: entry.label, snap: captureSceneSnapshot() });
        restoreSceneSnapshot(entry.snap);
        showToast('Redo: ' + entry.label);
        refreshUndoHistoryPanel();
      }

      // ===== MODUL: INGAT POSISI GULIR PANEL PROPERTI SAAT UNDO/REDO =====
      // Undo/redo membangun ulang panel, jadi gulir kembali ke atas. Modul ini menyimpan posisi gulir
      // tab yang aktif sebelum aksi, lalu mengembalikannya sesudah aksi (jika tab yang aktif masih sama).
      // Untuk menambah aksi lain yang membangun ulang panel, tambahkan namanya di daftar PROP_SCROLL_ACTIONS.
      const PROP_SCROLL_ACTIONS = ['undoAction', 'redoAction'];
      function propScrollerEl() { return document.querySelector('#properties-panel .prop-content-area'); }
      function propActiveTab() { const b = document.querySelector('.prop-tab-btn.active'); return b ? b.dataset.proptab : null; }
      function keepPropScroll(fn) {
        const el = propScrollerEl();
        const tab = propActiveTab();
        const top = el ? el.scrollTop : 0;
        const result = fn();
        const apply = () => {
          const e2 = propScrollerEl();
          if (e2 && propActiveTab() === tab) e2.scrollTop = top;
        };
        apply();
        requestAnimationFrame(apply);
        setTimeout(apply, 80);
        setTimeout(apply, 250);
        return result;
      }
      PROP_SCROLL_ACTIONS.forEach(name => {
        const orig = { undoAction, redoAction }[name];
        const wrapped = function () { return keepPropScroll(() => orig.apply(this, arguments)); };
        if (name === 'undoAction') undoAction = wrapped; else if (name === 'redoAction') redoAction = wrapped;
      });

      // Panel riwayat: daftar langkah (terlama di atas), tanda "Now", lalu langkah redo.
      // Klik langkah = melompat ke keadaan sebelum langkah itu (undo/redo berulang).
      function refreshUndoHistoryPanel() {
        const panel = document.getElementById('undo-history-panel');
        if (!panel || panel.style.display !== 'block') return;
        const rowStyle = 'padding:6px 8px;border-radius:6px;cursor:pointer;white-space:nowrap;';
        let html = '';
        undoStack.forEach((e, i) => {
          html += `<div class="uh-row" data-dir="undo" data-n="${undoStack.length - i}" style="${rowStyle}">${escapeHtml(e.label)}</div>`;
        });
        html += `<div class="uh-row" style="${rowStyle}color:#ffb84d;font-weight:bold;">&#9679; Sekarang</div>`;
        for (let j = redoStack.length - 1; j >= 0; j--) {
          html += `<div class="uh-row" data-dir="redo" data-n="${redoStack.length - j}" style="${rowStyle}color:#888;">${escapeHtml(redoStack[j].label)}</div>`;
        }
        if (!undoStack.length && !redoStack.length) html = '<div style="padding:6px 8px;color:#888;">No history yet</div>';
        panel.innerHTML = html;
      }

      (function setupUndoHistoryButton() {
        const btn = document.getElementById('btn-undo-history');
        if (!btn) return;
        btn.addEventListener('click', () => {
          let panel = document.getElementById('undo-history-panel');
          if (!panel) {
            panel = document.createElement('div');
            panel.id = 'undo-history-panel';
            panel.style.cssText = 'position:fixed;top:56px;right:8px;z-index:9999;max-height:60vh;overflow:auto;min-width:200px;background:#1e1e1e;color:#eee;border:1px solid #444;border-radius:8px;padding:6px;font:13px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.5);display:none;';
            panel.addEventListener('click', (ev) => {
              const row = ev.target.closest('.uh-row');
              if (!row || !row.dataset.dir) return;
              const n = Number(row.dataset.n), dir = row.dataset.dir;
              for (let i = 0; i < n; i++) { if (dir === 'undo') undoAction(); else redoAction(); }
              refreshUndoHistoryPanel();
            });
            document.body.appendChild(panel);
          }
          const open = panel.style.display === 'block';
          panel.style.display = open ? 'none' : 'block';
          refreshUndoHistoryPanel();
        });
      })();

      // ----------------------------------------------------------------------
      // KEYFRAME ANIMATION & INTERPOLATION
      // ----------------------------------------------------------------------
      // Keyframe per channel (seperti Blender): satu record = { frame, c: 'pos'|'rot'|'scl', v: [..], interp }
