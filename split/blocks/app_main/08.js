      function exportFBX() {
        const exportables = state.objects.filter(o => o.visible && !o.isLight);
        if (!exportables.length) { showToast('No object to export'); return; }
        let uid = 1000000;
        const nextUID = () => (++uid);
        const modelNodes = [], geoNodes = [], deformerNodes = [], connections = [], matNodes = [];
        const uidById = new Map();
        exportables.forEach(o => uidById.set(o.id, { modelUID: nextUID(), geoUID: nextUID() }));

        exportables.forEach(o => {
          const { modelUID, geoUID } = uidById.get(o.id);
          const safeName = o.name.replace(/"/g, '_');
          const p = o.mesh.position;
          const r = [THREE.MathUtils.radToDeg(o.mesh.rotation.x), THREE.MathUtils.radToDeg(o.mesh.rotation.y), THREE.MathUtils.radToDeg(o.mesh.rotation.z)];
          const s = o.mesh.scale;
          const nType = o.isArmature ? 'LimbNode' : (o.isEmpty ? 'Null' : 'Mesh');

          modelNodes.push(`\n\tModel: ${modelUID}, "Model::${safeName}", "${nType}" {\n\t\tVersion: 232\n\t\tProperties70:  {\n\t\t\tP: "Lcl Translation", "Lcl Translation", "", "A",${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}\n\t\t\tP: "Lcl Rotation", "Lcl Rotation", "", "A",${r[0].toFixed(5)},${r[1].toFixed(5)},${r[2].toFixed(5)}\n\t\t\tP: "Lcl Scaling", "Lcl Scaling", "", "A",${s.x.toFixed(5)},${s.y.toFixed(5)},${s.z.toFixed(5)}\n\t\t}\n\t}`);
          const parentUID = (o.parentId && uidById.has(o.parentId)) ? uidById.get(o.parentId).modelUID : 0;
          connections.push(`\tC: "OO",${modelUID},${parentUID}`);
          if (!o.isEmpty && !o.isArmature && !o.isLight && o.mesh.geometry && o.pbrMaterial && o.pbrMaterial.color) {
            const matUID = nextUID(); const mc = o.pbrMaterial.color;
            matNodes.push(`\n\tMaterial: ${matUID}, "Material::${safeName}_Mat", "" {\n\t\tVersion: 102\n\t\tShadingModel: "phong"\n\t\tMultiLayer: 0\n\t\tProperties70:  {\n\t\t\tP: "DiffuseColor", "Color", "", "A",${mc.r.toFixed(5)},${mc.g.toFixed(5)},${mc.b.toFixed(5)}\n\t\t}\n\t}`);
            connections.push(`\tC: "OO",${matUID},${modelUID}`);
          }

          if (!o.isEmpty && !o.isArmature && o.mesh.geometry) {
            const fgeo = nonIndexedOf(o.mesh.geometry);
            const pAttr = fgeo.attributes.position;
            const uvAttr = fgeo.attributes.uv;
            const verts = [], polyIdx = [], uvs = [], uvIdx = [];
            for (let i = 0; i < pAttr.count; i++) {
              verts.push(pAttr.getX(i).toFixed(5), pAttr.getY(i).toFixed(5), pAttr.getZ(i).toFixed(5));
              uvs.push(uvAttr ? uvAttr.getX(i).toFixed(5) : '0', uvAttr ? uvAttr.getY(i).toFixed(5) : '0');
              uvIdx.push(i);
              polyIdx.push(i % 3 === 2 ? (-i - 1) : i);
            }
            geoNodes.push(`\n\tGeometry: ${geoUID}, "Geometry::${safeName}_Geo", "Mesh" {\n\t\tVertices: *${verts.length} {\n\t\t\ta: ${verts.join(',')}\n\t\t}\n\t\tPolygonVertexIndex: *${polyIdx.length} {\n\t\t\ta: ${polyIdx.join(',')}\n\t\t}\n\t\tLayerElementUV: 0 {\n\t\t\tVersion: 101\n\t\t\tName: "UVMap"\n\t\t\tMappingInformationType: "ByPolygonVertex"\n\t\t\tReferenceInformationType: "IndexToDirect"\n\t\t\tUV: *${uvs.length} {\n\t\t\t\ta: ${uvs.join(',')}\n\t\t\t}\n\t\t\tUVIndex: *${uvIdx.length} {\n\t\t\t\ta: ${uvIdx.join(',')}\n\t\t\t}\n\t\t}\n\t}`);
            connections.push(`\tC: "OO",${geoUID},${modelUID}`);

            if (o.skin) {
              // Mesh ber-skin (glTF/FBX impor): satu Skin deformer dengan satu Cluster per tulang
              const sk = o.skin;
              const srcIndex = o.mesh.geometry.index ? o.mesh.geometry.index.array : null;
              const perJoint = sk.jointObjs.map(() => ({ idx: [], w: [] }));
              for (let i = 0; i < pAttr.count; i++) {
                const src = srcIndex ? srcIndex[i] : i;
                for (let k = 0; k < 4; k++) {
                  const j = sk.indices[src * 4 + k], w = sk.weights[src * 4 + k];
                  if (w > 0 && j < perJoint.length) { perJoint[j].idx.push(i); perJoint[j].w.push(w); }
                }
              }
              const skinUID = nextUID();
              const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1].join(',');
              deformerNodes.push(`\n\tDeformer: ${skinUID}, "Deformer::${safeName}_Skin", "Skin" {\n\t\tVersion: 101\n\t\tLink_DeformAcrossNURBS: 0\n\t}`);
              connections.push(`\tC: "OO",${skinUID},${geoUID}`);
              sk.jointObjs.forEach((jo, j) => {
                if (!jo || !uidById.has(jo.id)) return;
                const clusterUID = nextUID();
                const boneUID = uidById.get(jo.id).modelUID;
                const inv = sk.inverseBinds[j].clone().invert().elements; // transform link = bind world tulang
                const cl = perJoint[j];
                deformerNodes.push(`\n\tDeformer: ${clusterUID}, "SubDeformer::${safeName}_${jo.name || j}", "Cluster" {\n\t\tVersion: 100\n\t\tIndexes: *${cl.idx.length} {\n\t\t\ta: ${cl.idx.join(',')}\n\t\t}\n\t\tWeights: *${cl.w.length} {\n\t\t\ta: ${cl.w.map(x => x.toFixed(6)).join(',')}\n\t\t}\n\t\tTransform: *16 {\n\t\t\ta: ${identity}\n\t\t}\n\t\tTransformLink: *16 {\n\t\t\ta: ${inv.join(',')}\n\t\t}\n\t}`);
                connections.push(`\tC: "OO",${clusterUID},${skinUID}`);
                connections.push(`\tC: "OO",${boneUID},${clusterUID}`);
              });
            } else if (o.rigging && o.rigging.armatureId && uidById.has(o.rigging.armatureId)) {
              const skinUID = nextUID(), clusterUID = nextUID();
              const boneUID = uidById.get(o.rigging.armatureId).modelUID;
              const vg = o.meshData.vertexGroups[0];
              const wRaw = (vg && vg.weights) ? vg.weights : null;
              const wArr = wRaw
                ? (o.mesh.geometry.index ? Array.from(o.mesh.geometry.index.array, ix => wRaw[ix]) : wRaw)
                : new Array(pAttr.count).fill(1.0);
              const idxArr = wArr.map((_, idx) => idx);
              deformerNodes.push(`\n\tDeformer: ${skinUID}, "Deformer::${safeName}_Skin", "Skin" {\n\t\tVersion: 101\n\t}\n\tDeformer: ${clusterUID}, "SubDeformer::${safeName}_Cluster", "Cluster" {\n\t\tVersion: 100\n\t\tIndexes: *${idxArr.length} {\n\t\t\ta: ${idxArr.join(',')}\n\t\t}\n\t\tWeights: *${wArr.length} {\n\t\t\ta: ${wArr.map(v => Number(v).toFixed(4)).join(',')}\n\t\t}\n\t}`);
              connections.push(`\tC: "OO",${skinUID},${geoUID}`);
              connections.push(`\tC: "OO",${clusterUID},${skinUID}`);
              connections.push(`\tC: "OO",${boneUID},${clusterUID}`);
            }
          }
        });

        const fbxStr = `; FBX 7.4.0 project file\nFBXHeaderExtension:  {\n\tFBXHeaderVersion: 1003\n\tFBXVersion: 7400\n\tCreator: "Blender 5.0+ Web Studio"\n}\nObjects:  {${geoNodes.join('')}${modelNodes.join('')}${matNodes.join('')}${deformerNodes.join('')}\n}\nConnections:  {\n${connections.join('\n')}\n}\n`;
        downloadBlob(new Blob([fbxStr], { type: 'application/octet-stream' }), 'blender_scene.fbx');
        showToast('Exported FBX 7.4 (.fbx) + UV + Rigging & Weights');
      }

      // Helper: iterasi mesh model dengan matriks dunia (rest-pose untuk mesh ber-skin)
      function forEachWorldPrim(model, fn) {
        const W = worldMatricesOf(model);
        const N = new THREE.Matrix3();
        model.nodes.forEach((n, i) => {
          if (n.mesh === undefined) return;
          const m = model.meshes[n.mesh];
          const M = W[i];
          N.getNormalMatrix(M);
          m.prims.forEach(p => {
            const cnt = p.pos.length / 3;
            const pos = new Float32Array(p.pos.length), nrm = new Float32Array(p.pos.length);
            const v = new THREE.Vector3(), nv = new THREE.Vector3();
            const srcN = p.nrm && p.nrm.length === p.pos.length ? p.nrm : computeNormalsFlat(p.pos, p.idx);
            for (let k = 0; k < cnt; k++) {
              v.set(p.pos[k * 3], p.pos[k * 3 + 1], p.pos[k * 3 + 2]).applyMatrix4(M);
              pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
              nv.set(srcN[k * 3], srcN[k * 3 + 1], srcN[k * 3 + 2]).applyMatrix3(N).normalize();
              nrm[k * 3] = nv.x; nrm[k * 3 + 1] = nv.y; nrm[k * 3 + 2] = nv.z;
            }
            const tris = p.idx ? p.idx.length / 3 : cnt / 3;
            const tri = new Uint32Array(tris * 3);
            for (let t = 0; t < tris * 3; t++) tri[t] = p.idx ? p.idx[t] : t;
            fn({ name: n.name, pos, nrm, uv: p.uv, tri, mat: p.mat, skinned: n.skin !== undefined });
          });
        });
      }

      function exportWavefrontOBJ() {
        const model = collectExportModel();
        let out = '# Blender Web Studio OBJ Export\n', vOff = 1, nOff = 1, tOff = 1;
        forEachWorldPrim(model, (p) => {
          const cnt = p.pos.length / 3;
          out += `o ${p.name}\n`;
          for (let k = 0; k < cnt; k++) out += `v ${p.pos[k * 3].toFixed(6)} ${p.pos[k * 3 + 1].toFixed(6)} ${p.pos[k * 3 + 2].toFixed(6)}\n`;
          for (let k = 0; k < cnt; k++) out += `vn ${p.nrm[k * 3].toFixed(6)} ${p.nrm[k * 3 + 1].toFixed(6)} ${p.nrm[k * 3 + 2].toFixed(6)}\n`;
          const hasUV = p.uv && p.uv.length === cnt * 2;
          if (hasUV) for (let k = 0; k < cnt; k++) out += `vt ${p.uv[k * 2].toFixed(6)} ${(1 - p.uv[k * 2 + 1]).toFixed(6)}\n`;
          for (let t = 0; t < p.tri.length; t += 3) {
            const f = [p.tri[t], p.tri[t + 1], p.tri[t + 2]].map(v => hasUV
              ? `${vOff + v}/${tOff + v}/${nOff + v}`
              : `${vOff + v}//${nOff + v}`);
            out += `f ${f.join(' ')}\n`;
          }
          vOff += cnt; nOff += cnt; if (hasUV) tOff += cnt;
        });
        downloadBlob(new Blob([out], { type: 'application/octet-stream' }), 'blender_scene.obj');
        showToast('Exported Wavefront OBJ (.obj)');
      }

      function exportSTL() {
        const model = collectExportModel();
        const parts = [];
        forEachWorldPrim(model, (p) => {
          for (let t = 0; t < p.tri.length; t += 3) {
            const a = p.tri[t] * 3, b = p.tri[t + 1] * 3, c = p.tri[t + 2] * 3;
            const P = p.pos;
            const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
            const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
            parts.push(`  facet normal ${nx.toFixed(6)} ${ny.toFixed(6)} ${nz.toFixed(6)}\n    outer loop\n`);
            [a, b, c].forEach(k => parts.push(`      vertex ${P[k].toFixed(6)} ${P[k + 1].toFixed(6)} ${P[k + 2].toFixed(6)}\n`));
            parts.push('    endloop\n  endfacet\n');
          }
        });
        const out = 'solid BlenderScene\n' + parts.join('') + 'endsolid BlenderScene\n';
        downloadBlob(new Blob([out], { type: 'application/octet-stream' }), 'blender_scene.stl');
        showToast('Exported STL (.stl)');
      }

      function exportUSDA() {
        const model = collectExportModel();
        const W = worldMatricesOf(model);
        const usd = (s) => sanitizeExportName(s, 'Node').replace(/[^A-Za-z0-9_]/g, '_');
        const kids = model.nodes.map(() => []);
        const roots = [];
        model.nodes.forEach((n, i) => (n.parent >= 0 ? kids[n.parent] : roots).push(i));
        const mesh = (p) => {
          const cnt = p.pos.length / 3;
          const tri = p.idx ? Array.from(p.idx) : Array.from({ length: cnt }, (_, k) => k);
          const tris = tri.length / 3;
          const N = (p.nrm && p.nrm.length === p.pos.length) ? p.nrm : computeNormalsFlat(p.pos, p.idx);
          const pts = [], nrm = [];
          for (let k = 0; k < cnt; k++) pts.push(`(${p.pos[k * 3]}, ${p.pos[k * 3 + 1]}, ${p.pos[k * 3 + 2]})`);
          for (let k = 0; k < cnt; k++) nrm.push(`(${N[k * 3]}, ${N[k * 3 + 1]}, ${N[k * 3 + 2]})`);
          return `        def Mesh "${usd(p.name)}_mesh" {\n` +
            `          point3f[] points = [${pts.join(', ')}]\n` +
            `          int[] faceVertexCounts = [${new Array(tris).fill(3).join(', ')}]\n` +
            `          int[] faceVertexIndices = [${tri.join(', ')}]\n` +
            `          normal3f[] normals = [${nrm.join(', ')}] (\n            interpolation = "vertex"\n          )\n` +
            `          uniform token subdivisionScheme = "none"\n        }\n`;
        };
        const writeNode = (i, depth) => {
          const n = model.nodes[i];
          const pad = '    '.repeat(depth + 1);
          // Xform lokal memakai matriks TRS; mesh diletakkan di dalam node
          const M = new THREE.Matrix4().compose(new THREE.Vector3(...(n.t || [0,0,0])), new THREE.Quaternion(...(n.r || [0,0,0,1])), new THREE.Vector3(...(n.s || [1,1,1])));
          const e = M.elements;
          // USD memakai row-major; three.js column-major -> transpos
          const rows = [0,4,8,12, 1,5,9,13, 2,6,10,14, 3,7,11,15].map(k => e[k]);
          let s = `${pad}def Xform "${usd(n.name)}" {\n`;
          s += `${pad}    matrix4d xformOp:transform = ((${rows.slice(0,4).join(', ')}), (${rows.slice(4,8).join(', ')}), (${rows.slice(8,12).join(', ')}), (${rows.slice(12,16).join(', ')}))\n`;
          s += `${pad}    uniform token[] xformOpOrder = ["xformOp:transform"]\n`;
          if (n.mesh !== undefined) model.meshes[n.mesh].prims.forEach(p => { s += mesh(Object.assign({ name: n.name }, p)).replace(/^/gm, '    '.repeat(depth + 1)); });
          kids[i].forEach(c => { s += writeNode(c, depth + 1); });
          s += `${pad}}\n`;
          return s;
        };
        let out = '#usda 1.0\n(\n    defaultPrim = "World"\n    upAxis = "Y"\n    metersPerUnit = 1\n)\n\ndef Xform "World"\n{\n';
        roots.forEach(r => { out += writeNode(r, 0); });
        out += '}\n';
        downloadBlob(new Blob([out], { type: 'application/octet-stream' }), 'blender_scene.usda');
        showToast('Exported USD (.usda)');
      }

      function exportColladaDAE() {
        const model = collectExportModel();
        const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const geoId = (i, pi) => `geom_${i}_${pi}`;
        let lib = '';
        model.meshes.forEach((m, mi) => {
          m.prims.forEach((p, pi) => {
            const id = geoId(mi, pi), cnt = p.pos.length / 3;
            const idx = p.idx ? p.idx : Uint32Array.from({ length: cnt }, (_, k) => k);
            const tris = idx.length / 3;
            const hasUV = p.uv && p.uv.length === cnt * 2;
            const posStr = Array.from(p.pos).join(' ');
            const nrmSrc = p.nrm && p.nrm.length === p.pos.length ? p.nrm : computeNormalsFlat(p.pos, p.idx);
            const nrmStr = Array.from(nrmSrc).join(' ');
            let src = `<source id="${id}-pos"><float_array id="${id}-pos-arr" count="${cnt * 3}">${posStr}</float_array><technique_common><accessor source="#${id}-pos-arr" count="${cnt}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`;
            src += `<source id="${id}-nrm"><float_array id="${id}-nrm-arr" count="${cnt * 3}">${nrmStr}</float_array><technique_common><accessor source="#${id}-nrm-arr" count="${cnt}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`;
            let inputs = `<input semantic="VERTEX" source="#${id}-verts" offset="0"/><input semantic="NORMAL" source="#${id}-nrm" offset="1"/>`;
            if (hasUV) {
              src += `<source id="${id}-uv"><float_array id="${id}-uv-arr" count="${cnt * 2}">${Array.from(p.uv).join(' ')}</float_array><technique_common><accessor source="#${id}-uv-arr" count="${cnt}" stride="2"><param name="S" type="float"/><param name="T" type="float"/></accessor></technique_common></source>`;
              inputs += `<input semantic="TEXCOORD" source="#${id}-uv" offset="2" set="0"/>`;
            }
            const stride = hasUV ? 3 : 2;
            const pArr = [];
            for (let t = 0; t < tris * 3; t++) { const v = idx[t]; pArr.push(v, v); if (hasUV) pArr.push(v); }
            lib += `<geometry id="${id}" name="${esc(m.name)}"><mesh>${src}<vertices id="${id}-verts"><input semantic="POSITION" source="#${id}-pos"/></vertices>` +
              `<triangles count="${tris}"${p.mat !== undefined ? ` material="mat${p.mat}"` : ''}>${inputs}<p>${pArr.join(' ')}</p></triangles></mesh></geometry>`;
            void stride;
          });
        });

        const W = [];
        const sceneNode = (i) => {
          const n = model.nodes[i];
          const M = new THREE.Matrix4().compose(new THREE.Vector3(...(n.t || [0,0,0])), new THREE.Quaternion(...(n.r || [0,0,0,1])), new THREE.Vector3(...(n.s || [1,1,1])));
          const e = M.elements;
          const row = [0,4,8,12, 1,5,9,13, 2,6,10,14, 3,7,11,15].map(k => e[k]).join(' ');
          const sid = 'n_' + i + '_' + sanitizeExportName(n.name, 'node');
          let s = `<node id="${sid}" name="${esc(n.name)}" sid="${sid}" type="NODE"><matrix sid="transform">${row}</matrix>`;
          if (n.mesh !== undefined) {
            model.meshes[n.mesh].prims.forEach((p, pi) => {
              s += `<instance_geometry url="#geom_${n.mesh}_${pi}"/>`;
            });
          }
          model.nodes.forEach((c, ci) => { if (c.parent === i) s += sceneNode(ci); });
          return s + '</node>';
        };
        let roots = '';
        model.nodes.forEach((n, i) => { if (n.parent < 0) roots += sceneNode(i); });
        const out = '<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">' +
          '<asset><up_axis>Y_UP</up_axis></asset>' +
          `<library_geometries>${lib}</library_geometries>` +
          `<library_visual_scenes><visual_scene id="Scene" name="Scene">${roots}</visual_scene></library_visual_scenes>` +
          '<scene><instance_visual_scene url="#Scene"/></scene></COLLADA>';
        downloadBlob(new Blob([out], { type: 'application/xml' }), 'blender_scene.dae');
        showToast('Exported Collada (.dae)');
      }

      function saveProjectJSON() {
        downloadBlob(new Blob([captureSceneSnapshot()], { type: 'application/json' }), 'project.blend.json');
        showToast('Saved Project (.blend.json) + Rigging & Weights');
      }

      function nodeHasMeshDescendant(node) {
        let found = false;
        node.traverse(c => { if ((c.isMesh && c.geometry) || c.isBone) found = true; });
        return found;
      }

      function importLoadedGroupWithTransforms(rootGroup, fallbackName = 'Imported') {
        pushHistory('Import');
        const nodesToImport = [];
        rootGroup.traverse(child => {
          if (child === rootGroup) return;
          if (child.isBone && child.name === 'RestPose') return;
          // Node kosong berdiri sendiri (bukan bone, bukan mesh) juga diimpor sebagai empty, seperti di Blender
          const plainEmpty = child.isObject3D && !child.isBone && !child.isMesh && !child.isCamera && !child.isLight;
          if ((child.isMesh && child.geometry) || child.isBone || (child.userData && (child.userData.blenderIsArmature || child.userData.blenderKind)) || nodeHasMeshDescendant(child) || plainEmpty) {
            nodesToImport.push(child);
          }
        });

        if (!nodesToImport.length) {
          showToast('File tidak memiliki geometri mesh');
          return;
        }

        const nodeToCreated = new Map();
        const boneByName = new Map();
        const dedupNodes = new Set(); // salinan tulang dari FBXLoader (satu per skin): induknya tidak boleh menimpa tulang asli
        nodesToImport.forEach((node, idx) => {
          const isMeshNode = Boolean(node.isMesh && node.geometry);
          const isBoneNode = Boolean(node.isBone || (node.userData && node.userData.blenderIsArmature));
          if (isBoneNode && boneByName.has(node.name)) { nodeToCreated.set(node, boneByName.get(node.name)); dedupNodes.add(node); return; }
          let clonedGeo = null;
          let colorHex = '#cccccc';

          if (isMeshNode) {
            clonedGeo = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
            if (!clonedGeo.attributes.uv) computeBoxUVs(clonedGeo);
            if (!clonedGeo.attributes.normal) clonedGeo.computeVertexNormals();
            const mat = Array.isArray(node.material) ? node.material[0] : node.material;
            if (mat && mat.color) colorHex = '#' + mat.color.getHexString();
          }

          const bKind = node.userData && node.userData.blenderKind;
          const lampKind = node.userData && node.userData.lamp ? node.userData.lamp.kind : 0;
          const objType = isMeshNode ? 'imported' : (isBoneNode ? 'armature'
            : (bKind === 'camera' ? 'camera' : (bKind === 'light' ? (lampKind === 2 ? 'spotlight' : 'light') : 'empty')));
          const created = createMeshObject(
            objType,
            { x: 0, y: 0, z: 0 },
            true,
            clonedGeo,
            node.name || `${fallbackName}_${idx + 1}`,
            colorHex,
            !(clonedGeo && clonedGeo.attributes.skinIndex)
          );

          created.mesh.position.copy(node.position);
          created.mesh.quaternion.copy(node.quaternion);
          created.mesh.scale.copy(node.scale);
          if (isMeshNode && clonedGeo && clonedGeo.attributes.normal) setObjShadeSmooth(created, true);

          if (isMeshNode && clonedGeo) {
            const swAttr = clonedGeo.attributes.skinWeight;
            if (swAttr) {
              const restoredW = [];
              for (let i = 0; i < swAttr.count; i++) restoredW.push(swAttr.getX(i));
              created.meshData.vertexGroups[0].weights = restoredW;
            } else if (node.userData && Array.isArray(node.userData.blenderWeights)) {
              created.meshData.vertexGroups[0].weights = node.userData.blenderWeights;
            }
          }
          if (bKind === 'camera') { created.camera = Object.assign(defaultCameraData(), node.userData.camera || {}); updateCameraGizmo(created); }
          if (bKind === 'light' && node.userData.lamp) applyLampData(created, node.userData.lamp);
          nodeToCreated.set(node, created);
          if (isBoneNode && !boneByName.has(node.name)) boneByName.set(node.name, created);
        if (node.userData && (node.userData.blenderKind === 'camera' || node.userData.blenderKind === 'light')) created.blendFrame = true;
        });

        nodesToImport.forEach(node => {
          if (dedupNodes.has(node)) return;
          const created = nodeToCreated.get(node);
          if (node.parent && nodeToCreated.has(node.parent)) {
            const parentCreated = nodeToCreated.get(node.parent);
            if (parentCreated === created) return; // jangan jadi induk diri sendiri
            parentCreated.mesh.add(created.mesh);
            created.parentId = parentCreated.id;
          }
        });

        // Mesh ber-skin: simpan data skin (hingga 4 tulang per vertex)
        let skinErr = null;
        try {
        nodesToImport.forEach(node => {
          if (!node.isSkinnedMesh || !node.skeleton || !node.skeleton.bones.length) return;
          const created = nodeToCreated.get(node);
          if (!created) return;

          const bones = node.skeleton.bones;
          const jointObjs = bones.map(b => nodeToCreated.get(b) || null); // RestPose/tidak diimpor = null (identitas)
          const inverseBinds = bones.map((b, j) => {
            const m = node.skeleton.boneInverses && node.skeleton.boneInverses[j];
            return m ? m.clone() : new THREE.Matrix4();
          });

          const g = created.mesh.geometry;
          const sIdx = g.attributes.skinIndex, sWgt = g.attributes.skinWeight;
          if (!sIdx || !sWgt) return;
          // Three.js r128 tidak punya getComponent, jadi baca langsung dari array (itemSize 4)
          const n = g.attributes.position.count;
          const indices = new Uint16Array(n * 4), weights = new Float32Array(n * 4);
          const sIdxArr = sIdx.array, sWgtArr = sWgt.array;
          for (let i = 0; i < n * 4; i++) {
            indices[i] = sIdxArr[i];
            weights[i] = sWgtArr[i];
          }
          created.skin = buildSkinRuntime(jointObjs, inverseBinds, indices, weights);
          // Bobot awal per sudut segitiga. Bangun ulang model polygon dengan skin, supaya bobot jadi per vertex GPU
          // (kalau tidak, undo memasang bobot ke vertex yang salah dan mesh lain ikut tulang)
          created.poly = null;
          created.polyGeoId = null;
          getPoly(created);

          // glTF mengabaikan transform node mesh ber-skin, jadi dibuat identitas di ruang scene
          scene.attach(created.mesh);
          created.mesh.position.set(0, 0, 0);
          created.mesh.quaternion.identity();
          created.mesh.scale.set(1, 1, 1);
          created.parentId = null;
        });
        } catch (e) { skinErr = e; console.error(e); }

        try {
          nodeToCreated.forEach(created => {
            if (created.isArmature) {
              const childBone = state.objects.find(c => c.parentId === created.id && c.isArmature);
              let len = 0.12, dir = null;
              if (childBone) { dir = childBone.mesh.position.clone(); len = dir.length(); }
              created.mesh.geometry.dispose();
              created.mesh.geometry = buildBoneGeometry(len, dir);
            } else if (created.isEmpty && !created.isCamera) {
              created.mesh.material.visible = false;
              created.mesh.children.forEach(c => { if (c.type === 'AxesHelper') c.visible = false; });
            }
          });
        } catch (e) { console.error(e); }

        updateOutliner();
        const skinObjs = state.objects.filter(o => o.skin);
        const jointsLinked = skinObjs.reduce((a, o) => a + o.skin.jointObjs.filter(Boolean).length, 0);
        const jointsTotal = skinObjs.reduce((a, o) => a + o.skin.jointObjs.length, 0);
        const skinMsg = (skinErr ? 'SKIN ERROR: ' + skinErr.message : `Skin: ${skinObjs.length} mesh, joint terhubung ${jointsLinked}/${jointsTotal}`);
        showToast(`Imported ${nodesToImport.length} node(s). ${skinMsg}`);
      }

      // ===== dekoder zstd (fzstd, MIT) =====
      !function(f){typeof module!='undefined'&&typeof exports=='object'?module.exports=f():typeof define!='undefined'&&define.amd?define(['fzstd',f]):(typeof self!='undefined'?self:this).fzstd=f()}(function(){var _e={};"use strict";var r=ArrayBuffer,t=Uint8Array,e=Uint16Array,n=Int16Array,a=Uint32Array,s=Int32Array,i=function(r,e,n){if(t.prototype.slice)return t.prototype.slice.call(r,e,n);(null==e||e<0)&&(e=0),(null==n||n>r.length)&&(n=r.length);var a=new t(n-e);return a.set(r.subarray(e,n)),a},o=function(r,e,n,a){if(t.prototype.fill)return t.prototype.fill.call(r,e,n,a);for((null==n||n<0)&&(n=0),(null==a||a>r.length)&&(a=r.length);n<a;++n)r[n]=e;return r},u=function(r,e,n,a){if(t.prototype.copyWithin)return t.prototype.copyWithin.call(r,e,n,a);for((null==n||n<0)&&(n=0),(null==a||a>r.length)&&(a=r.length);n<a;)r[e++]=r[n++]};_e.ZstdErrorCode={InvalidData:0,WindowSizeTooLarge:1,InvalidBlockType:2,FSEAccuracyTooHigh:3,DistanceTooFarBack:4,UnexpectedEOF:5};var h=["invalid zstd data","window size too large (>2046MB)","invalid block type","FSE accuracy too high","match distance too far back","unexpected EOF"],f=function(r,t,e){var n=Error(t||h[r]);if(n.code=r,Error.captureStackTrace&&Error.captureStackTrace(n,f),!e)throw n;return n},l=function(r,t,e){for(var n=0,a=0;n<e;++n)a|=r[t++]<<(n<<3);return a},v=function(r,t){return(r[t]|r[t+1]<<8|r[t+2]<<16|r[t+3]<<24)>>>0},c=function(r,e){var n=r[0]|r[1]<<8|r[2]<<16;if(3126568==n&&253==r[3]){var a=r[4],i=a>>5&1,o=a>>2&1,u=3&a,h=a>>6;8&a&&f(0);var c=6-i,b=3==u?4:u,y=l(r,c,b),p=h?1<<h:i,w=l(r,c+=b,p)+(1==h&&256),g=w;if(!i){var d=1<<10+(r[5]>>3);g=d+(d>>3)*(7&r[5])}g>2145386496&&f(1);var m=new t((1==e?w||g:e?0:g)+12);return m[0]=1,m[4]=4,m[8]=8,{b:c+p,y:0,l:0,d:y,w:e&&1!=e?e:m.subarray(12),e:g,o:new s(m.buffer,0,3),u:w,c:o,m:Math.min(131072,g)}}if(25481893==(n>>4|r[3]<<20))return v(r,4)+8;f(0)},b=function(r){for(var t=0;1<<t<=r;++t);return t-1},y=function(a,s,i){var o=4+(s<<3),u=5+(15&a[s]);u>i&&f(3);for(var h=1<<u,l=h,v=-1,c=-1,y=-1,p=h,w=new r(512+(h<<2)),g=new n(w,0,256),d=new e(w,0,256),m=new e(w,512,h),z=512+(h<<1),E=new t(w,z,h),k=new t(w,z+h);v<255&&l>0;){var A=b(l+1),T=o>>3,x=(1<<A+1)-1,F=(a[T]|a[T+1]<<8|a[T+2]<<16)>>(7&o)&x,S=(1<<A)-1,B=x-l-1,I=F&S;if(I<B?(o+=A,F=I):(o+=A+1,F>S&&(F-=B)),g[++v]=--F,-1==F?(l+=F,E[--p]=v):l-=F,!F)do{var U=o>>3;c=(a[U]|a[U+1]<<8)>>(7&o)&3,o+=2,v+=c}while(3==c)}(v>255||l)&&f(0);for(var D=0,M=(h>>1)+(h>>3)+3,W=h-1,O=0;O<=v;++O){var j=g[O];if(j<1)d[O]=-j;else for(y=0;y<j;++y){E[D]=O;do{D=D+M&W}while(D>=p)}}for(D&&f(0),y=0;y<h;++y){var C=d[E[y]]++,H=k[y]=u-b(C);m[y]=(C<<H)-h}return[o+7>>3,{b:u,s:E,n:k,t:m}]},p=function(r,n){var a=0,s=-1,i=new t(292),u=r[n],h=i.subarray(0,256),l=i.subarray(256,268),v=new e(i.buffer,268);if(u<128){var c=y(r,n+1,6),p=c[1],w=c[0]<<3,g=r[n+=u];g||f(0);for(var d=0,m=0,z=p.b,E=z,k=(++n<<3)-8+b(g);!((k-=z)<w);){var A=k>>3;if(h[++s]=p.s[d+=(r[A]|r[A+1]<<8)>>(7&k)&(1<<z)-1],(k-=E)<w)break;h[++s]=p.s[m+=(r[A=k>>3]|r[A+1]<<8)>>(7&k)&(1<<E)-1],z=p.n[d],d=p.t[d],E=p.n[m],m=p.t[m]}++s>255&&f(0)}else{for(s=u-127;a<s;a+=2){var T=r[++n];h[a]=T>>4,h[a+1]=15&T}++n}var x=0;for(a=0;a<s;++a)(I=h[a])>11&&f(0),x+=I&&1<<I-1;var F=b(x)+1,S=1<<F,B=S-x;for(B&B-1&&f(0),h[s++]=b(B)+1,a=0;a<s;++a){var I;++l[h[a]=(I=h[a])&&F+1-I]}var U=new t(S<<1),D=U.subarray(0,S),M=U.subarray(S);for(v[F]=0,a=F;a>0;--a){var W=v[a];o(M,a,W,v[a-1]=W+l[a]*(1<<F-a))}for(v[0]!=S&&f(0),a=0;a<s;++a){var O=h[a];if(O){var j=v[O];o(D,a,j,v[O]=j+(1<<F-O))}}return[n,{n:M,b:F,s:D}]},w=y(new t([81,16,99,140,49,198,24,99,12,33,196,24,99,102,102,134,70,146,4]),0,6)[1],g=y(new t([33,20,196,24,99,140,33,132,16,66,8,33,132,16,66,8,33,68,68,68,68,68,68,68,68,36,9]),0,6)[1],d=y(new t([32,132,16,66,102,70,68,68,68,68,36,73,2]),0,5)[1],m=function(r,t){for(var e=r.length,n=new s(e),a=0;a<e;++a)n[a]=t,t+=1<<r[a];return n},z=new t(new s([0,0,0,0,16843009,50528770,134678020,202050057,269422093]).buffer,0,36),E=m(z,0),k=new t(new s([0,0,0,0,0,0,0,0,16843009,50528770,117769220,185207048,252579084,16]).buffer,0,53),A=m(k,3),T=function(r,t,e){var n=r.length,a=t.length,s=r[n-1],i=(1<<e.b)-1,o=-e.b;s||f(0);for(var u=0,h=e.b,l=(n<<3)-8+b(s)-h,v=-1;l>o&&v<a;){var c=l>>3;t[++v]=e.s[u=(u<<h|(r[c]|r[c+1]<<8|r[c+2]<<16)>>(7&l))&i],l-=h=e.n[u]}l==o&&v+1==a||f(0)},x=function(r,t,e){var n=6,a=t.length+3>>2,s=a<<1,i=a+s;T(r.subarray(n,n+=r[0]|r[1]<<8),t.subarray(0,a),e),T(r.subarray(n,n+=r[2]|r[3]<<8),t.subarray(a,s),e),T(r.subarray(n,n+=r[4]|r[5]<<8),t.subarray(s,i),e),T(r.subarray(n),t.subarray(i),e)},F=function(r,n,a){var s,u=n.b,h=r[u],l=h>>1&3;n.l=1&h;var v=h>>3|r[u+1]<<5|r[u+2]<<13,c=(u+=3)+v;if(1==l){if(u>=r.length)return;return n.b=u+1,a?(o(a,r[u],n.y,n.y+=v),a):o(new t(v),r[u])}if(!(c>r.length)){if(0==l)return n.b=c,a?(a.set(r.subarray(u,c),n.y),n.y+=v,a):i(r,u,c);if(2==l){var m=r[u],F=3&m,S=m>>2&3,B=m>>4,I=0,U=0;F<2?1&S?B|=r[++u]<<4|(2&S&&r[++u]<<12):B=m>>3:(U=S,S<2?(B|=(63&r[++u])<<4,I=r[u]>>6|r[++u]<<2):2==S?(B|=r[++u]<<4|(3&r[++u])<<12,I=r[u]>>2|r[++u]<<6):(B|=r[++u]<<4|(63&r[++u])<<12,I=r[u]>>6|r[++u]<<2|r[++u]<<10)),++u;var D=a?a.subarray(n.y,n.y+n.m):new t(n.m),M=D.length-B;if(0==F)D.set(r.subarray(u,u+=B),M);else if(1==F)o(D,r[u++],M);else{var W=n.h;if(2==F){var O=p(r,u);I+=u-(u=O[0]),n.h=W=O[1]}else W||f(0);(U?x:T)(r.subarray(u,u+=I),D.subarray(M),W)}var j=r[u++];if(j){255==j?j=32512+(r[u++]|r[u++]<<8):j>127&&(j=j-128<<8|r[u++]);var C=r[u++];3&C&&f(0);for(var H=[g,d,w],L=2;L>-1;--L){var Z=C>>2+(L<<1)&3;if(1==Z){var q=new t([0,0,r[u++]]);H[L]={s:q.subarray(2,3),n:q.subarray(0,1),t:new e(q.buffer,0,1),b:0}}else 2==Z?(u=(s=y(r,u,9-(1&L)))[0],H[L]=s[1]):3==Z&&(n.t||f(0),H[L]=n.t[L])}var G=n.t=H,J=G[0],K=G[1],N=G[2],P=r[c-1];P||f(0);var Q=(c<<3)-8+b(P)-N.b,R=Q>>3,V=0,X=(r[R]|r[R+1]<<8)>>(7&Q)&(1<<N.b)-1,Y=(r[R=(Q-=K.b)>>3]|r[R+1]<<8)>>(7&Q)&(1<<K.b)-1,$=(r[R=(Q-=J.b)>>3]|r[R+1]<<8)>>(7&Q)&(1<<J.b)-1;for(++j;--j;){var _=N.s[X],rr=N.n[X],tr=J.s[$],er=J.n[$],nr=K.s[Y],ar=K.n[Y],sr=1<<nr,ir=sr+((r[R=(Q-=nr)>>3]|r[R+1]<<8|r[R+2]<<16|r[R+3]<<24)>>>(7&Q)&sr-1);R=(Q-=k[tr])>>3;var or=A[tr]+((r[R]|r[R+1]<<8|r[R+2]<<16)>>(7&Q)&(1<<k[tr])-1);R=(Q-=z[_])>>3;var ur=E[_]+((r[R]|r[R+1]<<8|r[R+2]<<16)>>(7&Q)&(1<<z[_])-1);if(R=(Q-=rr)>>3,X=N.t[X]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<rr)-1),R=(Q-=er)>>3,$=J.t[$]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<er)-1),R=(Q-=ar)>>3,Y=K.t[Y]+((r[R]|r[R+1]<<8)>>(7&Q)&(1<<ar)-1),ir>3)n.o[2]=n.o[1],n.o[1]=n.o[0],n.o[0]=ir-=3;else{var hr=ir-(0!=ur);hr?(ir=3==hr?n.o[0]-1:n.o[hr],hr>1&&(n.o[2]=n.o[1]),n.o[1]=n.o[0],n.o[0]=ir):ir=n.o[0]}for(L=0;L<ur;++L)D[V+L]=D[M+L];M+=ur;var fr=(V+=ur)-ir;if(fr<0){var lr=-fr,vr=n.e+fr;for(lr>or&&(lr=or),L=0;L<lr;++L)D[V+L]=n.w[vr+L];V+=lr,or-=lr,fr=0}for(L=0;L<or;++L)D[V+L]=D[fr+L];V+=or}if(V!=M)for(;M<D.length;)D[V++]=D[M++];else V=D.length;a?n.y+=V:D=i(D,0,V)}else if(a){if(n.y+=B,M)for(L=0;L<B;++L)D[L]=D[M+L]}else M&&(D=i(D,M));return n.b=c,D}f(2)}},S=function(r,e){if(1==r.length)return r[0];for(var n=new t(e),a=0,s=0;a<r.length;++a){var i=r[a];n.set(i,s),s+=i.length}return n};function B(r,t){for(var e=[],n=+!t,a=0,s=0;r.length;){var i=c(r,n||t);if("object"==typeof i){for(n?(t=null,i.w.length==i.u&&(e.push(t=i.w),s+=i.u)):(e.push(t),i.e=0);!i.l;){var o=F(r,i,t);o||f(5),t?i.e=i.y:(e.push(o),s+=o.length,u(i.w,0,o.length),i.w.set(o,i.w.length-o.length))}a=i.b+4*i.c}else a=i;r=r.subarray(a)}return S(e,s)}_e.decompress=B;var I=function(){function r(r){this.ondata=r,this.c=[],this.l=0,this.z=0}return r.prototype.push=function(r,e){if("number"==typeof this.s){var n=Math.min(r.length,this.s);r=r.subarray(n),this.s-=n}var a=r.length+this.l;if(!this.s){if(e){if(!a)return void this.ondata(new t(0),!0);a<5&&f(5)}else if(a<18)return this.c.push(r),void(this.l=a);if(this.l&&(this.c.push(r),r=S(this.c,a),this.c=[],this.l=0),"number"==typeof(this.s=c(r)))return this.push(r,e)}if("number"!=typeof this.s){if(a<(this.z||3))return e&&f(5),this.c.push(r),void(this.l=a);if(this.l&&(this.c.push(r),r=S(this.c,a),this.c=[],this.l=0),!this.z&&a<(this.z=2&r[this.s.b]?4:3+(r[this.s.b]>>3|r[this.s.b+1]<<5|r[this.s.b+2]<<13)))return e&&f(5),this.c.push(r),void(this.l=a);for(this.z=0;;){var s=F(r,this.s);if(!s){e&&f(5);var i=r.subarray(this.s.b);return this.s.b=0,this.c.push(i),void(this.l+=i.length)}if(this.ondata(s,!1),u(this.s.w,0,s.length),this.s.w.set(s,this.s.w.length-s.length),this.s.l){var o=r.subarray(this.s.b);return this.s=4*this.s.c,void this.push(o,e)}}}else e&&f(5)},r}();_e.Decompress=I;return _e})
      ;
      // ===== pembaca .blend =====
      // Pembaca .blend (Blender 2.78 sampai 5.x, header 12 byte atau 17 byte), tanpa dependensi.
      // Pemakaian: const b = BlendReader.parse(Uint8Array_yang_sudah_didekompres)
      (function (root) {
        'use strict';

        function readStr(u8, p) {
          let e = p;
          while (e < u8.length && u8[e] !== 0) e++;
          return new TextDecoder('utf-8').decode(u8.subarray(p, e));
        }

        // Deteksi header file. Blender 5.x: "BLENDER17-01v0500" (17 byte, blok 32 byte).
        // Blender 2.x-4.x: "BLENDER-v305" (12 byte, blok 16 + ukuran pointer byte).
        // Karakter ke-7 = ukuran pointer ('-' 64-bit, '_' 32-bit), lalu endian ('v' little, 'V' big).
        function headerInfo(u8) {
          if (u8.length < 12 || readStr(u8, 0).slice(0, 7) !== 'BLENDER') throw new Error('bukan file .blend');
          const ch = (i) => String.fromCharCode(u8[i]);
          const is5 = ch(7) === '1' && ch(8) === '7';
          const ptrSize = is5 ? (ch(9) === '-' ? 8 : 4) : (ch(7) === '-' ? 8 : 4);
          const le = is5 ? ch(12) === 'v' : ch(8) === 'v';
          if (!le) throw new Error('file .blend big-endian belum didukung');
          const ver = is5 ? ch(13) + ch(14) + ch(15) + ch(16) : ch(9) + ch(10) + ch(11);
          const version = is5
            ? parseInt(ver.slice(0, 2), 10) + '.' + parseInt(ver.slice(2), 10)
            : ver[0] + '.' + parseInt(ver.slice(1), 10);
          return { size: is5 ? 17 : 12, blockHead: is5 ? 32 : 16 + ptrSize, ptrSize, version };
        }

        // Baca pointer lama dengan ukuran sesuai header (4 atau 8 byte), hasilnya BigInt
        function readPtrAt(dv, off, ptrSize) {
          return ptrSize === 8 ? dv.getBigUint64(off, true) : BigInt(dv.getUint32(off, true));
        }

        // Baca blok-blok. 5.x: kode(4) pad(4) pointerLama(8) panjang(8) sdna(4) nr(4) = 32 byte.
        // 2.x-4.x: kode(4) panjang(4) pointerLama(ptr) sdna(4) nr(4) = 16 + ptr byte.
        function readBlocks(u8, info) {
          const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
          const blocks = [];
          const H = info.blockHead;
          let p = info.size;
          while (p + H <= u8.length) {
            const code4 = Array.from(u8.subarray(p, p + 4)).map(c => (c ? String.fromCharCode(c) : '')).join('');
            let len, old;
            if (H === 32) {
              len = Number(dv.getBigUint64(p + 16, true));
              old = dv.getBigUint64(p + 8, true);
            } else {
              len = dv.getUint32(p + 4, true);
              old = readPtrAt(dv, p + 8, info.ptrSize);
            }
            const dataStart = p + H;
            blocks.push({ code: code4, len, old, data: dataStart, next: dataStart + len });
            if (code4 === 'ENDB') break;
            p = dataStart + len;
          }
          return blocks;
        }

        // Parse DNA1: nama, tipe, panjang tipe, dan struct (field: tipe + nama)
        function parseDNA(u8, start, len, ptrSize) {
          const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
          let p = start;
          // penyelarasan 4 byte dihitung relatif ke awal blok DNA1 (alamat absolut bisa tidak sejajar)
          const align4 = (q) => start + (((q - start) + 3) & ~3);
          const magic = readStr(u8, p).slice(0, 4);
          if (magic !== 'SDNA') throw new Error('DNA1 tidak valid');
          p += 4;
          const section = (tag) => {
            const t = readStr(u8, p).slice(0, 4);
            if (t !== tag) throw new Error('bagian ' + tag + ' tidak ditemukan');
            p += 4;
            const n = dv.getUint32(p, true); p += 4;
            return n;
          };
          const readNames = (n) => {
            const out = [];
            for (let i = 0; i < n; i++) {
              const s = readStr(u8, p);
              out.push(s);
              p += s.length + 1;
            }
            return out;
          };
          // NAME
          const nNames = section('NAME');
          const names = readNames(nNames);
          p = align4(p);
          // TYPE
          const nTypes = section('TYPE');
          const types = readNames(nTypes);
          p = align4(p);
          // TLEN
          if (readStr(u8, p).slice(0, 4) !== 'TLEN') throw new Error('TLEN tidak ditemukan');
          p += 4;
          const tlen = [];
          for (let i = 0; i < nTypes; i++) { tlen.push(dv.getUint16(p, true)); p += 2; }
          p = align4(p);
          // STRC
          const nStructs = section('STRC');
          const structs = [];
          for (let i = 0; i < nStructs; i++) {
            const typeIdx = dv.getUint16(p, true); p += 2;
            const nFields = dv.getUint16(p, true); p += 2;
            const fields = [];
            for (let f = 0; f < nFields; f++) {
              const ft = dv.getUint16(p, true); p += 2;
              const fn = dv.getUint16(p, true); p += 2;
              fields.push({ type: types[ft], typeSize: tlen[ft], rawName: names[fn] });
            }
            structs.push({ name: types[typeIdx], size: tlen[typeIdx], fields });
          }
          return { names, types, tlen, structs, ptrSize: ptrSize || 8 };
        }

        // Tambahkan offset tiap field dan dimensi array dari nama mentah, misal "*vert" atau "co[3]"
        function layoutStruct(dna, s) {
          let off = 0;
          const byName = {};
          for (const f of s.fields) {
            let raw = f.rawName;
            const isPtr = raw.startsWith('*') || raw.indexOf('*') === 0;
            const name = raw.replace(/^\*+/, '').replace(/\(|\)|\*/g, '').split('[')[0];
            const dims = (raw.match(/\[(\d+)\]/g) || []).map(d => parseInt(d.slice(1, -1), 10));
            const count = dims.reduce((a, b) => a * b, 1);
            const elemSize = isPtr ? dna.ptrSize : f.typeSize;
            const size = elemSize * count;
            byName[name] = { type: f.type, offset: off, size, count, isPtr, dims, elemSize };
            off += size;
          }
          return byName;
        }

        function parse(u8) {
          const info = headerInfo(u8);
          const blocks = readBlocks(u8, info);
          const dnaBlock = blocks.find(b => b.code === 'DNA1');
          if (!dnaBlock) throw new Error('blok DNA1 tidak ada');
          const dna = parseDNA(u8, dnaBlock.data, dnaBlock.len, info.ptrSize);
          const structByName = {};
          dna.structs.forEach(s => { structByName[s.name] = s; });
          const layoutCache = {};
          const layout = (name) => {
            if (!layoutCache[name]) {
              const s = structByName[name];
              if (!s) throw new Error('struct ' + name + ' tidak ada di DNA');
              layoutCache[name] = layoutStruct(dna, s);
            }
            return layoutCache[name];
          };
          const byOld = new Map();
          blocks.forEach(b => { if (b.old) byOld.set(b.old.toString(), b); });
          return { u8, dv: new DataView(u8.buffer, u8.byteOffset, u8.byteLength), blocks, dna, layout, byOld, header: info.version, ptrSize: info.ptrSize };
        }


        // ===== Ekstraksi scene: objek mesh, transform, dan geometri =====
        function ptrKey(v) { return v.toString(); }

        function blockAt(bl, ptr) {
          if (!ptr) return null;
          return bl.byOld.get(ptrKey(ptr)) || null;
        }

        function readPtr(bl, base, field) {
          return readPtrAt(bl.dv, base + field.offset, bl.ptrSize);
        }

        function readInt(bl, base, field) {
          return bl.dv.getInt32(base + field.offset, true);
        }

        function readFloat(bl, base, field, i) {
          return bl.dv.getFloat32(base + field.offset + 4 * (i || 0), true);
        }

        function readCString(bl, ptr) {
          const blk = blockAt(bl, ptr);
          if (!blk) return '';
          return readStr(bl.u8, blk.data);
        }

        // Salin array dari blok data. elemSize = byte per elemen.
        function copyBlock(bl, ptr, count, Type, elemSize) {
          const blk = blockAt(bl, ptr);
          if (!blk) throw new Error('pointer data tidak ditemukan');
          const need = count * elemSize;
          if (blk.len < need) throw new Error('blok lebih kecil dari yang diharapkan (' + blk.len + ' < ' + need + ')');
          const out = new Type(count * (elemSize / Type.BYTES_PER_ELEMENT));
          new Uint8Array(out.buffer).set(bl.u8.subarray(blk.data, blk.data + need));
          return out;
        }

        // Ambil atribut mesh berdasarkan nama. Mengembalikan { domain, dataType, size, arr }
        function meshAttributes(bl, meshBase, mesh) {
          const storage = mesh.attribute_storage;
          const attrsPtr = readPtr(bl, meshBase, storage);
          const attrsNum = readInt(bl, meshBase, { offset: storage.offset + 8 });
          const attrs = new Map();
          const attrBlk = blockAt(bl, attrsPtr);
          if (!attrBlk || !attrsNum) return attrs;
          const A = bl.layout('Attribute');
          const AA = bl.layout('AttributeArray');
          for (let i = 0; i < attrsNum; i++) {
            const base = attrBlk.data + i * 24;
            const name = readCString(bl, readPtr(bl, base, A.name));
            const domain = bl.u8[base + A.domain.offset];
            const storageType = bl.u8[base + A.storage_type.offset];
            const dataPtr = readPtr(bl, base, A.data);
            const arrBlk = blockAt(bl, dataPtr);
            if (!arrBlk || storageType !== 0) continue; // hanya storage array
            const dataPtr2 = readPtrAt(bl.dv, arrBlk.data + AA.data.offset, bl.ptrSize);
            const count = Number(bl.dv.getBigInt64(arrBlk.data + AA.size.offset, true));
            attrs.set(name, { domain, count, dataPtr: dataPtr2, blockLen: (blockAt(bl, dataPtr2) || { len: 0 }).len });
          }
          return attrs;
        }

        // Salin elemen dengan langkah (stride) tertentu: ambil `bytes` byte pertama tiap elemen.
        // Dipakai untuk struct lama (MVert, MLoop, MPoly) yang ukuran elemennya beda antar versi.
        function copyStrided(bl, blk, count, bytes, Type) {
          if (count === 0) return new Type(0);
          if (!blk) throw new Error('data mesh tidak ditemukan');
          const stride = Math.floor(blk.len / count);
          if (stride < bytes || blk.len < count * stride) throw new Error('ukuran data mesh tidak cocok');
          const out = new Type(count * bytes / Type.BYTES_PER_ELEMENT);
          const dst = new Uint8Array(out.buffer);
          for (let i = 0; i < count; i++) {
            const s = blk.data + i * stride;
            dst.set(bl.u8.subarray(s, s + bytes), i * bytes);
          }
          return out;
        }

        // Daftar layer CustomData (vdata/pdata/ldata) pada mesh, untuk Blender 2.8-4.x
        function cdLayers(bl, mb, M, key) {
          if (!M[key]) return [];
          const CD = bl.layout('CustomData');
          const CDL = bl.layout('CustomDataLayer');
          const layerSize = bl.dna.structs.find(s => s.name === 'CustomDataLayer').size;
          const cdBase = mb + M[key].offset;
          const total = bl.dv.getInt32(cdBase + CD.totlayer.offset, true);
          const lblk = blockAt(bl, readPtrAt(bl.dv, cdBase + CD.layers.offset, bl.ptrSize));
          if (!lblk) return [];
          const out = [];
          for (let i = 0; i < total; i++) {
            const lb = lblk.data + i * layerSize;
            out.push({
              type: bl.dv.getInt32(lb + CDL.type.offset, true),
              name: readStr(bl.u8, lb + CDL.name.offset),
              blk: blockAt(bl, readPtrAt(bl.dv, lb + CDL.data.offset, bl.ptrSize)),
            });
          }
          return out;
        }

        // Mesh Blender 2.8-4.4 (sebelum attribute_storage): geometri ada di layer CustomData.
        // Posisi: layer 'position' (4.x) atau MVert (tipe 0, koordinat di 12 byte pertama).
        // Sudut: layer '.corner_vert' (4.x) atau MLoop (tipe 26, indeks vertex di 4 byte pertama).
        // Face: pointer poly_offset_indices (3.6+) atau MPoly (tipe 25, loopstart di 4 byte pertama).
        function extractLegacyMesh(bl, mb, M, totvert, totpoly, totloop) {
          const pick = (key, name, type) => {
            const ls = cdLayers(bl, mb, M, key);
            return ls.find(l => l.name === name) || ls.find(l => l.type === type) || null;
          };
          let positions = new Float32Array(0), cornerVert = new Int32Array(0);
          if (totvert > 0) {
            const pos = pick('vdata', 'position', 0);
            if (!pos) throw new Error('posisi vertex tidak ditemukan (format mesh ini belum didukung)');
            positions = copyStrided(bl, pos.blk, totvert, 12, Float32Array);
          }
          if (totloop > 0) {
            const cv = pick('ldata', '.corner_vert', 26);
            if (!cv) throw new Error('data sudut mesh tidak ditemukan');
            cornerVert = copyStrided(bl, cv.blk, totloop, 4, Int32Array);
          }
          let faceOffsets;
          const offPtr = M.poly_offset_indices ? readPtr(bl, mb, M.poly_offset_indices) : 0n;
          if (totpoly === 0) {
            faceOffsets = new Int32Array(1); // mesh berisi titik/edge saja
          } else if (offPtr) {
            faceOffsets = copyBlock(bl, offPtr, totpoly + 1, Int32Array, 4);
          } else {
            const pl = cdLayers(bl, mb, M, 'pdata').find(l => l.type === 25);
            if (!pl) throw new Error('data face mesh tidak ditemukan');
            const starts = copyStrided(bl, pl.blk, totpoly, 4, Int32Array);
            faceOffsets = new Int32Array(totpoly + 1);
            faceOffsets.set(starts);
            faceOffsets[totpoly] = totloop;
          }
          return { totvert, totpoly, totloop, positions, faceOffsets, cornerVert };
        }

        function extractMeshObject(bl, objBase, obj) {
          const meshPtr = readPtr(bl, objBase, obj.data);
          const meshBlk = blockAt(bl, meshPtr);
          if (!meshBlk) return null;
          const M = bl.layout('Mesh');
          const mb = meshBlk.data;
          const totvert = readInt(bl, mb, M.totvert);
          const totpoly = readInt(bl, mb, M.totpoly);
          const totloop = readInt(bl, mb, M.totloop);
          // 4.5+ memakai attribute_storage; versi lebih lama memakai layer CustomData
          const attrs = M.attribute_storage ? meshAttributes(bl, mb, M) : new Map();
          if (!attrs.has('position')) return extractLegacyMesh(bl, mb, M, totvert, totpoly, totloop);
          const pos = attrs.get('position');
          if (!pos || pos.count !== totvert) throw new Error('atribut position tidak ditemukan atau jumlahnya beda');
          const positions = copyBlock(bl, pos.dataPtr, totvert, Float32Array, 12);
          const offPtr = readPtr(bl, mb, M.poly_offset_indices);
          const faceOffsets = copyBlock(bl, offPtr, totpoly + 1, Int32Array, 4);
          const cv = attrs.get('.corner_vert');
          if (!cv || cv.count !== totloop) throw new Error('atribut .corner_vert tidak ditemukan');
          const cornerVert = copyBlock(bl, cv.dataPtr, totloop, Int32Array, 4);
          return { totvert, totpoly, totloop, positions, faceOffsets, cornerVert };
        }

        // Baca data lampu (blok LA): warna linear, energi (energy untuk 2.x-4.x, energy_new untuk 5.x), jenis
        function readLamp(bl, blk) {
          const L = bl.layout('Lamp');
          const rgb = [L.r, L.g, L.b].map(f => (f ? readFloat(bl, blk.data, f) : 1));
          const eField = L.energy_new || L.energy;
          return {
            color: rgb,
            energy: eField ? readFloat(bl, blk.data, eField) : 10,
            kind: L.type ? bl.dv.getInt16(blk.data + L.type.offset, true) : 0
          };
        }

        // Baca data kamera (blok CA): lensa, lebar sensor, jarak clip, dan ortho
        function readCamera(bl, blk) {
          const C = bl.layout('Camera');
          const f = (k, d) => (C[k] ? readFloat(bl, blk.data, C[k]) : d);
          return {
            lens: f('lens', 50),
            sensor: f('sensor_x', 36),
            clipStart: f('clipsta', 0.1),
            clipEnd: f('clipend', 100),
            orthoScale: f('ortho_scale', 6),
            ortho: C.type ? bl.u8[blk.data + C.type.offset] === 1 : false
          };
        }

        // Ekstraksi semua objek OB: transform lokal, parentinv, parent, dan data mesh/lampu/kamera
        function extractScene(bl) {
          const O = bl.layout('Object');
          const ID = bl.layout('ID');
          const objects = [];
          for (const blk of bl.blocks) {
            if (blk.code !== 'OB') continue;
            const base = blk.data;
            const idName = readStr(bl.u8, base + ID.name.offset).slice(2) || 'Object';
            const type = readInt(bl, base, O.type);
            const loc = [0, 1, 2].map(i => readFloat(bl, base, O.loc, i));
            const size = [0, 1, 2].map(i => readFloat(bl, base, O.size, i));
            const rot = [0, 1, 2].map(i => readFloat(bl, base, O.rot, i));
            const quat = [0, 1, 2, 3].map(i => readFloat(bl, base, O.quat, i));
            const rotmode = bl.dv.getInt16(base + O.rotmode.offset, true);
            const parentPtr = readPtr(bl, base, O.parent);
            // parentinv: matriks induk saat parenting (kolom-mayor 4x4). Dunia = dunia induk * parentinv * lokal
            const parentinv = [];
            for (let i = 0; i < 16; i++) parentinv.push(readFloat(bl, base, O.parentinv, i));
            const o = {
              name: idName, type, loc, rot, quat, rotmode, size,
              parentPtr: parentPtr.toString(), key: blk.old.toString(), parentinv,
              mesh: null, lamp: null, camera: null
            };
            if (type === 1) {
              try { o.mesh = extractMeshObject(bl, base, O); } catch (e) { o.meshError = e.message; }
            } else {
              const dataBlk = blockAt(bl, readPtr(bl, base, O.data));
              if (type === 10 && dataBlk && dataBlk.code === 'LA') o.lamp = readLamp(bl, dataBlk);
              else if (type === 11 && dataBlk && dataBlk.code === 'CA') o.camera = readCamera(bl, dataBlk);
            }
            objects.push(o);
          }
          return objects;
        }

        root.BlendReader = { parse, readBlocks, parseDNA, layoutStruct, extractScene };
      })(typeof window !== 'undefined' ? window : globalThis);

      // ===== Impor .blend (Blender 5.x) langsung di browser: dekompres zstd, baca DNA, ambil mesh =====
      // Pembaca .blend (tanpa dependensi) dan dekoder zstd (fzstd, MIT) disisipkan di sini.
      // blendToThreeGroup mengubah hasilnya menjadi THREE.Group agar jalur impor yang sudah ada dipakai ulang.
      // Geometri mesh dari data .blend: segitiga dengan koordinat Y-up (C = Z-up -> Y-up)
      function buildBlendMeshGeo(m, C, v) {
        const tri = [];
        for (let f = 0; f < m.totpoly; f++) {
          const s = m.faceOffsets[f], e = m.faceOffsets[f + 1];
          for (let k = 1; k < e - s - 1; k++) {
            for (const c of [s, s + k, s + k + 1]) {
              const vi = m.cornerVert[c];
              v.set(m.positions[vi * 3], m.positions[vi * 3 + 1], m.positions[vi * 3 + 2]).applyMatrix4(C);
              tri.push(v.x, v.y, v.z);
            }
          }
        }
        if (!tri.length) return null;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
        computeBoxUVs(geo);
        geo.computeVertexNormals();
        return geo;
      }

      // Impor .blend jadi THREE.Group berhierarki: mesh, empty, lampu, dan kamera.
      // Transform lokal tiap node = inv(dunia leluhur terdekat yang ikut) * dunia objek, lalu dikonversi ke Y-up.
      function blendToThreeGroup(input) {
        let u8 = input;
        if (u8[0] === 0x28 && u8[1] === 0xb5 && u8[2] === 0x2f && u8[3] === 0xfd) u8 = fzstd.decompress(u8);
        const bl = BlendReader.parse(u8);
        const objs = BlendReader.extractScene(bl);
        // Blender Z-up -> three.js Y-up: (x, y, z) -> (x, z, -y)
        const C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
        const Ct = C.clone().transpose();
        const orders = ['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX'];
        const group = new THREE.Group();
        const v = new THREE.Vector3();
        const byKey = new Map();
        objs.forEach(o => byKey.set(o.key, o));
        let skipped = 0, firstErr = '';
        const skip = (msg) => { skipped++; if (!firstErr) firstErr = msg; };
        // Matriks lokal dari loc/rot/size. Urutan Euler Blender dibalik ke three.js (XYZ Blender = ZYX three.js)
        const eulOrders = ['ZYX', 'YZX', 'ZXY', 'XZY', 'YXZ', 'XYZ'];
        const localOf = (o) => {
          const q = o.rotmode === 0
            ? new THREE.Quaternion(o.quat[1], o.quat[2], o.quat[3], o.quat[0])
            : new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rot[0], o.rot[1], o.rot[2], eulOrders[o.rotmode - 1] || 'ZYX'));
          return new THREE.Matrix4().compose(new THREE.Vector3(o.loc[0], o.loc[1], o.loc[2]), q, new THREE.Vector3(o.size[0], o.size[1], o.size[2]));
        };
        // Dunia = dunia induk * parentinv * lokal (rekursif, dengan memo)
        const worldMemo = new Map();
        const worldOf = (o, depth) => {
          if (worldMemo.has(o.key)) return worldMemo.get(o.key);
          const local = localOf(o);
          const par = (o.parentPtr && o.parentPtr !== '0' && depth < 1000) ? byKey.get(o.parentPtr) : null;
          const W = par
            ? new THREE.Matrix4().multiplyMatrices(worldOf(par, depth + 1), new THREE.Matrix4().fromArray(o.parentinv)).multiply(local)
            : local;
          worldMemo.set(o.key, W);
          return W;
        };

        const nodes = new Map(); // kunci pointer -> { o, node, W }
        for (const o of objs) {
          if (o.type === 1 && o.meshError) { skip(o.meshError); continue; }
          let node = null, kind = null;
          const geo = (o.type === 1 && o.mesh && o.mesh.totpoly > 0) ? buildBlendMeshGeo(o.mesh, C, v) : null;
          if (geo) {
            node = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xcccccc }));
            kind = 'mesh';
          } else if (o.type === 0 || o.type === 1) {
            node = new THREE.Object3D(); kind = 'empty'; // mesh tanpa face juga jadi empty, supaya hierarkinya tetap
          } else if (o.type === 10) {
            node = new THREE.Object3D(); kind = 'light';
          } else if (o.type === 11) {
            node = new THREE.Object3D(); kind = 'camera';
          } else {
            skip('jenis objek ' + o.type + ' belum didukung'); continue;
          }
          node.name = o.name;
          node.userData.blenderKind = kind;
          if (o.lamp) node.userData.lamp = o.lamp;
          if (o.camera) node.userData.camera = o.camera;
          nodes.set(o.key, { o, node, W: worldOf(o, 0) });
        }

        // Induk = leluhur terdekat yang ikut diimpor (kalau induk asli dilewati, naik ke kakeknya)
        const ancestorOf = (o) => {
          let k = o.parentPtr, guard = 0;
          while (k && k !== '0' && guard++ < 10000) {
            const hit = nodes.get(k);
            if (hit) return hit;
            const po = byKey.get(k);
            if (!po) return null;
            k = po.parentPtr;
          }
          return null;
        };
        const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        nodes.forEach(({ o, node, W }) => {
          const anc = ancestorOf(o);
          // Kamera dan lampu tidak punya geometri yang ikut dikonversi: cukup C * W agar arah pandang/sinar sama dengan Blender.
          // Objek lain memakai C * W * Ct karena vertex-nya sudah dikonversi.
          const toThree = (M, n) => (n && n.userData && (n.userData.blenderKind === 'camera' || n.userData.blenderKind === 'light'))
            ? new THREE.Matrix4().multiplyMatrices(C, M)
            : new THREE.Matrix4().multiplyMatrices(C, M).multiply(Ct);
          const W3 = toThree(W, node);
          const P3 = anc ? toThree(anc.W, anc.node) : null;
          const local = P3 ? new THREE.Matrix4().copy(P3).invert().multiply(W3) : W3;
          local.decompose(p, q, s);
          node.position.copy(p);
          node.quaternion.copy(q);
          node.scale.copy(s);
          (anc ? anc.node : group).add(node);
        });

        group.userData.skipped = skipped;
        group.userData.firstError = firstErr;
        return group;
      }


