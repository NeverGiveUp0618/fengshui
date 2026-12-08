// 观山地球 · 3D 卫星地形与罗盘堪舆自动化测试
const fs = require('fs');
const { JSDOM } = require('jsdom');
const D = '/Users/xiaojin/Documents/文稿同步文件夹/03_学习 (Learning)/Seafile/学习资料/自创项目/fengshui/';

let pass = 0, fail = 0;
const t = (name, fn) => {
  try {
    const r = fn();
    const ok = r === true;
    console.log((ok ? '✓ ' : '✗ ') + name + (ok ? '' : ' → ' + r));
    ok ? pass++ : fail++;
  } catch (e) {
    console.log('✗ ' + name + ' → THREW ' + e.message);
    fail++;
  }
};

const kandi = require(D + 'data/kandi.js');
global.KD_S24 = kandi.KD_S24;
global.kdCheck = kandi.kdCheck;
const earth = require(D + 'shapan.js');

console.log('— 名山案例与地理/罗盘算法 —');
t('内置 10 处真实名山与教材案例地', () => earth.PLACES.length === 10 ? true : '实为 ' + earth.PLACES.length);
t('三僚村与明十三陵坐标合法', () => {
  const sl = earth.PLACES.find(p => p.id === 'sanliao');
  const m13 = earth.PLACES.find(p => p.id === 'shisanling');
  return sl && m13 && sl.lat > 25 && sl.lng > 114 && m13.lat > 39 ? true : '坐标缺失';
});
t('方位角转地盘二十四山精准（子0° 卯90° 午180° 酉270°）', () => {
  const cases = [[0,'子'],[355,'子'],[15,'癸'],[90,'卯'],[180,'午'],[270,'酉'],[315,'乾']];
  for (const [deg, exp] of cases) {
    const got = earth.degToShan(deg).shan;
    if (got !== exp) return `${deg}° 期望 ${exp} 实得 ${got}`;
  }
  return true;
});
t('山界附近能自动识别骑线（7.4° → 子癸）', () => earth.degToShan(7.4).riding === '子癸' ? true : '未识别');
t('测距与方位角函数精准（正北 1° 约 111km）', () => {
  const d = earth.haversineM(26, 115, 27, 115);
  const br = earth.geoBearing(26, 115, 27, 115);
  return Math.abs(d - 111195) < 500 && Math.abs(br) < 0.2 ? true : `d=${d}, br=${br}`;
});
t('按方位与距离推算目标点可逆', () => {
  const pt = earth.destPoint(26.326, 115.545, 90, 2000);
  const d = earth.haversineM(26.326, 115.545, pt.lat, pt.lng);
  return Math.abs(d - 2000) < 10 ? true : '误差过大 ' + d;
});

console.log('\n— 本地引擎资源与站点接入 —');
t('本地 MapLibre GL 引擎文件存在（不依赖外部 CDN）', () =>
  fs.existsSync(D + 'lib/maplibre-gl.js') && fs.existsSync(D + 'lib/maplibre-gl.css') ? true : '缺少 lib/maplibre-gl.*');
const idxHtml = fs.readFileSync(D + 'index.html', 'utf8');
const swJs = fs.readFileSync(D + 'sw.js', 'utf8');
t('观山首页已挂接 shapan.html 入口', () => /href="shapan\.html"/.test(idxHtml) ? true : '缺少入口');
t('sw.js 已升至 v51 且缓存 shapan.html/shapan.js', () => {
  const m = swJs.match(/guanshan-v(\d+)/);
  return m && +m[1] >= 51 && swJs.includes('shapan.html') && swJs.includes('shapan.js') ? true : 'sw 未更新';
});

console.log('\n— DOM 页面冒烟 —');
const dom = new JSDOM(fs.readFileSync(D + 'shapan.html', 'utf8'), {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/shapan.html'
});
const errs = [];
dom.virtualConsole.on('jsdomError', e => {
  if (!/Not implemented|getContext/.test(e.message)) errs.push(e.message);
});
const w = dom.window, d = w.document;
// 提供轻量 MapLibre stub 验证 UI 逻辑零报错
w.maplibregl = {
  Map: function() {
    return {
      on(){}, getBearing(){ return 0; }, getCenter(){ return { lng: 115.545, lat: 26.326 }; },
      queryTerrainElevation(){ return 240; }, flyTo(){}, easeTo(){}, setTerrain(){},
      setLayoutProperty(){}, addSource(){}, addLayer(){}, getSource(){ return { setData(){} }; }
    };
  }
};
['data/kandi.js', 'shapan.js'].forEach(f => {
  const sc = d.createElement('script');
  sc.textContent = fs.readFileSync(D + f, 'utf8');
  d.body.appendChild(sc);
});

setTimeout(() => {
  t('shapan.html 零脚本报错', () => errs.length === 0 ? true : errs.slice(0, 2).join(' | '));
  t('透明二十四山罗盘 SVG 已渲染 24 个山字', () => d.querySelectorAll('#compass-svg text').length >= 24 ? true : 'SVG 未渲染');
  t('名山案例抽屉渲染 10 张卡片', () => d.querySelectorAll('#place-grid .pcard').length === 10 ? true : '实为 ' + d.querySelectorAll('#place-grid .pcard').length);
  d.querySelector('[data-drawer="liqi"]').click();
  t('点击罗盘理气打开抽屉', () => d.getElementById('drawer-liqi').classList.contains('on') ? true : '未打开');

  console.log(`\n${fail ? '❌ ' + fail + ' 项未通过' : '✅ 全部 ' + pass + ' 项通过'}`);
  process.exit(fail ? 1 : 0);
}, 400);
