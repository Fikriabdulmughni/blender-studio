    window.addEventListener('DOMContentLoaded', () => {
      const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
      const toastEl = document.getElementById('toast-msg');
      let toastTimer = null;

      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
      }

      // Dialog export: nama dan (bila browser mendukung) lokasi simpan dipilih dulu
      let pendingExport = null; // { name, handle }
      // Di HP (Android/iOS) picker sering membuat file 0 byte dan macet, jadi langsung unduh saja
      function canUseSavePicker() {
        return Boolean(window.showSaveFilePicker) && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      }
      function withTimeout(promise, ms) {
        return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
      }
      async function downloadBlob(blob, filename) {
        if (!blob || blob.size === 0) { pendingExport = null; showToast('Export dibatalkan: data kosong'); return; }
        if (pendingExport) {
          const pe = pendingExport;
          pendingExport = null;
          if (pe.handle) {
            try {
              await withTimeout((async () => {
                const w = await pe.handle.createWritable();
                await w.write(blob);
                await w.close();
              })(), 8000);
              showToast('Tersimpan: ' + pe.name);
              return;
            } catch (e) {
              console.error(e);
              showToast('Location picker failed, downloading directly');
            }
          }
          filename = pe.name;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      // ----------------------------------------------------------------------
      // APPLICATION STATE
      // ----------------------------------------------------------------------
      const state = {
        objects: [],
        selectedId: null,
        prevSelectedId: null,
        tool: 'translate',
        shadingMode: 'solid',
        bevelWidth: 0.1,
        interactionMode: 'object', // 'object' | 'edit' | 'sculpt' | 'weight' | 'grease'
        editSubMode: 'vertex',
        editMultiSelect: false,
        editSelection: null,
        workspace: 'layout',
        sculptBrush: 'draw',
        weightBrush: 'add',
        isOrtho: false,
        snapEnabled: false,
        pivot: 'median',
        gridVisible: true,
        isPlaying: false,
        autoKey: false,
        kfInterpolation: 'bezier',
        currentFrame: 1,
        frameStart: 1,
        frameEnd: 250,
        fps: 24,
        loop: true,
        renderEngine: 'eevee',
        mousePos: { x: window.innerWidth / 2, y: window.innerHeight / 2 }
      };

      let objectCounter = 0;
      const undoStack = [];
      const redoStack = [];
      let isRestoringHistory = false;

      // ----------------------------------------------------------------------
      // THREE.JS SCENE, CAMERAS, RENDERER & EXPANDED GRID
      // ----------------------------------------------------------------------
      const viewportContainer = document.getElementById('viewport-container');
      const canvas = document.getElementById('viewport-canvas');

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(viewportContainer.clientWidth, viewportContainer.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x1a1a1a);

      // ----- Render Engine: Eevee (bawaan), Studio (bloom + ACES + environment), Workbench (flat) -----
      state.renderEngine = state.renderEngine || 'eevee';
      // Pengaturan per engine (seperti Blender): Eevee, Studio, dan Workbench punya set sendiri.
      // Exposure dan Gamma bersama (Color Management): kalau diubah, semua engine ikut berubah.
      const ENGINE_DEFAULTS_EEVEE = { exposure: 0.6, gamma: 2.2, bloom: 0.25, thresh: 2, ao: true, aos: 0.8, ssr: true, ssrs: 0.6, dof: false, focus: 10, mb: false, shutter: 0.5 };
      state.engineCfgs = {
        eevee: Object.assign({}, ENGINE_DEFAULTS_EEVEE),
        studio: Object.assign({}, ENGINE_DEFAULTS_EEVEE),
        workbench: { exposure: 0.85, gamma: 2.2, wbLight: 'flat', wbColor: 'single' }
      };
      state.engineCfg = state.engineCfgs[state.renderEngine];
      // Ubah nilai bersama ke semua engine
      function setSharedEngineCfg(key, val) {
        Object.values(state.engineCfgs).forEach(c => { c[key] = val; });
      }
      // Isi kontrol panel sesuai engine yang sedang dipilih
      function syncEngineUI() {
        const c = state.engineCfg;
        const set = (id, v) => { const el = document.getElementById(id); if (!el || v === undefined) return; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; };
        set('eng-exposure', c.exposure); set('eng-gamma', c.gamma);
        set('eng-bloom', c.bloom); set('eng-thresh', c.thresh); set('eng-aos', c.aos); set('eng-ssrs', c.ssrs);
        set('eng-focus', c.focus); set('eng-shutter', c.shutter);
        set('eng-ao', c.ao); set('eng-ssr', c.ssr); set('eng-dof', c.dof); set('eng-mb', c.mb);
        set('wb-light', c.wbLight); set('wb-color', c.wbColor);
      }
      function syncEngineSections() {
        const e = state.renderEngine;
        const wb = document.getElementById('eng-sec-workbench');
        const ev = document.getElementById('eng-sec-eevee');
        if (wb) wb.style.display = e === 'workbench' ? '' : 'none';
        if (ev) ev.style.display = e === 'workbench' ? 'none' : '';
      }
      syncEngineUI();
      const studio = { rtMain: null, rtA: null, rtB: null, w: 0, h: 0, quadScene: null, quadCam: null, bright: null, blur: null, comp: null, env: null, envTex: null };
      const wbMat = new THREE.MeshLambertMaterial({ color: 0xb4b4b4 });
      const wbMatBasic = new THREE.MeshBasicMaterial({ color: 0xb4b4b4 });
      // Workbench warna material: setiap objek memakai warna dasarnya sendiri
      const wbHook = function () {
        const mm = Array.isArray(this.material) ? this.material[0] : this.material;
        if (mm && mm.color) { wbMat.color.copy(mm.color); wbMatBasic.color.copy(mm.color); }
      };
      function studioQuadInit() {
        if (studio.quadScene) return;
        studio.quadScene = new THREE.Scene();
        studio.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const geo = new THREE.PlaneGeometry(2, 2);
        const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
        studio.bright = new THREE.ShaderMaterial({
          uniforms: { tDiffuse: { value: null }, threshold: { value: 1 } }, vertexShader: vs,
          fragmentShader: 'uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = max(max(c.r, c.g), c.b); gl_FragColor = vec4(c * max(l - threshold, 0.0) / max(l, 1e-4), 1.0); }'
        });
        studio.blur = new THREE.ShaderMaterial({
          uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) } }, vertexShader: vs,
          fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227; c += texture2D(tDiffuse, vUv + dir*1.384).rgb * 0.316; c += texture2D(tDiffuse, vUv - dir*1.384).rgb * 0.316; c += texture2D(tDiffuse, vUv + dir*3.230).rgb * 0.070; c += texture2D(tDiffuse, vUv - dir*3.230).rgb * 0.070; gl_FragColor = vec4(c, 1.0); }'
        });
        studio.comp = new THREE.ShaderMaterial({
          uniforms: { tMain: { value: null }, tBloom: { value: null }, bloom: { value: 0.6 }, exposure: { value: 1 }, bgCol: { value: new THREE.Vector3(0.1, 0.1, 0.1) } }, vertexShader: vs,
          fragmentShader: 'uniform sampler2D tMain; uniform sampler2D tBloom; uniform float bloom; uniform float exposure; uniform vec3 bgCol; varying vec2 vUv; vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); } void main(){ vec4 m = texture2D(tMain, vUv); if (m.a < 0.001) { gl_FragColor = vec4(bgCol, 1.0); return; } vec3 c = m.rgb + texture2D(tBloom, vUv).rgb * bloom; c = aces(c * exposure); c = pow(c, vec3(1.0/2.2)); gl_FragColor = vec4(c, 1.0); }'
        });
        studio.quadScene.add(new THREE.Mesh(geo, studio.bright));
      }
      function studioTargets(w, h) {
        if (studio.rtMain && studio.w === w && studio.h === h) return;
        [studio.rtMain, studio.rtA, studio.rtB].forEach(t => t && t.dispose());
        const opt = { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
        studio.rtMain = new THREE.WebGLRenderTarget(w, h, opt);
        studio.rtA = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        studio.rtB = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        studio.w = w; studio.h = h;
      }
      function studioEnvEnsure() {
        if (studio.envTex) return studio.envTex;
        // Environment studio dibuat dari gradien LDR (equirectangular), bukan PMREM.
        // PMREM di sini menghasilkan nilai meledak (65504) sehingga objek jadi putih.
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 128;
        const g = cv.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 0, cv.height);
        grd.addColorStop(0.0, '#ffffff');   // atas: softbox terang
        grd.addColorStop(0.5, '#8a8a8a');   // horizon
        grd.addColorStop(1.0, '#0a0a0b');   // bawah: gelap
        g.fillStyle = grd; g.fillRect(0, 0, cv.width, cv.height);
        const tex = new THREE.CanvasTexture(cv);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
        studio.envTex = tex;
        return studio.envTex;
      }
      // Environment hanya dipasang pada material saat engine Studio aktif
      function applyEngineEnv(on, intensity = 0.4) {
        const env = on ? studioEnvEnsure() : null;
        state.objects.forEach(o => {
          if (o.isLight || o.isEmpty || o.isArmature) return;
          const list = (o.slots && o.slots.length) ? o.slots.map(sl => sl.pbr) : [o.pbrMaterial];
          list.forEach(m => {
            if (!m || !('envMap' in m)) return;
            if (m.envMap !== env) { m.envMap = env; m.needsUpdate = true; }
            m.envMapIntensity = on ? intensity : 1;
          });
        });
      }
      // ----- Pipeline Eevee: normal/depth -> warna -> AO -> SSR -> bloom -> komposit -> DOF (F12) -> tone map -----
      const fx = { rtN: null, rtAO: null, rtAO2: null, rtSSR: null, rtOut: null, rtDof: null, rtMat: null, rtVel: null, rtMB: null, w: 0, h: 0, mats: null, normalMat: new THREE.MeshNormalMaterial(), pass: 'mat', prevVP: null };
      fx.matMat = new THREE.ShaderMaterial({ uniforms: { uF0: { value: new THREE.Vector3(0.04, 0.04, 0.04) }, uRough: { value: 0.5 } },
        vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uF0; uniform float uRough; void main(){ gl_FragColor = vec4(uF0, uRough); }' });
      fx.velMat = new THREE.ShaderMaterial({ uniforms: { uPrevMVP: { value: new THREE.Matrix4() } },
        vertexShader: 'uniform mat4 uPrevMVP; varying vec2 vVel; void main(){ vec4 cur = projectionMatrix * modelViewMatrix * vec4(position,1.0); vec4 prv = uPrevMVP * vec4(position,1.0); vVel = (cur.xy/cur.w - prv.xy/prv.w) * 0.5; gl_Position = cur; }',
        fragmentShader: 'varying vec2 vVel; void main(){ gl_FragColor = vec4(vVel, 0.0, 1.0); }' });
      // Hook per objek: material pass mengisi F0 + roughness dari material; velocity pass memakai matriks frame sebelumnya
      const fxHook = function (r, sc, cam, geo, mat, group) {
        if (fx.pass === 'mat') {
          const mm = Array.isArray(this.material) ? this.material[(group && group.materialIndex) || 0] : this.material;
          const col = (mm && mm.color) ? mm.color : { r: 0.8, g: 0.8, b: 0.8 };
          const met = (mm && mm.metalness !== undefined) ? mm.metalness : 0;
          const rough = (mm && mm.roughness !== undefined) ? mm.roughness : 0.5;
          const spec = (mm && mm.userData && mm.userData.phys && mm.userData.phys.specularIntensity !== undefined) ? mm.userData.phys.specularIntensity : 1;
          const u = fx.matMat.uniforms;
          u.uF0.value.set(0.04 * spec * (1 - met) + col.r * met, 0.04 * spec * (1 - met) + col.g * met, 0.04 * spec * (1 - met) + col.b * met);
          u.uRough.value = rough;
        } else if (fx.pass === 'vel') {
          const pm = this.userData.prevModel || this.matrixWorld;
          fx.velMat.uniforms.uPrevMVP.value.copy(fx.prevVP || cam.projectionMatrix).multiply(pm);
        }
      };
      function fxInit() {
        if (fx.mats) return;
        const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
        const common = 'varying vec2 vUv; uniform sampler2D tDepth; uniform sampler2D tNormal; uniform mat4 projInv; uniform mat4 proj; ' +
          'vec3 viewPos(vec2 uv, float d){ vec4 p = projInv * vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; }';
        fx.mats = {
          ao: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tDepth: { value: null }, tNormal: { value: null }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, radius: { value: 0.6 }, res: { value: new THREE.Vector2(1, 1) } },
            fragmentShader: common + 'uniform float radius; uniform vec2 res; float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } ' +
              'void main(){ float d = texture2D(tDepth, vUv).r; if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; } ' +
              'vec3 P = viewPos(vUv, d); vec3 N = normalize(texture2D(tNormal, vUv).rgb*2.0-1.0); ' +
              'float ang = hash(gl_FragCoord.xy)*6.2831; vec3 rv = vec3(cos(ang), sin(ang), 0.0); ' +
              'vec3 T = normalize(rv - N*dot(rv,N) + vec3(0.0001)); vec3 B = cross(N,T); float occ = 0.0; ' +
              'for (int i=0;i<16;i++){ float fi = float(i); float a = fi*2.39996; float r = sqrt((fi+0.5)/16.0); ' +
              '  vec3 off = (T*cos(a)*r + B*sin(a)*r + N*(0.25+0.75*fract(fi*0.618)))*radius; vec3 S = P + off; ' +
              '  vec4 c = proj * vec4(S,1.0); vec2 suv = c.xy/c.w*0.5+0.5; if (suv.x<0.0||suv.x>1.0||suv.y<0.0||suv.y>1.0) continue; ' +
              '  float sd = texture2D(tDepth, suv).r; if (sd >= 0.99999) continue; vec3 Sp = viewPos(suv, sd); ' +
              '  float range = smoothstep(0.0, 1.0, radius / max(abs(P.z - Sp.z), 1e-4)); ' +
              '  if (Sp.z > S.z + 0.02) occ += range; } ' +
              'gl_FragColor = vec4(vec3(1.0 - occ/16.0), 1.0); }' }),
          ssr: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tDepth: { value: null }, tNormal: { value: null }, tColor: { value: null }, tMat: { value: null }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, maxDist: { value: 4.0 } },
            fragmentShader: common + 'uniform sampler2D tColor; uniform sampler2D tMat; uniform float maxDist; ' +
              'void main(){ float d = texture2D(tDepth, vUv).r; if (d >= 0.99999) { gl_FragColor = vec4(0.0); return; } ' +
              'vec3 P = viewPos(vUv, d); vec3 N = normalize(texture2D(tNormal, vUv).rgb*2.0-1.0); vec3 V = normalize(P); vec3 R = reflect(V, N); ' +
              'vec4 mt = texture2D(tMat, vUv); vec3 F0 = mt.rgb; float rough = mt.a; ' +
              'float cosT = clamp(dot(N, -V), 0.0, 1.0); vec3 F = F0 + (1.0 - F0) * pow(1.0 - cosT, 5.0); ' +
              'if (R.z > -0.02) { gl_FragColor = vec4(0.0); return; } ' +
              'float st = maxDist / 32.0; vec2 hitUv = vec2(0.0); float hitA = 0.0; ' +
              'for (int i=1;i<=32;i++){ vec3 Q = P + R * st * float(i); vec4 c = proj * vec4(Q,1.0); vec2 suv = c.xy/c.w*0.5+0.5; ' +
              '  if (suv.x<0.0||suv.x>1.0||suv.y<0.0||suv.y>1.0) break; float sd = texture2D(tDepth, suv).r; if (sd >= 0.99999) continue; ' +
              '  vec3 Sp = viewPos(suv, sd); if (Q.z < Sp.z && Q.z > Sp.z - 0.35) { hitUv = suv; hitA = 1.0; break; } } ' +
              'if (hitA < 0.5) { gl_FragColor = vec4(0.0); return; } ' +
              'vec3 acc = texture2D(tColor, hitUv).rgb; float wsum = 1.0; ' +
              'for (int k=0;k<6;k++){ float fk = float(k); vec2 jo = vec2(cos(fk*1.0472), sin(fk*1.0472)) * rough * 0.03; acc += texture2D(tColor, hitUv + jo).rgb; wsum += 1.0; } ' +
              'gl_FragColor = vec4((acc / wsum) * F, 1.0); }' }),
          comp: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tMain: { value: null }, tAO: { value: null }, tSSR: { value: null }, tBloom: { value: null }, bloom: { value: 0.25 }, aoOn: { value: 1 }, aoS: { value: 0.8 }, ssrOn: { value: 1 }, ssrS: { value: 0.6 } },
            fragmentShader: 'uniform sampler2D tMain; uniform sampler2D tAO; uniform sampler2D tSSR; uniform sampler2D tBloom; uniform float bloom; uniform float aoOn; uniform float aoS; uniform float ssrOn; uniform float ssrS; varying vec2 vUv; ' +
              'void main(){ vec4 m = texture2D(tMain, vUv); vec3 c = m.rgb; float ao = texture2D(tAO, vUv).r; c *= mix(1.0, ao, aoS*aoOn); ' +
              'vec3 r = texture2D(tSSR, vUv).rgb; c += r * ssrS * ssrOn; c += texture2D(tBloom, vUv).rgb * bloom; gl_FragColor = vec4(c, m.a); }' }),
          mb: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tColor: { value: null }, tVel: { value: null }, shutter: { value: 0.5 } },
            fragmentShader: 'uniform sampler2D tColor; uniform sampler2D tVel; uniform float shutter; varying vec2 vUv; ' +
              'void main(){ vec2 v = texture2D(tVel, vUv).rg * shutter; vec3 acc = vec3(0.0); ' +
              'for (int i=0;i<12;i++){ float t = float(i)/11.0 - 0.5; acc += texture2D(tColor, vUv + v * t).rgb; } ' +
              'gl_FragColor = vec4(acc / 12.0, texture2D(tColor, vUv).a); }' }),
          dof: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { blades: { value: 0 }, brot: { value: 0 }, bratio: { value: 1 }, tColor: { value: null }, tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, focus: { value: 10 }, aperture: { value: 0.02 }, near: { value: 0.1 }, far: { value: 1000 }, res: { value: new THREE.Vector2(1, 1) } },
            fragmentShader: 'uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 projInv; uniform float focus; uniform float aperture; uniform float near; uniform float far; uniform vec2 res; varying vec2 vUv; uniform float blades; uniform float brot; uniform float bratio; float shapeR(float a){ if (blades < 3.0) return 1.0; float seg = 6.2831853/blades; float h = seg*0.5; float ap = mod(a - brot, seg) - h; return cos(h)/cos(ap); } ' +
              'vec3 viewPos(vec2 uv, float d){ vec4 p = projInv * vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; } ' +
              'void main(){ float d = texture2D(tDepth, vUv).r; float z = -viewPos(vUv, d).z; float coc = clamp(abs(z - focus) / max(z, 0.001) * aperture * 60.0, 0.0, 6.0); ' +
              '  vec3 acc = vec3(0.0); float wsum = 0.0; ' +
              '  for (int i=0;i<24;i++){ float fi = float(i); float a = fi*2.39996; float r = sqrt((fi+0.5)/24.0) * coc; vec2 o = vec2(cos(a) * bratio, sin(a)) * r * shapeR(a) / res; ' +
              '    acc += texture2D(tColor, vUv + o).rgb; wsum += 1.0; } ' +
              '  gl_FragColor = vec4(acc / wsum, 1.0); }' }),
          final: new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tColor: { value: null }, exposure: { value: 0.85 }, gam: { value: 2.2 }, bgCol: { value: new THREE.Vector3(0.1, 0.1, 0.1) } },
            fragmentShader: 'uniform sampler2D tColor; uniform float exposure; uniform float gam; uniform vec3 bgCol; varying vec2 vUv; vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); } ' +
              'void main(){ vec4 m = texture2D(tColor, vUv); if (m.a < 0.001) { gl_FragColor = vec4(bgCol, 1.0); return; } vec3 c = aces(m.rgb * exposure); c = pow(c, vec3(1.0/gam)); gl_FragColor = vec4(c, 1.0); }' })
        };
      }
      function fxTargets(w, h) {
        if (fx.rtN && fx.w === w && fx.h === h) return;
        [fx.rtN, fx.rtAO, fx.rtAO2, fx.rtSSR, fx.rtOut, fx.rtDof, fx.rtMat, fx.rtVel, fx.rtMB].forEach(t => t && t.dispose());
        fx.rtMat = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
        fx.rtVel = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
        fx.rtMB = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
        const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
        fx.rtN = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h) });
        fx.rtAO = new THREE.WebGLRenderTarget(w, h, hf);
        fx.rtAO2 = new THREE.WebGLRenderTarget(w, h, hf);
        fx.rtSSR = new THREE.WebGLRenderTarget(w, h, hf);
        fx.rtOut = new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false }, hf));
        fx.rtDof = new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false }, hf));
        fx.w = w; fx.h = h;
      }
      function fxFullQuad(mat, target) {
        studioQuadInit();
        studio.quadScene.children[0].material = mat;
        renderer.setRenderTarget(target);
        renderer.render(studio.quadScene, studio.quadCam);
      }
      function fxBlur(src, tmp, dst) {
        for (let k = 0; k < 2; k++) {
          studio.blur.uniforms.tDiffuse.value = (k === 0 ? src : dst).texture;
          studio.blur.uniforms.dir.value.set(1 / src.width, 0);
          fxFullQuad(studio.blur, tmp);
          studio.blur.uniforms.tDiffuse.value = tmp.texture;
          studio.blur.uniforms.dir.value.set(0, 1 / src.height);
          fxFullQuad(studio.blur, dst);
        }
      }
      // Jarak fokus DOF kamera: objek fokus (jarak sepanjang arah pandang) atau Distance manual
      function camFocusDistance(cam) {
        const d = cam.userData && cam.userData.dof;
        if (!d) return null;
        if (d.focus) {
          const o = state.objects.find(x => x.id === d.focus);
          if (o && o.mesh) {
            o.mesh.updateMatrixWorld(true);
            const p = new THREE.Vector3().setFromMatrixPosition(o.mesh.matrixWorld);
            const camPos = cam.getWorldPosition(new THREE.Vector3());
            const fwd = cam.getWorldDirection(new THREE.Vector3());
            return Math.max(0.01, p.sub(camPos).dot(fwd));
          }
        }
        return d.dist > 0 ? d.dist : null;
      }
      function pipelineRender(cam, dofOn, mbOn, scale = 1) {
        const cfg = state.engineCfg;
        const eng = state.renderEngine;
        const useSSR = eng === 'eevee' && cfg.ssr;
        const sz0 = renderer.getDrawingBufferSize(new THREE.Vector2());
        // scale < 1 hanya untuk viewport (lebih ringan); F12 memakai resolusi penuh
        const sz = { x: Math.max(1, Math.floor(sz0.x * scale)), y: Math.max(1, Math.floor(sz0.y * scale)) };
        studioTargets(sz.x, sz.y);
        fxInit(); fxTargets(sz.x, sz.y);
        applyEngineEnv(true);
        const prevBg = scene.background;
        const bgc = (prevBg && prevBg.isColor) ? prevBg : new THREE.Color(0x1a1a1a);
        const prevClear = renderer.getClearColor(new THREE.Color()); const prevClearA = renderer.getClearAlpha();
        // 1) normal + depth
        scene.background = null;
        scene.overrideMaterial = fx.normalMat;
        renderer.setClearColor(0x8080ff, 1);
        renderer.setRenderTarget(fx.rtN); renderer.clear(); renderer.render(scene, cam);
        scene.overrideMaterial = null;
        // 1b) material: F0 + roughness per objek
        scene.traverse(o => { if (o.isMesh) o.onBeforeRender = fxHook; });
        fx.pass = 'mat';
        scene.overrideMaterial = fx.matMat;
        renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(fx.rtMat); renderer.clear(); renderer.render(scene, cam);
        scene.overrideMaterial = null;
        // 1c) velocity untuk motion blur
        if (mbOn) {
          fx.pass = 'vel';
          scene.overrideMaterial = fx.velMat;
          renderer.setClearColor(0x000000, 1);
          renderer.setRenderTarget(fx.rtVel); renderer.clear(); renderer.render(scene, cam);
          scene.overrideMaterial = null;
        }
        // 2) warna
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(studio.rtMain); renderer.clear(); renderer.render(scene, cam);
        scene.background = prevBg;
        renderer.setClearColor(prevClear, prevClearA);
        // 3) AO
        const pInv = cam.projectionMatrix.clone().invert();
        if (cfg.ao) {
          fx.mats.ao.uniforms.tDepth.value = fx.rtN.depthTexture; fx.mats.ao.uniforms.tNormal.value = fx.rtN.texture;
          fx.mats.ao.uniforms.projInv.value.copy(pInv); fx.mats.ao.uniforms.proj.value.copy(cam.projectionMatrix);
          fx.mats.ao.uniforms.res.value.set(fx.w, fx.h);
          fxFullQuad(fx.mats.ao, fx.rtAO);
          fxBlur(fx.rtAO, fx.rtAO2, fx.rtAO);
        } else {
          renderer.setRenderTarget(fx.rtAO); renderer.setClearColor(0xffffff, 1); renderer.clear(); // AO mati: isi putih
          fx.mats.comp.uniforms.aoOn.value = 0;
        }
        // 4) SSR
        if (useSSR) {
          fx.mats.ssr.uniforms.tDepth.value = fx.rtN.depthTexture; fx.mats.ssr.uniforms.tNormal.value = fx.rtN.texture;
          fx.mats.ssr.uniforms.tColor.value = studio.rtMain.texture;
          fx.mats.ssr.uniforms.tMat.value = fx.rtMat.texture;
          fx.mats.ssr.uniforms.projInv.value.copy(pInv); fx.mats.ssr.uniforms.proj.value.copy(cam.projectionMatrix);
          fxFullQuad(fx.mats.ssr, fx.rtSSR);
        } else {
          renderer.setRenderTarget(fx.rtSSR); renderer.setClearColor(0x000000, 0); renderer.clear();
        }
        // 5) bloom dari warna
        studio.bright.uniforms.tDiffuse.value = studio.rtMain.texture;
        studio.bright.uniforms.threshold.value = cfg.thresh;
        fxFullQuad(studio.bright, studio.rtA);
        fxBlur(studio.rtA, studio.rtB, studio.rtA);
        // 6) komposit ke rtOut (linear)
        const cm = fx.mats.comp.uniforms;
        cm.tMain.value = studio.rtMain.texture; cm.tAO.value = fx.rtAO.texture; cm.tSSR.value = fx.rtSSR.texture; cm.tBloom.value = studio.rtA.texture;
        cm.bloom.value = cfg.bloom; cm.aoS.value = cfg.aos; cm.ssrOn.value = useSSR ? 1 : 0; cm.ssrS.value = cfg.ssrs;
        if (cfg.ao) cm.aoOn.value = 1;
        fxFullQuad(fx.mats.comp, fx.rtOut);
        // 7) motion blur (F12 / animasi)
        let src = fx.rtOut;
        if (mbOn) {
          fx.mats.mb.uniforms.tColor.value = fx.rtOut.texture; fx.mats.mb.uniforms.tVel.value = fx.rtVel.texture;
          fx.mats.mb.uniforms.shutter.value = cfg.shutter;
          fxFullQuad(fx.mats.mb, fx.rtMB); src = fx.rtMB;
        }
        // 7b) DOF (F12)
        const camD = cam.userData && cam.userData.dof;
        const camDofOn = !!(camD && camD.on);
        if (camDofOn || dofOn) {
          const focusVal = camDofOn ? (camFocusDistance(cam) || cfg.focus) : cfg.focus;
          const apertureVal = camDofOn ? 0.02 * 2.8 / Math.max(0.1, camD.fstop || 2.8) : 0.02;
          fx.mats.dof.uniforms.tColor.value = src.texture; fx.mats.dof.uniforms.tDepth.value = fx.rtN.depthTexture;
          fx.mats.dof.uniforms.projInv.value.copy(pInv); fx.mats.dof.uniforms.focus.value = focusVal;
          fx.mats.dof.uniforms.aperture.value = apertureVal; fx.mats.dof.uniforms.blades.value = camDofOn ? (camD.blades || 0) : 0; fx.mats.dof.uniforms.brot.value = camDofOn ? (camD.brot || 0) * Math.PI / 180 : 0; fx.mats.dof.uniforms.bratio.value = camDofOn ? Math.max(0.05, camD.bratio || 1) : 1; fx.mats.dof.uniforms.near.value = cam.near; fx.mats.dof.uniforms.far.value = cam.far;
          fx.mats.dof.uniforms.res.value.set(fx.w, fx.h);
          fxFullQuad(fx.mats.dof, fx.rtDof); src = fx.rtDof;
        }
        // 8) tone map ke layar
        fx.mats.final.uniforms.tColor.value = src.texture;
        fx.mats.final.uniforms.exposure.value = cfg.exposure;
        fx.mats.final.uniforms.gam.value = cfg.gamma;
        fx.mats.final.uniforms.bgCol.value.set(bgc.r, bgc.g, bgc.b);
        fxFullQuad(fx.mats.final, null);
        // simpan matriks frame ini untuk motion blur frame berikutnya
        scene.traverse(o => { if (o.isMesh) o.userData.prevModel = o.matrixWorld.clone(); });
        fx.prevVP = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
      }
      // Pipeline efek memakai render target HalfFloat. GPU/browser tertentu (sering di HP) tidak mendukungnya,
      // lalu hasilnya rusak dan muncul sebagai putih menyala. Kalau tidak didukung, pakai render biasa.
      let floatRTCache = null;
      function hasFloatRT() {
        if (floatRTCache !== null) return floatRTCache;
        const gl = renderer.getContext();
        const ok = renderer.capabilities.isWebGL2
          ? !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
          : !!(gl.getExtension('OES_texture_half_float') && gl.getExtension('EXT_color_buffer_half_float'));
        floatRTCache = ok;
        if (!ok) { console.warn('Float render target tidak didukung: efek post-processing dimatikan.'); setTimeout(() => showToast('GPU tidak mendukung float: efek render (bloom, AO, SSR) dimatikan'), 1200); }
        return ok;
      }
      function renderWithEngine(cam, plain, dofOn, mbOn, finalRender) {
        // Environment studio untuk viewport Material Preview (lebih redup) dan Rendered; mode lain tanpa environment
        if (!finalRender) applyEngineEnv(state.shadingMode === 'material' || state.shadingMode === 'rendered', state.shadingMode === 'material' ? 0.5 : 0.4);
        // Material Preview: cahaya sedikit diredupkan agar warna tidak pucat dan bidang punya kontras (mirip Blender)
        // Solid: cahaya sedikit diredupkan supaya sisi-sisi kubus tetap terbaca (Blender Solid tidak putih polos)
        const wantScale = (finalRender || state.shadingMode === 'material' || state.shadingMode === 'rendered') ? 0.6 : (state.shadingMode === 'solid' ? 0.45 : 1);
        // Solid seperti Blender hanya memakai studio light: lampu titik/sorot dari scene disembunyikan sementara
        // (jika tidak, permukaan rata mendapat gradasi dari jarak lampu). Lampu yang disembunyikan user tidak diubah.
        const sceneLightsOn = finalRender || state.shadingMode !== 'solid';
        scene.traverse(o => {
          if (!(o.isPointLight || o.isSpotLight)) return;
          if (!sceneLightsOn && o.visible) { o.visible = false; o.userData.hiddenBySolid = true; }
          else if (sceneLightsOn && o.userData.hiddenBySolid) { o.visible = true; o.userData.hiddenBySolid = false; }
        });
        if ((state.lightScale || 1) !== wantScale) {
          state.lightScale = wantScale;
          hemiLight.intensity = 0.75 * wantScale;
          dirLight.intensity = (state.sunBase ?? 1.4) * wantScale;
        }
        const eng = state.renderEngine;
        if (eng === 'workbench' && !plain && finalRender) {
          const wbc = state.engineCfg;
          if (wbc.wbColor === 'material') scene.traverse(o => { if (o.isMesh) o.onBeforeRender = wbHook; });
          else scene.traverse(o => { if (o.isMesh) o.onBeforeRender = function () {}; });
          if (wbc.wbLight === 'flat') {
            wbMat.lights = false;
            scene.overrideMaterial = wbMatBasic;
          } else {
            scene.overrideMaterial = wbMat;
          }
          renderer.render(scene, cam);
          scene.overrideMaterial = null;
          return;
        }
        // Viewport: Solid / Wireframe tetap sederhana. Material Preview dan F12 memakai engine.
        // Material Preview memakai render biasa (tanpa pass efek kustom) dengan environment studio,
        // seperti Workbench yang sudah benar. Pipeline efek lengkap hanya untuk Rendered (F12/animasi).
        if (!finalRender && state.shadingMode === 'material' && !plain) {
          renderer.render(scene, cam);
          return;
        }
        // Engine Studio: jalur ringan (satu pass, tone mapping ACES, bayangan lampu). Dipakai di viewport Rendered dan F12.
        if (eng === 'studio' && (finalRender || state.shadingMode === 'rendered')) {
          const prevTM = renderer.toneMapping, prevExp = renderer.toneMappingExposure;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = state.engineCfg.exposure;
          renderer.render(scene, cam);
          renderer.toneMapping = prevTM; renderer.toneMappingExposure = prevExp;
          return;
        }
        // Rendered di viewport juga memakai engine (seperti EEVEE di Blender), bukan hanya F12
        const useEngine = (finalRender || state.shadingMode === 'rendered') && hasFloatRT();
        if (!useEngine || (eng !== 'studio' && eng !== 'eevee' && eng !== 'workbench') || plain) {
          renderer.render(scene, cam);
          return;
        }
        if (eng === 'workbench') {
          const wbc = state.engineCfg;
          if (wbc.wbColor === 'material') scene.traverse(o => { if (o.isMesh) o.onBeforeRender = wbHook; });
          if (wbc.wbLight === 'flat') scene.overrideMaterial = wbMatBasic; else scene.overrideMaterial = wbMat;
          renderer.render(scene, cam);
          scene.overrideMaterial = null;
          return;
        }
        pipelineRender(cam, !!dofOn, !!mbOn, finalRender ? 1 : 0.5);
        return;
        studioQuadInit();
        const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
        studioTargets(sz.x, sz.y);
        applyEngineEnv(true);
        const cfg = state.engineCfg;
        // Latar dikirim lewat uniform (warna sRGB apa adanya), supaya tidak ikut koreksi gamma
        const prevBg = scene.background;
        const bgc = (prevBg && prevBg.isColor) ? prevBg : new THREE.Color(0x1a1a1a);
        studio.comp.uniforms.bgCol.value.set(bgc.r, bgc.g, bgc.b);
        scene.background = null;
        const prevClear = renderer.getClearColor(new THREE.Color());
        const prevClearA = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(studio.rtMain);
        renderer.clear();
        renderer.render(scene, cam);
        renderer.setClearColor(prevClear, prevClearA);
        scene.background = prevBg;
        studio.bright.uniforms.tDiffuse.value = studio.rtMain.texture;
        studio.bright.uniforms.threshold.value = cfg.thresh;
        studio.quadScene.children[0].material = studio.bright;
        renderer.setRenderTarget(studio.rtA);
        renderer.render(studio.quadScene, studio.quadCam);
        for (let it = 0; it < 2; it++) {
          studio.blur.uniforms.tDiffuse.value = studio.rtA.texture;
          studio.blur.uniforms.dir.value.set(1 / studio.rtA.width, 0);
          studio.quadScene.children[0].material = studio.blur;
          renderer.setRenderTarget(studio.rtB);
          renderer.render(studio.quadScene, studio.quadCam);
          studio.blur.uniforms.tDiffuse.value = studio.rtB.texture;
          studio.blur.uniforms.dir.value.set(0, 1 / studio.rtA.height);
          renderer.setRenderTarget(studio.rtA);
          renderer.render(studio.quadScene, studio.quadCam);
        }
        studio.comp.uniforms.tMain.value = studio.rtMain.texture;
        studio.comp.uniforms.tBloom.value = studio.rtA.texture;
        studio.comp.uniforms.bloom.value = cfg.bloom;
        studio.comp.uniforms.exposure.value = cfg.exposure;
        studio.quadScene.children[0].material = studio.comp;
        renderer.setRenderTarget(null);
        renderer.render(studio.quadScene, studio.quadCam);
      }
      document.getElementById('wb-light').addEventListener('change', (e) => { state.engineCfg.wbLight = e.target.value; });
      document.getElementById('wb-color').addEventListener('change', (e) => { state.engineCfg.wbColor = e.target.value; });
      document.getElementById('eng-gamma').addEventListener('change', (e) => { setSharedEngineCfg('gamma', parseFloat(e.target.value) || 2.2); });
      document.getElementById('eng-select').addEventListener('change', (e) => {
        state.renderEngine = e.target.value;
        state.engineCfg = state.engineCfgs[state.renderEngine];
        syncEngineUI();
        syncEngineSections();
        applyEngineEnv(state.renderEngine === 'studio');
        showToast('Engine: ' + e.target.options[e.target.selectedIndex].text);
      });
      [['eng-exposure', 'exposure'], ['eng-bloom', 'bloom'], ['eng-thresh', 'thresh'], ['eng-aos', 'aos'], ['eng-ssrs', 'ssrs'], ['eng-focus', 'focus'], ['eng-shutter', 'shutter']].forEach(([id, key]) => {
        document.getElementById(id).addEventListener('change', (e) => {
          const v = parseFloat(e.target.value) || 0;
          if (key === 'exposure') setSharedEngineCfg('exposure', v); else state.engineCfg[key] = v;
        });
      });
      [['eng-ao', 'ao'], ['eng-ssr', 'ssr'], ['eng-dof', 'dof'], ['eng-mb', 'mb']].forEach(([id, key]) => {
        document.getElementById(id).addEventListener('change', (e) => { state.engineCfg[key] = e.target.checked; });
      });

      const perspCamera = new THREE.PerspectiveCamera(45, viewportContainer.clientWidth / Math.max(1, viewportContainer.clientHeight), 0.1, 1000);
      perspCamera.position.set(5.5, 4.2, 6.2);

      const frustumSize = 8;
      const aspect0 = viewportContainer.clientWidth / Math.max(1, viewportContainer.clientHeight);
      const orthoCamera = new THREE.OrthographicCamera(
        -frustumSize * aspect0 / 2, frustumSize * aspect0 / 2,
        frustumSize / 2, -frustumSize / 2, -100, 1000
      );
      orthoCamera.position.copy(perspCamera.position);
      let activeCamera = perspCamera;

      // Studio Lighting
      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333333, 0.75);
      scene.add(hemiLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
      dirLight.position.set(6, 10, 7);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      // Bias bayangan: mencegah bintik (shadow acne) di permukaan, sama seperti Blender
      dirLight.shadow.bias = -0.001;
      dirLight.shadow.normalBias = 0.05;
      scene.add(dirLight);

      // Grid lantai seperti Blender 3.4.1 (theme 3D View: #545454 dengan alpha 50%)
      function makeFloorGrid(size) {
        const g = new THREE.GridHelper(size, size, 0x545454, 0x545454);
        g.material.transparent = true;
        g.material.opacity = 0.5;
        return g;
      }
      let gridHelper = makeFloorGrid(100);
      scene.add(gridHelper);

      // Sumbu lantai seperti Blender 3.4.1: X merah #ff3352, Y hijau #8bdc00, memanjang sepanjang grid.
      // Tidak ada sumbu vertikal (Blender tidak menggambarnya di viewport).
      const axesHelper = new THREE.Group();
      const axLen = 50;
      axesHelper.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-axLen, 0, 0), new THREE.Vector3(axLen, 0, 0)]), new THREE.LineBasicMaterial({ color: 0xff3352 })));
      axesHelper.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -axLen), new THREE.Vector3(0, 0, axLen)]), new THREE.LineBasicMaterial({ color: 0x8bdc00 })));
      axesHelper.position.y = 0.01;
      scene.add(axesHelper);

      function rebuildFloorGrid(size = 100) {
        scene.remove(gridHelper);
        gridHelper.geometry.dispose();
        gridHelper.material.dispose();
        gridHelper = makeFloorGrid(size);
        gridHelper.visible = state.gridVisible;
        scene.add(gridHelper);
      }

      // OrbitControls & TransformControls
      const orbitControls = new THREE.OrbitControls(activeCamera, renderer.domElement);
      orbitControls.enableDamping = true;
      orbitControls.dampingFactor = 0.08;
      orbitControls.addEventListener('start', () => clearLongPressTimer());

      // ----- Camera View: lihat lewat kamera objek, seperti Numpad 0 di Blender -----
      const camViewCam = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
      let camViewObj = null;
      let sceneCamObj = null, savedView = null, camTween = null;
      // Bingkai Camera View seperti Blender: rasio mengikuti Resolusi output; di luar bingkai gelap
      function camFrameAspect() {
        const x = parseFloat(document.getElementById('out-res-x').value) || 1920;
        const y = parseFloat(document.getElementById('out-res-y').value) || 1080;
        return x / Math.max(1, y);
      }
      function camFrameRect() {
        const W = viewportContainer.clientWidth, H = Math.max(1, viewportContainer.clientHeight);
        const A = camFrameAspect();
        let fw = W, fh = W / A;
        if (fh > H) { fh = H; fw = H * A; }
        return { x: (W - fw) / 2, y: (H - fh) / 2, w: fw, h: fh };
      }
      // Canvas dibuat sebesar r; area di luar bingkai diredupkan dengan bayangan transparan
      function applyCamRect(r, dim) {
        const cv = renderer.domElement;
        cv.style.position = 'absolute';
        cv.style.left = r.x.toFixed(1) + 'px';
        cv.style.top = r.y.toFixed(1) + 'px';
        cv.style.width = r.w.toFixed(1) + 'px';
        cv.style.height = r.h.toFixed(1) + 'px';
        cv.style.boxShadow = dim > 0.001 ? `0 0 0 9999px rgba(0,0,0,${(0.45 * dim).toFixed(3)})` : '';
        renderer.setSize(Math.max(1, Math.round(r.w)), Math.max(1, Math.round(r.h)), false);
      }
      function applyCamFrame(on) {
        const cv = renderer.domElement;
        const W = viewportContainer.clientWidth, H = Math.max(1, viewportContainer.clientHeight);
        if (!on) {
          cv.style.position = ''; cv.style.left = ''; cv.style.top = ''; cv.style.width = ''; cv.style.height = ''; cv.style.boxShadow = '';
          viewportContainer.style.overflow = '';
          renderer.setSize(W, H);
          return;
        }
        viewportContainer.style.overflow = 'hidden';
        applyCamRect(camFrameRect(), 1);
      }
      function updateCameraViewCam(target) {
        const obj = target || camViewObj;
        if (!obj) return;
        if (!state.objects.includes(obj)) { if (obj === camViewObj) exitCameraViewNow(); return; }
        const c = obj.camera || defaultCameraData();
        const aspect = renderAspectOverride || (obj === camViewObj ? camFrameAspect() : (viewportContainer.clientWidth / Math.max(1, viewportContainer.clientHeight)));
        const H = camHalf(c.ortho ? Object.assign({}, c, { ortho: false, lens: 50, fit: 'AUTO' }) : c, 1);
        camViewCam.aspect = aspect;
        const sHalf = (c.sensor / 2) / (c.ortho ? 50 : c.lens);
        const horiz = c.fit === 'HORIZONTAL' || (c.fit !== 'VERTICAL' && aspect >= 1);
        const vfov = horiz ? 2 * Math.atan(sHalf / aspect) : 2 * Math.atan(sHalf);
        camViewCam.fov = THREE.MathUtils.radToDeg(vfov);
        camViewCam.near = c.clipStart;
        camViewCam.far = c.clipEnd;
        if (c.shiftX || c.shiftY) camViewCam.setViewOffset(1000, 1000, c.shiftX * 1000, -c.shiftY * 1000, 1000, 1000);
        else camViewCam.clearViewOffset();
        camViewCam.updateProjectionMatrix();
        obj.mesh.updateMatrixWorld(true);
        obj.mesh.matrixWorld.decompose(camViewCam.position, camViewCam.quaternion, camViewCam.scale);
        camViewCam.updateMatrixWorld(true);
        camViewCam.userData.dof = c.dof;
        if (obj === camViewObj) obj.mesh.visible = false; // badan dan garis kamera tidak terlihat dari dalam (seperti Blender)
        if (c.ortho) {
          // Orthografis: kamera perspektif dengan FOV sangat sempit, mundur sejauh D (hampir paralel)
          const D = 200;
          const Hw = (c.orthoScale || 6) / 2;
          camViewCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan((Hw / aspect) / D));
          camViewCam.position.add(new THREE.Vector3(0, 0, D).applyQuaternion(camViewCam.quaternion));
          camViewCam.near = D - 150;
          camViewCam.far = D + c.clipEnd;
          camViewCam.updateProjectionMatrix();
          camViewCam.updateMatrixWorld(true);
        }
      }

      // Kamera untuk render (F12 dan Render Animation): kamera terakhir dari Camera View, atau kamera pertama di scene
      let renderAspectOverride = null;
      function renderCameraForFrame(aspect) {
        const cam = (sceneCamObj && state.objects.includes(sceneCamObj)) ? sceneCamObj : state.objects.find(o => o.isCamera);
        if (!cam) return activeCamera;
        renderAspectOverride = aspect || null;
        updateCameraViewCam(cam);
        renderAspectOverride = null;
        return camViewCam;
      }

      // Transisi halus seperti Blender: kamera perspektif bergerak dari pandangan awal ke tujuan
      function startCamTween(fromCam, toP, toQ, toFov, onDone, view) {
        camTween = { cam: fromCam, fromP: fromCam.position.clone(), fromQ: fromCam.quaternion.clone(), fromFov: fromCam.fov, toP: toP.clone(), toQ: toQ.clone(), toFov, t0: performance.now(), dur: 480, onDone, view: view || null };
        activeCamera = fromCam;
        transformControls.camera = activeCamera;
      }
      function stepCamTween() {
        if (!camTween) return;
        const tw = camTween;
        const k = Math.min(1, (performance.now() - tw.t0) / tw.dur);
        const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        tw.cam.position.lerpVectors(tw.fromP, tw.toP, ease);
        tw.cam.quaternion.copy(tw.fromQ).slerp(tw.toQ, ease);
        tw.cam.fov = tw.fromFov + (tw.toFov - tw.fromFov) * ease;
        if (tw.view) {
          const v = tw.view, L = (a, b) => a + (b - a) * ease;
          const r = { x: L(v.from.x, v.to.x), y: L(v.from.y, v.to.y), w: L(v.from.w, v.to.w), h: L(v.from.h, v.to.h) };
          applyCamRect(r, L(v.dimFrom, v.dimTo));
          tw.cam.aspect = r.w / Math.max(1, r.h);
        }
        tw.cam.updateProjectionMatrix();
        if (k >= 1) { camTween = null; tw.onDone(); }
      }

      function setCameraView(obj) {
        const W = viewportContainer.clientWidth, H = Math.max(1, viewportContainer.clientHeight);
        if (obj) {
          camTween = null;
          if (!camViewObj) {
            savedView = { p: activeCamera.position.clone(), q: activeCamera.quaternion.clone(), target: orbitControls.target.clone(), fov: perspCamera.fov, isOrtho: state.isOrtho };
            perspCamera.position.copy(activeCamera.position);
            perspCamera.quaternion.copy(activeCamera.quaternion);
          }
          if (camViewObj && camViewObj !== obj && camViewObj.mesh) camViewObj.mesh.visible = camViewObj.visible !== false;
          camViewObj = obj;
          sceneCamObj = obj;
          obj.mesh.visible = false;
          orbitControls.enabled = false;
          updateCameraViewCam(obj);
          const full = { x: 0, y: 0, w: W, h: H };
          startCamTween(perspCamera, camViewCam.position, camViewCam.quaternion, camViewCam.fov, () => {
            activeCamera = camViewCam;
            applyCamFrame(true);
            orbitControls.object = camViewCam;
            transformControls.camera = activeCamera;
            updateViewportStats();
          }, { from: full, to: camFrameRect(), dimFrom: 0, dimTo: 1 });
          updateViewportStats();
        } else {
          if (!camViewObj) return;
          const was = camViewObj, back = savedView;
          updateCameraViewCam(was);
          const fr = camFrameRect();
          camViewObj = null;
          camTween = null;
          perspCamera.position.copy(camViewCam.position);
          perspCamera.quaternion.copy(camViewCam.quaternion);
          perspCamera.fov = camViewCam.fov;
          perspCamera.aspect = fr.w / Math.max(1, fr.h);
          perspCamera.updateProjectionMatrix();
          startCamTween(perspCamera, back ? back.p : perspCamera.position, back ? back.q : perspCamera.quaternion, back ? back.fov : perspCamera.fov, () => {
            if (was.mesh) was.mesh.visible = was.visible !== false;
            applyCamFrame(false);
            perspCamera.aspect = W / H;
            perspCamera.updateProjectionMatrix();
            activeCamera = (back && back.isOrtho) ? orthoCamera : perspCamera;
            if (back) orbitControls.target.copy(back.target);
            orbitControls.object = activeCamera;
            orbitControls.enabled = true;
            transformControls.camera = activeCamera;
            savedView = null;
            updateViewportStats();
          }, { from: fr, to: { x: 0, y: 0, w: W, h: H }, dimFrom: 1, dimTo: 0 });
          updateViewportStats();
        }
      }
      // Keluar dari Camera View tanpa animasi dan tanpa memanggil updateCameraViewCam (hindari rekursi)
      function exitCameraViewNow() {
        camViewObj = null;
        camTween = null;
        camLensDrag = null;
        if (!activeCamera || activeCamera !== camViewCam) return;
        const back = savedView;
        activeCamera = (back && back.isOrtho) ? orthoCamera : perspCamera;
        if (back) { perspCamera.position.copy(back.p); perspCamera.quaternion.copy(back.q); perspCamera.fov = back.fov; perspCamera.updateProjectionMatrix(); orbitControls.target.copy(back.target); }
        savedView = null;
        applyCamFrame(false);
        orbitControls.object = activeCamera;
        orbitControls.enabled = true;
        transformControls.camera = activeCamera;
        state.objects.forEach(o => { if (o.mesh && o.isCamera) o.mesh.visible = o.visible !== false; });
      }
      function toggleCameraView() {
        if (camViewObj) { setCameraView(null); return; }
        const sel = getSelectedObject();
        if (!sel || !sel.isCamera) { showToast('Pilih objek kamera dulu'); return; }
        setCameraView(sel);
      }

      // ----------------------------------------------------------------------
      // GIZMO TRANSFORM GAYA BLENDER (move / rotate / scale), pengganti TransformControls
      // ----------------------------------------------------------------------
      const GIZMO_COL = { x: 0xe5484d, y: 0x3dd68c, z: 0x3b82f6, sel: 0xffd60a };
