// 观山 · 3D 地形沙盘核心引擎（纯原生 Canvas 2D，零外部依赖，离线秒开）
// 依赖：data/kandi.js（KD_S24 / kdXiang / kdCheck）、data/shapan-models.js、data/shapan-real.js
(function(global){
  'use strict';

  const S24 = (typeof KD_S24 !== 'undefined') ? KD_S24 :
    ['子','癸','丑','艮','寅','甲','卯','乙','辰','巽','巳','丙','午','丁','未','坤','申','庚','酉','辛','戌','乾','亥','壬'];
  const STORAGE_KEY = 'guanshan_shapan_v1';

  // ===== 工具函数 =====
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function normDeg(d){ return ((d%360)+360)%360; }
  // 地理方位角（0°正北，顺时针90°正东，180°正南，270°正西）→ 地盘二十四山
  function degToShan(deg){
    const d = normDeg(deg);
    const idx = Math.floor(((d + 7.5) % 360) / 15);
    const center = idx * 15;
    let diff = d - center;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const shan = S24[idx];
    // 骑线判断：离两山分界线（±7.5°）不足 1.5° 时提示兼/骑线
    let riding = '';
    if (Math.abs(Math.abs(diff) - 7.5) <= 1.5) {
      const nextIdx = diff >= 0 ? (idx + 1) % 24 : (idx + 23) % 24;
      riding = diff >= 0 ? (shan + S24[nextIdx]) : (S24[nextIdx] + shan);
    }
    return { shan, idx, deg: Math.round(d * 10) / 10, riding };
  }
  function bearingFromXY(x1, y1, x2, y2){
    // x东正西负，y南正北负（北为-y）
    const dx = x2 - x1, dy = y2 - y1;
    return normDeg(Math.atan2(dx, -dy) * 180 / Math.PI);
  }
  function decodeBase64U16(b64, minVal){
    const bin = atob(b64);
    const len = bin.length >> 1;
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const lo = bin.charCodeAt(i * 2);
      const hi = bin.charCodeAt(i * 2 + 1);
      out[i] = minVal + (lo | (hi << 8));
    }
    return out;
  }

  // ===== 配色方案（青绿山水 / 等高地形 / 暗夜金脉）=====
  const PALETTES = {
    qinglv: {
      name: '青绿山水',
      bg0: '#10191c', bg1: '#1a272a',
      stops: [
        [0.00, [48, 96, 94]],
        [0.18, [68, 122, 102]],
        [0.42, [118, 152, 114]],
        [0.68, [174, 166, 120]],
        [0.88, [206, 188, 146]],
        [1.00, [232, 224, 202]]
      ],
      water: [42, 116, 148],
      contour: 'rgba(26,38,34,0.34)',
      contourMajor: 'rgba(20,30,26,0.58)',
      ridge: 'rgba(235,194,104,0.88)',
      river: 'rgba(92,196,232,0.88)',
      skirt: '#1e2829'
    },
    topo: {
      name: '等高地形',
      bg0: '#14171a', bg1: '#1f252a',
      stops: [
        [0.00, [56, 112, 86]],
        [0.25, [104, 152, 92]],
        [0.50, [178, 182, 112]],
        [0.72, [196, 146, 96]],
        [0.90, [176, 118, 94]],
        [1.00, [226, 218, 212]]
      ],
      water: [46, 124, 172],
      contour: 'rgba(32,26,18,0.42)',
      contourMajor: 'rgba(24,18,12,0.72)',
      ridge: 'rgba(248,208,112,0.92)',
      river: 'rgba(84,188,242,0.92)',
      skirt: '#232629'
    },
    darkgold: {
      name: '暗夜金脉',
      bg0: '#0b0e11', bg1: '#13191e',
      stops: [
        [0.00, [20, 30, 34]],
        [0.28, [32, 46, 48]],
        [0.55, [54, 68, 64]],
        [0.80, [94, 92, 74]],
        [1.00, [156, 138, 102]]
      ],
      water: [26, 72, 98],
      contour: 'rgba(184,154,103,0.22)',
      contourMajor: 'rgba(217,184,119,0.48)',
      ridge: 'rgba(244,210,126,0.96)',
      river: 'rgba(96,204,236,0.90)',
      skirt: '#121619'
    }
  };

  function samplePalette(pal, t){
    t = clamp(t, 0, 1);
    const s = pal.stops;
    for (let i = 0; i < s.length - 1; i++) {
      if (t <= s[i+1][0]) {
        const f = (t - s[i][0]) / (s[i+1][0] - s[i][0] || 1);
        const a = s[i][1], b = s[i+1][1];
        return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f];
      }
    }
    return s[s.length-1][1];
  }

  // ===== 地形数据构建：高程网格 + 法线光影 + 自动水系(D8) + 自动龙脉山脊 + 等高线 =====
  function buildTerrain(spec){
    const N = spec.n || 65;
    const grid = new Float32Array(N * N);
    let minH = Infinity, maxH = -Infinity;

    if (spec.b64) {
      const raw = decodeBase64U16(spec.b64, spec.min);
      for (let i = 0; i < N * N; i++) {
        grid[i] = raw[i];
        if (raw[i] < minH) minH = raw[i];
        if (raw[i] > maxH) maxH = raw[i];
      }
    } else if (spec.rawGrid) {
      for (let i = 0; i < N * N; i++) {
        grid[i] = spec.rawGrid[i];
        if (grid[i] < minH) minH = grid[i];
        if (grid[i] > maxH) maxH = grid[i];
      }
    } else if (typeof spec.gen === 'function') {
      for (let gy = 0; gy < N; gy++) {
        const y = -1 + 2 * (gy / (N - 1));
        for (let gx = 0; gx < N; gx++) {
          const x = -1 + 2 * (gx / (N - 1));
          const h = spec.gen(x, y);
          grid[gy * N + gx] = h;
          if (h < minH) minH = h;
          if (h > maxH) maxH = h;
        }
      }
    }
    const relief = Math.max(1, maxH - minH);

    // 计算表面明暗（Lambert 太阳光照，西北光照最立体）
    const shade = new Float32Array(N * N);
    const cellM = (spec.spanM || 1200) / (N - 1);
    const lx = -0.58, ly = -0.55, lz = 0.60;
    const scaleNorm = relief / (spec.spanM || 1200) < 0.08 ? 2.4 : 1.3;
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const xm = grid[gy * N + Math.max(0, gx - 1)];
        const xp = grid[gy * N + Math.min(N - 1, gx + 1)];
        const ym = grid[Math.max(0, gy - 1) * N + gx];
        const yp = grid[Math.min(N - 1, gy + 1) * N + gx];
        const dzdx = (xp - xm) / (2 * cellM) * scaleNorm * 4.5;
        const dzdy = (yp - ym) / (2 * cellM) * scaleNorm * 4.5;
        const inv = 1 / Math.hypot(dzdx, dzdy, 1);
        const nx = -dzdx * inv, ny = -dzdy * inv, nz = inv;
        const dot = nx * lx + ny * ly + nz * lz;
        shade[gy * N + gx] = clamp(0.46 + 0.68 * Math.max(0, dot), 0.36, 1.18);
      }
    }

    // 自动水系提取（D8 汇流算法：先对高程做轻量平滑打破整数平地停滞，让盆地溪流完整贯通）
    const flowH = new Float32Array(N * N);
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        let sum = 0, cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = gy + dy; if (ny < 0 || ny >= N) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx; if (nx < 0 || nx >= N) continue;
            sum += grid[ny * N + nx]; cnt++;
          }
        }
        flowH[gy * N + gx] = sum / cnt + (gy * 1e-5 + gx * 1e-7);
      }
    }
    const flowAcc = new Int32Array(N * N);
    flowAcc.fill(1);
    const order = new Int32Array(N * N);
    for (let i = 0; i < N * N; i++) order[i] = i;
    order.sort((a, b) => flowH[b] - flowH[a]); // 从高到低汇水
    const dirs = [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    const dirDist = [1.414,1,1.414,1,1,1.414,1,1.414];
    const flowTo = new Int32Array(N * N);
    flowTo.fill(-1);
    for (let k = 0; k < order.length; k++) {
      const idx = order[k];
      const gx = idx % N, gy = (idx / N) | 0;
      if (gx === 0 || gy === 0 || gx === N - 1 || gy === N - 1) continue;
      let bestSlope = 0, bestTo = -1;
      const h0 = flowH[idx];
      for (let d = 0; d < 8; d++) {
        const nx = gx + dirs[d][0], ny = gy + dirs[d][1];
        const ni = ny * N + nx;
        const slope = (h0 - flowH[ni]) / dirDist[d];
        if (slope > bestSlope) { bestSlope = slope; bestTo = ni; }
      }
      if (bestTo >= 0) {
        flowTo[idx] = bestTo;
        flowAcc[bestTo] += flowAcc[idx];
      }
    }
    const autoRiverSegs = [];
    const flowThresh = Math.max(18, Math.floor(N * N * 0.0065));
    for (let i = 0; i < N * N; i++) {
      if (flowAcc[i] >= flowThresh && flowTo[i] >= 0) {
        const x1 = -1 + 2 * ((i % N) / (N - 1));
        const y1 = -1 + 2 * (((i / N) | 0) / (N - 1));
        const j = flowTo[i];
        const x2 = -1 + 2 * ((j % N) / (N - 1));
        const y2 = -1 + 2 * (((j / N) | 0) / (N - 1));
        autoRiverSegs.push([x1, y1, grid[i], x2, y2, grid[j], Math.min(3.2, 1.1 + Math.log10(flowAcc[i] / flowThresh + 1) * 1.6)]);
      }
    }

    // 自动山脊（龙脉线）提取：局部凸起且高于周边均值，连成山脊段
    const ridgeMask = new Uint8Array(N * N);
    for (let gy = 2; gy < N - 2; gy++) {
      for (let gx = 2; gx < N - 2; gx++) {
        const idx = gy * N + gx;
        const h = grid[idx];
        const norm = (h - minH) / relief;
        if (norm < 0.24) continue;
        // 检查4条对称轴是否至少有1条是山脊截面的高点（两侧明显更低）
        let isRidge = false;
        const pairs = [[-2,0,2,0],[0,-2,0,2],[-2,-2,2,2],[-2,2,2,-2]];
        for (let p = 0; p < 4; p++) {
          const a = grid[(gy + pairs[p][1]) * N + (gx + pairs[p][0])];
          const b = grid[(gy + pairs[p][3]) * N + (gx + pairs[p][2])];
          if (h > a + relief * 0.018 && h > b + relief * 0.018) { isRidge = true; break; }
        }
        if (isRidge) ridgeMask[idx] = 1;
      }
    }
    const ridgeSegs = [];
    for (let gy = 2; gy < N - 2; gy++) {
      for (let gx = 2; gx < N - 2; gx++) {
        const i = gy * N + gx;
        if (!ridgeMask[i]) continue;
        const nb = [[1,0],[0,1],[1,1],[-1,1]];
        for (let k = 0; k < nb.length; k++) {
          const nx = gx + nb[k][0], ny = gy + nb[k][1];
          const j = ny * N + nx;
          if (ridgeMask[j]) {
            ridgeSegs.push([
              -1 + 2 * (gx / (N - 1)), -1 + 2 * (gy / (N - 1)), grid[i],
              -1 + 2 * (nx / (N - 1)), -1 + 2 * (ny / (N - 1)), grid[j]
            ]);
          }
        }
      }
    }

    // 等高线提取（Marching Squares，生成 10~12 条立体等高线）
    const contourLevels = 12;
    const contourSegs = [];
    for (let lv = 1; lv < contourLevels; lv++) {
      const iso = minH + relief * (lv / contourLevels);
      const major = (lv % 3 === 0);
      for (let gy = 0; gy < N - 1; gy++) {
        const y0 = -1 + 2 * (gy / (N - 1));
        const y1 = -1 + 2 * ((gy + 1) / (N - 1));
        for (let gx = 0; gx < N - 1; gx++) {
          const x0 = -1 + 2 * (gx / (N - 1));
          const x1 = -1 + 2 * ((gx + 1) / (N - 1));
          const h00 = grid[gy * N + gx];
          const h10 = grid[gy * N + gx + 1];
          const h11 = grid[(gy + 1) * N + gx + 1];
          const h01 = grid[(gy + 1) * N + gx];
          const pts = [];
          if ((h00 < iso) !== (h10 < iso)) { const t = (iso - h00) / (h10 - h00); pts.push([x0 + (x1 - x0) * t, y0]); }
          if ((h10 < iso) !== (h11 < iso)) { const t = (iso - h10) / (h11 - h10); pts.push([x1, y0 + (y1 - y0) * t]); }
          if ((h11 < iso) !== (h01 < iso)) { const t = (iso - h11) / (h01 - h11); pts.push([x1 + (x0 - x1) * t, y1]); }
          if ((h01 < iso) !== (h00 < iso)) { const t = (iso - h01) / (h00 - h01); pts.push([x0, y1 + (y0 - y1) * t]); }
          if (pts.length === 2) {
            contourSegs.push([pts[0][0], pts[0][1], iso, pts[1][0], pts[1][1], iso, major ? 1 : 0]);
          }
        }
      }
    }

    // 高度插值查询
    function sampleH(x, y){
      const fx = clamp((x + 1) * 0.5 * (N - 1), 0, N - 1.001);
      const fy = clamp((y + 1) * 0.5 * (N - 1), 0, N - 1.001);
      const ix = fx | 0, iy = fy | 0;
      const dx = fx - ix, dy = fy - iy;
      const a = grid[iy * N + ix], b = grid[iy * N + ix + 1];
      const c = grid[(iy + 1) * N + ix], d = grid[(iy + 1) * N + ix + 1];
      return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
    }

    return {
      spec, N, grid, shade, minH, maxH, relief,
      spanM: spec.spanM || 1200,
      waterLevel: spec.waterLevel != null ? spec.waterLevel : null,
      autoRiverSegs, ridgeSegs, contourSegs, sampleH
    };
  }

  // ===== 360° 凹风环扫：在立极点扫描 24 山最大仰角，揪出显著缺口 =====
  function scanAofeng(terrain, cx, cy){
    const h0 = terrain.sampleH(cx, cy);
    const spanM = terrain.spanM;
    const angles = [];
    for (let i = 0; i < 24; i++) {
      const deg = i * 15;
      const rad = deg * Math.PI / 180;
      const dx = Math.sin(rad), dy = -Math.cos(rad);
      let maxElevAng = -90;
      for (let s = 1; s <= 18; s++) {
        const distNorm = s * 0.045;
        const px = cx + dx * distNorm, py = cy + dy * distNorm;
        if (px < -1 || px > 1 || py < -1 || py > 1) break;
        const h = terrain.sampleH(px, py);
        const distM = distNorm * (spanM * 0.5);
        const ang = Math.atan2(h - h0, distM) * 180 / Math.PI;
        if (ang > maxElevAng) maxElevAng = ang;
      }
      angles.push({ shan: S24[i], deg, elev: maxElevAng });
    }
    const avg = angles.reduce((a, b) => a + b.elev, 0) / 24;
    // 判定凹风口：若某山仰角明显低于左右邻山均值（形成山脊凹缺）且自身偏低
    const gaps = [];
    for (let i = 0; i < 24; i++) {
      const prev = angles[(i + 22) % 24].elev;
      const next = angles[(i + 2) % 24].elev;
      const cur = angles[i].elev;
      const dip = ((prev + next) * 0.5) - cur;
      const isGap = (dip >= 3.2 && cur < avg - 1.5) || (cur < -2.5 && avg > 2.0);
      angles[i].isGap = isGap;
      if (isGap) gaps.push(angles[i]);
    }
    return { angles, avg, gaps, h0 };
  }

  // ===== 在线任意经纬度拉取真山（AWS Terrarium 免费公开瓦片，CORS=*）=====
  function latLonToFracTile(lat, lon, z){
    const n = Math.pow(2, z);
    const fx = (lon + 180) / 360 * n;
    const lr = lat * Math.PI / 180;
    const fy = (1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n;
    return [fx, fy];
  }
  async function fetchLiveTerrain(lat, lon, spanKm, label){
    const z = spanKm <= 5 ? 13 : 12;
    const [fx, fy] = latLonToFracTile(lat, lon, z);
    const mPerPx = 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z);
    const halfPx = (spanKm * 1000 / 2) / mPerPx;
    const cx = fx * 256, cy = fy * 256;
    const x0 = cx - halfPx, x1 = cx + halfPx, y0 = cy - halfPx, y1 = cy + halfPx;
    const tx0 = Math.floor(x0 / 256), tx1 = Math.floor(x1 / 256);
    const ty0 = Math.floor(y0 / 256), ty1 = Math.floor(y1 / 256);

    const tileMap = new Map();
    const tasks = [];
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const key = `${tx}_${ty}`;
        const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`;
        tasks.push(new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            tileMap.set(key, ctx.getImageData(0, 0, 256, 256).data);
            resolve();
          };
          img.onerror = () => reject(new Error('海拔瓦片加载失败，请检查网络连接'));
          img.src = url;
        }));
      }
    }
    await Promise.all(tasks);

    const N = 65;
    const rawGrid = new Float32Array(N * N);
    for (let gy = 0; gy < N; gy++) {
      const py = y0 + (y1 - y0) * (gy / (N - 1));
      for (let gx = 0; gx < N; gx++) {
        const px = x0 + (x1 - x0) * (gx / (N - 1));
        const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
        const lx = clamp(Math.floor(px - tx * 256), 0, 255);
        const ly = clamp(Math.floor(py - ty * 256), 0, 255);
        const d = tileMap.get(`${tx}_${ty}`);
        const off = (ly * 256 + lx) * 4;
        rawGrid[gy * N + gx] = (d[off] * 256 + d[off + 1] + d[off + 2] / 256) - 32768;
      }
    }
    return {
      id: `live_${lat.toFixed(3)}_${lon.toFixed(3)}`,
      name: label || `真山 (${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E)`,
      sub: `实时拉取 · 方圆 ${spanKm} 公里真实高程`,
      lat, lon, spanM: Math.round(spanKm * 1000), n: N, rawGrid,
      src: 'SRTM 30m 公开高程数据',
      note: `当前为北纬 ${lat.toFixed(4)}°、东经 ${lon.toFixed(4)}° 周边方圆 ${spanKm} 公里真实山地地形。可开启「水路/龙脉」辨认水口与来脉，点击任意山坳架二十四山罗盘或拉剖面验高低。`,
      poi: [{ name: '目标中心点', x: 0.5, y: 0.5, kind: 'xue' }]
    };
  }

  // ===== 主应用控制器 =====
  function createApp(){
    const models = (typeof SHAPAN_MODELS !== 'undefined') ? SHAPAN_MODELS : [];
    const reals = (typeof SHAPAN_REAL !== 'undefined') ? SHAPAN_REAL : [];

    // 存档：记录通关进度
    let saved = { cleared: {} };
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"cleared":{}}') || { cleared: {} }; } catch(e){}
    if (!saved.cleared) saved.cleared = {};
    function saveState(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch(e){} }

    const state = {
      tab: 'models',          // 'models' | 'real'
      cat: '全部',
      terrain: null,
      palette: 'qinglv',
      yaw: -0.52,             // 弧度（0=正北朝上）
      pitch: 0.68,            // 弧度（0.28=平斜，1.38=近俯视）
      zoom: 1.0,
      exag: 1.35,             // 起伏夸张倍率
      eyeMode: false,         // 站穴平视模式
      mode: 'browse',         // 'browse' | 'quiz' | 'profile' | 'luopan'
      layers: { contour: true, ridge: false, river: true, labels: true, compass: false, aofeng: false },
      // 当前立极点 & 罗盘参数
      point: { x: 0, y: 0 },
      bearing: 180,           // 朝向度数（默认坐北朝南 = 180°午向）
      liqi: { long: '', lai: [], qu: [], feng: [] },
      pickRole: '',           // 在罗盘模式下点击地形采集的目标：'long'|'lai'|'qu'|'feng'
      // 剖面两点
      profilePts: null,       // [x1,y1,x2,y2]
      profilePending: null,   // [x1,y1] 等待点第二点
      // 闯关状态
      quizStep: 0,
      quizFeedback: null,
      quizClick: null,
      // 凹风扫描缓存
      aofengCache: null
    };

    const $ = s => document.querySelector(s);
    const canvas = $('#stage');
    const ctx = canvas ? canvas.getContext('2d') : null;
    const profCanvas = $('#profile-canvas');
    const profCtx = profCanvas ? profCanvas.getContext('2d') : null;

    // 投影参数缓存（供点击拾取用）
    let projCache = { W: 600, H: 400, cx: 300, cy: 200, scale: 200, cosY: 1, sinY: 0, cosP: 1, sinP: 0, zScale: 1 };

    function project(x, y, h){
      const t = state.terrain;
      const z = ((h - t.minH) / t.relief - 0.35) * 0.58 * state.exag;
      // 绕Z旋转 yaw，再绕X俯仰 pitch
      const rx = x * projCache.cosY - y * projCache.sinY;
      const ry = x * projCache.sinY + y * projCache.cosY;
      const py = ry * projCache.sinP - z * projCache.cosP;
      const pz = ry * projCache.cosP + z * projCache.sinP;
      const persp = 3.6 / (3.6 - pz * 0.65);
      return [
        projCache.cx + rx * projCache.scale * persp,
        projCache.cy + py * projCache.scale * persp,
        pz
      ];
    }

    // 屏幕坐标反拾取地形 (x, y) ∈ [-1, 1]
    function pickTerrain(sx, sy){
      const t = state.terrain;
      if (!t) return null;
      const N = t.N;
      let bestDist = 26, bestX = 0, bestY = 0, bestDepth = -999;
      // 粗筛最近顶点（隔2格）再精筛周围
      let bi = -1, bj = -1;
      for (let gy = 0; gy < N; gy += 2) {
        const y = -1 + 2 * (gy / (N - 1));
        for (let gx = 0; gx < N; gx += 2) {
          const x = -1 + 2 * (gx / (N - 1));
          const p = project(x, y, t.grid[gy * N + gx]);
          const d = Math.hypot(p[0] - sx, p[1] - sy);
          if (d < bestDist || (d < 14 && p[2] > bestDepth)) {
            bestDist = d; bestDepth = p[2]; bi = gx; bj = gy; bestX = x; bestY = y;
          }
        }
      }
      if (bi < 0) return null;
      for (let gy = Math.max(0, bj - 2); gy <= Math.min(N - 1, bj + 2); gy++) {
        const y = -1 + 2 * (gy / (N - 1));
        for (let gx = Math.max(0, bi - 2); gx <= Math.min(N - 1, bi + 2); gx++) {
          const x = -1 + 2 * (gx / (N - 1));
          const p = project(x, y, t.grid[gy * N + gx]);
          const d = Math.hypot(p[0] - sx, p[1] - sy);
          if (d < bestDist) { bestDist = d; bestX = x; bestY = y; }
        }
      }
      return { x: bestX, y: bestY, h: t.sampleH(bestX, bestY) };
    }

    // ===== 渲染 3D 地形 =====
    function render(){
      if (!canvas || !ctx || !state.terrain) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(300, Math.round(rect.width || 600));
      const H = Math.max(260, Math.round(rect.height || 380));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      if (state.eyeMode) {
        renderEyeView(W, H);
        ctx.restore();
        return;
      }

      const pal = PALETTES[state.palette] || PALETTES.qinglv;
      // 背景渐变
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.35, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      bg.addColorStop(0, pal.bg1);
      bg.addColorStop(1, pal.bg0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const t = state.terrain;
      const N = t.N;
      const baseScale = Math.min(W, H) * 0.44 * state.zoom;
      projCache = {
        W, H, cx: W * 0.5, cy: H * 0.54, scale: baseScale,
        cosY: Math.cos(state.yaw), sinY: Math.sin(state.yaw),
        cosP: Math.cos(state.pitch), sinP: Math.sin(state.pitch)
      };

      // 预计算全部网格点投影
      const px = new Float32Array(N * N);
      const py = new Float32Array(N * N);
      for (let gy = 0; gy < N; gy++) {
        const y = -1 + 2 * (gy / (N - 1));
        for (let gx = 0; gx < N; gx++) {
          const x = -1 + 2 * (gx / (N - 1));
          const p = project(x, y, t.grid[gy * N + gx]);
          px[gy * N + gx] = p[0];
          py[gy * N + gx] = p[1];
        }
      }

      // O(1) 画家排序：由远及近遍历四方网格
      const yStart = projCache.cosY >= 0 ? 0 : N - 2;
      const yEnd = projCache.cosY >= 0 ? N - 1 : -1;
      const yStep = projCache.cosY >= 0 ? 1 : -1;
      const xStart = projCache.sinY >= 0 ? 0 : N - 2;
      const xEnd = projCache.sinY >= 0 ? N - 1 : -1;
      const xStep = projCache.sinY >= 0 ? 1 : -1;

      for (let gy = yStart; gy !== yEnd; gy += yStep) {
        for (let gx = xStart; gx !== xEnd; gx += xStep) {
          const i00 = gy * N + gx;
          const i10 = i00 + 1;
          const i01 = i00 + N;
          const i11 = i01 + 1;
          const hAvg = (t.grid[i00] + t.grid[i10] + t.grid[i01] + t.grid[i11]) * 0.25;
          const sh = (t.shade[i00] + t.shade[i10] + t.shade[i01] + t.shade[i11]) * 0.25;
          let rgb;
          if (t.waterLevel !== null && hAvg <= t.waterLevel) {
            rgb = pal.water;
          } else {
            rgb = samplePalette(pal, (hAvg - t.minH) / t.relief);
          }
          const r = clamp((rgb[0] * sh) | 0, 0, 255);
          const g = clamp((rgb[1] * sh) | 0, 0, 255);
          const b = clamp((rgb[2] * sh) | 0, 0, 255);
          const col = `rgb(${r},${g},${b})`;
          ctx.fillStyle = col;
          ctx.strokeStyle = col;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(px[i00], py[i00]);
          ctx.lineTo(px[i10], py[i10]);
          ctx.lineTo(px[i11], py[i11]);
          ctx.lineTo(px[i01], py[i01]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // 沙盘底座侧边（立体切块感）
      drawSkirt(px, py, N, pal.skirt);

      // 图层1：等高线
      if (state.layers.contour) {
        ctx.lineCap = 'round';
        for (let m = 0; m < 2; m++) {
          ctx.strokeStyle = m ? pal.contourMajor : pal.contour;
          ctx.lineWidth = m ? 1.15 : 0.65;
          ctx.beginPath();
          const segs = t.contourSegs;
          for (let i = 0; i < segs.length; i++) {
            const s = segs[i];
            if (s[6] !== m) continue;
            const a = project(s[0], s[1], s[2] + t.relief * 0.004);
            const b = project(s[3], s[4], s[5] + t.relief * 0.004);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
          ctx.stroke();
        }
      }

      // 图层2：水路线
      if (state.layers.river) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (t.spec.rivers && t.spec.rivers.length) {
          ctx.strokeStyle = pal.river;
          ctx.lineWidth = 3.0;
          t.spec.rivers.forEach(rawLine => {
            // 2次 Chaikin 曲线平滑，让河道自然蜿蜒
            let line = rawLine;
            for (let pass = 0; pass < 2; pass++) {
              const next = [line[0]];
              for (let i = 0; i < line.length - 1; i++) {
                const a = line[i], b = line[i + 1];
                next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
                next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
              }
              next.push(line[line.length - 1]);
              line = next;
            }
            ctx.beginPath();
            line.forEach((pt, idx) => {
              const p = project(pt[0], pt[1], t.sampleH(pt[0], pt[1]) + t.relief * 0.012);
              if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
            });
            ctx.stroke();
          });
        } else {
          // 真山自动水系（D8 汇流）
          ctx.strokeStyle = pal.river;
          const segs = t.autoRiverSegs;
          for (let i = 0; i < segs.length; i++) {
            const s = segs[i];
            const a = project(s[0], s[1], s[2] + t.relief * 0.012);
            const b = project(s[3], s[4], s[5] + t.relief * 0.012);
            ctx.lineWidth = s[6];
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          }
        }
      }

      // 图层3：龙脉山脊线
      if (state.layers.ridge) {
        ctx.strokeStyle = pal.ridge;
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const segs = t.ridgeSegs;
        for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          const a = project(s[0], s[1], s[2] + t.relief * 0.015);
          const b = project(s[3], s[4], s[5] + t.relief * 0.015);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
      }

      // 图层4：凹风360°环扫扇区
      if (state.layers.aofeng) {
        drawAofengOverlay();
      }

      // 图层5：3D 投影地盘二十四山罗盘
      if (state.layers.compass || state.mode === 'luopan') {
        drawCompass3D();
      }

      // 剖面切线
      if (state.profilePts && (state.mode === 'profile' || $('#profile-box').classList.contains('on'))) {
        drawProfileLine();
      }
      if (state.profilePending) {
        const pp = state.profilePending;
        const p = project(pp[0], pp[1], t.sampleH(pp[0], pp[1]) + t.relief * 0.02);
        ctx.fillStyle = '#f2c15a';
        ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, Math.PI * 2); ctx.fill();
      }

      // 当前立极点标针
      if (state.mode !== 'quiz') {
        const pt = state.point;
        const hp = t.sampleH(pt.x, pt.y);
        const pBase = project(pt.x, pt.y, hp);
        const pTop = project(pt.x, pt.y, hp + t.relief * 0.14);
        ctx.strokeStyle = '#f4d27e';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pBase[0], pBase[1]); ctx.lineTo(pTop[0], pTop[1]); ctx.stroke();
        ctx.fillStyle = '#c84b36';
        ctx.beginPath(); ctx.arc(pTop[0], pTop[1], 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff3d2'; ctx.lineWidth = 1.5; ctx.stroke();
      }

      // 闯关点击反馈点
      if (state.mode === 'quiz' && state.quizClick) {
        const q = state.quizClick;
        const p = project(q.x, q.y, t.sampleH(q.x, q.y) + t.relief * 0.02);
        ctx.fillStyle = q.ok ? '#68c48d' : '#e05d4b';
        ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }

      // 图层6：教材地标（闯关模式自动隐藏，防剧透！）
      if (state.layers.labels && state.mode !== 'quiz') {
        drawMarkers();
      }

      // 右上角迷你指北针（随旋转实时转）
      drawNorthBadge(W);

      ctx.restore();
    }

    function drawSkirt(px, py, N, color){
      const t = state.terrain;
      const baseH = t.minH - t.relief * 0.18;
      ctx.fillStyle = color;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 0.8;
      const edges = [
        { list: Array.from({length: N}, (_, gx) => [gx, N - 1]), show: projCache.cosY >= -0.25 },
        { list: Array.from({length: N}, (_, gx) => [gx, 0]), show: projCache.cosY <= 0.25 },
        { list: Array.from({length: N}, (_, gy) => [N - 1, gy]), show: projCache.sinY >= -0.25 },
        { list: Array.from({length: N}, (_, gy) => [0, gy]), show: projCache.sinY <= 0.25 },
      ];
      edges.forEach(e => {
        if (!e.show) return;
        ctx.beginPath();
        e.list.forEach(([gx, gy], idx) => {
          const x = px[gy * N + gx], y = py[gy * N + gx];
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        for (let k = e.list.length - 1; k >= 0; k--) {
          const [gx, gy] = e.list[k];
          const p = project(-1 + 2 * (gx / (N - 1)), -1 + 2 * (gy / (N - 1)), baseH);
          ctx.lineTo(p[0], p[1]);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    function drawCompass3D(){
      const t = state.terrain;
      const cx = state.point.x, cy = state.point.y;
      const baseH = t.sampleH(cx, cy) + t.relief * 0.04;
      const R = 0.44;
      const Rin = 0.30;

      // 外圈与内圈（3D投影椭圆环）
      [R, Rin].forEach((rad, ri) => {
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          const p = project(cx + Math.sin(a) * rad, cy - Math.cos(a) * rad, baseH);
          if (k === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.closePath();
        if (ri === 0) {
          ctx.fillStyle = 'rgba(18, 22, 26, 0.42)';
          ctx.fill();
        }
        ctx.strokeStyle = ri === 0 ? 'rgba(217,184,119,0.88)' : 'rgba(217,184,119,0.45)';
        ctx.lineWidth = ri === 0 ? 1.6 : 1;
        ctx.stroke();
      });

      // 24山格线与山字
      ctx.font = '600 10px "Songti SC","Noto Serif SC",serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const xiangInfo = degToShan(state.bearing);
      const zuoInfo = degToShan(state.bearing + 180);
      for (let i = 0; i < 24; i++) {
        const edgeA = (i * 15 - 7.5) * Math.PI / 180;
        const p1 = project(cx + Math.sin(edgeA) * Rin, cy - Math.cos(edgeA) * Rin, baseH);
        const p2 = project(cx + Math.sin(edgeA) * R, cy - Math.cos(edgeA) * R, baseH);
        ctx.strokeStyle = 'rgba(217,184,119,0.28)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();

        const midA = i * 15 * Math.PI / 180;
        const pm = project(cx + Math.sin(midA) * ((R + Rin) * 0.5), cy - Math.cos(midA) * ((R + Rin) * 0.5), baseH);
        const s = S24[i];
        ctx.fillStyle = s === xiangInfo.shan ? '#ff7c68' : (s === zuoInfo.shan ? '#8fd3e0' : '#f1e4c6');
        ctx.fillText(s, pm[0], pm[1]);
      }

      // 坐山→朝向 天心红线
      const bRad = state.bearing * Math.PI / 180;
      const pXiang = project(cx + Math.sin(bRad) * (R + 0.14), cy - Math.cos(bRad) * (R + 0.14), baseH);
      const pZuo = project(cx - Math.sin(bRad) * (R + 0.08), cy + Math.cos(bRad) * (R + 0.08), baseH);
      ctx.strokeStyle = '#e85a46';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(pZuo[0], pZuo[1]); ctx.lineTo(pXiang[0], pXiang[1]); ctx.stroke();
      ctx.fillStyle = '#ff7c68';
      ctx.beginPath(); ctx.arc(pXiang[0], pXiang[1], 4.2, 0, Math.PI * 2); ctx.fill();
    }

    function drawAofengOverlay(){
      const t = state.terrain;
      const scan = state.aofengCache || scanAofeng(t, state.point.x, state.point.y);
      state.aofengCache = scan;
      const cx = state.point.x, cy = state.point.y;
      const baseH = t.sampleH(cx, cy) + t.relief * 0.05;
      const R = 0.56;
      const p0 = project(cx, cy, baseH);
      scan.angles.forEach(a => {
        const a1 = (a.deg - 7.5) * Math.PI / 180;
        const a2 = (a.deg + 7.5) * Math.PI / 180;
        const p1 = project(cx + Math.sin(a1) * R, cy - Math.cos(a1) * R, baseH);
        const p2 = project(cx + Math.sin(a2) * R, cy - Math.cos(a2) * R, baseH);
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.closePath();
        ctx.fillStyle = a.isGap ? 'rgba(224,84,64,0.42)' : 'rgba(112,178,136,0.12)';
        ctx.fill();
        if (a.isGap) {
          ctx.strokeStyle = 'rgba(255,112,92,0.85)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      });
    }

    function drawProfileLine(){
      const t = state.terrain;
      const [x1, y1, x2, y2] = state.profilePts;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const f = i / 32;
        const x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f;
        const p = project(x, y, t.sampleH(x, y) + t.relief * 0.02);
        if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      [[x1, y1, '起'], [x2, y2, '止']].forEach(([x, y, lab]) => {
        const p = project(x, y, t.sampleH(x, y) + t.relief * 0.03);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#14171a';
        ctx.font = '700 10px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(lab, p[0], p[1]);
      });
    }

    function drawMarkers(){
      const t = state.terrain;
      const list = t.spec.markers || (t.spec.poi ? t.spec.poi.map(p => ({ x: p.x * 2 - 1, y: p.y * 2 - 1, label: p.name, kind: p.kind })) : []);
      if (!list.length) return;
      ctx.font = '600 11.5px "PingFang SC","Noto Sans SC",sans-serif';
      const colors = { xue: '#6ec490', long: '#e2bc72', guoxia: '#f4c95d', sha: '#8db8d8', shui: '#5cc4e8', xiong: '#e06c5a' };
      list.forEach(m => {
        const h = t.sampleH(m.x, m.y);
        const p0 = project(m.x, m.y, h);
        const p1 = project(m.x, m.y, h + t.relief * 0.14);
        const col = colors[m.kind] || '#d9b877';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(p0[0], p0[1], 3.2, 0, Math.PI * 2); ctx.fill();

        const tw = ctx.measureText(m.label).width + 12;
        const bx = p1[0] - tw * 0.5, by = p1[1] - 20;
        ctx.fillStyle = 'rgba(14,18,20,0.82)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        roundRect(ctx, bx, by, tw, 20, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f5f2ea';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(m.label, p1[0], by + 10);
      });
    }

    function drawNorthBadge(W){
      const x = W - 34, y = 34, r = 18;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(14,18,20,0.74)';
      ctx.strokeStyle = 'rgba(217,184,119,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.rotate(state.yaw);
      ctx.fillStyle = '#e05a47';
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(-4, 0); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa3a8';
      ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(-4, 0); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#f0dec0';
      ctx.font = '700 9px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('北', x + Math.sin(state.yaw) * 24, y - Math.cos(state.yaw) * 24);
    }

    // ===== 站穴平视模式（第一人称 150° 视野看朝案，带「高不过眉、低不过膝」参考线）=====
    function renderEyeView(W, H){
      const t = state.terrain;
      const cx = state.point.x, cy = state.point.y;
      const eyeH = t.sampleH(cx, cy) + 2.0; // 人站立眼高约 +2m
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#101d26');
      sky.addColorStop(0.55, '#2b424c');
      sky.addColorStop(1, '#1d2724');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      const fov = 140; // 左右共140°视野
      const horizonY = H * 0.56;
      const pxPerDeg = H / 48; // 垂直视角约48°
      const layers = [
        { dist: 0.95, col: '#2c4146' },
        { dist: 0.68, col: '#355350' },
        { dist: 0.44, col: '#456858' },
        { dist: 0.24, col: '#5a7e60' },
        { dist: 0.11, col: '#6d8a64' }
      ];
      layers.forEach(lay => {
        ctx.beginPath();
        ctx.moveTo(0, H);
        const cols = 100;
        for (let i = 0; i <= cols; i++) {
          const sx = (i / cols) * W;
          const deg = state.bearing - fov * 0.5 + (i / cols) * fov;
          const rad = deg * Math.PI / 180;
          const dx = Math.sin(rad), dy = -Math.cos(rad);
          let bestAng = -35;
          for (let s = 1; s <= 12; s++) {
            const dn = lay.dist * (s / 12);
            const px = cx + dx * dn, py = cy + dy * dn;
            if (px < -1 || px > 1 || py < -1 || py > 1) break;
            const h = t.sampleH(px, py);
            const distM = Math.max(15, dn * (t.spanM * 0.5));
            const ang = Math.atan2(h - eyeH, distM) * 180 / Math.PI;
            if (ang > bestAng) bestAng = ang;
          }
          const sy = clamp(horizonY - bestAng * pxPerDeg, 16, H - 10);
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = lay.col;
        ctx.fill();
        ctx.strokeStyle = 'rgba(235,215,175,0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 教材「高不过眉（+6°）、平视（0°）、低不过膝（-8°）」参照线
      const refs = [
        { ang: 6, label: '高不过眉 (+6°)', col: 'rgba(232,126,104,0.85)' },
        { ang: 0, label: '人眼平视线 (0°)', col: 'rgba(244,210,126,0.9)' },
        { ang: -8, label: '低不过膝 (-8°)', col: 'rgba(130,202,168,0.85)' }
      ];
      ctx.font = '600 11px "PingFang SC",sans-serif';
      refs.forEach(r => {
        const y = horizonY - r.ang * pxPerDeg;
        ctx.strokeStyle = r.col;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = r.col;
        ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(r.label, 10, y - 3);
      });

      // 顶部方位标尺
      const xiang = degToShan(state.bearing);
      ctx.fillStyle = 'rgba(14,18,20,0.72)';
      ctx.fillRect(0, 0, W, 30);
      ctx.fillStyle = '#f4d27e';
      ctx.font = '600 12px "Songti SC",serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`站穴平视 · 朝向「${xiang.shan}」(${xiang.deg}°) · 左右拖动可环顾四周`, W * 0.5, 15);
    }

    // ===== 渲染高低切面图 =====
    function renderProfile(){
      if (!profCanvas || !profCtx || !state.terrain || !state.profilePts) return;
      const t = state.terrain;
      const [x1, y1, x2, y2] = state.profilePts;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(280, Math.round(profCanvas.getBoundingClientRect().width || 480));
      const H = 148;
      profCanvas.width = W * dpr; profCanvas.height = H * dpr;
      profCtx.save();
      profCtx.scale(dpr, dpr);
      profCtx.fillStyle = '#151a1d';
      profCtx.fillRect(0, 0, W, H);

      const samples = 64;
      const hs = [];
      let mn = Infinity, mx = -Infinity;
      for (let i = 0; i <= samples; i++) {
        const f = i / samples;
        const h = t.sampleH(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f);
        hs.push(h);
        if (h < mn) mn = h;
        if (h > mx) mx = h;
      }
      const padL = 38, padR = 14, padT = 18, padB = 24;
      const cw = W - padL - padR, ch = H - padT - padB;
      const spanH = Math.max(5, mx - mn);

      // 网格与标尺
      profCtx.strokeStyle = 'rgba(255,255,255,0.08)';
      profCtx.fillStyle = '#9aa3a0';
      profCtx.font = '10px sans-serif';
      profCtx.textAlign = 'right'; profCtx.textBaseline = 'middle';
      for (let g = 0; g <= 2; g++) {
        const y = padT + ch * (g / 2);
        profCtx.beginPath(); profCtx.moveTo(padL, y); profCtx.lineTo(W - padR, y); profCtx.stroke();
        profCtx.fillText(Math.round(mx - spanH * (g / 2)) + 'm', padL - 5, y);
      }

      // 填充山体剖面
      profCtx.beginPath();
      profCtx.moveTo(padL, padT + ch);
      hs.forEach((h, i) => {
        const x = padL + (i / samples) * cw;
        const y = padT + (1 - (h - mn) / spanH) * ch;
        profCtx.lineTo(x, y);
      });
      profCtx.lineTo(padL + cw, padT + ch);
      profCtx.closePath();
      const grad = profCtx.createLinearGradient(0, padT, 0, padT + ch);
      grad.addColorStop(0, 'rgba(184,154,103,0.45)');
      grad.addColorStop(1, 'rgba(72,118,98,0.12)');
      profCtx.fillStyle = grad;
      profCtx.fill();

      profCtx.strokeStyle = '#e2be78';
      profCtx.lineWidth = 2;
      profCtx.beginPath();
      hs.forEach((h, i) => {
        const x = padL + (i / samples) * cw;
        const y = padT + (1 - (h - mn) / spanH) * ch;
        if (i === 0) profCtx.moveTo(x, y); else profCtx.lineTo(x, y);
      });
      profCtx.stroke();

      // 起点→终点视线虚线
      const yStart = padT + (1 - (hs[0] - mn) / spanH) * ch;
      const yEnd = padT + (1 - (hs[samples] - mn) / spanH) * ch;
      profCtx.strokeStyle = 'rgba(232,108,90,0.65)';
      profCtx.setLineDash([4, 4]);
      profCtx.lineWidth = 1.1;
      profCtx.beginPath(); profCtx.moveTo(padL, yStart); profCtx.lineTo(padL + cw, yEnd); profCtx.stroke();
      profCtx.setLineDash([]);

      // 计算距离、高差、凹凸判断
      const distM = Math.round(Math.hypot(x2 - x1, y2 - y1) * (t.spanM * 0.5));
      const dh = Math.round(hs[samples] - hs[0]);
      const midH = hs[samples >> 1];
      const lineMid = (hs[0] + hs[samples]) * 0.5;
      const convex = midH > lineMid + spanH * 0.12 ? '中段微凸（似脉/起泡）' :
                     midH < lineMid - spanH * 0.12 ? '中段下凹（似沟/堂洼）' : '中段平缓';
      const deg = bearingFromXY(x1, y1, x2, y2);
      const sh = degToShan(deg);
      const infoEl = $('#profile-info');
      if (infoEl) {
        infoEl.innerHTML = `水平距离 <b>${distM}m</b> · 起止高差 <b>${dh >= 0 ? '+' : ''}${dh}m</b> · 走向 <b>${sh.shan}方(${sh.deg}°)</b> · 剖面形态：<b>${convex}</b>`;
      }
      profCtx.restore();
    }

    function roundRect(c, x, y, w, h, r){
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r); c.closePath();
    }

    // ===== 切换地形 =====
    function loadTerrain(spec){
      state.terrain = buildTerrain(spec);
      state.aofengCache = null;
      state.eyeMode = false;
      state.quizStep = 0;
      state.quizFeedback = null;
      state.quizClick = null;
      state.profilePending = null;
      state.pickRole = '';
      if (spec.defaultPoint) {
        state.point = { x: spec.defaultPoint.x, y: spec.defaultPoint.y };
        state.bearing = spec.defaultPoint.bearing != null ? spec.defaultPoint.bearing : 180;
      } else if (spec.poi && spec.poi[0]) {
        state.point = { x: spec.poi[0].x * 2 - 1, y: spec.poi[0].y * 2 - 1 };
        state.bearing = 180;
      } else {
        state.point = { x: 0, y: 0 };
        state.bearing = 180;
      }
      state.profilePts = spec.defaultProfile ? spec.defaultProfile.slice() : [state.point.x, -0.7, state.point.x, 0.7];
      // 如果无闯关题，退出闯关模式
      if (state.mode === 'quiz' && !(spec.quiz && spec.quiz.length)) {
        state.mode = 'browse';
      }
      state.liqi = { long: '', lai: [], qu: [], feng: [] };
      syncUI();
      render();
      renderProfile();
    }

    // ===== 同步所有界面面板 =====
    function syncUI(){
      const t = state.terrain;
      if (!t) return;
      const spec = t.spec;
      if ($('#cur-title')) $('#cur-title').textContent = spec.name;
      if ($('#cur-sub')) $('#cur-sub').textContent = `${spec.sub} · 海拔 ${Math.round(t.minH)}–${Math.round(t.maxH)}m`;
      if ($('#cur-teach')) $('#cur-teach').textContent = spec.teach || spec.note || '';
      if ($('#cur-src')) $('#cur-src').textContent = spec.src ? `出处：${spec.src}` : '';
      const lecBtn = $('#btn-lec');
      if (lecBtn) {
        if (spec.lec) { lecBtn.href = `./#lec=${spec.lec}`; lecBtn.style.display = 'inline-block'; }
        else { lecBtn.style.display = 'none'; }
      }

      // 模式按钮状态
      const hasQuiz = !!(spec.quiz && spec.quiz.length);
      const qBtn = $('#mode-quiz');
      if (qBtn) {
        qBtn.disabled = !hasQuiz;
        qBtn.textContent = hasQuiz ? (saved.cleared[spec.id] ? '点穴闯关 ✓' : '点穴闯关') : '本图无闯关';
      }
      document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode));
      document.querySelectorAll('[data-layer]').forEach(b => b.classList.toggle('on', !!state.layers[b.dataset.layer]));
      document.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('on', b.dataset.pal === state.palette));
      if ($('#btn-eye')) $('#btn-eye').classList.toggle('on', state.eyeMode);

      // 当前点海拔与坐标读数
      const ptH = Math.round(t.sampleH(state.point.x, state.point.y));
      const xiang = degToShan(state.bearing);
      const zuo = degToShan(state.bearing + 180);
      if ($('#hud-read')) {
        $('#hud-read').innerHTML = `立极海拔 <b>${ptH}m</b> · <b>${zuo.shan}山${xiang.shan}向</b> (${xiang.deg}°)` + (xiang.riding ? ` <span class="warn-tag">骑线${xiang.riding}</span>` : '');
      }

      // 凹风结果提示条
      const aoBar = $('#aofeng-bar');
      if (aoBar) {
        if (state.layers.aofeng) {
          const scan = state.aofengCache || scanAofeng(t, state.point.x, state.point.y);
          state.aofengCache = scan;
          aoBar.classList.add('on');
          aoBar.innerHTML = scan.gaps.length
            ? `⚠️ <b>凹风环扫警报</b>：检测到 <b>${scan.gaps.map(g => g.shan + '方').join('、')}</b> 山脊缺口明显，易吹胎漏风（红扇区标出）。`
            : `✅ <b>凹风环扫</b>：当前立极点四周环抱较匀，未检出明显深陷凹风缺口。`;
        } else {
          aoBar.classList.remove('on');
        }
      }

      // 闯关条
      const qBox = $('#quiz-box');
      if (qBox) {
        if (state.mode === 'quiz' && hasQuiz) {
          qBox.classList.add('on');
          const step = spec.quiz[state.quizStep];
          if (step) {
            $('#quiz-prompt').textContent = step.prompt;
            const fb = $('#quiz-fb');
            if (state.quizFeedback) {
              fb.className = 'quiz-fb on ' + (state.quizFeedback.ok ? 'ok' : 'bad');
              fb.innerHTML = state.quizFeedback.msg;
            } else {
              fb.className = 'quiz-fb';
              fb.textContent = '';
            }
          }
        } else {
          qBox.classList.remove('on');
        }
      }

      // 剖面面板
      const pBox = $('#profile-box');
      if (pBox) pBox.classList.toggle('on', state.mode === 'profile');

      // 罗盘理气面板
      const lBox = $('#luopan-box');
      if (lBox) {
        lBox.classList.toggle('on', state.mode === 'luopan');
        if (state.mode === 'luopan') renderLiqiPanel();
      }

      renderList();
    }

    function renderLiqiPanel(){
      const xiang = degToShan(state.bearing);
      const zuo = degToShan(state.bearing + 180);
      if ($('#lp-deg')) $('#lp-deg').value = Math.round(state.bearing);
      if ($('#lp-zx')) {
        $('#lp-zx').innerHTML = `坐 <b>${zuo.shan}</b> 向 <b>${xiang.shan}</b>（${xiang.deg}°）` + (xiang.riding ? ` · 骑线「${xiang.riding}」` : '');
      }
      // 更新采集状态按钮
      document.querySelectorAll('[data-pick]').forEach(b => b.classList.toggle('on', b.dataset.pick === state.pickRole));
      const tagsEl = $('#lp-tags');
      if (tagsEl) {
        const items = [];
        if (state.liqi.long) items.push(`<span class="ltag">入首龙：${state.liqi.long} <i data-rm="long">×</i></span>`);
        state.liqi.lai.forEach((x, i) => items.push(`<span class="ltag">来水：${x.d} <i data-rm="lai:${i}">×</i></span>`));
        state.liqi.qu.forEach((x, i) => items.push(`<span class="ltag">去水：${x.d} <i data-rm="qu:${i}">×</i></span>`));
        state.liqi.feng.forEach((x, i) => items.push(`<span class="ltag">砂峰：${x.d} <i data-rm="feng:${i}">×</i></span>`));
        tagsEl.innerHTML = items.length ? items.join('') : '<span class="mute">点上方「标入首龙 / 来水 / 去水 / 砂峰」后，直接在 3D 山体上点一下即可自动读山并查表。</span>';
      }

      const resEl = $('#lp-res');
      if (resEl && typeof kdCheck === 'function') {
        const hits = kdCheck({
          zuo: zuo.shan,
          long: state.liqi.long,
          lai: state.liqi.lai,
          qu: state.liqi.qu,
          feng: state.liqi.feng
        });
        if (!hits.length) {
          resEl.innerHTML = '<div class="mute">暂未触发八煞、劫煞、隔壁口、黄泉、归元水、河洛或串珠条目（标出龙/水/峰后实时对照教材口诀）。</div>';
        } else {
          resEl.innerHTML = hits.map(h => {
            const cls = h.lv === '凶' ? 'bad' : (h.lv === '吉' ? 'ok' : 'mid');
            return `<div class="lhit ${cls}"><b>[${h.lv}] ${h.name}</b><p>${h.msg}</p><small>${h.src}</small></div>`;
          }).join('');
        }
      }
    }

    function renderList(){
      const box = $('#terrain-list');
      if (!box) return;
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
      const catBar = $('#cat-bar');
      const liveBox = $('#live-box');
      if (catBar) catBar.style.display = state.tab === 'models' ? 'flex' : 'none';
      if (liveBox) liveBox.style.display = state.tab === 'real' ? 'block' : 'none';

      const curId = state.terrain ? state.terrain.spec.id : '';
      if (state.tab === 'models') {
        document.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', b.dataset.cat === state.cat));
        const arr = state.cat === '全部' ? models : models.filter(m => m.cat === state.cat);
        box.innerHTML = arr.map(m => {
          const hasQ = m.quiz && m.quiz.length;
          const ok = saved.cleared[m.id];
          return `<button type="button" class="tcard${m.id === curId ? ' on' : ''}" data-tid="${m.id}">
            <div class="tcard-top"><span class="tcat">${m.cat}</span><b>${m.name}</b>${hasQ ? `<em class="${ok ? 'ok' : ''}">${ok ? '已通关' : '闯关'}</em>` : ''}</div>
            <p>${m.sub}</p>
          </button>`;
        }).join('');
      } else {
        box.innerHTML = reals.map(r => `
          <button type="button" class="tcard${r.id === curId ? ' on' : ''}" data-rid="${r.id}">
            <div class="tcard-top"><span class="tcat real">真山</span><b>${r.name}</b><em>${r.min}–${r.max}m</em></div>
            <p>${r.sub}</p>
          </button>`).join('');
      }
    }

    // ===== 交互事件：单指旋转、双指缩放、点击拾取 =====
    function bindCanvasEvents(){
      if (!canvas) return;
      let dragging = false, moved = false, lastX = 0, lastY = 0;
      let pinchDist = 0;

      canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'touch' && !e.isPrimary) return;
        dragging = true; moved = false;
        lastX = e.clientX; lastY = e.clientY;
        canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        lastX = e.clientX; lastY = e.clientY;
        if (state.eyeMode) {
          state.bearing = normDeg(state.bearing - dx * 0.35);
          syncUI();
          render();
          return;
        }
        state.yaw += dx * 0.009;
        state.pitch = clamp(state.pitch + dy * 0.007, 0.24, 1.42);
        render();
      });
      canvas.addEventListener('pointerup', e => {
        if (!dragging) return;
        dragging = false;
        if (!moved && !state.eyeMode) {
          const rect = canvas.getBoundingClientRect();
          const hit = pickTerrain(e.clientX - rect.left, e.clientY - rect.top);
          if (hit) handleTerrainTap(hit);
        }
      });
      canvas.addEventListener('wheel', e => {
        e.preventDefault();
        state.zoom = clamp(state.zoom * (e.deltaY > 0 ? 0.92 : 1.09), 0.65, 2.2);
        render();
      }, { passive: false });

      // 双指缩放
      canvas.addEventListener('touchstart', e => {
        if (e.touches.length === 2) {
          dragging = false;
          pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        }
      }, { passive: true });
      canvas.addEventListener('touchmove', e => {
        if (e.touches.length === 2 && pinchDist > 0) {
          const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          state.zoom = clamp(state.zoom * (d / pinchDist), 0.65, 2.2);
          pinchDist = d;
          render();
        }
      }, { passive: true });
    }

    function handleTerrainTap(hit){
      const t = state.terrain;
      // 1. 闯关模式
      if (state.mode === 'quiz' && t.spec.quiz && t.spec.quiz[state.quizStep]) {
        const q = t.spec.quiz[state.quizStep];
        const dist = Math.hypot(hit.x - q.target.x, hit.y - q.target.y);
        if (dist <= q.target.r) {
          state.quizClick = { x: hit.x, y: hit.y, ok: true };
          const hasNext = state.quizStep + 1 < t.spec.quiz.length;
          if (!hasNext) {
            saved.cleared[t.spec.id] = 1;
            saveState();
          }
          state.quizFeedback = {
            ok: true,
            msg: `<b>✓ 找对了！</b>${q.okMsg}` + (hasNext ? ` <button type="button" class="qnext" id="btn-qnext">进入下一步 ›</button>` : ' <span class="ok-badge">本局已通关</span>')
          };
        } else {
          state.quizClick = { x: hit.x, y: hit.y, ok: false };
          let trap = null;
          if (q.traps) {
            for (let i = 0; i < q.traps.length; i++) {
              if (Math.hypot(hit.x - q.traps[i].x, hit.y - q.traps[i].y) <= q.traps[i].r) { trap = q.traps[i]; break; }
            }
          }
          state.quizFeedback = {
            ok: false,
            msg: trap ? `<b>✗ 踩坑（${trap.name}）：</b>${trap.why}` : `<b>✗ 位置偏差：</b>你点的位置海拔 ${Math.round(hit.h)}m，再转转沙盘细看山脊与水流走向，重新点选。`
          };
        }
        syncUI();
        render();
        return;
      }

      // 2. 剖面模式：点起点→点终点
      if (state.mode === 'profile') {
        if (!state.profilePending) {
          state.profilePending = [hit.x, hit.y];
          if ($('#profile-info')) $('#profile-info').textContent = '已定起点，请在地形上再点第二个点切出剖面…';
        } else {
          state.profilePts = [state.profilePending[0], state.profilePending[1], hit.x, hit.y];
          state.profilePending = null;
          renderProfile();
        }
        render();
        return;
      }

      // 3. 罗盘采点模式（标入首龙/来水/去水/砂峰）
      if (state.mode === 'luopan' && state.pickRole) {
        const deg = bearingFromXY(state.point.x, state.point.y, hit.x, hit.y);
        const info = degToShan(deg);
        const val = info.riding || info.shan;
        if (state.pickRole === 'long') state.liqi.long = val;
        else if (state.pickRole === 'lai') state.liqi.lai.push({ d: val });
        else if (state.pickRole === 'qu') state.liqi.qu.push({ d: val });
        else if (state.pickRole === 'feng') state.liqi.feng.push({ d: val });
        state.pickRole = '';
        syncUI();
        render();
        return;
      }

      // 4. 默认浏览/罗盘立极：移动立极点
      state.point = { x: hit.x, y: hit.y };
      state.aofengCache = null;
      syncUI();
      render();
    }

    // ===== 全局按钮委托 =====
    function bindControls(){
      document.body.addEventListener('click', async e => {
        const t = e.target.closest('button, i[data-rm]');
        if (!t) return;

        if (t.dataset.tab) {
          state.tab = t.dataset.tab;
          renderList();
        } else if (t.dataset.cat) {
          state.cat = t.dataset.cat;
          renderList();
        } else if (t.dataset.tid) {
          const m = models.find(x => x.id === t.dataset.tid);
          if (m) loadTerrain(m);
        } else if (t.dataset.rid) {
          const r = reals.find(x => x.id === t.dataset.rid);
          if (r) loadTerrain(r);
        } else if (t.dataset.mode) {
          state.mode = t.dataset.mode;
          if (state.mode === 'luopan') state.layers.compass = true;
          if (state.mode === 'quiz') { state.quizStep = 0; state.quizFeedback = null; state.quizClick = null; }
          syncUI(); render();
          if (state.mode === 'profile') renderProfile();
        } else if (t.dataset.layer) {
          state.layers[t.dataset.layer] = !state.layers[t.dataset.layer];
          if (t.dataset.layer === 'aofeng') state.aofengCache = null;
          syncUI(); render();
        } else if (t.dataset.pal) {
          state.palette = t.dataset.pal;
          syncUI(); render();
        } else if (t.id === 'btn-top') {
          state.eyeMode = false; state.pitch = 1.38; state.yaw = 0; syncUI(); render();
        } else if (t.id === 'btn-iso') {
          state.eyeMode = false; state.pitch = 0.68; state.yaw = -0.52; state.zoom = 1.0; syncUI(); render();
        } else if (t.id === 'btn-eye') {
          state.eyeMode = !state.eyeMode; syncUI(); render();
        } else if (t.id === 'btn-zin') {
          state.zoom = clamp(state.zoom * 1.18, 0.65, 2.2); render();
        } else if (t.id === 'btn-zout') {
          state.zoom = clamp(state.zoom * 0.85, 0.65, 2.2); render();
        } else if (t.id === 'btn-qnext') {
          state.quizStep++; state.quizFeedback = null; state.quizClick = null; syncUI(); render();
        } else if (t.id === 'btn-prof-dir') {
          const rad = state.bearing * Math.PI / 180;
          const dx = Math.sin(rad) * 0.65, dy = -Math.cos(rad) * 0.65;
          state.profilePts = [clamp(state.point.x - dx * 0.5, -0.95, 0.95), clamp(state.point.y - dy * 0.5, -0.95, 0.95), clamp(state.point.x + dx, -0.95, 0.95), clamp(state.point.y + dy, -0.95, 0.95)];
          render(); renderProfile();
        } else if (t.id === 'btn-prof-cross') {
          const rad = (state.bearing + 90) * Math.PI / 180;
          const dx = Math.sin(rad) * 0.55, dy = -Math.cos(rad) * 0.55;
          state.profilePts = [clamp(state.point.x - dx, -0.95, 0.95), clamp(state.point.y - dy, -0.95, 0.95), clamp(state.point.x + dx, -0.95, 0.95), clamp(state.point.y + dy, -0.95, 0.95)];
          render(); renderProfile();
        } else if (t.dataset.pick) {
          state.pickRole = (state.pickRole === t.dataset.pick) ? '' : t.dataset.pick;
          syncUI();
        } else if (t.dataset.rm) {
          const [k, idx] = t.dataset.rm.split(':');
          if (k === 'long') state.liqi.long = '';
          else if (state.liqi[k]) state.liqi[k].splice(+idx, 1);
          syncUI();
        } else if (t.id === 'btn-lp-clear') {
          state.liqi = { long: '', lai: [], qu: [], feng: [] };
          syncUI();
        } else if (t.dataset.preset) {
          const [lat, lon, span, nm] = t.dataset.preset.split('|');
          if ($('#live-lat')) $('#live-lat').value = lat;
          if ($('#live-lon')) $('#live-lon').value = lon;
          if ($('#live-span')) $('#live-span').value = span;
          if ($('#live-name')) $('#live-name').value = nm;
        } else if (t.id === 'btn-live-go') {
          const lat = parseFloat($('#live-lat').value);
          const lon = parseFloat($('#live-lon').value);
          const span = parseFloat($('#live-span').value) || 6;
          const nm = ($('#live-name').value || '').trim();
          const st = $('#live-status');
          if (isNaN(lat) || isNaN(lon) || lat < -60 || lat > 60 || lon < -180 || lon > 180) {
            if (st) st.textContent = '请输入有效经纬度（如 26.326, 115.545）';
            return;
          }
          if (st) st.textContent = '正在拉取真实卫星高程数据…';
          try {
            const spec = await fetchLiveTerrain(lat, lon, span, nm);
            loadTerrain(spec);
            if (st) st.textContent = `已加载 ${spec.name}（${Math.round(state.terrain.minH)}–${Math.round(state.terrain.maxH)}m）`;
          } catch (err) {
            if (st) st.textContent = err.message || '加载失败，请确认网络畅通';
          }
        }
      });

      const exagEl = $('#sl-exag');
      if (exagEl) exagEl.addEventListener('input', () => { state.exag = parseFloat(exagEl.value); render(); });
      const lpDeg = $('#lp-deg');
      if (lpDeg) lpDeg.addEventListener('input', () => { state.bearing = normDeg(parseFloat(lpDeg.value)); syncUI(); render(); });
      window.addEventListener('resize', () => { render(); if (state.mode === 'profile') renderProfile(); });
    }

    function init(){
      bindCanvasEvents();
      bindControls();
      // 支持 URL 参数 ?id=m_zonghe 或 ?real=real_sanliao 直达
      const sp = new URLSearchParams(location.search);
      const qid = sp.get('id');
      const qreal = sp.get('real');
      let start = models[0];
      if (qreal) {
        const f = reals.find(r => r.id === qreal);
        if (f) { state.tab = 'real'; start = f; }
      } else if (qid) {
        const f = models.find(m => m.id === qid) || reals.find(r => r.id === qid);
        if (f) { if (f.b64) state.tab = 'real'; start = f; }
      }
      if (start) loadTerrain(start);
    }

    return { init, state, loadTerrain, render, degToShan, scanAofeng, buildTerrain };
  }

  if (typeof module !== 'undefined') {
    module.exports = { degToShan, bearingFromXY, buildTerrain, scanAofeng, PALETTES, createApp };
  } else {
    global.ShapanApp = createApp();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.ShapanApp.init());
    else global.ShapanApp.init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
