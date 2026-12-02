      const KEY_CHANNELS = ['pos', 'rot', 'scl'];
      const KEY_CH_LABEL = { pos: 'Location', rot: 'Rotation', scl: 'Scale' };
      // Ubah format lama { frame, pos, rot, scl, interp } menjadi record per channel
      function migrateKeyframes(list) {
        if (!Array.isArray(list)) return [];
        const out = [];
        list.forEach(k => {
          if (!k || typeof k.frame !== 'number') return;
          if (k.c && Array.isArray(k.v)) {
            out.push(normalizeKeyInterp({ ...k, v: [...k.v], hl: k.hl ? JSON.parse(JSON.stringify(k.hl)) : undefined, hr: k.hr ? JSON.parse(JSON.stringify(k.hr)) : undefined }));
            return;
          }
          KEY_CHANNELS.forEach(c => { if (Array.isArray(k[c])) out.push(normalizeKeyInterp({ frame: k.frame, c, v: [...k[c]], interp: k.interp, ease: k.ease, ht: k.ht })); });
        });
        return out.sort((a, b) => a.frame - b.frame);
      }
      function channelValue(obj, c) {
        if (c === 'pos') return obj.mesh.position.toArray();
        if (c === 'rot') return [obj.mesh.rotation.x, obj.mesh.rotation.y, obj.mesh.rotation.z];
        return obj.mesh.scale.toArray();
      }
      function insertKeyframe(silent = false, chans = tlKeyChans) {
        const obj = getSelectedObject();
        if (!obj) return;
        const list = [...chans];
        if (!list.length) { if (!silent) showToast('Select Loc / Rot / Scl first'); return; }
        const f = state.currentFrame;
        obj.keyframes = obj.keyframes.filter(k => !(k.frame === f && list.includes(k.c)));
        list.forEach(c => obj.keyframes.push({ frame: f, c, v: channelValue(obj, c), interp: state.kfInterpolation, ease: 'auto', ht: 'auto_clamped' }));
        obj.keyframes.sort((a, b) => a.frame - b.frame);
        if (!silent) showToast(`Inserted Keyframe at Frame ${f}`);
      }

      // ===== Interpolasi lengkap (seperti Blender) =====
      const INTERP_MODES_ALL = [['constant','Constant'],['linear','Linear'],['bezier','Bezier'],['sine','Sinusoidal'],['quad','Quadratic'],['cubic','Cubic'],['quart','Quartic'],['quint','Quintic'],['expo','Exponential'],['circ','Circular'],['back','Back'],['bounce','Bounce'],['elastic','Elastic']];
      const EASE_MODES = [['auto','Auto'],['in','Ease In'],['out','Ease Out'],['inout','Ease In-Out']];
      const HANDLE_TYPES = [['auto_clamped','Auto Clamped'],['auto','Auto'],['vector','Vector'],['aligned','Aligned'],['free','Free']];
      // Format lama (easeIn / easeOut / bounce) diubah ke mode baru; field yang kosong diisi default
      function normalizeKeyInterp(k) {
        const old = { easeIn: ['quad', 'in'], easeOut: ['quad', 'out'], bounce: ['bounce', 'out'] };
        if (old[k.interp]) { const [im, em] = old[k.interp]; k.interp = im; k.ease = em; }
        if (!k.interp) k.interp = 'bezier';
        if (!k.ease) k.ease = 'auto';
        if (!k.ht) k.ht = 'auto_clamped';
        return k;
      }
      function bounceOutF(x) {
        const n1 = 7.5625, d1 = 2.75;
        if (x < 1 / d1) return n1 * x * x;
        if (x < 2 / d1) { x -= 1.5 / d1; return n1 * x * x + 0.75; }
        if (x < 2.5 / d1) { x -= 2.25 / d1; return n1 * x * x + 0.9375; }
        x -= 2.625 / d1; return n1 * x * x + 0.984375;
      }
      // Fungsi "ease in" tiap keluarga; ease out = 1 - f(1-t); ease in-out = gabungan keduanya
      const EASE_IN_FN = {
        sine: x => 1 - Math.cos(x * Math.PI / 2),
        quad: x => x * x, cubic: x => x * x * x, quart: x => x ** 4, quint: x => x ** 5,
        expo: x => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
        circ: x => 1 - Math.sqrt(Math.max(0, 1 - x * x)),
        back: x => { const c1 = 1.70158, c3 = c1 + 1; return c3 * x * x * x - c1 * x * x; },
        bounce: x => 1 - bounceOutF(1 - x),
        elastic: x => (x <= 0 ? 0 : x >= 1 ? 1 : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * (2 * Math.PI / 3)))
      };
      function easeCurve(fam, mode, t) {
        const f = EASE_IN_FN[fam] || (x => x);
        const m = mode === 'auto' ? ((fam === 'back' || fam === 'bounce' || fam === 'elastic') ? 'out' : 'inout') : mode;
        const c = Math.min(1, Math.max(0, t));
        if (m === 'in') return f(c);
        if (m === 'out') return 1 - f(1 - c);
        return c < 0.5 ? f(2 * c) / 2 : 1 - f(2 - 2 * c) / 2;
      }
      function applyInterpolationFactor(t, mode, ease) {
        if (mode === 'constant') return 0;
        if (mode === 'linear' || mode === 'bezier') return t;
        return easeCurve(mode, ease || 'auto', t);
      }
      function bezCoord(a, b, c, d, t) { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; }
      // Nilai Bezier satu sumbu j di antara dua keyframe (kurva kubik dengan handle)
      function bezierY(k0, k1, j, frame) {
        const x0 = k0.frame, x3 = k1.frame, y0 = k0.v[j], y3 = k1.v[j];
        const span = Math.max(1e-6, x3 - x0);
        const hr = (k0.hr && k0.hr[j]) || [0, 0], hl = (k1.hl && k1.hl[j]) || [0, 0];
        const x1 = x0 + Math.min(span, Math.max(0, hr[0]));
        const x2 = x3 + Math.min(0, Math.max(-span, hl[0]));
        const y1 = y0 + hr[1], y2 = y3 + hl[1];
        let lo = 0, hi = 1;
        for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (bezCoord(x0, x1, x2, x3, mid) < frame) lo = mid; else hi = mid; }
        return bezCoord(y0, y1, y2, y3, (lo + hi) / 2);
      }
      // Handle otomatis: Auto Clamped (datar di puncak), Auto, dan Vector
      function autoHandle(k, p, n, j, side, ht) {
        const f = k.frame, v = k.v[j];
        if (ht === 'vector') {
          const o = side < 0 ? (p || n) : (n || p);
          if (!o) return [0, 0];
          return [(o.frame - f) / 3, (o.v[j] - v) / 3];
        }
        let slope;
        if (p && n) slope = (n.v[j] - p.v[j]) / Math.max(1e-6, n.frame - p.frame);
        else if (n) slope = (n.v[j] - v) / Math.max(1e-6, n.frame - f);
        else if (p) slope = (v - p.v[j]) / Math.max(1e-6, f - p.frame);
        else slope = 0;
        if (ht === 'auto_clamped') {
          if (!p || !n) slope = 0;
          else if ((v - p.v[j]) * (n.v[j] - v) <= 0) slope = 0;
        }
        const dxL = p ? (f - p.frame) / 3 : (n ? (n.frame - f) / 3 : 1);
        const dxR = n ? (n.frame - f) / 3 : dxL;
        return side < 0 ? [-dxL, -slope * dxL] : [dxR, slope * dxR];
      }
      // Hitung ulang handle yang bertipe otomatis (free / aligned dibiarkan seperti pengguna mengaturnya)
      function recalcTrackHandles(track) {
        track.forEach((k, i) => {
          const p = track[i - 1], n = track[i + 1];
          const ht = k.ht || 'auto_clamped';
          if (ht === 'free' || ht === 'aligned') {
            if (!k.hl) k.hl = [0, 1, 2].map(j => autoHandle(k, p, n, j, -1, 'auto'));
            if (!k.hr) k.hr = [0, 1, 2].map(j => autoHandle(k, p, n, j, 1, 'auto'));
            return;
          }
          k.hl = [0, 1, 2].map(j => autoHandle(k, p, n, j, -1, ht));
          k.hr = [0, 1, 2].map(j => autoHandle(k, p, n, j, 1, ht));
        });
      }
      // Nilai satu track (satu kanal) pada frame tertentu
      function sampleKeyTrack(track, frame) {
        if (frame <= track[0].frame) return track[0].v;
        const last = track[track.length - 1];
        if (frame >= last.frame) return last.v;
        for (let i = 0; i < track.length - 1; i++) {
          const k0 = track[i], k1 = track[i + 1];
          if (frame >= k0.frame && frame <= k1.frame) {
            if (k0.interp === 'bezier') return [0, 1, 2].map(j => bezierY(k0, k1, j, frame));
            const rawT = (frame - k0.frame) / Math.max(1, k1.frame - k0.frame);
            const t = applyInterpolationFactor(rawT, k0.interp || 'bezier', k0.ease);
            return k0.v.map((a, j) => a + (k1.v[j] - a) * t);
          }
        }
        return last.v;
      }

      // Rotasi keyframe disimpan sebagai Euler, tetapi interpolasinya dilakukan antar orientasi (slerp)
      function eulerKeyQuat(v) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(v[0], v[1], v[2], 'XYZ')); }
      // Progres 0..1 untuk Bezier: memakai kurva dari sumbu Euler yang paling banyak berubah
      function bezierProgressRot(k0, k1, frame) {
        let j = 0, best = -1;
        for (let a = 0; a < 3; a++) { const d = Math.abs(k1.v[a] - k0.v[a]); if (d > best) { best = d; j = a; } }
        if (best < 1e-6) return (frame - k0.frame) / Math.max(1, k1.frame - k0.frame);
        const val = bezierY(k0, k1, j, frame);
        return Math.min(1, Math.max(0, (val - k0.v[j]) / (k1.v[j] - k0.v[j])));
      }
      function sampleRotQuat(track, frame) {
        if (frame <= track[0].frame) return eulerKeyQuat(track[0].v);
        const last = track[track.length - 1];
        if (frame >= last.frame) return eulerKeyQuat(last.v);
        for (let i = 0; i < track.length - 1; i++) {
          const k0 = track[i], k1 = track[i + 1];
          if (frame >= k0.frame && frame <= k1.frame) {
            const q0 = eulerKeyQuat(k0.v), q1 = eulerKeyQuat(k1.v);
            let t;
            if (k0.interp === 'bezier') t = bezierProgressRot(k0, k1, frame);
            else t = applyInterpolationFactor((frame - k0.frame) / Math.max(1, k1.frame - k0.frame), k0.interp || 'bezier', k0.ease);
            return q0.slerp(q1, Math.min(1, Math.max(0, t)));
          }
        }
        return eulerKeyQuat(last.v);
      }

      // Kanal tanpa keyframe dibiarkan seperti nilai terakhirnya (perilaku Blender)
      function evaluateKeyframesAtFrame(frame) {
        state.objects.forEach(obj => {
          const kfs = obj.keyframes;
          if (!kfs || !kfs.length) return;
          KEY_CHANNELS.forEach(c => {
            const track = kfs.filter(k => k.c === c);
            if (!track.length) return;
            recalcTrackHandles(track);
            if (c === 'rot') { obj.mesh.quaternion.copy(sampleRotQuat(track, frame)); return; }
            const v = sampleKeyTrack(track, frame);
            if (c === 'pos') obj.mesh.position.fromArray(v);
            else obj.mesh.scale.fromArray(v);
          });
        });
        syncPropertiesFromSelected();
      }

      // Helper seleksi: id record = objId|frame|kanal
      function keyId(objId, frame, c) { return objId + '|' + frame + '|' + c; }
      // Record di frame (dan kanal) tertentu; objId null = semua objek di timeline
      function keyRecords(objId, frame, c) {
        const out = [];
        state.objects.forEach(o => {
          if (!o.keyframes || o.isLight) return;
          if (objId && o.id !== objId) return;
          if (!objId && !tlVisible(o)) return;
          o.keyframes.forEach(k => { if (k.frame === frame && (!c || k.c === c)) out.push({ obj: o, kf: k }); });
        });
        return out;
      }
      function keyFromId(id) {
        const [oid, f, c] = id.split('|');
        const o = state.objects.find(x => x.id === oid);
        const kf = o && o.keyframes ? o.keyframes.find(k => k.frame === Number(f) && k.c === c) : null;
        return kf ? { obj: o, kf } : null;
      }
      // Satu record per (kanal, frame); bila bentrok, record yang baru dipindah yang menang
      function cleanupKeys(o, keep) {
        const best = new Map();
        o.keyframes.forEach(k => {
          const key = k.c + '|' + k.frame; const prev = best.get(key);
          if (!prev || (keep && keep.has(k) && !keep.has(prev))) best.set(key, k);
        });
        o.keyframes = o.keyframes.filter(k => best.get(k.c + '|' + k.frame) === k).sort((a, b) => a.frame - b.frame);
      }

      // ----------------------------------------------------------------------
      // IMPORT & EXPORT (FBX, GLB/GLTF, USD, DAE, OBJ, STL, IMAGE, JSON)
      // ----------------------------------------------------------------------
      // Material untuk ekspor: opaque kecuali alpha memang di bawah 1 (mencegah efek tembus di Godot/glTF)
      function exportMaterial(o) {
        const m = o.pbrMaterial.clone();
        const op = m.opacity;
        m.transparent = op < 1;
        m.depthWrite = op >= 1;
        m.side = THREE.DoubleSide;
        return m;
      }

      function buildExportHierarchyGroup() {
        const root = new THREE.Group();
        root.name = 'BlenderSceneRoot';
        const nodeMap = new Map();

        // RestPose: tulang dummy di posisi identitas, dipakai untuk bagian bobot yang tidak dipengaruhi tulang
        // (meniru perilaku lerp(asal, deformasi, w) di evaluateArmatureSkinning)
        const restBone = new THREE.Bone();
        restBone.name = 'RestPose';
        root.add(restBone);

        const isBoundMesh = (o) => Boolean(
          !o.isArmature && !o.isEmpty && o.isLight !== true && o.baseGeometry &&
          o.rigging && o.rigging.armatureId &&
          state.objects.some(b => b.id === o.rigging.armatureId && b.isArmature && b.visible)
        );
        const skinned = [];

        // 1. Node biasa, Bone untuk armature, dan Empty
        state.objects.forEach(o => {
          if (!o.visible || o.isLight) return;
          if (o.skin || isBoundMesh(o)) { skinned.push(o); return; }

          let node;
          if (o.isArmature) {
            node = new THREE.Bone();
            node.userData.blenderIsArmature = true;
          } else if (!o.isEmpty && o.mesh.geometry) {
            node = new THREE.Mesh(o.mesh.geometry.clone(), exportMaterial(o));
          } else {
            node = new THREE.Object3D();
          }
          node.name = o.name;
          node.position.copy(o.mesh.position);
          node.quaternion.copy(o.mesh.quaternion);
          node.scale.copy(o.mesh.scale);
          nodeMap.set(o.id, node);
        });

        // 2. Susun hierarki sesuai parent
        state.objects.forEach(o => {
          const node = nodeMap.get(o.id);
          if (!node) return;
          if (o.parentId && nodeMap.has(o.parentId)) nodeMap.get(o.parentId).add(node);
          else root.add(node);
        });

        // 3. Mesh ber-rig: diekspor sebagai SkinnedMesh sungguhan (bukan atribut kosong)
        skinned.forEach(o => {
          if (o.skin) {
            const joints = o.skin.jointObjs.map(jo => (jo && nodeMap.get(jo.id)) || restBone);
            const inverses = o.skin.jointObjs.map((jo, j) =>
              (jo && nodeMap.get(jo.id)) ? o.skin.inverseBinds[j].clone() : new THREE.Matrix4()
            );
            const g = o.baseGeometry.clone();
            g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(o.skin.indices), 4));
            g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(o.skin.weights), 4));
            const skinMesh = new THREE.SkinnedMesh(g, exportMaterial(o));
            skinMesh.name = o.name;
            root.add(skinMesh);
            skinMesh.bind(new THREE.Skeleton(joints, inverses), new THREE.Matrix4());
            return;
          }
          const arm = state.objects.find(b => b.id === o.rigging.armatureId);
          const boneNode = nodeMap.get(arm.id);
          if (!boneNode) return;

          const restBoneMatrix = o.rigging.restBoneMatrix || new THREE.Matrix4();
          const restMeshMatrix = o.rigging.restMeshMatrix || new THREE.Matrix4();

          // Geometri rest-pose dibawa ke ruang dunia, karena SkinnedMesh diekspor di root tanpa transform
          const g = o.baseGeometry.clone();
          g.applyMatrix4(restMeshMatrix);

          const count = g.attributes.position.count;
          const vg = o.meshData && o.meshData.vertexGroups[0];
          const wArr = (vg && vg.weights) ? vg.weights : [];

          const skinIndex = new Uint16Array(count * 4);
          const skinWeight = new Float32Array(count * 4);
          for (let i = 0; i < count; i++) {
            const w = Math.max(0, Math.min(1, wArr[i] ?? 1));
            skinIndex[i * 4] = 0;        // joint 0: tulang armature
            skinWeight[i * 4] = w;
            skinIndex[i * 4 + 1] = 1;    // joint 1: RestPose
            skinWeight[i * 4 + 1] = 1 - w;
          }
          g.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
          g.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));

          const skeleton = new THREE.Skeleton(
            [boneNode, restBone],
            [restBoneMatrix.clone().invert(), new THREE.Matrix4()]
          );
          const skinMesh = new THREE.SkinnedMesh(g, exportMaterial(o));
          skinMesh.name = o.name;
          root.add(skinMesh);
          skinMesh.bind(skeleton, new THREE.Matrix4());
        });

        return root;
      }

// Penulis glTF/GLB murni (tanpa three.js). Input: model { nodes, meshes, skins, materials }.
function computeNormalsFlat(pos, idx) {
  const n = pos.length / 3, out = new Float32Array(n * 3);
  const tris = idx ? idx.length / 3 : n / 3;
  for (let t = 0; t < tris; t++) {
    const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { out[i * 3] += nx; out[i * 3 + 1] += ny; out[i * 3 + 2] += nz; }
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]) || 1;
    out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l;
    if (!isFinite(out[i * 3]) || !isFinite(out[i * 3 + 1]) || !isFinite(out[i * 3 + 2])) { out[i * 3] = 0; out[i * 3 + 1] = 1; out[i * 3 + 2] = 0; }
  }
  return out;
}

function bytesToBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

function writeGLTF(model, asBinary) {
  const chunks = []; let blen = 0;
  const bufferViews = [], accessors = [];
  const pad4 = () => { const p = (4 - (blen % 4)) % 4; if (p) { chunks.push(new Uint8Array(p)); blen += p; } };
  const addView = (u8) => {
    pad4();
    const off = blen; chunks.push(u8); blen += u8.byteLength;
    bufferViews.push({ buffer: 0, byteOffset: off, byteLength: u8.byteLength });
    return bufferViews.length - 1;
  };
  const addAcc = (arr, ctype, type, count, withMinMax) => {
    const bv = addView(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength));
    const a = { bufferView: bv, componentType: ctype, count, type };
    if (withMinMax) {
      const n = type === 'VEC3' ? 3 : 1;
      a.min = []; a.max = [];
      for (let k = 0; k < n; k++) {
        let mn = Infinity, mx = -Infinity;
        for (let i = 0; i < count; i++) { const v = arr[i * n + k]; if (v < mn) mn = v; if (v > mx) mx = v; }
        a.min.push(mn); a.max.push(mx);
      }
    }
    accessors.push(a);
    return accessors.length - 1;
  };

  const gltf = { asset: { version: '2.0', generator: 'Blender Web Studio @@BUILD_COMMIT@@' }, scene: 0, scenes: [{ nodes: [] }],
    nodes: [], meshes: [], skins: [], materials: [], textures: [], images: [], samplers: [{}] };

  // Gambar tekstur (PNG) -> bufferView
  const addTexImage = (bytes) => {
    gltf.images.push({ bufferView: addView(bytes), mimeType: 'image/png' });
    gltf.textures.push({ source: gltf.images.length - 1, sampler: 0 });
    return gltf.textures.length - 1;
  };
  (model.materials || []).forEach(m => {
    if (m.image && m.image.byteLength) m.texIndex = addTexImage(m.image);
    if (m.normalImage && m.normalImage.byteLength) m.normIndex = addTexImage(m.normalImage);
    if (m.emisImage && m.emisImage.byteLength) m.emisIndex = addTexImage(m.emisImage);
    if (m.mrImage && m.mrImage.byteLength) m.mrIndex = addTexImage(m.mrImage);
  });
  const usedExt = new Set();
  // Referensi tekstur + KHR_texture_transform (offset / rotasi / skala dari pemetaan Image Texture)
  const texInfo = (index, xf) => {
    const info = { index };
    if (xf) {
      usedExt.add('KHR_texture_transform');
      info.extensions = { KHR_texture_transform: { offset: xf.offset, rotation: xf.rotation, scale: xf.scale } };
    }
    return info;
  };
  gltf.materials = (model.materials || []).map(m => {
    const mat = { name: m.name, pbrMetallicRoughness: { baseColorFactor: m.color, metallicFactor: m.metal, roughnessFactor: m.rough }, doubleSided: m.doubleSided !== false };
    const hex = (s) => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16) / 255);
    const ext = {};
    const em = m.emissive || [0, 0, 0], st = m.emissiveStrength || 0;
    if (st > 0 && em.some(v => v > 0)) {
      mat.emissiveFactor = em.map(v => Math.min(1, v));
      if (st !== 1) ext.KHR_materials_emissive_strength = { emissiveStrength: st };
    }
    const ph = m.phys;
    if (ph) {
      const iorR = Math.round(ph.ior * 1000) / 1000;
      if (Math.abs(iorR - 1.5) > 1e-6) ext.KHR_materials_ior = { ior: iorR };
      if (ph.specularIntensity !== 1 || ph.specularColor !== '#ffffff') ext.KHR_materials_specular = { specularFactor: ph.specularIntensity, specularColorFactor: hex(ph.specularColor) };
      if (ph.anisotropy > 0) ext.KHR_materials_anisotropy = { anisotropyStrength: ph.anisotropy, anisotropyRotation: ph.anisotropyRotation };
      if (ph.transmission > 0) ext.KHR_materials_transmission = { transmissionFactor: ph.transmission };
      if (ph.clearcoat > 0) ext.KHR_materials_clearcoat = { clearcoatFactor: ph.clearcoat, clearcoatRoughnessFactor: ph.clearcoatRoughness };
      if (ph.sheen > 0) ext.KHR_materials_sheen = { sheenColorFactor: hex(ph.sheenColor).map(v => v * ph.sheen), sheenRoughnessFactor: ph.sheenRoughness };
    }
    if (m.texIndex !== undefined) mat.pbrMetallicRoughness.baseColorTexture = texInfo(m.texIndex, m.imageXf);
    if (m.mrIndex !== undefined) mat.pbrMetallicRoughness.metallicRoughnessTexture = texInfo(m.mrIndex, null);
    if (m.normIndex !== undefined) mat.normalTexture = texInfo(m.normIndex, m.normalXf);
    if (m.emisIndex !== undefined) { mat.emissiveTexture = texInfo(m.emisIndex, m.emisXf); if (!mat.emissiveFactor) mat.emissiveFactor = [1, 1, 1]; }
    if (m.color[3] < 1) mat.alphaMode = 'BLEND';
    if (Object.keys(ext).length) { mat.extensions = ext; Object.keys(ext).forEach(k => usedExt.add(k)); }
    return mat;
  });
  if (usedExt.size) gltf.extensionsUsed = [...usedExt];

  gltf.meshes = (model.meshes || []).map(mesh => ({
    name: mesh.name,
    primitives: mesh.prims.filter(p => p.pos.length >= 9).map(p => {
      const n = p.pos.length / 3;
      const attributes = { POSITION: addAcc(p.pos, 5126, 'VEC3', n, true) };
      const nrm = (p.nrm && p.nrm.length === p.pos.length) ? p.nrm : computeNormalsFlat(p.pos, p.idx);
      attributes.NORMAL = addAcc(nrm, 5126, 'VEC3', n, false);
      if (p.uv && p.uv.length === n * 2) attributes.TEXCOORD_0 = addAcc(p.uv, 5126, 'VEC2', n, false);
      if (p.joints && p.weights) {
        attributes.JOINTS_0 = addAcc(p.joints, 5123, 'VEC4', n, false);
        attributes.WEIGHTS_0 = addAcc(p.weights, 5126, 'VEC4', n, false);
      }
      const idx = p.idx ? Uint32Array.from(p.idx) : Uint32Array.from({ length: n }, (_, i) => i);
      const prim = { attributes, indices: addAcc(idx, 5125, 'SCALAR', idx.length, false) };
      if (p.mat !== undefined && p.mat !== null) prim.material = p.mat;
      return prim;
    })
  })).filter(m => m.primitives.length);
  // Hapus mesh kosong dari indeks: mesh dipetakan ulang di node (lihat meshRemap)
  const meshRemap = new Map(); let mi = 0;
  (model.meshes || []).forEach((mesh, i) => {
    if (mesh.prims.some(p => p.pos.length >= 9)) { meshRemap.set(i, mi++); }
  });

  (model.skins || []).forEach(s => {
    const inv = addAcc(s.inv, 5126, 'MAT4', s.joints.length, false);
    gltf.skins.push({ name: s.name, joints: s.joints, inverseBindMatrices: inv });
  });

  model.nodes.forEach(n => {
    const node = { name: n.name };
    if (n.t) node.translation = Array.from(n.t);
    if (n.r) node.rotation = Array.from(n.r);
    if (n.s) node.scale = Array.from(n.s);
    if (n.mesh !== undefined && meshRemap.has(n.mesh)) {
      node.mesh = meshRemap.get(n.mesh);
      if (n.skin !== undefined) node.skin = n.skin;
    }
    gltf.nodes.push(node);
  });
  model.nodes.forEach((n, i) => {
    if (n.parent >= 0) (gltf.nodes[n.parent].children = gltf.nodes[n.parent].children || []).push(i);
    else gltf.scenes[0].nodes.push(i);
  });

  // Animasi glTF: satu clip, sampler LINEAR per frame (sudah dibake dari keyframe studio)
  if (model.anim && model.anim.tracks && model.anim.tracks.length && model.anim.times.length) {
    const A = model.anim, N = A.times.length;
    const timesAcc = addAcc(A.times, 5126, 'SCALAR', N, true);
    const samplers = [], channels = [];
    A.tracks.forEach(tr => {
      const add = (path, data, type) => {
        const out = addAcc(data, 5126, type, N, false);
        samplers.push({ input: timesAcc, output: out, interpolation: 'LINEAR' });
        channels.push({ sampler: samplers.length - 1, target: { node: tr.node, path } });
      };
      if (tr.pos) add('translation', tr.pos, 'VEC3');
      if (tr.rot) add('rotation', tr.rot, 'VEC4');
      if (tr.scl) add('scale', tr.scl, 'VEC3');
    });
    if (channels.length) gltf.animations = [{ name: A.name, samplers, channels }];
  }

  pad4();
  const bin = new Uint8Array(blen); let o = 0;
  chunks.forEach(c => { bin.set(c, o); o += c.byteLength; });
  gltf.bufferViews = bufferViews;
  gltf.accessors = accessors;
  gltf.buffers = [{ byteLength: bin.length }];

  if (asBinary) {
    const jb0 = new TextEncoder().encode(JSON.stringify(gltf));
    const jpad = (4 - (jb0.length % 4)) % 4;
    const jb = new Uint8Array(jb0.length + jpad).fill(0x20); jb.set(jb0);
    const total = 12 + 8 + jb.length + 8 + bin.length;
    const out = new Uint8Array(total); const dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, jb.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(jb, 20);
    const bo = 20 + jb.length;
    dv.setUint32(bo, bin.length, true); dv.setUint32(bo + 4, 0x004E4942, true); out.set(bin, bo + 8);
    return out.buffer;
  }
  gltf.buffers[0].uri = 'data:application/octet-stream;base64,' + bytesToBase64(bin);
  return new TextEncoder().encode(JSON.stringify(gltf, null, 2)).buffer;
}

      // ======================================================================
      // EKSPOR: model data murni dari scene (dipakai semua format)
      // ======================================================================
      function sanitizeExportName(s, fallback) {
        const t = String(s || '').replace(/[^A-Za-z0-9_.\-]+/g, '_').replace(/^_+|_+$/g, '');
        return t || fallback;
      }
      // Gabung roughness (G) dan metallic (B) jadi satu tekstur metallicRoughness glTF
      function composeMetalRough(rImg, mImg) {
        const w = (rImg || mImg).width, h = (rImg || mImg).height;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        const grab = (img) => { if (!img) return null; const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'); g.drawImage(img, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
        const R = grab(rImg), M = grab(mImg);
        const out = ctx.createImageData(w, h);
        for (let i = 0; i < out.data.length; i += 4) {
          out.data[i] = 0;
          out.data[i + 1] = R ? R[i] : 255;     // roughness
          out.data[i + 2] = M ? M[i] : 0;       // metallic
          out.data[i + 3] = 255;
        }
        ctx.putImageData(out, 0, 0);
        return canvasToPngBytes(c);
      }
      function canvasToPngBytes(c) {
        try {
          const b64 = c.toDataURL('image/png').split(',')[1];
          const bin = atob(b64), u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return u8;
        } catch (e) { return null; }
      }
      function imageToPngBytes(img) {
        try {
          const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
          if (!w || !h) return null;
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          const b64 = c.toDataURL('image/png').split(',')[1];
          const bin = atob(b64), u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return u8;
        } catch (e) { return null; }
      }
      // Mengumpulkan objek yang terlihat menjadi daftar node, mesh, skin, dan material
      // Gabungkan vertex yang identik (geometri hasil impor sering tanpa indeks, tiap sudut disimpan dua kali)
      function weldPrim(p) {
        const n = p.pos.length / 3;
        const map = new Map();
        let cntV = 0;
        const P = [], N = [], U = [], J = [], W = [];
        const srcIdx = p.idx || Uint32Array.from({ length: n }, (_, i) => i);
        const outIdx = new Uint32Array(srcIdx.length);
        for (let t = 0; t < srcIdx.length; t++) {
          const v = srcIdx[t];
          const key = [
            p.pos[v*3], p.pos[v*3+1], p.pos[v*3+2],
            p.nrm ? p.nrm[v*3] : 0, p.nrm ? p.nrm[v*3+1] : 0, p.nrm ? p.nrm[v*3+2] : 0,
            p.uv ? p.uv[v*2] : 0, p.uv ? p.uv[v*2+1] : 0,
            p.joints ? p.joints[v*4] : 0, p.joints ? p.joints[v*4+1] : 0, p.joints ? p.joints[v*4+2] : 0, p.joints ? p.joints[v*4+3] : 0,
            p.weights ? p.weights[v*4] : 0, p.weights ? p.weights[v*4+1] : 0, p.weights ? p.weights[v*4+2] : 0, p.weights ? p.weights[v*4+3] : 0
          ].join(',');
          let k = map.get(key);
          if (k === undefined) {
            k = cntV++; map.set(key, k);
            P.push(p.pos[v*3], p.pos[v*3+1], p.pos[v*3+2]);
            if (p.nrm) N.push(p.nrm[v*3], p.nrm[v*3+1], p.nrm[v*3+2]);
            if (p.uv) U.push(p.uv[v*2], p.uv[v*2+1]);
            if (p.joints) J.push(p.joints[v*4], p.joints[v*4+1], p.joints[v*4+2], p.joints[v*4+3]);
            if (p.weights) W.push(p.weights[v*4], p.weights[v*4+1], p.weights[v*4+2], p.weights[v*4+3]);
          }
          outIdx[t] = k;
        }
        return {
          ...p,
          pos: Float32Array.from(P),
          nrm: p.nrm ? Float32Array.from(N) : null,
          uv: p.uv ? Float32Array.from(U) : null,
          joints: p.joints ? Uint16Array.from(J) : null,
          weights: p.weights ? Float32Array.from(W) : null,
          idx: outIdx
        };
      }

      // Bake keyframe studio jadi sampel per frame untuk glTF (kurva Bezier, linear, dan konstan sudah dihitung studio)
      function buildAnimTracks(idxOf) {
        const keyed = state.objects.filter(o => o.keyframes && o.keyframes.length && idxOf.has(o.id));
        if (!keyed.length) return null;
        const fps = Math.max(1, state.fps || 24);
        const f0 = state.frameStart, f1 = Math.max(state.frameStart, state.frameEnd);
        const saved = state.objects.map(o => ({ o, p: o.mesh.position.clone(), q: o.mesh.quaternion.clone(), s: o.mesh.scale.clone() }));
        const savedFrame = state.currentFrame;
        const times = [];
        const per = keyed.map(o => ({
          o, pos: [], rot: [], scl: [],
          hasP: o.keyframes.some(k => k.c === 'pos'),
          hasR: o.keyframes.some(k => k.c === 'rot'),
          hasS: o.keyframes.some(k => k.c === 'scl')
        }));
        for (let f = f0; f <= f1; f++) {
          evaluateKeyframesAtFrame(f);
          times.push((f - f0) / fps);
          per.forEach(p => {
            const m = p.o.mesh;
            if (p.hasP) p.pos.push(m.position.x, m.position.y, m.position.z);
            if (p.hasR) p.rot.push(m.quaternion.x, m.quaternion.y, m.quaternion.z, m.quaternion.w);
            if (p.hasS) p.scl.push(m.scale.x, m.scale.y, m.scale.z);
          });
        }
        // Pulihkan pose semula agar ekspor node dan tampilan tidak berubah
        saved.forEach(s => { s.o.mesh.position.copy(s.p); s.o.mesh.quaternion.copy(s.q); s.o.mesh.scale.copy(s.s); });
        state.currentFrame = savedFrame;
        // Jaga kontinuitas quaternion (hindari putar 360 derajat saat interpolasi)
        per.forEach(p => {
          for (let i = 4; i + 3 < p.rot.length; i += 4) {
            const d = p.rot[i - 4] * p.rot[i] + p.rot[i - 3] * p.rot[i + 1] + p.rot[i - 2] * p.rot[i + 2] + p.rot[i - 1] * p.rot[i + 3];
            if (d < 0) for (let k = 0; k < 4; k++) p.rot[i + k] = -p.rot[i + k];
          }
        });
        const tracks = per.map(p => ({
          node: idxOf.get(p.o.id),
          pos: p.hasP ? Float32Array.from(p.pos) : null,
          rot: p.hasR ? Float32Array.from(p.rot) : null,
          scl: p.hasS ? Float32Array.from(p.scl) : null
        }));
        return { name: 'Animasi', times: Float32Array.from(times), tracks };
      }

      // Satu entri material untuk ekspor (warna, PBR, dan tekstur gambar bila ada)
      function exportMatEntry(pm, o, uv, name) {
        const col = pm ? pm.color : null;
        const hasUv = !!uv;
        const tex = (t) => (t && t.image && hasUv) ? imageToPngBytes(t.image) : null;
        const xf = (t) => {
          if (!t || !t.repeat) return null;
          const off = [t.offset.x, t.offset.y], sc = [t.repeat.x, t.repeat.y], rot = t.rotation || 0;
          if (!rot && off[0] === 0 && off[1] === 0 && sc[0] === 1 && sc[1] === 1) return null;
          return { offset: off, rotation: rot, scale: sc };
        };
        return {
          name,
          color: [col ? col.r : 0.8, col ? col.g : 0.8, col ? col.b : 0.8, pm ? pm.opacity : 1],
          metal: pm ? pm.metalness : 0, rough: pm ? pm.roughness : 0.5,
          emissive: pm && pm.emissive ? [pm.emissive.r, pm.emissive.g, pm.emissive.b] : [0, 0, 0],
          emissiveStrength: pm ? (pm.emissiveIntensity || 0) : 0,
          phys: pm ? physOf(pm) : null,
          image: pm ? tex(pm.map) : null, imageXf: pm ? xf(pm.map) : null,
          normalImage: pm ? tex(pm.normalMap) : null, normalXf: pm ? xf(pm.normalMap) : null,
          emisImage: pm ? tex(pm.emissiveMap) : null, emisXf: pm ? xf(pm.emissiveMap) : null,
          mrImage: (pm && hasUv && (pm.roughnessMap || pm.metalnessMap)) ? composeMetalRough(pm.roughnessMap && pm.roughnessMap.image, pm.metalnessMap && pm.metalnessMap.image) : null,
          doubleSided: pm && pm.side !== undefined ? pm.side === THREE.DoubleSide : true
        };
      }
      function collectExportModel() {
        state.objects.forEach(toPhysical);
        const objs = state.objects.filter(o => o.visible && !o.isLight);
        const idxOf = new Map();
        objs.forEach((o, i) => idxOf.set(o.id, i));
        const nodes = objs.map(o => ({ name: sanitizeExportName(o.name, 'Node'), parent: -1, t: null, r: null, s: null, mesh: undefined, skin: undefined }));
        const meshes = [], skins = [], materials = [];
        const skinByJoints = new Map(); // skin dipakai bersama per armature (seperti Blender), bukan per mesh
        let restIdx = -1;
        const getRest = () => {
          if (restIdx < 0) { nodes.push({ name: 'RestPose', parent: -1, t: null, r: null, s: null }); restIdx = nodes.length - 1; }
          return restIdx;
        };
        const ID = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];

        objs.forEach((o, i) => {
          const n = nodes[i];
          const p = o.mesh.position, q = o.mesh.quaternion, s = o.mesh.scale;
          n.t = [p.x, p.y, p.z]; n.r = [q.x, q.y, q.z, q.w]; n.s = [s.x, s.y, s.z];
          if (o.parentId && idxOf.has(o.parentId)) n.parent = idxOf.get(o.parentId);
          if (o.isEmpty || o.isArmature || !o.mesh.geometry) return;

          const bound = !o.skin && o.rigging && o.rigging.armatureId && idxOf.has(o.rigging.armatureId) && o.baseGeometry;
          const geo = (o.skin || bound) ? o.baseGeometry : o.mesh.geometry;
          const pa = geo.attributes.position;
          if (!pa || pa.count === 0) return;
          let pos = Float32Array.from(pa.array);
          const na = geo.attributes.normal;
          let nrm = (na && na.count === pa.count) ? Float32Array.from(na.array) : null;
          const ua = geo.attributes.uv;
          const uv = (ua && ua.count === pa.count) ? Float32Array.from(ua.array) : null;
          const idx = geo.index ? Uint32Array.from(geo.index.array) : null;

          let joints = null, weights = null, skinNode;
          if (o.skin) {
            const sk = o.skin;
            const js = sk.jointObjs.map((jo, j) => (jo && idxOf.has(jo.id)) ? idxOf.get(jo.id) : getRest());
            const inv = new Float32Array(js.length * 16);
            sk.jointObjs.forEach((jo, j) => {
              const src = (jo && idxOf.has(jo.id) && sk.inverseBinds[j]) ? sk.inverseBinds[j].elements : ID;
              inv.set(src, j * 16);
            });
            joints = new Uint16Array(pa.count * 4); weights = new Float32Array(pa.count * 4);
            for (let k = 0; k < pa.count * 4; k++) { joints[k] = sk.indices[k] || 0; weights[k] = sk.weights[k] || 0; }
            const skinKey = js.join(',');
            if (skinByJoints.has(skinKey)) {
              skinNode = skinByJoints.get(skinKey);
            } else {
              skins.push({ name: sanitizeExportName(o.name, 'Skin') + '_Skin', joints: js, inv });
              skinNode = skins.length - 1;
              skinByJoints.set(skinKey, skinNode);
            }
          } else if (bound) {
            // Mesh terikat tulang tanpa skin: dikonversi jadi skin (tulang + RestPose), seperti di Blender
            const boneIdx = idxOf.get(o.rigging.armatureId);
            const rest = getRest();
            const rm = o.rigging.restMeshMatrix || new THREE.Matrix4();
            const rb = (o.rigging.restBoneMatrix || new THREE.Matrix4()).clone().invert();
            const vg = o.meshData && o.meshData.vertexGroups && o.meshData.vertexGroups[0];
            const wArr = (vg && vg.weights) ? vg.weights : [];
            const v3 = new THREE.Vector3();
            for (let k = 0; k < pa.count; k++) {
              v3.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]).applyMatrix4(rm);
              pos[k * 3] = v3.x; pos[k * 3 + 1] = v3.y; pos[k * 3 + 2] = v3.z;
            }
            nrm = null;
            joints = new Uint16Array(pa.count * 4); weights = new Float32Array(pa.count * 4);
            for (let k = 0; k < pa.count; k++) {
              const w = Math.max(0, Math.min(1, wArr[k] ?? 1));
              joints[k * 4] = boneIdx; weights[k * 4] = w;
              joints[k * 4 + 1] = rest; weights[k * 4 + 1] = 1 - w;
            }
            const inv = new Float32Array(32);
            inv.set(rb.elements, 0); inv.set(ID, 16);
            skins.push({ name: sanitizeExportName(o.name, 'Skin') + '_Skin', joints: [boneIdx, rest], inv });
            skinNode = skins.length - 1;
          }

          // Material (satu per objek)
          const hasSlots = !!(o.slots && o.slots.length > 1 && isPolyObj(o) && geo.groups && geo.groups.length);
          const slotMatIdx = [];
          if (hasSlots) {
            o.slots.forEach((sl, k) => {
              slotMatIdx.push(materials.length);
              materials.push(exportMatEntry(sl.pbr, o, uv, sanitizeExportName(o.name, 'Material') + '_' + sanitizeExportName(sl.name, 'Slot')));
            });
          } else {
            materials.push(exportMatEntry(o.pbrMaterial, o, uv, sanitizeExportName(o.name, 'Material') + '_Mat'));
          }
          const prims = [];
          if (hasSlots && idx) {
            // satu primitif per grup material (per slot)
            geo.groups.forEach(gr => {
              const sub = idx.slice(gr.start, gr.start + gr.count);
              if (!sub.length) return;
              const mi = slotMatIdx[gr.materialIndex] !== undefined ? slotMatIdx[gr.materialIndex] : slotMatIdx[0];
              prims.push(weldPrim({ pos, nrm, uv, idx: sub, joints, weights, mat: mi }));
            });
          } else {
            prims.push(weldPrim({ pos, nrm, uv, idx, joints, weights, mat: materials.length - 1 }));
          }
          meshes.push({ name: n.name, prims, srcIndex: i });
          n.mesh = meshes.length - 1;
          if (skinNode !== undefined) n.skin = skinNode;
        });

        // Ubah indeks mesh ke indeks skin/mesh yang berlaku, lalu pastikan node parent valid
        nodes.forEach((n, i) => { if (n.parent === i) n.parent = -1; });
        const anim = buildAnimTracks(idxOf);
        return { nodes, meshes, skins, materials, restIdx, anim };
      }

      // Matriks dunia untuk setiap node (untuk OBJ, STL, USD, DAE)
      function worldMatricesOf(model) {
        const memo = new Array(model.nodes.length);
        const local = (n) => new THREE.Matrix4().compose(
          new THREE.Vector3(...(n.t || [0, 0, 0])),
          new THREE.Quaternion(...(n.r || [0, 0, 0, 1])),
          new THREE.Vector3(...(n.s || [1, 1, 1]))
        );
        const world = (i, depth = 0) => {
          if (memo[i]) return memo[i];
          const n = model.nodes[i];
          const parentM = (n.parent >= 0 && depth < 64) ? world(n.parent, depth + 1) : new THREE.Matrix4();
          memo[i] = new THREE.Matrix4().multiplyMatrices(parentM, local(n));
          return memo[i];
        };
        return model.nodes.map((_, i) => world(i));
      }

      function exportGLTF(binary = true) {
        let data;
        try {
          data = writeGLTF(collectExportModel(), binary);
        } catch (e) {
          console.error(e);
          pendingExport = null;
          showToast('Export gagal: ' + e.message);
          return;
        }
        if (!data || data.byteLength < 64) {
          pendingExport = null;
          showToast('Export gagal: data kosong');
          return;
        }
        downloadBlob(new Blob([data], { type: binary ? 'model/gltf-binary' : 'model/gltf+json' }), binary ? 'blender_scene.glb' : 'blender_scene.gltf');
        showToast(binary ? 'Exported GLB (.glb) + Hierarchy, Skin & Material' : 'Exported glTF (.gltf)');
      }

