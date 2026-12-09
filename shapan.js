// 观山 · 写实 3D 地形沙盘引擎（Three.js + A100 FLUX 航拍实景贴图 + 水力侵蚀 16-bit 高程）
(function(global){
  'use strict';

  const S24 = (typeof KD_S24 !== 'undefined') ? KD_S24 :
    ['子','癸','丑','艮','寅','甲','卯','乙','辰','巽','巳','丙','午','丁','未','坤','申','庚','酉','辛','戌','乾','亥','壬'];
  const SIZE = 24; // 3D 世界边长（-12 .. +12）

  function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }
  function normDeg(d){ return ((d % 360) + 360) % 360; }
  function degToShan(deg){
    const d = normDeg(deg);
    const idx = Math.floor(((d + 7.5) % 360) / 15);
    const center = idx * 15;
    let diff = d - center;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const shan = S24[idx];
    let riding = '';
    if (Math.abs(Math.abs(diff) - 7.5) <= 1.5) {
      const nextIdx = diff >= 0 ? (idx + 1) % 24 : (idx + 23) % 24;
      riding = diff >= 0 ? (shan + S24[nextIdx]) : (S24[nextIdx] + shan);
    }
    return { shan, idx, deg: Math.round(d * 10) / 10, riding };
  }
  function bearingFromXY(x1, y1, x2, y2){
    return normDeg(Math.atan2(x2 - x1, -(y2 - y1)) * 180 / Math.PI);
  }

  // 生成透明 24 山罗盘 CanvasTexture（贴到 3D 山体上）
  function makeCompassTexture(xiangDeg){
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 1024;
    const ctx = cv.getContext('2d');
    const cx = 512, cy = 512;
    const R_OUT = 468, R_MID = 382, R_IN = 300;

    // 外环半透明暗金底，中心通透
    const g = ctx.createRadialGradient(cx, cy, 240, cx, cy, R_OUT);
    g.addColorStop(0, 'rgba(10,16,22,0)');
    g.addColorStop(0.55, 'rgba(10,16,22,0.52)');
    g.addColorStop(1, 'rgba(10,16,22,0.72)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R_OUT, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(240,214,154,0.92)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R_OUT, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(212,177,106,0.65)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R_MID, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R_IN, 0, Math.PI * 2); ctx.stroke();

    const xiang = degToShan(xiangDeg);
    const zuo = degToShan(xiangDeg + 180);

    for (let i = 0; i < 24; i++) {
      const ea = (i * 15 - 7.5 - 90) * Math.PI / 180;
      ctx.strokeStyle = 'rgba(212,177,106,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ea) * 90, cy + Math.sin(ea) * 90);
      ctx.lineTo(cx + Math.cos(ea) * R_OUT, cy + Math.sin(ea) * R_OUT);
      ctx.stroke();

      const a = (i * 15 - 90) * Math.PI / 180;
      const rTxt = (R_OUT + R_MID) * 0.5;
      const tx = cx + Math.cos(a) * rTxt, ty = cy + Math.sin(a) * rTxt;
      const s = S24[i];
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(i * 15 * Math.PI / 180);
      ctx.fillStyle = s === xiang.shan ? '#ff7d6b' : (s === zuo.shan ? '#75c8e2' : '#f7edd6');
      ctx.font = '700 38px "Songti SC","Noto Serif SC",serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s, 0, 0);
      ctx.restore();
    }

    // 坐山→朝向 天心红线
    const xr = (xiangDeg - 90) * Math.PI / 180;
    ctx.strokeStyle = '#ff6b57'; ctx.lineWidth = 5;
    ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(xr) * 485, cy - Math.sin(xr) * 485);
    ctx.lineTo(cx + Math.cos(xr) * 485, cy + Math.sin(xr) * 485);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff6b57';
    ctx.beginPath(); ctx.arc(cx + Math.cos(xr) * 470, cy + Math.sin(xr) * 470, 12, 0, Math.PI * 2); ctx.fill();

    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function createApp(){
    const $ = s => document.querySelector(s);
    const list = (typeof TERRAIN3D !== 'undefined') ? TERRAIN3D : [];
    const state = {
      cur: null,
      gridN: 256,
      heights: null,       // Float32Array (256x256, meters)
      exag: 1.15,
      sunDeg: 315,
      showLabels: true,
      showCompass: false,
      point: [0, 0],       // [-1..1, -1..1]
      bearing: 180,
      profilePts: null,
      pickMode: '',        // '' | 'prof1' | 'prof2' | 'long' | 'lai' | 'qu' | 'feng'
      profStart: null,
      liqi: { long: '', lai: [], qu: [], feng: [] },
      // 轨道相机球坐标
      cam: { yaw: -0.45, pitch: 0.64, dist: 23.5, tx: 0, ty: 1.6, tz: 0 },
      targetCam: null
    };

    let renderer, scene, camera, sunLight, terrainMesh, skirtGroup, waterMesh, compassMesh, profLine, pinMesh;
    let rafId = 0;

    function normToWorld(nx, ny, hMeters){
      const m = state.cur;
      const wx = nx * (SIZE * 0.5);
      const wz = ny * (SIZE * 0.5);
      const relief = Math.max(1, m.maxH - m.minH);
      const wy = ((hMeters - m.minH) / relief) * 5.8 * state.exag;
      return new THREE.Vector3(wx, wy, wz);
    }

    function sampleH(nx, ny){
      if (!state.heights) return 0;
      const N = state.gridN;
      const fx = clamp((nx + 1) * 0.5 * (N - 1), 0, N - 1.001);
      const fy = clamp((ny + 1) * 0.5 * (N - 1), 0, N - 1.001);
      const ix = fx | 0, iy = fy | 0, dx = fx - ix, dy = fy - iy;
      const H = state.heights;
      const a = H[iy * N + ix], b = H[iy * N + ix + 1];
      const c = H[(iy + 1) * N + ix], d = H[(iy + 1) * N + ix + 1];
      return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
    }

    function initThree(){
      const wrap = $('#gl-wrap');
      if (!wrap || typeof THREE === 'undefined') return;
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(wrap.clientWidth || window.innerWidth, wrap.clientHeight || window.innerHeight);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      wrap.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x6d8ea4);
      scene.fog = new THREE.FogExp2(0x7c9bb0, 0.0115);

      camera = new THREE.PerspectiveCamera(42, (wrap.clientWidth || 800) / (wrap.clientHeight || 600), 0.2, 220);

      // 晨光天穹（渐变天空球）
      const skyGeo = new THREE.SphereGeometry(120, 24, 16);
      const pos = skyGeo.attributes.position;
      const cols = [];
      const cTop = new THREE.Color(0x284b6e), cMid = new THREE.Color(0x88aac0), cBot = new THREE.Color(0x1b2832);
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 120;
        const c = y >= 0 ? cMid.clone().lerp(cTop, Math.pow(y, 0.65)) : cMid.clone().lerp(cBot, Math.min(1, -y * 2.5));
        cols.push(c.r, c.g, c.b);
      }
      skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });
      scene.add(new THREE.Mesh(skyGeo, skyMat));

      // 天光 + 太阳主光 + 柔和背光
      scene.add(new THREE.HemisphereLight(0xdbeeff, 0x3b4a3e, 0.72));
      sunLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
      updateSunPos();
      scene.add(sunLight);
      const fill = new THREE.DirectionalLight(0x8ab4d8, 0.32);
      fill.position.set(16, 10, 18);
      scene.add(fill);

      // 选点立极标针
      const pinGeo = new THREE.CylinderGeometry(0.05, 0.02, 1.1, 10);
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xf4d27e, roughness: 0.35, metalness: 0.4 });
      const headGeo = new THREE.SphereGeometry(0.18, 14, 12);
      const headMat = new THREE.MeshStandardMaterial({ color: 0xd94b38, roughness: 0.3 });
      pinMesh = new THREE.Group();
      const stem = new THREE.Mesh(pinGeo, pinMat); stem.position.y = 0.55;
      const head = new THREE.Mesh(headGeo, headMat); head.position.y = 1.15;
      pinMesh.add(stem, head);
      scene.add(pinMesh);

      window.addEventListener('resize', () => {
        if (!renderer || !camera) return;
        const w = wrap.clientWidth || window.innerWidth, h = wrap.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });

      bindOrbitControls(wrap);
      animate();
    }

    function updateSunPos(){
      if (!sunLight) return;
      const r = state.sunDeg * Math.PI / 180;
      sunLight.position.set(Math.sin(r) * 26, 22, -Math.cos(r) * 26);
    }

    function updateCamera(){
      if (!camera) return;
      if (state.targetCam) {
        const tc = state.targetCam, c = state.cam;
        let done = true;
        ['yaw','pitch','dist','tx','ty','tz'].forEach(k => {
          const d = tc[k] - c[k];
          if (Math.abs(d) > 0.004) { c[k] += d * 0.14; done = false; }
          else c[k] = tc[k];
        });
        if (done) state.targetCam = null;
      }
      const c = state.cam;
      const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      camera.position.set(
        c.tx + Math.sin(c.yaw) * cp * c.dist,
        c.ty + sp * c.dist,
        c.tz + Math.cos(c.yaw) * cp * c.dist
      );
      camera.lookAt(c.tx, c.ty, c.tz);
    }

    // 同步 3D 投影地标 DOM
    function updateLabels(){
      const layer = $('#labels-layer');
      if (!layer || !camera || !state.cur) return;
      layer.style.display = state.showLabels ? 'block' : 'none';
      if (!state.showLabels) return;
      const w = window.innerWidth, h = window.innerHeight;
      const pins = layer.querySelectorAll('.m-pin');
      const markers = state.cur.markers || [];
      pins.forEach((el, i) => {
        const m = markers[i];
        if (!m) return;
        const v = normToWorld(m.x, m.y, sampleH(m.x, m.y));
        v.y += 0.25;
        v.project(camera);
        if (v.z > 1) { el.style.opacity = '0'; return; }
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.left = sx.toFixed(1) + 'px';
        el.style.top = sy.toFixed(1) + 'px';
      });
    }

    function animate(){
      rafId = requestAnimationFrame(animate);
      updateCamera();
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
        updateLabels();
      }
    }

    // ===== 加载指定 3D 地形模型（高程 PNG + A100 FLUX 航拍 WebP 贴图）=====
    function loadModel(model){
      state.cur = model;
      state.point = model.defaultPoint ? model.defaultPoint.slice() : [0, 0];
      state.bearing = model.defaultBearing != null ? model.defaultBearing : 180;
      state.profilePts = model.defaultProfile ? model.defaultProfile.slice() : [-0.6, 0, 0.6, 0];
      state.liqi = { long: '', lai: [], qu: [], feng: [] };
      state.pickMode = '';

      if ($('#loading')) $('#loading').classList.add('on');
      if ($('#cur-name')) $('#cur-name').textContent = model.name;
      if ($('#cur-cat')) $('#cur-cat').textContent = model.cat;
      if ($('#teach-title')) $('#teach-title').textContent = `${model.name} · ${model.sub}`;
      if ($('#teach-p')) $('#teach-p').textContent = model.teach;
      if ($('#teach-src')) $('#teach-src').textContent = `出处：${model.src} · 海拔 ${Math.round(model.minH)}–${Math.round(model.maxH)}m`;
      if ($('#teach-lec')) $('#teach-lec').href = `./#lec=${model.lec}`;
      document.querySelectorAll('.mtab').forEach(b => b.classList.toggle('on', b.dataset.mid === model.id));

      // 构建地标 DOM
      const layer = $('#labels-layer');
      if (layer) {
        layer.innerHTML = (model.markers || []).map(m =>
          `<div class="m-pin ${m.kind || ''}"><div class="m-tag">${m.label}</div><div class="m-stem"></div><div class="m-dot"></div></div>`
        ).join('');
      }

      if (!scene) { syncUI(); return; }

      // 并行加载 16-bit 高程图与 FLUX 写实航拍贴图
      const hImg = new Image();
      hImg.crossOrigin = 'anonymous';
      const texLoader = new THREE.TextureLoader();

      let hReady = false, tReady = false, colorTex = null;
      const finish = () => {
        if (!hReady || !tReady) return;
        buildTerrainMesh(colorTex);
        if ($('#loading')) $('#loading').classList.remove('on');
        syncUI();
        renderProfile();
      };

      hImg.onload = () => {
        const cv = document.createElement('canvas');
        const N = hImg.width || 256;
        state.gridN = N;
        cv.width = N; cv.height = N;
        const c2 = cv.getContext('2d');
        c2.drawImage(hImg, 0, 0);
        const px = c2.getImageData(0, 0, N, N).data;
        const arr = new Float32Array(N * N);
        const relief = model.maxH - model.minH;
        for (let i = 0; i < N * N; i++) {
          const v16 = (px[i * 4] << 8) | px[i * 4 + 1];
          arr[i] = model.minH + (v16 / 65535) * relief;
        }
        state.heights = arr;
        hReady = true;
        finish();
      };
      hImg.src = model.heightImg;

      texLoader.load(model.texImg, tex => {
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
        colorTex = tex;
        tReady = true;
        finish();
      });
    }

    function buildTerrainMesh(colorTex){
      if (terrainMesh) { scene.remove(terrainMesh); terrainMesh.geometry.dispose(); terrainMesh.material.dispose(); }
      if (skirtGroup) { scene.remove(skirtGroup); }
      if (waterMesh) { scene.remove(waterMesh); waterMesh.geometry.dispose(); waterMesh.material.dispose(); }

      const N = state.gridN;
      const geo = new THREE.PlaneBufferGeometry(SIZE, SIZE, N - 1, N - 1);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const m = state.cur;
      const relief = Math.max(1, m.maxH - m.minH);
      const H = state.heights;
      for (let i = 0; i < pos.count; i++) {
        const y = ((H[i] - m.minH) / relief) * 5.8 * state.exag;
        pos.setY(i, y);
      }
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: colorTex,
        bumpMap: colorTex,
        bumpScale: 0.14,
        roughness: 0.86,
        metalness: 0.04
      });
      terrainMesh = new THREE.Mesh(geo, mat);
      scene.add(terrainMesh);

      // 四周木墨底座围裙（沙盘质感）
      skirtGroup = new THREE.Group();
      const skirtMat = new THREE.MeshStandardMaterial({ color: 0x1e252a, roughness: 0.9, side: THREE.DoubleSide });
      const baseY = -1.1;
      const makeWall = (pts) => {
        const g = new THREE.BufferGeometry();
        const verts = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          verts.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, baseY, a.z);
          verts.push(b.x, b.y, b.z, b.x, baseY, b.z, a.x, baseY, a.z);
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        g.computeVertexNormals();
        skirtGroup.add(new THREE.Mesh(g, skirtMat));
      };
      const row = (gy) => Array.from({length: N}, (_, gx) => normToWorld(-1 + 2 * gx / (N - 1), -1 + 2 * gy / (N - 1), H[gy * N + gx]));
      const col = (gx) => Array.from({length: N}, (_, gy) => normToWorld(-1 + 2 * gx / (N - 1), -1 + 2 * gy / (N - 1), H[gy * N + gx]));
      makeWall(row(0)); makeWall(row(N - 1)); makeWall(col(0)); makeWall(col(N - 1));
      scene.add(skirtGroup);

      // 反光半透明水面
      const waterY = ((m.waterLevel - m.minH) / relief) * 5.8 * state.exag;
      const wGeo = new THREE.PlaneBufferGeometry(SIZE - 0.04, SIZE - 0.04);
      wGeo.rotateX(-Math.PI / 2);
      const wMat = new THREE.MeshPhongMaterial({
        color: 0x1d5d76, specular: 0x8ccae0, shininess: 90, transparent: true, opacity: 0.42
      });
      waterMesh = new THREE.Mesh(wGeo, wMat);
      waterMesh.position.y = Math.max(0.06, waterY);
      scene.add(waterMesh);

      updatePinAndCompass();
      updateProfileLine3D();
    }

    function applyExag(){
      if (!terrainMesh || !state.heights || !state.cur) return;
      const pos = terrainMesh.geometry.attributes.position;
      const m = state.cur, relief = Math.max(1, m.maxH - m.minH), H = state.heights;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, ((H[i] - m.minH) / relief) * 5.8 * state.exag);
      }
      pos.needsUpdate = true;
      terrainMesh.geometry.computeVertexNormals();
      if (waterMesh) {
        const wy = ((m.waterLevel - m.minH) / relief) * 5.8 * state.exag;
        waterMesh.position.y = Math.max(0.06, wy);
      }
      updatePinAndCompass();
      updateProfileLine3D();
    }

    function updatePinAndCompass(){
      if (!state.cur || !state.heights) return;
      const [nx, ny] = state.point;
      const h = sampleH(nx, ny);
      const p = normToWorld(nx, ny, h);
      if (pinMesh) pinMesh.position.copy(p);

      if (compassMesh) { scene.remove(compassMesh); compassMesh.geometry.dispose(); compassMesh.material.map.dispose(); compassMesh.material.dispose(); compassMesh = null; }
      if (state.showCompass && scene) {
        const g = new THREE.PlaneBufferGeometry(9.2, 9.2);
        g.rotateX(-Math.PI / 2);
        const tex = makeCompassTexture(state.bearing);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        compassMesh = new THREE.Mesh(g, mat);
        compassMesh.position.set(p.x, p.y + 0.55, p.z);
        scene.add(compassMesh);
      }
    }

    function updateProfileLine3D(){
      if (profLine) { scene.remove(profLine); profLine.geometry.dispose(); profLine.material.dispose(); profLine = null; }
      const drawerOn = $('#drawer-profile') && $('#drawer-profile').classList.contains('on');
      if (!scene || !state.profilePts || !state.heights || !drawerOn) return;
      const [x1, y1, x2, y2] = state.profilePts;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const f = i / 48;
        const nx = x1 + (x2 - x1) * f, ny = y1 + (y2 - y1) * f;
        const v = normToWorld(nx, ny, sampleH(nx, ny));
        v.y += 0.16;
        pts.push(v);
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      profLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd166 }));
      scene.add(profLine);
    }

    function renderProfile(){
      const cv = $('#prof-cv');
      if (!cv || !state.profilePts || !state.heights || !state.cur) return;
      const ctx = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(260, Math.round(cv.getBoundingClientRect().width || 380));
      const H = 132;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.save(); ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0c1116'; ctx.fillRect(0, 0, W, H);

      const [x1, y1, x2, y2] = state.profilePts;
      const samples = 64, hs = [];
      for (let i = 0; i <= samples; i++) {
        const f = i / samples;
        hs.push(sampleH(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f));
      }
      const mn = Math.min(...hs), mx = Math.max(...hs), span = Math.max(5, mx - mn);
      const padL = 38, padR = 12, padT = 16, padB = 22, cw = W - padL - padR, ch = H - padT - padB;

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.fillStyle = '#8e99a4'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let g = 0; g <= 2; g++) {
        const y = padT + ch * (g / 2);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(mx - span * (g / 2)) + 'm', padL - 5, y);
      }
      ctx.beginPath();
      ctx.moveTo(padL, padT + ch);
      hs.forEach((h, i) => ctx.lineTo(padL + (i / samples) * cw, padT + (1 - (h - mn) / span) * ch));
      ctx.lineTo(padL + cw, padT + ch); ctx.closePath();
      const grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
      grad.addColorStop(0, 'rgba(212,177,106,0.48)'); grad.addColorStop(1, 'rgba(72,126,104,0.10)');
      ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = '#f4dfad'; ctx.lineWidth = 2;
      ctx.beginPath();
      hs.forEach((h, i) => {
        const x = padL + (i / samples) * cw, y = padT + (1 - (h - mn) / span) * ch;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      const distM = Math.round(Math.hypot(x2 - x1, y2 - y1) * (state.cur.spanM * 0.5));
      const dh = Math.round(hs[samples] - hs[0]);
      const mid = hs[samples >> 1], lmid = (hs[0] + hs[samples]) * 0.5;
      const shape = mid > lmid + span * 0.12 ? '中段微凸（落脉 / 起泡）' :
                    mid < lmid - span * 0.12 ? '中段下凹（凹沟 / 堂洼）' : '中段平缓';
      if ($('#pinfo')) {
        $('#pinfo').innerHTML = `距离 <b>${distM}m</b> · 高差 <b>${dh>=0?'+':''}${dh}m</b> · 形态：<b>${shape}</b>`;
      }
      ctx.restore();
    }

    function renderLiqi(){
      const xiang = degToShan(state.bearing);
      const zuo = degToShan(state.bearing + 180);
      if ($('#val-zx')) $('#val-zx').textContent = `${zuo.shan}山${xiang.shan}向 (${xiang.deg}°)`;
      const tags = $('#lq-tags');
      if (tags) {
        const arr = [];
        if (state.liqi.long) arr.push(`<span class="ltag">入首龙：${state.liqi.long} <i data-rm="long">×</i></span>`);
        state.liqi.lai.forEach((x, i) => arr.push(`<span class="ltag">来水：${x.d} <i data-rm="lai:${i}">×</i></span>`));
        state.liqi.qu.forEach((x, i) => arr.push(`<span class="ltag">去水：${x.d} <i data-rm="qu:${i}">×</i></span>`));
        state.liqi.feng.forEach((x, i) => arr.push(`<span class="ltag">砂峰：${x.d} <i data-rm="feng:${i}">×</i></span>`));
        tags.innerHTML = arr.length ? arr.join('') : '<span style="color:var(--mute);font-size:12px">点上方按钮后，直接在 3D 山体上点一下即可自动读山并对照杨公口诀。</span>';
      }
      const res = $('#lq-res');
      if (res && typeof kdCheck === 'function') {
        const hits = kdCheck({ zuo: zuo.shan, long: state.liqi.long, lai: state.liqi.lai, qu: state.liqi.qu, feng: state.liqi.feng });
        res.innerHTML = hits.length ? hits.map(h => {
          const cls = h.lv === '凶' ? 'bad' : (h.lv === '吉' ? 'ok' : '');
          return `<div class="lhit ${cls}"><b>[${h.lv}] ${h.name}</b><p>${h.msg}</p><small>${h.src}</small></div>`;
        }).join('') : '<div style="color:var(--mute);font-size:12px;margin-top:6px">暂未触发八煞、劫煞、隔壁口、黄泉、归元水、河洛或串珠条目。</div>';
      }
    }

    function syncUI(){
      if (!state.cur) return;
      const h = state.heights ? Math.round(sampleH(state.point[0], state.point[1])) : '--';
      const xiang = degToShan(state.bearing), zuo = degToShan(state.bearing + 180);
      if ($('#hud-read')) $('#hud-read').innerHTML = `立极海拔 <b>${h}m</b> · <b>${zuo.shan}山${xiang.shan}向</b>`;
      if ($('#btn-labels')) $('#btn-labels').classList.toggle('on', state.showLabels);
      if ($('#btn-compass')) $('#btn-compass').classList.toggle('on', state.showCompass);
      renderLiqi();
    }

    function openDrawer(name){
      document.querySelectorAll('.drawer').forEach(d => d.classList.toggle('on', d.id === 'drawer-' + name));
      document.querySelectorAll('.dbtn').forEach(b => b.classList.toggle('on', b.dataset.drawer === name));
      if (name === 'profile') { updateProfileLine3D(); renderProfile(); }
      else { updateProfileLine3D(); }
      if (name === 'liqi') { state.showCompass = true; updatePinAndCompass(); syncUI(); }
    }
    function closeDrawers(){
      document.querySelectorAll('.drawer').forEach(d => d.classList.remove('on'));
      document.querySelectorAll('.dbtn').forEach(b => b.classList.remove('on'));
      updateProfileLine3D();
    }

    // ===== 轨道旋转 / 缩放 / 3D 射线点选 =====
    function bindOrbitControls(el){
      let dragging = false, moved = false, lx = 0, ly = 0, pinch = 0;
      const raycaster = new THREE.Raycaster();

      el.addEventListener('pointerdown', e => {
        if (e.pointerType === 'touch' && !e.isPrimary) return;
        dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
        state.targetCam = null;
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        lx = e.clientX; ly = e.clientY;
        state.cam.yaw -= dx * 0.008;
        state.cam.pitch = clamp(state.cam.pitch + dy * 0.006, 0.14, 1.48);
      });
      el.addEventListener('pointerup', e => {
        if (!dragging) return;
        dragging = false;
        if (!moved && terrainMesh && camera) {
          const rect = el.getBoundingClientRect();
          const ndc = new THREE.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObject(terrainMesh);
          if (hits.length) {
            const p = hits[0].point;
            const nx = clamp(p.x / (SIZE * 0.5), -1, 1);
            const ny = clamp(p.z / (SIZE * 0.5), -1, 1);
            handleHit(nx, ny);
          }
        }
      });
      el.addEventListener('wheel', e => {
        e.preventDefault();
        state.targetCam = null;
        state.cam.dist = clamp(state.cam.dist * (e.deltaY > 0 ? 1.09 : 0.92), 7.5, 44);
      }, { passive: false });
      el.addEventListener('touchstart', e => {
        if (e.touches.length === 2) {
          dragging = false;
          pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        }
      }, { passive: true });
      el.addEventListener('touchmove', e => {
        if (e.touches.length === 2 && pinch > 0) {
          const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          state.cam.dist = clamp(state.cam.dist * (pinch / d), 7.5, 44);
          pinch = d;
        }
      }, { passive: true });
    }

    function handleHit(nx, ny){
      if (state.pickMode === 'prof1') {
        state.profStart = [nx, ny]; state.pickMode = 'prof2';
        if ($('#pinfo')) $('#pinfo').textContent = '已定起点，请再点第二个位置切剖面…';
        return;
      }
      if (state.pickMode === 'prof2') {
        state.profilePts = [state.profStart[0], state.profStart[1], nx, ny];
        state.pickMode = '';
        updateProfileLine3D(); renderProfile(); openDrawer('profile');
        return;
      }
      if (['long','lai','qu','feng'].includes(state.pickMode)) {
        const deg = bearingFromXY(state.point[0], state.point[1], nx, ny);
        const info = degToShan(deg), val = info.riding || info.shan;
        if (state.pickMode === 'long') state.liqi.long = val;
        else state.liqi[state.pickMode].push({ d: val });
        state.pickMode = '';
        document.querySelectorAll('[data-pick]').forEach(b => b.classList.remove('on'));
        syncUI(); openDrawer('liqi');
        return;
      }
      state.point = [nx, ny];
      updatePinAndCompass();
      syncUI();
    }

    function bindEvents(){
      const tabs = $('#model-tabs');
      if (tabs) {
        tabs.innerHTML = list.map((m, i) => `<button type="button" class="mtab${i===0?' on':''}" data-mid="${m.id}">${m.name}</button>`).join('');
      }
      document.body.addEventListener('click', e => {
        const b = e.target.closest('button, i[data-rm]');
        if (!b) return;
        if (b.dataset.mid) {
          const m = list.find(x => x.id === b.dataset.mid);
          if (m) loadModel(m);
        } else if (b.dataset.drawer) {
          const cur = $('#drawer-' + b.dataset.drawer);
          if (cur && cur.classList.contains('on')) closeDrawers();
          else openDrawer(b.dataset.drawer);
        } else if (b.hasAttribute('data-close')) {
          closeDrawers();
        } else if (b.id === 'btn-labels') {
          state.showLabels = !state.showLabels; syncUI();
        } else if (b.id === 'btn-compass') {
          state.showCompass = !state.showCompass; updatePinAndCompass(); syncUI();
        } else if (b.id === 'btn-top') {
          state.targetCam = { yaw: 0, pitch: 1.44, dist: 24, tx: 0, ty: 1.0, tz: 0 };
        } else if (b.id === 'btn-iso') {
          state.targetCam = { yaw: -0.45, pitch: 0.64, dist: 23.5, tx: 0, ty: 1.6, tz: 0 };
        } else if (b.id === 'btn-eye') {
          const p = normToWorld(state.point[0], state.point[1], sampleH(state.point[0], state.point[1]));
          const br = state.bearing * Math.PI / 180;
          state.targetCam = { yaw: br + Math.PI, pitch: 0.22, dist: 9.5, tx: p.x + Math.sin(br) * 3.5, ty: p.y + 0.8, tz: p.z - Math.cos(br) * 3.5 };
        } else if (b.id === 'btn-prof-cross') {
          const [x, y] = state.point;
          state.profilePts = [clamp(x - 0.55, -0.95, 0.95), y, clamp(x + 0.55, -0.95, 0.95), y];
          updateProfileLine3D(); renderProfile();
        } else if (b.id === 'btn-prof-dir') {
          const [x, y] = state.point, r = state.bearing * Math.PI / 180;
          state.profilePts = [clamp(x - Math.sin(r) * 0.45, -0.95, 0.95), clamp(y + Math.cos(r) * 0.45, -0.95, 0.95), clamp(x + Math.sin(r) * 0.72, -0.95, 0.95), clamp(y - Math.cos(r) * 0.72, -0.95, 0.95)];
          updateProfileLine3D(); renderProfile();
        } else if (b.id === 'btn-prof-pick') {
          state.pickMode = 'prof1'; closeDrawers();
        } else if (b.dataset.pick) {
          state.pickMode = (state.pickMode === b.dataset.pick) ? '' : b.dataset.pick;
          document.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x.dataset.pick === state.pickMode));
          if (state.pickMode) closeDrawers();
        } else if (b.id === 'btn-lq-clr') {
          state.liqi = { long: '', lai: [], qu: [], feng: [] }; renderLiqi();
        } else if (b.dataset.rm) {
          const [k, idx] = b.dataset.rm.split(':');
          if (k === 'long') state.liqi.long = '';
          else if (state.liqi[k]) state.liqi[k].splice(+idx, 1);
          renderLiqi();
        }
      });

      const slDeg = $('#sl-deg');
      if (slDeg) slDeg.addEventListener('input', () => { state.bearing = normDeg(+slDeg.value); updatePinAndCompass(); syncUI(); });
      const slExag = $('#sl-exag');
      if (slExag) slExag.addEventListener('input', () => {
        state.exag = +slExag.value;
        if ($('#val-exag')) $('#val-exag').textContent = state.exag.toFixed(2) + '×';
        applyExag();
      });
      const slSun = $('#sl-sun');
      if (slSun) slSun.addEventListener('input', () => {
        state.sunDeg = +slSun.value;
        if ($('#val-sun')) $('#val-sun').textContent = state.sunDeg + '°';
        updateSunPos();
      });
    }

    function init(){
      initThree();
      bindEvents();
      const sp = new URLSearchParams(location.search);
      const qid = sp.get('id');
      const start = list.find(x => x.id === qid) || list[0];
      if (start) loadModel(start);
    }

    return { init, state, degToShan, bearingFromXY };
  }

  if (typeof module !== 'undefined') {
    module.exports = { degToShan, bearingFromXY, createApp };
  } else {
    global.Guanshan3D = createApp();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.Guanshan3D.init());
    else global.Guanshan3D.init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
