// 观山地球 · 真卫星 3D 地形与地盘二十四山罗盘引擎（基于 MapLibre GL + Esri 高清卫星 + AWS 真实高程）
(function(global){
  'use strict';

  const S24 = (typeof KD_S24 !== 'undefined') ? KD_S24 :
    ['子','癸','丑','艮','寅','甲','卯','乙','辰','巽','巳','丙','午','丁','未','坤','申','庚','酉','辛','戌','乾','亥','壬'];

  const PLACES = [
    { id: 'sanliao', name: '江西兴国 · 三僚村', sub: '杨公三僚发源地 · 曾氏总祠', lng: 115.545, lat: 26.326, zoom: 13.6, pitch: 62, bearing: -20, lec: 'H11' },
    { id: 'meijiao', name: '三僚外围 · 大干龙全景', sub: '俯瞰方圆十公里剥换与总水口', lng: 115.535, lat: 26.332, zoom: 11.8, pitch: 58, bearing: -10, lec: 'B4' },
    { id: 'shisanling', name: '北京昌平 · 明十三陵', sub: '天寿山三面环抱 · 大干龙开帐', lng: 116.224, lat: 40.258, zoom: 12.2, pitch: 60, bearing: -8, lec: 'B23' },
    { id: 'xiuning', name: '安徽休宁 · 徽州山水', sub: '戴东源故里 · 曲水环抱地形', lng: 118.191, lat: 29.788, zoom: 12.6, pitch: 60, bearing: 15, lec: 'H8' },
    { id: 'yongchun', name: '福建永春 · 桃溪山谷', sub: '闽南重山狭谷 · 练辨凹风水口', lng: 118.294, lat: 25.321, zoom: 12.6, pitch: 62, bearing: 10, lec: 'C19' },
    { id: 'hongcun', name: '安徽黟县 · 宏村', sub: '枕雷岗山 · 典型古村靠山堂局', lng: 117.986, lat: 30.002, zoom: 13.8, pitch: 60, bearing: 0, lec: 'D2' },
    { id: 'yangxianling', name: '江西赣州 · 杨仙岭', sub: '赣州名山与章贡二水交汇', lng: 114.985, lat: 25.847, zoom: 12.6, pitch: 60, bearing: -25, lec: 'E5' },
    { id: 'wudang', name: '湖北十堰 · 武当山', sub: '七十二峰朝大顶 · 众山朝拜', lng: 111.004, lat: 32.400, zoom: 12.8, pitch: 65, bearing: 18, lec: 'C5' },
    { id: 'qingcheng', name: '四川都江堰 · 青城山', sub: '岷江出山口 · 重峦叠嶂环抱', lng: 103.570, lat: 30.896, zoom: 12.8, pitch: 62, bearing: -15, lec: 'D7' },
    { id: 'huangshan', name: '安徽黄山 · 光明顶', sub: '典型尖峻火星与奇峰剥换', lng: 118.167, lat: 30.133, zoom: 12.6, pitch: 65, bearing: 20, lec: 'B11' }
  ];

  // ===== 地理与罗盘换算 =====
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
  function haversineM(lat1, lng1, lat2, lng2){
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function geoBearing(lat1, lng1, lat2, lng2){
    const f1 = lat1 * Math.PI / 180, f2 = lat2 * Math.PI / 180;
    const dl = (lng2 - lng1) * Math.PI / 180;
    const y = Math.sin(dl) * Math.cos(f2);
    const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return normDeg(Math.atan2(y, x) * 180 / Math.PI);
  }
  function destPoint(lat, lng, bearingDeg, distM){
    const R = 6371000;
    const dr = distM / R;
    const br = bearingDeg * Math.PI / 180;
    const f1 = lat * Math.PI / 180, l1 = lng * Math.PI / 180;
    const f2 = Math.asin(Math.sin(f1) * Math.cos(dr) + Math.cos(f1) * Math.sin(dr) * Math.cos(br));
    const l2 = l1 + Math.atan2(Math.sin(br) * Math.sin(dr) * Math.cos(f1), Math.cos(dr) - Math.sin(f1) * Math.sin(f2));
    return { lat: f2 * 180 / Math.PI, lng: l2 * 180 / Math.PI };
  }

  // ===== 绘制透明地盘二十四山 SVG 罗盘 =====
  function buildCompassSVG(svg, showRays, xiangDeg){
    if (!svg) return;
    const R_OUT = 186, R_MID = 152, R_IN = 122;
    let html = `<defs>
      <radialGradient id="cg" cx="50%" cy="50%" r="50%">
        <stop offset="55%" stop-color="#0b1016" stop-opacity="0"/>
        <stop offset="72%" stop-color="#0b1016" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#0b1016" stop-opacity="0.62"/>
      </radialGradient>
    </defs>`;
    // 半透明暗金环底，中间全透方便直接看真山
    html += `<circle cx="0" cy="0" r="${R_OUT}" fill="url(#cg)" stroke="#e8cf9b" stroke-width="1.6" stroke-opacity="0.88"/>`;
    html += `<circle cx="0" cy="0" r="${R_MID}" fill="none" stroke="#d4b16a" stroke-width="1" stroke-opacity="0.65"/>`;
    html += `<circle cx="0" cy="0" r="${R_IN}" fill="none" stroke="#d4b16a" stroke-width="0.9" stroke-opacity="0.5"/>`;

    // 360° 精细刻度
    for (let d = 0; d < 360; d += 5) {
      const a = (d - 90) * Math.PI / 180;
      const major = (d % 15 === 0);
      const r1 = major ? R_OUT - 9 : R_OUT - 5;
      html += `<line x1="${(Math.cos(a)*r1).toFixed(1)}" y1="${(Math.sin(a)*r1).toFixed(1)}" x2="${(Math.cos(a)*R_OUT).toFixed(1)}" y2="${(Math.sin(a)*R_OUT).toFixed(1)}" stroke="#f4dfad" stroke-width="${major?1.1:0.6}" stroke-opacity="${major?0.75:0.4}"/>`;
    }

    const xiangInfo = degToShan(xiangDeg);
    const zuoInfo = degToShan(xiangDeg + 180);

    // 24山格线 + 放射线 + 山字
    for (let i = 0; i < 24; i++) {
      const edgeRad = (i * 15 - 7.5 - 90) * Math.PI / 180;
      const rStart = showRays ? 22 : R_IN;
      html += `<line x1="${(Math.cos(edgeRad)*rStart).toFixed(1)}" y1="${(Math.sin(edgeRad)*rStart).toFixed(1)}" x2="${(Math.cos(edgeRad)*R_OUT).toFixed(1)}" y2="${(Math.sin(edgeRad)*R_OUT).toFixed(1)}" stroke="#d4b16a" stroke-width="${showRays?0.65:0.9}" stroke-opacity="${showRays?0.36:0.55}"/>`;

      const deg = i * 15;
      const rad = (deg - 90) * Math.PI / 180;
      const s = S24[i];
      const tx = Math.cos(rad) * ((R_OUT + R_MID) * 0.5);
      const ty = Math.sin(rad) * ((R_OUT + R_MID) * 0.5);
      const isX = s === xiangInfo.shan, isZ = s === zuoInfo.shan;
      const fill = isX ? '#ff7d6b' : (isZ ? '#74c8e2' : '#f6ecd4');
      html += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="${fill}" font-size="${(isX||isZ)?15:13.5}" font-weight="700" font-family="Songti SC,Noto Serif SC,serif" text-anchor="middle" dominant-baseline="central" transform="rotate(${deg} ${tx.toFixed(1)} ${ty.toFixed(1)})">${s}</text>`;

      // 八卦四正标记（内圈）
      if (i % 3 === 0) {
        const gua = ['坎北','艮东北','震东','巽东南','离南','坤西南','兑西','乾西北'][i / 3];
        const gx = Math.cos(rad) * ((R_MID + R_IN) * 0.5);
        const gy = Math.sin(rad) * ((R_MID + R_IN) * 0.5);
        html += `<text x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" fill="#d4b16a" font-size="9.5" font-weight="600" text-anchor="middle" dominant-baseline="central" transform="rotate(${deg} ${gx.toFixed(1)} ${gy.toFixed(1)})">${gua}</text>`;
      }
    }

    // 坐山→朝向 天心红线
    const xr = (xiangDeg - 90) * Math.PI / 180;
    const x1 = Math.cos(xr) * -194, y1 = Math.sin(xr) * -194;
    const x2 = Math.cos(xr) * 194, y2 = Math.sin(xr) * 194;
    html += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#ff6b57" stroke-width="2" stroke-opacity="0.92" stroke-dasharray="6 3"/>`;
    html += `<circle cx="${(Math.cos(xr)*188).toFixed(1)}" cy="${(Math.sin(xr)*188).toFixed(1)}" r="4.5" fill="#ff6b57" stroke="#fff" stroke-width="1.2"/>`;
    svg.innerHTML = html;
  }

  // ===== 主应用 =====
  function createApp(){
    const $ = s => document.querySelector(s);
    const state = {
      base: 'gaode',        // 'gaode' | 'google' | 'topo'
      labels: true,
      rays: true,
      compassOn: true,
      is3D: true,
      exag: 1.6,
      alpha: 0.88,
      xiangDeg: 180,        // 默认子山午向
      liji: null,           // {lng, lat}
      pickMode: '',         // '' | 'prof1' | 'prof2' | 'long' | 'lai' | 'qu' | 'feng'
      profStart: null,
      liqi: { long: '', lai: [], qu: [], feng: [] }
    };

    let map = null;
    let toastTimer = null;

    function toast(msg, ms){
      const el = $('#toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('on'), ms || 2400);
    }

    function updateCompassTransform(){
      const svg = $('#compass-svg');
      if (!svg || !map) return;
      const b = map.getBearing();
      svg.style.transform = `rotate(${-b}deg)`;
      svg.style.opacity = String(state.alpha);
      const xiang = degToShan(state.xiangDeg);
      const zuo = degToShan(state.xiangDeg + 180);
      if ($('#hud-zx')) {
        $('#hud-zx').innerHTML = `罗盘 <b>${zuo.shan}山${xiang.shan}向</b> · ${xiang.deg}°` + (xiang.riding ? ` <span class="bad">骑线${xiang.riding}</span>` : '');
      }
      if ($('#val-xiang')) $('#val-xiang').textContent = `${zuo.shan}山${xiang.shan}向`;
    }

    function updateCenterElev(){
      if (!map || !$('#hud-elev')) return;
      const c = map.getCenter();
      const elev = typeof map.queryTerrainElevation === 'function' ? map.queryTerrainElevation(c, { exaggerated: false }) : null;
      if (elev != null && isFinite(elev)) {
        $('#hud-elev').innerHTML = `中心海拔 <b>${Math.round(elev)}m</b> · ${c.lat.toFixed(4)}°N, ${c.lng.toFixed(4)}°E`;
      } else {
        $('#hud-elev').innerHTML = `中心 <b>${c.lat.toFixed(4)}°N, ${c.lng.toFixed(4)}°E</b>`;
      }
    }

    function redrawCompass(){
      buildCompassSVG($('#compass-svg'), state.rays, state.xiangDeg);
      updateCompassTransform();
    }

    // ===== 渲染真实海拔剖面图 =====
    function runProfile(p1, p2){
      if (!map || typeof map.queryTerrainElevation !== 'function') return;
      const samples = 60;
      const hs = [];
      for (let i = 0; i <= samples; i++) {
        const f = i / samples;
        const lng = p1.lng + (p2.lng - p1.lng) * f;
        const lat = p1.lat + (p2.lat - p1.lat) * f;
        const e = map.queryTerrainElevation({ lng, lat }, { exaggerated: false });
        hs.push(e != null && isFinite(e) ? e : 0);
      }
      // 在3D卫星图上画出剖面红金切线
      if (map.getSource('overlay-line')) {
        map.getSource('overlay-line').setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [[p1.lng, p1.lat], [p2.lng, p2.lat]] }
        });
      }
      drawProfileCanvas(hs, p1, p2);
    }

    function drawProfileCanvas(hs, p1, p2){
      const cv = $('#prof-canvas');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(260, Math.round(cv.getBoundingClientRect().width || 380));
      const H = 132;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.save(); ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0c1116'; ctx.fillRect(0, 0, W, H);

      const mn = Math.min(...hs), mx = Math.max(...hs), span = Math.max(5, mx - mn);
      const padL = 38, padR = 12, padT = 16, padB = 22;
      const cw = W - padL - padR, ch = H - padT - padB;

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.fillStyle = '#8e99a4'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let g = 0; g <= 2; g++) {
        const y = padT + ch * (g / 2);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillText(Math.round(mx - span * (g / 2)) + 'm', padL - 5, y);
      }

      ctx.beginPath();
      ctx.moveTo(padL, padT + ch);
      hs.forEach((h, i) => {
        ctx.lineTo(padL + (i / (hs.length - 1)) * cw, padT + (1 - (h - mn) / span) * ch);
      });
      ctx.lineTo(padL + cw, padT + ch); ctx.closePath();
      const grd = ctx.createLinearGradient(0, padT, 0, padT + ch);
      grd.addColorStop(0, 'rgba(212,177,106,0.48)');
      grd.addColorStop(1, 'rgba(72,126,104,0.1)');
      ctx.fillStyle = grd; ctx.fill();

      ctx.strokeStyle = '#f4dfad'; ctx.lineWidth = 2;
      ctx.beginPath();
      hs.forEach((h, i) => {
        const x = padL + (i / (hs.length - 1)) * cw, y = padT + (1 - (h - mn) / span) * ch;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      const distM = Math.round(haversineM(p1.lat, p1.lng, p2.lat, p2.lng));
      const dh = Math.round(hs[hs.length - 1] - hs[0]);
      const br = geoBearing(p1.lat, p1.lng, p2.lat, p2.lng);
      const sh = degToShan(br);
      const ang = (Math.atan2(dh, Math.max(1, distM)) * 180 / Math.PI).toFixed(1);
      const distStr = distM >= 1000 ? (distM / 1000).toFixed(2) + 'km' : distM + 'm';
      const anHint = Math.abs(+ang) <= 6 ? '平缓适中（近案合「高不过眉、低不过膝」）' : (+ang > 12 ? '仰角偏高（若太近易逼压）' : '落差明显');
      if ($('#prof-info')) {
        $('#prof-info').innerHTML = `距离 <b>${distStr}</b> · 起点 <b>${Math.round(hs[0])}m</b> → 终点 <b>${Math.round(hs[hs.length-1])}m</b>（高差 <b>${dh>=0?'+':''}${dh}m</b>，仰角 ${ang}°）· 朝向 <b>${sh.shan}方</b> · ${anHint}`;
      }
      ctx.restore();
    }

    // ===== 360° 真山凹风环扫 =====
    function runAofengScan(){
      if (!map || typeof map.queryTerrainElevation !== 'function') return;
      const c = state.liji || map.getCenter();
      const h0 = map.queryTerrainElevation(c, { exaggerated: false }) || 0;
      const results = [];
      for (let i = 0; i < 24; i++) {
        const deg = i * 15;
        let maxAng = -90;
        for (let r = 150; r <= 2400; r += 150) {
          const pt = destPoint(c.lat, c.lng, deg, r);
          const h = map.queryTerrainElevation({ lng: pt.lng, lat: pt.lat }, { exaggerated: false });
          if (h != null && isFinite(h)) {
            const ang = Math.atan2(h - h0, r) * 180 / Math.PI;
            if (ang > maxAng) maxAng = ang;
          }
        }
        results.push({ shan: S24[i], deg, elev: maxAng });
      }
      const avg = results.reduce((a, b) => a + b.elev, 0) / 24;
      const gaps = [];
      const features = [];
      for (let i = 0; i < 24; i++) {
        const prev = results[(i + 22) % 24].elev, next = results[(i + 2) % 24].elev, cur = results[i].elev;
        const dip = (prev + next) * 0.5 - cur;
        if ((dip >= 2.6 && cur < avg - 1.0) || (cur < -1.5 && avg > 1.5)) {
          gaps.push(results[i]);
          const p1 = destPoint(c.lat, c.lng, i * 15 - 7.5, 1600);
          const p2 = destPoint(c.lat, c.lng, i * 15 + 7.5, 1600);
          features.push({
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [[[c.lng, c.lat], [p1.lng, p1.lat], [p2.lng, p2.lat], [c.lng, c.lat]]] }
          });
        }
      }
      if (map.getSource('overlay-aofeng')) {
        map.getSource('overlay-aofeng').setData({ type: 'FeatureCollection', features });
      }
      if ($('#prof-info')) {
        $('#prof-info').innerHTML = gaps.length
          ? `⚠️ <b>360° 凹风环扫</b>：检出 <b>${gaps.map(g => g.shan + '方').join('、')}</b> 山脊明显低凹缺口（地图已用半透明红扇区标出）。`
          : `✅ <b>360° 凹风环扫</b>：当前点四周方圆 2.4km 群山环抱较匀，未检出显著深凹缺口。`;
      }
      toast(gaps.length ? `检出 ${gaps.length} 处凹风缺口` : '四周环抱较匀，未见明显凹风');
    }

    // ===== 理气查表渲染 =====
    function renderLiqi(){
      const xiang = degToShan(state.xiangDeg);
      const zuo = degToShan(state.xiangDeg + 180);
      const tags = $('#liqi-tags');
      if (tags) {
        const arr = [];
        if (state.liqi.long) arr.push(`<span class="ltag">入首龙：${state.liqi.long} <i data-rm="long">×</i></span>`);
        state.liqi.lai.forEach((x, i) => arr.push(`<span class="ltag">来水：${x.d} <i data-rm="lai:${i}">×</i></span>`));
        state.liqi.qu.forEach((x, i) => arr.push(`<span class="ltag">去水：${x.d} <i data-rm="qu:${i}">×</i></span>`));
        state.liqi.feng.forEach((x, i) => arr.push(`<span class="ltag">砂峰：${x.d} <i data-rm="feng:${i}">×</i></span>`));
        tags.innerHTML = arr.length ? arr.join('') : '<span style="color:var(--mute);font-size:12px">先点「以当前中心为立极点」，再点下方按钮后在真山上点选入首龙/来水/去水/砂峰。</span>';
      }
      const res = $('#liqi-res');
      if (res && typeof kdCheck === 'function') {
        const hits = kdCheck({ zuo: zuo.shan, long: state.liqi.long, lai: state.liqi.lai, qu: state.liqi.qu, feng: state.liqi.feng });
        res.innerHTML = hits.length ? hits.map(h => {
          const cls = h.lv === '凶' ? 'bad' : (h.lv === '吉' ? 'ok' : '');
          return `<div class="lhit ${cls}"><b>[${h.lv}] ${h.name}</b><p>${h.msg}</p><small>${h.src}</small></div>`;
        }).join('') : '<div style="color:var(--mute);font-size:12px;margin-top:6px">暂未触发八煞、劫煞、隔壁口、黄泉、归元水、河洛或串珠条目。</div>';
      }
    }

    function openDrawer(name){
      document.querySelectorAll('.drawer').forEach(d => d.classList.toggle('on', d.id === 'drawer-' + name));
      document.querySelectorAll('.dock-btn').forEach(b => b.classList.toggle('on', b.dataset.drawer === name));
      if (name === 'liqi') renderLiqi();
    }
    function closeDrawers(){
      document.querySelectorAll('.drawer').forEach(d => d.classList.remove('on'));
      document.querySelectorAll('.dock-btn').forEach(b => b.classList.remove('on'));
    }

    function flyToPlace(p){
      if (!map) return;
      map.flyTo({ center: [p.lng, p.lat], zoom: p.zoom || 13, pitch: state.is3D ? (p.pitch || 60) : 0, bearing: p.bearing || 0, duration: 1400 });
      state.liji = { lng: p.lng, lat: p.lat };
      toast(`已飞往：${p.name}`);
      closeDrawers();
    }

    function renderPlaces(){
      const grid = $('#place-grid');
      if (!grid) return;
      grid.innerHTML = PLACES.map(p => `<button type="button" class="pcard" data-pid="${p.id}"><b>${p.name}</b><span>${p.sub}</span></button>`).join('');
    }

    // ===== 初始化 MapLibre 3D 卫星地球 =====
    function initMap(){
      if (typeof maplibregl === 'undefined') {
        toast('3D 地球引擎加载失败，请刷新重试', 5000);
        return;
      }
      const sp = new URLSearchParams(location.search);
      const qid = sp.get('real') || sp.get('id') || 'sanliao';
      const start = PLACES.find(p => p.id === qid || ('real_' + p.id) === qid) || PLACES[0];
      state.liji = { lng: start.lng, lat: start.lat };

      map = new maplibregl.Map({
        container: 'map',
        center: [start.lng, start.lat],
        zoom: start.zoom,
        pitch: start.pitch,
        bearing: start.bearing,
        maxPitch: 82,
        maxZoom: 19,
        fadeDuration: 120,
        antialias: true,
        style: {
          version: 8,
          sources: {
            gaode: {
              type: 'raster',
              tiles: [
                'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
                'https://webst02.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
                'https://webst03.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
                'https://webst04.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}'
              ],
              tileSize: 256, maxzoom: 18, attribution: '高德卫星'
            },
            google: {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'
              ],
              tileSize: 256, maxzoom: 20, attribution: 'Google Satellite'
            },
            topo: {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=p&hl=zh-CN&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=p&hl=zh-CN&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=p&hl=zh-CN&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=p&hl=zh-CN&x={x}&y={y}&z={z}'
              ],
              tileSize: 256, maxzoom: 16, attribution: 'Google Terrain'
            },
            labels: {
              type: 'raster',
              tiles: [
                'https://webst01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
                'https://webst02.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
                'https://webst03.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
                'https://webst04.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}'
              ],
              tileSize: 256, maxzoom: 18
            },
            // 单一 DEM 源且 maxzoom=12（SRTM 30m 原生精度即 z12，请求量立降 16 倍，3D 起伏加载提速 10 倍）
            dem: {
              type: 'raster-dem',
              tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
              encoding: 'terrarium',
              tileSize: 256,
              maxzoom: 12
            }
          },
          layers: [
            { id: 'layer-gaode', type: 'raster', source: 'gaode' },
            { id: 'layer-google', type: 'raster', source: 'google', layout: { visibility: 'none' } },
            { id: 'layer-topo', type: 'raster', source: 'topo', layout: { visibility: 'none' } },
            { id: 'layer-labels', type: 'raster', source: 'labels', paint: { 'raster-opacity': 0.9 } }
          ],
          terrain: { source: 'dem', exaggeration: state.exag },
          sky: {
            'sky-color': '#1a3048',
            'sky-horizon-blend': 0.45,
            'horizon-color': '#8eb2c9',
            'horizon-fog-blend': 0.55,
            'fog-color': '#5d7c94',
            'fog-ground-blend': 0.35
          }
        }
      });

      map.on('load', () => {
        // 叠加剖面切线与凹风红扇区
        map.addSource('overlay-line', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({
          id: 'layer-line', type: 'line', source: 'overlay-line',
          paint: { 'line-color': '#ffd166', 'line-width': 3.5, 'line-dasharray': [2, 1.5] }
        });
        map.addSource('overlay-aofeng', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({
          id: 'layer-aofeng', type: 'fill', source: 'overlay-aofeng',
          paint: { 'fill-color': '#e55946', 'fill-opacity': 0.35 }
        });
        updateCenterElev();
        updateCompassTransform();
      });

      map.on('move', () => { updateCompassTransform(); });
      map.on('moveend', () => { updateCenterElev(); });
      map.on('idle', () => { updateCenterElev(); });
      map.on('sourcedata', e => { if (e.sourceId === 'dem' && e.isSourceLoaded) updateCenterElev(); });

      map.on('click', e => {
        const pt = e.lngLat;
        const elev = typeof map.queryTerrainElevation === 'function' ? map.queryTerrainElevation(pt, { exaggerated: false }) : null;
        const elevTxt = elev != null && isFinite(elev) ? `${Math.round(elev)}m` : '--';
        const ref = state.liji || map.getCenter();
        const distM = Math.round(haversineM(ref.lat, ref.lng, pt.lat, pt.lng));
        const br = geoBearing(ref.lat, ref.lng, pt.lat, pt.lng);
        const sh = degToShan(br);

        // 模式1：剖面点选
        if (state.pickMode === 'prof1') {
          state.profStart = pt;
          state.pickMode = 'prof2';
          toast(`已定起点（海拔 ${elevTxt}），请点终点…`);
          return;
        }
        if (state.pickMode === 'prof2') {
          state.pickMode = '';
          runProfile(state.profStart, pt);
          openDrawer('profile');
          return;
        }

        // 模式2：理气采点
        if (['long','lai','qu','feng'].includes(state.pickMode)) {
          const val = sh.riding || sh.shan;
          if (state.pickMode === 'long') state.liqi.long = val;
          else state.liqi[state.pickMode].push({ d: val });
          const nmMap = { long: '入首龙', lai: '来水', qu: '去水', feng: '砂峰' };
          toast(`已记${nmMap[state.pickMode]}：${val}（${sh.deg}°）`);
          state.pickMode = '';
          document.querySelectorAll('[data-pick]').forEach(b => b.classList.remove('on'));
          renderLiqi();
          return;
        }

        // 默认：点选真山任意处，显示海拔、距离与地盘二十四山方位
        const tapEl = $('#hud-tap');
        if (tapEl) {
          const dStr = distM >= 1000 ? (distM / 1000).toFixed(2) + 'km' : distM + 'm';
          tapEl.style.display = 'block';
          tapEl.innerHTML = `点选点：海拔 <b>${elevTxt}</b> · 距立极 <b>${dStr}</b> · <b>${sh.shan}方</b> (${sh.deg}°)` + (sh.riding ? ` <span class="bad">骑线${sh.riding}</span>` : '');
        }
      });
    }

    function setBaseLayer(base){
      state.base = base;
      const quickLabels = { gaode: '高德·秒开', google: '谷歌·超清', topo: '地形·等高' };
      if ($('#btn-src-quick')) $('#btn-src-quick').textContent = quickLabels[base] || '切底图';
      document.querySelectorAll('[data-base]').forEach(x => x.classList.toggle('on', x.dataset.base === base));
      if (map) {
        map.setLayoutProperty('layer-gaode', 'visibility', base === 'gaode' ? 'visible' : 'none');
        map.setLayoutProperty('layer-google', 'visibility', base === 'google' ? 'visible' : 'none');
        map.setLayoutProperty('layer-topo', 'visibility', base === 'topo' ? 'visible' : 'none');
      }
    }

    // ===== 事件绑定 =====
    function bindEvents(){
      renderPlaces();
      redrawCompass();

      document.body.addEventListener('click', e => {
        const b = e.target.closest('button, i[data-rm]');
        if (!b) return;

        if (b.dataset.drawer) {
          const cur = $('#drawer-' + b.dataset.drawer);
          if (cur && cur.classList.contains('on')) closeDrawers();
          else openDrawer(b.dataset.drawer);
        } else if (b.hasAttribute('data-close')) {
          closeDrawers();
        } else if (b.dataset.pid) {
          const p = PLACES.find(x => x.id === b.dataset.pid);
          if (p) flyToPlace(p);
        } else if (b.id === 'btn-compass') {
          state.compassOn = !state.compassOn;
          b.classList.toggle('on', state.compassOn);
          $('#compass-wrap').classList.toggle('on', state.compassOn);
        } else if (b.id === 'btn-3d') {
          state.is3D = !state.is3D;
          b.classList.toggle('on', state.is3D);
          if (map) {
            map.setTerrain(state.is3D ? { source: 'dem', exaggeration: state.exag } : null);
            map.easeTo({ pitch: state.is3D ? 60 : 0, duration: 600 });
          }
        } else if (b.id === 'btn-north') {
          if (map) map.easeTo({ bearing: 0, duration: 500 });
        } else if (b.id === 'btn-gps') {
          if (!navigator.geolocation) { toast('当前浏览器不支持定位'); return; }
          toast('正在获取位置…');
          navigator.geolocation.getCurrentPosition(pos => {
            const { latitude, longitude } = pos.coords;
            state.liji = { lng: longitude, lat: latitude };
            if (map) map.flyTo({ center: [longitude, latitude], zoom: 14.5, pitch: state.is3D ? 60 : 0, duration: 1200 });
            toast('已定位到当前位置');
          }, () => toast('未获取到定位权限，可直接搜索地名'));
        } else if (b.id === 'btn-src-quick') {
          const order = ['gaode', 'google', 'topo'];
          const names = { gaode: '高德·秒开', google: '谷歌·超清', topo: '地形·等高' };
          const next = order[(order.indexOf(state.base) + 1) % order.length];
          setBaseLayer(next);
          toast('已切换：' + names[next]);
        } else if (b.dataset.base) {
          setBaseLayer(b.dataset.base);
        } else if (b.id === 'tog-labels') {
          state.labels = !state.labels;
          b.classList.toggle('on', state.labels);
          if (map) map.setLayoutProperty('layer-labels', 'visibility', state.labels ? 'visible' : 'none');
        } else if (b.id === 'tog-rays') {
          state.rays = !state.rays;
          b.classList.toggle('on', state.rays);
          redrawCompass();
        } else if (b.id === 'btn-prof-pick') {
          state.pickMode = 'prof1';
          closeDrawers();
          toast('请在 3D 卫星山脉上点选【起点】…', 3500);
        } else if (b.id === 'btn-prof-center') {
          if (!map) return;
          const c = map.getCenter();
          const p2 = destPoint(c.lat, c.lng, state.xiangDeg, 2000);
          runProfile(c, p2);
        } else if (b.id === 'btn-aofeng') {
          runAofengScan();
        } else if (b.id === 'btn-lock-liji') {
          if (map) { state.liji = map.getCenter(); toast('已锁定当前中心为立极点'); }
        } else if (b.id === 'btn-liqi-clear') {
          state.liqi = { long: '', lai: [], qu: [], feng: [] };
          renderLiqi();
        } else if (b.dataset.pick) {
          state.pickMode = (state.pickMode === b.dataset.pick) ? '' : b.dataset.pick;
          document.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x.dataset.pick === state.pickMode));
          if (state.pickMode) { closeDrawers(); toast('请直接在真山上点选该方位…', 3000); }
        } else if (b.dataset.rm) {
          const [k, idx] = b.dataset.rm.split(':');
          if (k === 'long') state.liqi.long = '';
          else if (state.liqi[k]) state.liqi[k].splice(+idx, 1);
          renderLiqi();
        }
      });

      const slExag = $('#sl-exag');
      if (slExag) slExag.addEventListener('input', () => {
        state.exag = parseFloat(slExag.value);
        if ($('#val-exag')) $('#val-exag').textContent = state.exag.toFixed(1) + '×';
        if (map && state.is3D) map.setTerrain({ source: 'dem', exaggeration: state.exag });
      });
      const slAlpha = $('#sl-alpha');
      if (slAlpha) slAlpha.addEventListener('input', () => {
        state.alpha = parseFloat(slAlpha.value);
        if ($('#val-alpha')) $('#val-alpha').textContent = Math.round(state.alpha * 100) + '%';
        updateCompassTransform();
      });
      const slXiang = $('#sl-xiang');
      if (slXiang) slXiang.addEventListener('input', () => {
        state.xiangDeg = normDeg(parseFloat(slXiang.value));
        redrawCompass();
        renderLiqi();
      });

      // 搜索地名或经纬度
      const form = $('#search-form');
      if (form) form.addEventListener('submit', async e => {
        e.preventDefault();
        const q = ($('#search-q').value || '').trim();
        if (!q) return;
        // 1. 匹配本地预设名地
        const hit = PLACES.find(p => p.name.includes(q) || p.sub.includes(q));
        if (hit) { flyToPlace(hit); return; }
        // 2. 匹配经纬度输入（如 26.326, 115.545）
        const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (m) {
          let a = parseFloat(m[1]), b = parseFloat(m[2]);
          const lat = Math.abs(a) <= 90 ? a : b;
          const lng = Math.abs(a) <= 90 ? b : a;
          flyToPlace({ name: `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`, lng, lat, zoom: 13.5, pitch: 60, bearing: 0 });
          return;
        }
        // 3. 在线地名搜索（OpenStreetMap Nominatim）
        toast(`正在搜索「${q}」…`);
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=zh-CN&q=${encodeURIComponent(q)}`);
          const arr = await r.json();
          if (arr && arr[0]) {
            flyToPlace({ name: arr[0].display_name.split(',')[0], lng: parseFloat(arr[0].lon), lat: parseFloat(arr[0].lat), zoom: 13.5, pitch: 60, bearing: 0 });
          } else {
            toast('没搜到这个地名，可加省市名或输入经纬度');
          }
        } catch (err) {
          toast('搜索服务暂不可用，可直接输入经纬度（如 26.326,115.545）');
        }
      });
    }

    function init(){
      bindEvents();
      initMap();
    }
    return { init, state, PLACES, degToShan, haversineM, geoBearing, destPoint };
  }

  if (typeof module !== 'undefined') {
    module.exports = { PLACES, degToShan, haversineM, geoBearing, destPoint, createApp };
  } else {
    global.ShapanEarth = createApp();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.ShapanEarth.init());
    else global.ShapanEarth.init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
