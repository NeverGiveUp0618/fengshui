// 观山 · 东灵峦头 3D 地形馆（Three.js + 231 A100 FLUX 书风写实纹理 + 16-bit 水力侵蚀高程）
// 视觉风格 1:1 还原两本电子书：蓝天白云 + 无边际暖黄大地 + 青绿草山 + 红虚线龙脉 / 黄穴晕 / 蓝水箭头
(function(global){
  'use strict';

  const S24 = (typeof KD_S24 !== 'undefined') ? KD_S24 :
    ['子','癸','丑','艮','寅','甲','卯','乙','辰','巽','巳','丙','午','丁','未','坤','申','庚','酉','辛','戌','乾','亥','壬'];
  const SIZE = 24;

  const RELIEF = 5.4;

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

  // 生成晴朗蓝天白云球面贴图（还原电子书明净天空质感）
  function makeSkyTexture(){
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 512;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#2e78c8');
    g.addColorStop(0.32, '#5ca8e6');
    g.addColorStop(0.49, '#a6d6f5');
    g.addColorStop(0.53, '#dcecf5');
    g.addColorStop(0.56, '#d6ce8e');
    g.addColorStop(1.00, '#c2b66c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // 柔和白云团（地平线上方）
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 42; i++) {
      const cx = rnd() * 1024;
      const cy = 150 + rnd() * 88;
      const rx = 40 + rnd() * 95;
      const ry = 10 + rnd() * 20;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      cg.addColorStop(0, 'rgba(255,255,255,0.68)');
      cg.addColorStop(0.55, 'rgba(255,255,255,0.28)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // 生成透明 24 山罗盘 CanvasTexture
  function makeCompassTexture(xiangDeg){
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 1024;
    const ctx = cv.getContext('2d');
    const cx = 512, cy = 512, R_OUT = 468, R_MID = 382, R_IN = 300;
    const g = ctx.createRadialGradient(cx, cy, 240, cx, cy, R_OUT);
    g.addColorStop(0, 'rgba(10,16,22,0)');
    g.addColorStop(0.55, 'rgba(10,16,22,0.52)');
    g.addColorStop(1, 'rgba(10,16,22,0.72)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R_OUT, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(240,214,154,0.94)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R_OUT, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(212,177,106,0.68)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R_MID, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R_IN, 0, Math.PI * 2); ctx.stroke();

    const xiang = degToShan(xiangDeg), zuo = degToShan(xiangDeg + 180);
    for (let i = 0; i < 24; i++) {
      const ea = (i * 15 - 7.5 - 90) * Math.PI / 180;
      ctx.strokeStyle = 'rgba(212,177,106,0.48)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ea) * 90, cy + Math.sin(ea) * 90);
      ctx.lineTo(cx + Math.cos(ea) * R_OUT, cy + Math.sin(ea) * R_OUT);
      ctx.stroke();

      const a = (i * 15 - 90) * Math.PI / 180;
      const rTxt = (R_OUT + R_MID) * 0.5;
      const tx = cx + Math.cos(a) * rTxt, ty = cy + Math.sin(a) * rTxt;
      const s = S24[i];
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(i * 15 * Math.PI / 180);
      ctx.fillStyle = s === xiang.shan ? '#ff7d6b' : (s === zuo.shan ? '#75c8e2' : '#f7edd6');
      ctx.font = '700 38px "Songti SC","Noto Serif SC",serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s, 0, 0);
      ctx.restore();
    }
    const xr = (xiangDeg - 90) * Math.PI / 180;
    ctx.strokeStyle = '#ff5a45'; ctx.lineWidth = 5; ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(xr) * 485, cy - Math.sin(xr) * 485);
    ctx.lineTo(cx + Math.cos(xr) * 485, cy + Math.sin(xr) * 485);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ff5a45';
    ctx.beginPath(); ctx.arc(cx + Math.cos(xr) * 470, cy + Math.sin(xr) * 470, 12, 0, Math.PI * 2); ctx.fill();
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  // 经典吉凶/正反对照表（双向互跳，保持同一 3D 视角原位对比）
  const CONTRAST_PAIRS = [
    ['dl_woxue', 'dl_yangwa'], ['dl_yudai', 'dl_fangong'], ['dl_wutong', 'dl_yangliu'],
    ['dl_guoxia', 'dl_aofeng'], ['dl_chaoan', 'dl_mt_zhai'], ['dl_biya_an', 'dl_emei'],
    ['dl_taiyang', 'dl_ty_kaikou'], ['dl_ty_gongjiao', 'dl_ty_dangu'], ['dl_mianti', 'dl_liti'],
    ['dl_paiya', 'dl_fanbei'], ['dl_shuikou', 'dl_kongyuan'], ['dl_nishui', 'dl_shunshui'],
    ['dl_ruxue', 'dl_tushe'], ['dl_tuxue', 'dl_litou'], ['dl_qianxue', 'dl_baihu'],
    ['dl_tiancai', 'dl_aonao'], ['dl_gainian', 'dl_zhanjie'], ['dl_cangsha', 'dl_tuosha'],
    ['dl_yasha', 'dl_shansha'], ['dl_fumu', 'dl_zhanshou'], ['dl_kaizhang', 'dl_duanjian'],
    ['dl_feilong', 'dl_huilong'], ['dl_guangui', 'dl_jiele']
  ];
  const CONTRAST_MAP = {};
  CONTRAST_PAIRS.forEach(([a, b]) => { CONTRAST_MAP[a] = b; CONTRAST_MAP[b] = a; });

  function createApp(){
    const $ = s => document.querySelector(s);
    const list = (typeof TERRAIN3D !== 'undefined') ? TERRAIN3D : [];
    const PROG_KEY = 'guanshan_t3d_v1';
    function loadProg(){
      try {
        const d = JSON.parse(localStorage.getItem(PROG_KEY) || '{}');
        return { learned: d.learned || {}, fav: d.fav || {}, quiz: d.quiz || {} };
      } catch(_) { return { learned: {}, fav: {}, quiz: {} }; }
    }
    const prog = loadProg();
    function saveProg(){ try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch(_) {} }

    const state = {
      cur: null,
      vol: '全部',
      group: '全部',
      cfilt: 'all',
      search: '',
      gridN: 256,
      heights: null,
      exag: 1.10,
      sunDeg: 315,
      showLabels: true,
      showLines: true,
      showCompass: false,
      showRain: false,
      fpv: false,
      fpvYaw: Math.PI,
      fpvPitch: 0.04,
      quizMode: false,
      quizAnswered: false,
      point: [0, 0],
      snappedLabel: '',
      bearing: 180,
      profilePts: null,
      pickMode: '',
      profStart: null,
      liqi: { long: '', lai: [], qu: [], feng: [] },
      cam: { yaw: -0.45, pitch: 0.46, dist: 21.5, tx: 0, ty: 1.2, tz: 0 },
      targetCam: null
    };

    let renderer, scene, camera, sunLight, terrainMesh, horizonMesh, overlayGroup, quizGroup, rainPoints, rainDrops = [], riverFlows = [], compassMesh, profLine, pinMesh;

    function normToWorld(nx, ny, hMeters){
      const m = state.cur;
      const wx = nx * (SIZE * 0.5);
      const wz = ny * (SIZE * 0.5);
      const relief = Math.max(1, m.maxH - m.minH);
      const wy = ((hMeters - m.minH) / relief) * RELIEF * state.exag;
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
      renderer.toneMappingExposure = 1.06;
      wrap.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x6d8ea4);
      scene.fog = new THREE.FogExp2(0x7c9bb0, 0.0095);
      camera = new THREE.PerspectiveCamera(42, (wrap.clientWidth || 800) / (wrap.clientHeight || 600), 0.2, 240);

      // 晨雾青灰山岚天穹（写实山岳氛围）
      const skyGeo = new THREE.SphereGeometry(145, 24, 16);
      const pos = skyGeo.attributes.position;
      const cols = [];
      const cTop = new THREE.Color(0x284b6e), cMid = new THREE.Color(0x88aac0), cBot = new THREE.Color(0x4b6370);
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 145;
        const c = y >= 0 ? cMid.clone().lerp(cTop, Math.pow(y, 0.65)) : cMid.clone().lerp(cBot, Math.min(1, -y * 2.5));
        cols.push(c.r, c.g, c.b);
      }
      skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });
      scene.add(new THREE.Mesh(skyGeo, skyMat));

      // 天光 + 晨阳主光 + 柔和背光
      scene.add(new THREE.HemisphereLight(0xdbeeff, 0x3b4a3e, 0.72));
      sunLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
      updateSunPos();
      scene.add(sunLight);
      const fill = new THREE.DirectionalLight(0x8ab4d8, 0.32);
      fill.position.set(16, 10, 18);
      scene.add(fill);

      buildInfiniteHorizon();

      overlayGroup = new THREE.Group();
      scene.add(overlayGroup);
      quizGroup = new THREE.Group();
      scene.add(quizGroup);

      // 立极小针（透视置顶，永远不被山体遮挡）
      const pinGeo = new THREE.CylinderGeometry(0.045, 0.018, 1.05, 10);
      const pinMat = new THREE.MeshBasicMaterial({ color: 0xffe066, depthTest: false, depthWrite: false });
      const headGeo = new THREE.SphereGeometry(0.16, 14, 12);
      const headMat = new THREE.MeshBasicMaterial({ color: 0xff4b36, depthTest: false, depthWrite: false });
      const ringGeo = new THREE.RingGeometry(0.28, 0.42, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false });
      pinMesh = new THREE.Group();
      const stem = new THREE.Mesh(pinGeo, pinMat); stem.position.y = 0.52;
      const head = new THREE.Mesh(headGeo, headMat); head.position.y = 1.06;
      const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = 0.08;
      pinMesh.add(stem, head, ring);
      pinMesh.renderOrder = 22;
      pinMesh.traverse(o => { o.renderOrder = 22; });
      scene.add(pinMesh);

      window.addEventListener('resize', () => {
        if (!renderer || !camera) return;
        const w = wrap.clientWidth || window.innerWidth, h = wrap.clientHeight || window.innerHeight;
        camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
      });

      bindOrbitControls(wrap);
      animate();
    }

    function updateSunPos(){
      if (!sunLight) return;
      const r = state.sunDeg * Math.PI / 180;
      sunLight.position.set(Math.sin(r) * 28, 26, -Math.cos(r) * 28);
    }

    function updateCamera(){
      if (!camera) return;
      if (state.fpv && state.cur && state.heights) {
        const p = normToWorld(state.point[0], state.point[1], sampleH(state.point[0], state.point[1]));
        camera.position.set(p.x, p.y + 0.92, p.z);
        const cp = Math.cos(state.fpvPitch), sp = Math.sin(state.fpvPitch);
        camera.lookAt(
          p.x + Math.sin(state.fpvYaw) * cp * 12,
          p.y + 0.92 + sp * 12,
          p.z - Math.cos(state.fpvYaw) * cp * 12
        );
        return;
      }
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

    function updateLabels(){
      const layer = $('#labels-layer');
      if (!layer || !camera || !state.cur) return;
      layer.style.display = state.showLabels ? 'block' : 'none';
      if (!state.showLabels) return;
      const w = window.innerWidth, h = window.innerHeight;
      const pins = layer.querySelectorAll('.m-pin');
      (state.cur.markers || []).forEach((m, i) => {
        const el = pins[i]; if (!el) return;
        const v = normToWorld(m.x, m.y, sampleH(m.x, m.y));
        v.y += 0.22;
        v.project(camera);
        if (v.z > 1) { el.style.opacity = '0'; return; }
        el.style.opacity = '1';
        el.style.left = ((v.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
        el.style.top = ((-v.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
      });
    }

    let animTick = 0;
    function stepWaterAnimations(){
      animTick += 0.0065;
      // 1. 动态河流水流光粒（水来 → 水去）
      for (let i = 0; i < riverFlows.length; i++) {
        const rf = riverFlows[i];
        const pos = rf.pts.geometry.attributes.position;
        const n = rf.count;
        for (let k = 0; k < n; k++) {
          const t = (k / n + animTick * 0.65) % 1.0;
          const v = rf.curve.getPoint(t);
          pos.setXYZ(k, v.x, v.y + 0.14, v.z);
        }
        pos.needsUpdate = true;
      }
      // 2. 下雨验水：雨滴沿真实坡度梯度滚落（真穴微凸分水绕过，仰瓦凹沟直冲穴心）
      if (state.showRain && rainPoints && state.heights && state.cur) {
        const pos = rainPoints.geometry.attributes.position;
        const eps = 0.018;
        const relief = Math.max(1, state.cur.maxH - state.cur.minH);
        for (let i = 0; i < rainDrops.length; i++) {
          const d = rainDrops[i];
          d.age += 1;
          const h0 = sampleH(d.x, d.y);
          const hx = (sampleH(d.x + eps, d.y) - sampleH(d.x - eps, d.y)) / (2 * eps);
          const hy = (sampleH(d.x, d.y + eps) - sampleH(d.x, d.y - eps)) / (2 * eps);
          const gx = -hx / relief, gy = -hy / relief;
          d.vx = d.vx * 0.84 + gx * 0.055;
          d.vy = d.vy * 0.84 + gy * 0.055;
          const sp = Math.hypot(d.vx, d.vy);
          if (sp > 0.022) { d.vx *= 0.022 / sp; d.vy *= 0.022 / sp; }
          d.x += d.vx; d.y += d.vy;
          // 到谷底滞留或超出边界即在山脊高处重生
          if (d.age > d.life || Math.abs(d.x) > 0.94 || Math.abs(d.y) > 0.94 || (sp < 0.00055 && d.age > 35)) {
            respawnDrop(d);
          }
          const v = normToWorld(d.x, d.y, sampleH(d.x, d.y));
          pos.setXYZ(i, v.x, v.y + 0.16, v.z);
        }
        pos.needsUpdate = true;
      }
    }

    function animate(){
      requestAnimationFrame(animate);
      updateCamera();
      stepWaterAnimations();
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
        updateLabels();
      }
    }

    let dropTex = null;
    function getDropTex(){
      if (dropTex) return dropTex;
      const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, 'rgba(220,250,255,1)');
      g.addColorStop(0.45, 'rgba(72,205,255,0.88)');
      g.addColorStop(1, 'rgba(30,160,240,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
      dropTex = new THREE.CanvasTexture(cv);
      return dropTex;
    }

    function respawnDrop(d){
      // 偏向在中高坡面投放雨水，更清晰展示分水脊与汇水沟
      for (let tries = 0; tries < 6; tries++) {
        const x = (Math.random() * 1.56 - 0.78);
        const y = (Math.random() * 1.56 - 0.78);
        const h = sampleH(x, y);
        const norm = (h - state.cur.minH) / Math.max(1, state.cur.maxH - state.cur.minH);
        if (norm > 0.22 || tries === 5) {
          d.x = x; d.y = y; d.vx = 0; d.vy = 0; d.age = 0; d.life = 130 + ((Math.random() * 110) | 0);
          return;
        }
      }
    }

    function rebuildRain(){
      if (rainPoints) {
        scene.remove(rainPoints);
        rainPoints.geometry.dispose();
        rainPoints.material.dispose();
        rainPoints = null;
      }
      rainDrops = [];
      if (!state.showRain || !scene || !state.heights || !state.cur) return;
      const COUNT = 280;
      const arr = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const d = { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 160 };
        respawnDrop(d);
        d.age = (Math.random() * d.life) | 0;
        rainDrops.push(d);
        const v = normToWorld(d.x, d.y, sampleH(d.x, d.y));
        arr[i * 3] = v.x; arr[i * 3 + 1] = v.y + 0.16; arr[i * 3 + 2] = v.z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({
        map: getDropTex(), size: 0.48, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, opacity: 0.92
      });
      rainPoints = new THREE.Points(geo, mat);
      rainPoints.renderOrder = 4;
      scene.add(rainPoints);
    }

    // ===== 绘制书本原味 3D 贴地脉线（红虚线龙脊 + 金黄穴点/晕圈 + 动态青蓝水流箭头）=====
    function rebuildOverlays(){
      if (!overlayGroup) return;
      while (overlayGroup.children.length) {
        const ch = overlayGroup.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
      }
      riverFlows = [];
      if (!state.showLines || !state.cur || !state.heights) return;
      const m = state.cur;

      // 1. 红色山脊虚线（龙脉 / 龙虎砂 / 仰瓦脊线）
      (m.ridgeLines || []).forEach(poly => {
        const dense = [];
        for (let i = 0; i < poly.length - 1; i++) {
          const [x1, y1] = poly[i], [x2, y2] = poly[i + 1];
          const steps = 16;
          for (let s = 0; s < steps; s++) {
            const f = s / steps;
            const nx = x1 + (x2 - x1) * f, ny = y1 + (y2 - y1) * f;
            const v = normToWorld(nx, ny, sampleH(nx, ny));
            v.y += 0.11;
            dense.push(v);
          }
        }
        const last = poly[poly.length - 1];
        const vl = normToWorld(last[0], last[1], sampleH(last[0], last[1])); vl.y += 0.11;
        dense.push(vl);
        const geo = new THREE.BufferGeometry().setFromPoints(dense);
        const mat = new THREE.LineDashedMaterial({ color: 0xe83324, dashSize: 0.42, gapSize: 0.22 });
        const line = new THREE.Line(geo, mat);
        line.computeLineDistances();
        overlayGroup.add(line);
      });

      // 2. 金黄穴位光点 + 贴坡穴晕椭圆环
      (m.xueDots || []).forEach(dot => {
        const v = normToWorld(dot.x, dot.y, sampleH(dot.x, dot.y));
        const sp = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0xffe433 })
        );
        sp.position.set(v.x, v.y + 0.14, v.z);
        overlayGroup.add(sp);

        // 外围金红穴晕贴地椭圆环
        const r = dot.r || 0.08;
        const ringPts = [];
        for (let k = 0; k <= 32; k++) {
          const a = (k / 32) * Math.PI * 2;
          const rx = dot.x + Math.cos(a) * r, ry = dot.y + Math.sin(a) * r * 0.78;
          const rv = normToWorld(rx, ry, sampleH(rx, ry));
          rv.y += 0.10;
          ringPts.push(rv);
        }
        const rGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
        overlayGroup.add(new THREE.Line(rGeo, new THREE.LineBasicMaterial({ color: 0xf07a22 })));
      });

      // 3. 动态青蓝水流曲线（水来 → 水去，带流动光粒与末端箭头）
      (m.waterLines || []).forEach(poly => {
        const curvePts = poly.map(([x, y]) => {
          const v = normToWorld(x, y, sampleH(x, y));
          v.y += 0.12;
          return v;
        });
        const curve = new THREE.CatmullRomCurve3(curvePts);
        const tube = new THREE.TubeGeometry(curve, 48, 0.13, 8, false);
        const mat = new THREE.MeshBasicMaterial({ color: 0x1ea8e8, transparent: true, opacity: 0.78 });
        overlayGroup.add(new THREE.Mesh(tube, mat));
        // 末端箭头圆锥
        const end = curve.getPoint(1);
        const tan = curve.getTangent(1).normalize();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 10), new THREE.MeshBasicMaterial({ color: 0x5ad4ff }));
        cone.position.copy(end);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        overlayGroup.add(cone);
        // 动态流向光珠
        const cnt = 18;
        const pArr = new Float32Array(cnt * 3);
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
        const pMat = new THREE.PointsMaterial({ map: getDropTex(), size: 0.56, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
        const pts = new THREE.Points(pGeo, pMat);
        pts.renderOrder = 4;
        overlayGroup.add(pts);
        riverFlows.push({ curve, pts, count: cnt });
      });
    }

    function clearQuizGroup(){
      if (!quizGroup) return;
      while (quizGroup.children.length) {
        const ch = quizGroup.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
      }
    }

    function getContrastModel(id){
      const pid = CONTRAST_MAP[id];
      return pid ? list.find(x => x.id === pid) : null;
    }

    function defaultCamFor(model){
      const base = (model && model.defaultCam) ? model.defaultCam : { yaw: -0.45, pitch: 0.46, dist: 21.5 };
      const asp = (camera && camera.aspect) ? camera.aspect : ((window.innerWidth || 1280) / Math.max(1, window.innerHeight || 800));
      const boost = asp < 0.85 ? clamp(0.88 / Math.max(0.46, asp), 1.0, 1.48) : 1.0;
      return { yaw: base.yaw, pitch: base.pitch, dist: +(base.dist * boost).toFixed(2), tx: 0, ty: 1.2, tz: 0 };
    }

    function snapToMarker(nx, ny, radius){
      const r = radius || 0.16;
      const m = state.cur;
      if (!m) return { x: nx, y: ny, label: '' };
      const cands = [];
      (m.markers || []).forEach(p => cands.push({ x: p.x, y: p.y, label: p.label }));
      (m.xueDots || []).forEach((p, i) => {
        if (!cands.some(c => Math.hypot(c.x - p.x, c.y - p.y) < 0.05)) {
          cands.push({ x: p.x, y: p.y, label: i === 0 ? '真穴点' : `穴点${i + 1}` });
        }
      });
      let best = null, bestD = r;
      for (let i = 0; i < cands.length; i++) {
        const d = Math.hypot(cands[i].x - nx, cands[i].y - ny);
        if (d <= bestD) { bestD = d; best = cands[i]; }
      }
      return best ? { x: best.x, y: best.y, label: best.label } : { x: nx, y: ny, label: '' };
    }

    function loadModel(model, opts){
      const keepCam = !!(opts && opts.keepCam);
      state.cur = model;
      state.point = model.defaultPoint ? model.defaultPoint.slice() : [0, 0];
      const initSnap = snapToMarker(state.point[0], state.point[1], 0.12);
      state.snappedLabel = initSnap.label;
      if (initSnap.label) state.point = [initSnap.x, initSnap.y];
      state.bearing = model.defaultBearing != null ? model.defaultBearing : 180;
      state.profilePts = model.defaultProfile ? model.defaultProfile.slice() : [-0.6, 0, 0.6, 0];
      state.liqi = { long: '', lai: [], qu: [], feng: [] };
      state.pickMode = '';
      if (!keepCam) {
        state.fpv = false;
        if (model.defaultCam) {
          state.cam = defaultCamFor(model);
          state.targetCam = null;
        }
      }
      clearQuizGroup();
      if (state.quizMode) {
        state.quizAnswered = false;
        state.showLabels = false;
        state.showLines = false;
        renderQuizBar('prompt');
      }

      if ($('#loading')) $('#loading').classList.add('on');
      const curIdx = list.findIndex(x => x.id === model.id);
      if ($('#cur-name')) $('#cur-name').textContent = model.name;
      if ($('#cur-cat')) $('#cur-cat').textContent = `${curIdx >= 0 ? (curIdx + 1) + '/' + list.length + ' · ' : ''}${model.page || ''}`;
      if ($('#teach-title')) $('#teach-title').textContent = `${model.name} · ${model.sub}`;
      if ($('#teach-p')) $('#teach-p').textContent = model.teach;
      if ($('#teach-src')) $('#teach-src').textContent = `出处：${model.src}`;
      if ($('#teach-lec')) $('#teach-lec').href = `./#lec=${model.lec}`;
      if ($('#teach-book')) {
        const bno = (model.vol && model.vol.includes('书二')) ? 2 : 1;
        const pm = (model.page || '').match(/\d+/);
        $('#teach-book').href = pm ? `dongling.html?b=${bno}&p=${pm[0]}` : `dongling.html?b=${bno}`;
      }
      document.querySelectorAll('.cat-item').forEach(b => b.classList.toggle('on', b.dataset.cid === model.id));

      // 吉凶正反对照按钮
      const pair = getContrastModel(model.id);
      const cpill = $('#btn-contrast');
      const tpair = $('#btn-teach-contrast');
      if (cpill) {
        cpill.classList.toggle('on', !!pair);
        if (pair) cpill.textContent = `⇄ 对照：${pair.name}`;
      }
      if (tpair) {
        tpair.style.display = pair ? 'inline-block' : 'none';
        if (pair) tpair.textContent = `⇄ 对照：${pair.name}`;
      }
      syncTeachMarks();

      const layer = $('#labels-layer');
      if (layer) {
        layer.innerHTML = (model.markers || []).map(m =>
          `<div class="m-pin ${m.kind || ''}"><div class="m-tag">${m.label}</div><div class="m-stem"></div><div class="m-dot"></div></div>`
        ).join('');
      }
      if (!scene) { syncUI(); return; }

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
        state.gridN = N; cv.width = N; cv.height = N;
        const c2 = cv.getContext('2d'); c2.drawImage(hImg, 0, 0);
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

      const tImg = new Image();
      tImg.crossOrigin = 'anonymous';
      tImg.onload = () => {
        colorTex = makeSeamlessTexture(tImg);
        tReady = true;
        finish();
      };
      tImg.src = model.texImg;
    }

    // 构建无边界连绵远山群（与中心 24x24 山体边缘零色差无缝融合，自然隐入青岚山雾）
    function buildInfiniteHorizon(){
      const geo = new THREE.PlaneBufferGeometry(280, 280, 128, 128);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const cols = new Float32Array(pos.count * 3);
      // 必须 convertSRGBToLinear()，才能与 sRGBEncoding 的主地形贴图边缘 rgb(50,80,54) 精确像素对齐！
      const cLow = new THREE.Color(50/255, 80/255, 54/255).convertSRGBToLinear();
      const cMid = new THREE.Color(68/255, 88/255, 62/255).convertSRGBToLinear();
      const cHi  = new THREE.Color(92/255, 76/255, 64/255).convertSRGBToLinear();
      const half = SIZE * 0.5;
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const edgeD = Math.max(Math.abs(x), Math.abs(z)) - (half + 0.8);
        let y = -0.025;
        if (edgeD > 0) {
          const t = clamp(edgeD / 26.0, 0, 1);
          const blend = t * t * (3 - 2 * t);
          const n1 = Math.sin(x * 0.052 + 0.7) * Math.cos(z * 0.046 - 0.4);
          const n2 = Math.sin((x + z) * 0.031 + 1.3) * 0.8 + Math.cos((x - z) * 0.039) * 0.6;
          const n3 = Math.sin(x * 0.105 - z * 0.088) * 0.38 + Math.cos(x * 0.15 + z * 0.13) * 0.22;
          const ridge = Math.max(0, 0.48 + n1 * 0.48 + n2 * 0.34 + n3 * 0.24);
          const farLift = clamp((edgeD - 18) / 85, 0, 1) * 4.5;
          y = -0.025 + blend * (ridge * 7.2 + farLift);
        }
        pos.setY(i, y);

        const hNorm = clamp((y + 0.025) / 8.5, 0, 1);
        if (hNorm < 0.35) tmp.copy(cLow).lerp(cMid, hNorm / 0.35);
        else tmp.copy(cMid).lerp(cHi, (hNorm - 0.35) / 0.65);
        cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geo.computeVertexNormals();

      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(256, 256);
      let s = 1337;
      for (let i = 0; i < img.data.length; i += 4) {
        s = (s * 16807) % 2147483647;
        const v = 244 + ((s & 15) - 8);
        img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const grain = new THREE.CanvasTexture(cv);
      grain.encoding = THREE.sRGBEncoding;
      grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
      grain.repeat.set(24, 24);

      const mat = new THREE.MeshStandardMaterial({
        map: grain, vertexColors: true, roughness: 0.88, metalness: 0.02
      });
      horizonMesh = new THREE.Mesh(geo, mat);
      scene.add(horizonMesh);
    }

    // 给 1024x1024 主山体贴图外缘 11% 做二次曲线柔羽化，与无限远山翠谷色 rgb(50,80,54) 彻底零接缝
    function makeSeamlessTexture(img){
      const w = img.width || 1024, h = img.height || 1024;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const m = Math.round(w * 0.11);
      const addStops = (g) => {
        g.addColorStop(0.0, 'rgba(50,80,54,1)');
        g.addColorStop(0.35, 'rgba(50,80,54,0.72)');
        g.addColorStop(0.70, 'rgba(50,80,54,0.22)');
        g.addColorStop(1.0, 'rgba(50,80,54,0)');
      };
      let g = ctx.createLinearGradient(0, 0, 0, m); addStops(g);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, m);
      g = ctx.createLinearGradient(0, h, 0, h - m); addStops(g);
      ctx.fillStyle = g; ctx.fillRect(0, h - m, w, m);
      g = ctx.createLinearGradient(0, 0, m, 0); addStops(g);
      ctx.fillStyle = g; ctx.fillRect(0, 0, m, h);
      g = ctx.createLinearGradient(w, 0, w - m, 0); addStops(g);
      ctx.fillStyle = g; ctx.fillRect(w - m, 0, m, h);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
      return tex;
    }

    // 生成外缘 12% 柔羽化 AlphaMap，让主山体边缘完全无接缝融进无限远山
    function makeEdgeAlphaMap(){
      const s = 256;
      const cv = document.createElement('canvas');
      cv.width = s; cv.height = s;
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(s, s);
      for (let y = 0; y < s; y++) {
        const ny = Math.abs((y / (s - 1)) * 2 - 1);
        for (let x = 0; x < s; x++) {
          const nx = Math.abs((x / (s - 1)) * 2 - 1);
          const d = Math.max(nx, ny);
          const t = clamp((1.0 - d) / 0.14, 0, 1);
          const a = Math.round((t * t * (3 - 2 * t)) * 255);
          const idx = (y * s + x) * 4;
          img.data[idx] = a; img.data[idx + 1] = a; img.data[idx + 2] = a; img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return new THREE.CanvasTexture(cv);
    }

    let edgeAlphaTex = null;

    function buildTerrainMesh(colorTex){
      if (terrainMesh) { scene.remove(terrainMesh); terrainMesh.geometry.dispose(); terrainMesh.material.dispose(); }
      if (!edgeAlphaTex) edgeAlphaTex = makeEdgeAlphaMap();
      const N = state.gridN;
      const geo = new THREE.PlaneBufferGeometry(SIZE, SIZE, N - 1, N - 1);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const m = state.cur, relief = Math.max(1, m.maxH - m.minH), H = state.heights;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, ((H[i] - m.minH) / relief) * RELIEF * state.exag);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        map: colorTex, bumpMap: colorTex, bumpScale: 0.14,
        alphaMap: edgeAlphaTex, transparent: true,
        roughness: 0.88, metalness: 0.02
      });
      terrainMesh = new THREE.Mesh(geo, mat);
      terrainMesh.renderOrder = 2;
      scene.add(terrainMesh);

      rebuildOverlays();
      rebuildRain();
      updatePinAndCompass();
      updateProfileLine3D();
    }

    function applyExag(){
      if (!terrainMesh || !state.heights || !state.cur) return;
      const pos = terrainMesh.geometry.attributes.position;
      const m = state.cur, relief = Math.max(1, m.maxH - m.minH), H = state.heights;
      for (let i = 0; i < pos.count; i++) pos.setY(i, ((H[i] - m.minH) / relief) * RELIEF * state.exag);
      pos.needsUpdate = true;
      terrainMesh.geometry.computeVertexNormals();
      rebuildOverlays();
      rebuildRain();
      updatePinAndCompass();
      updateProfileLine3D();
    }

    function updatePinAndCompass(){
      if (!state.cur || !state.heights) return;
      const [nx, ny] = state.point;
      const p = normToWorld(nx, ny, sampleH(nx, ny));
      if (pinMesh) {
        pinMesh.position.copy(p);
        pinMesh.visible = state.showCompass;
      }
      if (compassMesh) { scene.remove(compassMesh); compassMesh.geometry.dispose(); compassMesh.material.map.dispose(); compassMesh.material.dispose(); compassMesh = null; }
      if (state.showCompass && scene) {
        const g = new THREE.PlaneBufferGeometry(9.6, 9.6);
        g.rotateX(-Math.PI / 2);
        const tex = makeCompassTexture(state.bearing);
        // depthTest: false + renderOrder: 20，确保罗盘点在深谷或山腹时永不被山体遮挡！
        const mat = new THREE.MeshBasicMaterial({
          map: tex, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide
        });
        compassMesh = new THREE.Mesh(g, mat);
        compassMesh.position.set(p.x, p.y + 0.45, p.z);
        compassMesh.renderOrder = 20;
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
        const f = i / 48, nx = x1 + (x2 - x1) * f, ny = y1 + (y2 - y1) * f;
        const v = normToWorld(nx, ny, sampleH(nx, ny)); v.y += 0.16; pts.push(v);
      }
      profLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffe033 }));
      scene.add(profLine);
    }

    function renderProfile(){
      const cv = $('#prof-cv');
      if (!cv || !state.profilePts || !state.heights || !state.cur) return;
      const ctx = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(260, Math.round(cv.getBoundingClientRect().width || 380)), H = 132;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.save(); ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0c1116'; ctx.fillRect(0, 0, W, H);
      const [x1, y1, x2, y2] = state.profilePts, samples = 64, hs = [];
      for (let i = 0; i <= samples; i++) hs.push(sampleH(x1 + (x2 - x1) * (i / samples), y1 + (y2 - y1) * (i / samples)));
      const mn = Math.min(...hs), mx = Math.max(...hs), span = Math.max(5, mx - mn);
      const padL = 38, padR = 12, padT = 16, padB = 22, cw = W - padL - padR, ch = H - padT - padB;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.fillStyle = '#8e99a4'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let g = 0; g <= 2; g++) {
        const y = padT + ch * (g / 2);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(mx - span * (g / 2)) + 'm', padL - 5, y);
      }
      ctx.beginPath(); ctx.moveTo(padL, padT + ch);
      hs.forEach((h, i) => ctx.lineTo(padL + (i / samples) * cw, padT + (1 - (h - mn) / span) * ch));
      ctx.lineTo(padL + cw, padT + ch); ctx.closePath();
      const grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
      grad.addColorStop(0, 'rgba(116,178,72,0.55)'); grad.addColorStop(1, 'rgba(72,126,64,0.10)');
      ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = '#d4ef8c'; ctx.lineWidth = 2;
      ctx.beginPath();
      hs.forEach((h, i) => {
        const x = padL + (i / samples) * cw, y = padT + (1 - (h - mn) / span) * ch;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      const distM = Math.round(Math.hypot(x2 - x1, y2 - y1) * (state.cur.spanM * 0.5));
      const dh = Math.round(hs[samples] - hs[0]);
      const mid = hs[samples >> 1], lmid = (hs[0] + hs[samples]) * 0.5;
      const shape = mid > lmid + span * 0.12 ? '中段微凸（落脉 / 乳突）' :
                    mid < lmid - span * 0.12 ? '中段下凹（仰瓦 / 凹沟）' : '中段平缓';
      if ($('#pinfo')) $('#pinfo').innerHTML = `距离 <b>${distM}m</b> · 高差 <b>${dh>=0?'+':''}${dh}m</b> · 形态：<b>${shape}</b>`;
      ctx.restore();
    }

    function renderLiqi(){
      const xiang = degToShan(state.bearing), zuo = degToShan(state.bearing + 180);
      if ($('#val-zx')) $('#val-zx').textContent = `${zuo.shan}山${xiang.shan}向 (${xiang.deg}°)`;
      const snapRow = $('#lq-snap-pins');
      if (snapRow && state.cur) {
        const ms = state.cur.markers || [];
        snapRow.innerHTML = ms.length ? (
          '<span style="font-size:11.5px;color:var(--mute)">吸附立极：</span>' +
          ms.map((p, i) => `<button type="button" class="chip${state.snappedLabel === p.label ? ' on' : ''}" data-snap="${i}">${p.label}</button>`).join('')
        ) : '';
      }
      const tags = $('#lq-tags');
      if (tags) {
        const arr = [];
        if (state.liqi.long) arr.push(`<span class="ltag">入首龙：${state.liqi.long} <i data-rm="long">×</i></span>`);
        state.liqi.lai.forEach((x, i) => arr.push(`<span class="ltag">来水：${x.d}${x.lbl ? '·' + x.lbl : ''} <i data-rm="lai:${i}">×</i></span>`));
        state.liqi.qu.forEach((x, i) => arr.push(`<span class="ltag">去水：${x.d}${x.lbl ? '·' + x.lbl : ''} <i data-rm="qu:${i}">×</i></span>`));
        state.liqi.feng.forEach((x, i) => arr.push(`<span class="ltag">砂峰：${x.d}${x.lbl ? '·' + x.lbl : ''} <i data-rm="feng:${i}">×</i></span>`));
        tags.innerHTML = arr.length ? arr.join('') : '<span style="color:var(--mute);font-size:12px">点山体标点可自动磁吸定位；或先点上方按钮再点山体读山对照杨公口诀。</span>';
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

    function syncTeachMarks(){
      if (!state.cur) return;
      const id = state.cur.id;
      const bl = $('#btn-learned'), bf = $('#btn-fav');
      if (bl) {
        const ok = !!prog.learned[id];
        bl.classList.toggle('ok', ok);
        bl.textContent = ok ? '✓ 已掌握' : '✓ 标为已学';
      }
      if (bf) {
        const fv = !!prog.fav[id];
        bf.classList.toggle('fav', fv);
        bf.textContent = fv ? '★ 已收藏' : '☆ 收藏';
      }
    }

    function fpvSectorText(deg){
      const rel = normDeg(deg - state.bearing);
      if (rel < 45 || rel >= 315) return '前朝明堂';
      if (rel < 135) return '右白虎方';
      if (rel < 225) return '后靠玄武';
      return '左青龙方';
    }

    function syncUI(){
      if (!state.cur) return;
      const h = state.heights ? Math.round(sampleH(state.point[0], state.point[1])) : '--';
      const xiang = degToShan(state.bearing), zuo = degToShan(state.bearing + 180);
      if ($('#hud-read')) {
        if (state.fpv) {
          const deg = normDeg(state.fpvYaw * 180 / Math.PI);
          const s = degToShan(deg);
          $('#hud-read').innerHTML = `立穴环顾 · 正看 <b>${s.shan}方</b>（${fpvSectorText(deg)}）`;
        } else {
          const snapTxt = state.snappedLabel ? `已吸附 <b>${state.snappedLabel}</b> · ` : '';
          $('#hud-read').innerHTML = `${snapTxt}海拔 <b>${h}m</b> · <b>${zuo.shan}山${xiang.shan}向</b>`;
        }
      }
      if ($('#btn-labels')) $('#btn-labels').classList.toggle('on', state.showLabels);
      if ($('#btn-lines')) $('#btn-lines').classList.toggle('on', state.showLines);
      if ($('#btn-compass')) $('#btn-compass').classList.toggle('on', state.showCompass);
      if ($('#btn-rain')) $('#btn-rain').classList.toggle('rain-on', state.showRain);
      if ($('#btn-quiz')) $('#btn-quiz').classList.toggle('quiz-on', state.quizMode);
      if ($('#btn-eye')) $('#btn-eye').classList.toggle('on', state.fpv);
      syncTeachMarks();
      renderLiqi();
    }

    // ===== 考考我：隐藏答案、亲自在 3D 山体上点穴 =====
    function renderQuizBar(stage, info){
      const bar = $('#quiz-bar');
      if (!bar) return;
      bar.classList.toggle('on', state.quizMode);
      if (!state.quizMode || !state.cur) return;
      const msg = $('#quiz-msg'), acts = $('#quiz-acts');
      if ($('#quiz-title')) $('#quiz-title').textContent = `点穴实战 · ${state.cur.name}`;
      if (stage === 'prompt') {
        msg.className = 'quiz-msg';
        msg.textContent = '已隐藏穴位、脉线与地标。请先 360° 观察山势，然后在 3D 山体上亲手点出最合理的「真穴 / 核心位置」。';
        acts.innerHTML = '<button type="button" class="chip" id="btn-quiz-reveal">直接看答案</button><button type="button" class="chip" id="btn-quiz-next">换一局考我</button>';
      } else if (stage === 'result' && info) {
        msg.className = 'quiz-msg ' + info.cls;
        msg.textContent = info.text;
        acts.innerHTML = '<button type="button" class="chip" id="btn-quiz-retry">再试一次</button><button type="button" class="chip" id="btn-quiz-next">下一局考我</button><button type="button" class="chip" data-drawer="teach">看原书讲解</button>';
      }
    }

    function startQuiz(){
      state.quizMode = true;
      state.quizAnswered = false;
      state.fpv = false;
      state.showLabels = false;
      state.showLines = false;
      closeDrawers();
      clearQuizGroup();
      rebuildOverlays();
      renderQuizBar('prompt');
      syncUI();
    }

    function exitQuiz(){
      state.quizMode = false;
      state.quizAnswered = false;
      state.showLabels = true;
      state.showLines = true;
      clearQuizGroup();
      rebuildOverlays();
      renderQuizBar();
      syncUI();
    }

    function revealQuizAnswer(){
      if (!state.cur) return;
      state.quizAnswered = true;
      state.showLabels = true;
      state.showLines = true;
      rebuildOverlays();
      renderQuizBar('result', {
        cls: 'near',
        text: `已亮出参考穴位与脉线：${state.cur.sub}。对照山势看清龙脉落点后，可以切下一局继续练手。`
      });
      syncUI();
    }

    function gradeQuizTap(nx, ny){
      if (!state.cur) return;
      const m = state.cur;
      const targets = (m.xueDots && m.xueDots.length) ? m.xueDots.map(d => [d.x, d.y]) : [m.defaultPoint || [0, 0]];
      let best = targets[0], bestD = Infinity;
      targets.forEach(([tx, ty]) => {
        const d = Math.hypot(nx - tx, ny - ty);
        if (d < bestD) { bestD = d; best = [tx, ty]; }
      });
      const distM = Math.round(bestD * ((m.spanM || 1000) * 0.5));
      const dx = nx - best[0], dy = ny - best[1];
      const hint = (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '偏右' : '偏左') : (dy > 0 ? '偏前(偏低)' : '偏后(偏高)'));

      // 3D 标出用户点击位置 + 与真穴的虚线对照
      clearQuizGroup();
      if (quizGroup && state.heights) {
        const pu = normToWorld(nx, ny, sampleH(nx, ny));
        const pt = normToWorld(best[0], best[1], sampleH(best[0], best[1]));
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 14, 12),
          new THREE.MeshBasicMaterial({ color: bestD <= 0.14 ? 0x6ec492 : 0x55d8ff })
        );
        pin.position.set(pu.x, pu.y + 0.18, pu.z);
        quizGroup.add(pin);
        const lGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(pu.x, pu.y + 0.22, pu.z),
          new THREE.Vector3(pt.x, pt.y + 0.22, pt.z)
        ]);
        const line = new THREE.Line(lGeo, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.3, gapSize: 0.2 }));
        line.computeLineDistances();
        quizGroup.add(line);
      }

      state.quizAnswered = true;
      state.showLabels = true;
      state.showLines = true;
      rebuildOverlays();

      const qrec = prog.quiz[m.id] || { ok: 0, try: 0 };
      qrec.try += 1;
      let cls = 'bad', text = '';
      if (bestD <= 0.14) {
        qrec.ok += 1;
        prog.learned[m.id] = 1;
        cls = 'ok';
        text = `正中真穴！误差仅约 ${distM} 米（已自动标为「已掌握」）。`;
      } else if (bestD <= 0.28) {
        cls = 'near';
        text = `很接近穴场！离真穴约 ${distM} 米（略${hint}），对照黄点再体会落脉位置。`;
      } else {
        cls = 'bad';
        text = `偏离真穴约 ${distM} 米（明显${hint}），建议点「看原书讲解」对照山脊与水势再试。`;
      }
      prog.quiz[m.id] = qrec;
      saveProg();
      renderCatalog();
      renderQuizBar('result', { cls, text });
      syncUI();
    }

    function openDrawer(name){
      document.querySelectorAll('.drawer').forEach(d => d.classList.toggle('on', d.id === 'drawer-' + name));
      document.querySelectorAll('.dbtn').forEach(b => b.classList.toggle('on', b.dataset.drawer === name));
      if (name === 'catalog') { renderCatalog(); }
      if (name === 'profile') { updateProfileLine3D(); renderProfile(); }
      else { updateProfileLine3D(); }
      if (name === 'liqi') { state.showCompass = true; updatePinAndCompass(); syncUI(); }
    }
    function closeDrawers(){
      document.querySelectorAll('.drawer').forEach(d => d.classList.remove('on'));
      document.querySelectorAll('.dbtn').forEach(b => b.classList.remove('on'));
      updateProfileLine3D();
    }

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
        if (state.fpv) {
          state.fpvYaw -= dx * 0.0065;
          state.fpvPitch = clamp(state.fpvPitch - dy * 0.005, -0.38, 0.68);
          syncUI();
        } else {
          state.cam.yaw -= dx * 0.008;
          state.cam.pitch = clamp(state.cam.pitch + dy * 0.006, 0.12, 1.48);
        }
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
            handleHit(clamp(p.x / (SIZE * 0.5), -1, 1), clamp(p.z / (SIZE * 0.5), -1, 1));
          }
        }
      });
      el.addEventListener('wheel', e => {
        e.preventDefault(); state.targetCam = null;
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
          state.cam.dist = clamp(state.cam.dist * (pinch / d), 7.5, 44); pinch = d;
        }
      }, { passive: true });
    }

    function handleHit(nx, ny){
      if (state.quizMode && !state.quizAnswered) {
        gradeQuizTap(nx, ny);
        return;
      }
      if (state.pickMode === 'prof1') {
        state.profStart = [nx, ny]; state.pickMode = 'prof2';
        if ($('#pinfo')) $('#pinfo').textContent = '已定起点，请再点第二个位置切剖面…';
        return;
      }
      if (state.pickMode === 'prof2') {
        state.profilePts = [state.profStart[0], state.profStart[1], nx, ny]; state.pickMode = '';
        updateProfileLine3D(); renderProfile(); openDrawer('profile'); return;
      }
      if (['long','lai','qu','feng'].includes(state.pickMode)) {
        const sn = snapToMarker(nx, ny, 0.16);
        const deg = bearingFromXY(state.point[0], state.point[1], sn.x, sn.y);
        const info = degToShan(deg), val = info.riding || info.shan;
        if (state.pickMode === 'long') state.liqi.long = val;
        else state.liqi[state.pickMode].push({ d: val, lbl: sn.label });
        state.pickMode = '';
        document.querySelectorAll('[data-pick]').forEach(b => b.classList.remove('on'));
        syncUI(); openDrawer('liqi'); return;
      }
      const sn = snapToMarker(nx, ny, 0.16);
      state.point = [sn.x, sn.y];
      state.snappedLabel = sn.label;
      updatePinAndCompass(); syncUI();
    }

    function getVols(){
      const s = [];
      list.forEach(x => { const v = x.vol || ''; if (v && !s.includes(v)) s.push(v); });
      return s;
    }
    function getGroupsForVol(vol){
      const s = [];
      list.forEach(x => {
        if (vol !== '全部' && (x.vol || '') !== vol) return;
        const g = x.group || x.cat || '';
        if (g && !s.includes(g)) s.push(g);
      });
      return s;
    }
    function filteredList(){
      return list.filter(x => {
        if (state.vol !== '全部' && (x.vol || '') !== state.vol) return false;
        if (state.group !== '全部' && (x.group || x.cat || '') !== state.group) return false;
        return true;
      });
    }

    function renderCatalog(){
      const title = $('#cat-drawer-title');
      if (title) title.textContent = `东灵两卷 3D 地形目录（共 ${list.length} 局）`;
      const learnedCnt = list.filter(x => prog.learned[x.id]).length;
      if ($('#cat-prog-txt')) $('#cat-prog-txt').innerHTML = `已掌握 <b>${learnedCnt}</b> / ${list.length} 局`;
      document.querySelectorAll('[data-cfilt]').forEach(b => b.classList.toggle('on', b.dataset.cfilt === state.cfilt));

      const chips = $('#cat-vol-chips');
      const vols = getVols();
      if (chips) {
        chips.innerHTML = ['全部'].concat(vols).map(v => {
          const n = v === '全部' ? list.length : list.filter(x => x.vol === v).length;
          const label = v === '全部' ? `全套 ${n}` : (v.includes('书一') ? `书一·流星 ${n}` : `书二·阴阳 ${n}`);
          return `<button type="button" class="vbtn${state.vol === v ? ' on' : ''}" data-cvol="${v}">${label}</button>`;
        }).join('');
      }
      const groups = getGroupsForVol(state.vol);
      if (state.group !== '全部' && !groups.includes(state.group)) state.group = '全部';
      const ct = $('#cat-tabs');
      if (ct) {
        ct.innerHTML = `<button type="button" class="ctab${state.group === '全部' ? ' on' : ''}" data-grp="全部">全部章节</button>` +
          groups.map(g => {
            const n = list.filter(x => (state.vol === '全部' || x.vol === state.vol) && (x.group || x.cat) === g).length;
            return `<button type="button" class="ctab${state.group === g ? ' on' : ''}" data-grp="${g}">${g} (${n})</button>`;
          }).join('');
      }
      const box = $('#cat-list');
      if (!box) return;
      const q = (state.search || '').trim().toLowerCase();
      const matched = list.filter(m => {
        if (state.vol !== '全部' && (m.vol || '') !== state.vol) return false;
        if (state.group !== '全部' && (m.group || m.cat || '') !== state.group) return false;
        if (state.cfilt === 'todo' && prog.learned[m.id]) return false;
        if (state.cfilt === 'fav' && !prog.fav[m.id]) return false;
        if (!q) return true;
        const hay = `${m.name} ${m.sub || ''} ${m.group || ''} ${m.vol || ''} ${m.book || ''} ${m.page || ''} ${m.teach || ''}`.toLowerCase();
        return hay.includes(q);
      });
      if (!matched.length) {
        box.innerHTML = '<div style="color:var(--mute);font-size:12.5px;padding:10px 0">当前筛选下暂无地形，试试切换「全部」或清空关键词。</div>';
        return;
      }
      const bySec = new Map();
      matched.forEach(m => {
        const key = (m.vol ? m.vol + ' · ' : '') + (m.group || m.cat || '未分类');
        if (!bySec.has(key)) bySec.set(key, []);
        bySec.get(key).push(m);
      });
      const curId = state.cur ? state.cur.id : '';
      let html = '';
      bySec.forEach((items, sec) => {
        html += `<div class="cat-sec-h">${sec}（${items.length}）</div><div class="cat-grid">` +
          items.map(m => {
            const marks = (prog.learned[m.id] ? '<span class="mk-ok">✓</span>' : '') + (prog.fav[m.id] ? '<span class="mk-fav">★</span>' : '');
            return `<button type="button" class="cat-item${m.id === curId ? ' on' : ''}" data-cid="${m.id}"><b>${m.name}</b><small>${m.page || ''} · ${m.sub || ''}</small>${marks ? `<span class="cat-marks">${marks}</span>` : ''}</button>`;
          }).join('') +
          '</div>';
      });
      box.innerHTML = html;
    }

    function renderTabs(){ renderCatalog(); }

    function stepModel(delta){
      const sub = filteredList();
      if (!sub.length) return;
      const idx = sub.findIndex(x => state.cur && x.id === state.cur.id);
      const nextIdx = idx < 0 ? 0 : (idx + delta + sub.length) % sub.length;
      loadModel(sub[nextIdx]);
    }

    function bindEvents(){
      renderCatalog();
      const searchEl = $('#cat-search');
      if (searchEl) searchEl.addEventListener('input', () => { state.search = searchEl.value; renderCatalog(); });

      document.body.addEventListener('click', e => {
        const b = e.target.closest('button, i[data-rm]');
        if (!b) return;
        if (b.dataset.cvol) {
          state.vol = b.dataset.cvol;
          state.group = '全部';
          renderCatalog();
        } else if (b.dataset.cfilt) {
          state.cfilt = b.dataset.cfilt;
          renderCatalog();
        } else if (b.dataset.grp) {
          state.group = b.dataset.grp;
          renderCatalog();
        } else if (b.dataset.cid) {
          const m = list.find(x => x.id === b.dataset.cid);
          if (m) {
            loadModel(m);
            if (!state.quizMode) {
              if (window.innerWidth >= 900) openDrawer('teach');
              else closeDrawers();
            }
          }
        } else if (b.id === 'btn-prev') {
          stepModel(-1);
        } else if (b.id === 'btn-next') {
          stepModel(1);
        } else if (b.id === 'btn-contrast' || b.id === 'btn-teach-contrast') {
          const pair = state.cur ? getContrastModel(state.cur.id) : null;
          if (pair) loadModel(pair, { keepCam: true });
        } else if (b.id === 'btn-learned') {
          if (state.cur) {
            if (prog.learned[state.cur.id]) delete prog.learned[state.cur.id];
            else prog.learned[state.cur.id] = 1;
            saveProg(); syncTeachMarks(); renderCatalog();
          }
        } else if (b.id === 'btn-fav') {
          if (state.cur) {
            if (prog.fav[state.cur.id]) delete prog.fav[state.cur.id];
            else prog.fav[state.cur.id] = 1;
            saveProg(); syncTeachMarks(); renderCatalog();
          }
        } else if (b.id === 'btn-rain') {
          state.showRain = !state.showRain;
          rebuildRain(); syncUI();
        } else if (b.id === 'btn-quiz') {
          if (state.quizMode) exitQuiz(); else startQuiz();
        } else if (b.id === 'btn-quiz-exit') {
          exitQuiz();
        } else if (b.id === 'btn-quiz-reveal') {
          revealQuizAnswer();
        } else if (b.id === 'btn-quiz-retry') {
          startQuiz();
        } else if (b.id === 'btn-quiz-next') {
          const pool = list.filter(x => !state.cur || x.id !== state.cur.id);
          const pick = pool[(Math.random() * pool.length) | 0] || list[0];
          if (pick) loadModel(pick);
        } else if (b.dataset.drawer) {
          const cur = $('#drawer-' + b.dataset.drawer);
          if (cur && cur.classList.contains('on')) closeDrawers(); else openDrawer(b.dataset.drawer);
        } else if (b.hasAttribute('data-close')) {
          closeDrawers();
        } else if (b.id === 'btn-labels') {
          state.showLabels = !state.showLabels; syncUI();
        } else if (b.id === 'btn-lines') {
          state.showLines = !state.showLines; rebuildOverlays(); syncUI();
        } else if (b.id === 'btn-compass') {
          state.showCompass = !state.showCompass; updatePinAndCompass(); syncUI();
        } else if (b.id === 'btn-top') {
          state.fpv = false;
          state.targetCam = { yaw: 0, pitch: 1.44, dist: 24, tx: 0, ty: 0.8, tz: 0 };
          syncUI();
        } else if (b.id === 'btn-iso') {
          state.fpv = false;
          state.targetCam = defaultCamFor(state.cur);
          syncUI();
        } else if (b.id === 'btn-eye') {
          state.fpv = !state.fpv;
          if (state.fpv) {
            state.fpvYaw = state.bearing * Math.PI / 180;
            state.fpvPitch = 0.04;
            closeDrawers();
          } else {
            state.targetCam = defaultCamFor(state.cur);
          }
          syncUI();
        } else if (b.id === 'btn-prof-cross') {
          const [x, y] = state.point;
          state.profilePts = [clamp(x - 0.58, -0.95, 0.95), y, clamp(x + 0.58, -0.95, 0.95), y];
          updateProfileLine3D(); renderProfile();
        } else if (b.id === 'btn-prof-dir') {
          const [x, y] = state.point, r = state.bearing * Math.PI / 180;
          state.profilePts = [clamp(x - Math.sin(r) * 0.48, -0.95, 0.95), clamp(y + Math.cos(r) * 0.48, -0.95, 0.95), clamp(x + Math.sin(r) * 0.72, -0.95, 0.95), clamp(y - Math.cos(r) * 0.72, -0.95, 0.95)];
          updateProfileLine3D(); renderProfile();
        } else if (b.id === 'btn-prof-pick') {
          state.pickMode = 'prof1'; closeDrawers();
        } else if (b.dataset.snap != null) {
          const p = state.cur && state.cur.markers && state.cur.markers[+b.dataset.snap];
          if (p) {
            state.point = [p.x, p.y];
            state.snappedLabel = p.label;
            state.showCompass = true;
            updatePinAndCompass(); syncUI();
          }
        } else if (b.dataset.pick) {
          state.pickMode = (state.pickMode === b.dataset.pick) ? '' : b.dataset.pick;
          document.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x.dataset.pick === state.pickMode));
          if (state.pickMode) closeDrawers();
        } else if (b.id === 'btn-lq-clr') {
          state.liqi = { long: '', lai: [], qu: [], feng: [] }; renderLiqi();
        } else if (b.dataset.rm) {
          const [k, idx] = b.dataset.rm.split(':');
          if (k === 'long') state.liqi.long = ''; else if (state.liqi[k]) state.liqi[k].splice(+idx, 1);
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
      if (window.innerWidth >= 900) openDrawer('teach');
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
