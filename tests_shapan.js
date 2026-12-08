// 观山沙盘自动化测试（数据 + 算法 + 教材出处核对 + DOM 交互）
const fs = require('fs');
const vm = require('vm');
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

const { SHAPAN_MODELS } = require(D + 'data/shapan-models.js');
const { SHAPAN_REAL } = require(D + 'data/shapan-real.js');
const kandi = require(D + 'data/kandi.js');
global.KD_S24 = kandi.KD_S24;
global.kdCheck = kandi.kdCheck;
const shapan = require(D + 'shapan.js');

// 加载 LECTURES 核对每个沙盘的 lec 链接是否真实存在
const lecCtx = {};
vm.runInNewContext(fs.readFileSync(D + 'data/lectures.js', 'utf8') + '\nthis._L = LECTURES;', lecCtx);
const lecIds = new Set();
lecCtx._L.forEach(c => c.items.forEach(it => lecIds.add(it.n)));

console.log('— 教材标准地形模型（19局）—');
t('共有 19 个教材标准地形模型', () => SHAPAN_MODELS.length === 19 ? true : '实为 ' + SHAPAN_MODELS.length);
t('龙/穴/砂/水四类齐全', () => {
  const cats = new Set(SHAPAN_MODELS.map(m => m.cat));
  return ['龙','穴','砂','水'].every(c => cats.has(c)) ? true : [...cats].join(',');
});
t('所有模型关联的精讲节号(lec)真实存在', () => {
  const bad = SHAPAN_MODELS.filter(m => m.lec && !lecIds.has(m.lec)).map(m => m.id + ':' + m.lec);
  return bad.length === 0 ? true : bad.join(', ');
});
t('所有模型均可生成有效三维高程与等高线', () => {
  for (const m of SHAPAN_MODELS) {
    const tr = shapan.buildTerrain(m);
    if (tr.relief < 20) return `${m.id} 起伏过小 (${tr.relief})`;
    if (!tr.contourSegs.length) return `${m.id} 无等高线`;
    if (Number.isNaN(tr.sampleH(0, 0))) return `${m.id} 高度为 NaN`;
  }
  return true;
});
t('至少 7 局配有寻龙点穴闯关题且目标在画幅内', () => {
  const qm = SHAPAN_MODELS.filter(m => m.quiz && m.quiz.length);
  if (qm.length < 7) return '仅 ' + qm.length;
  for (const m of qm) {
    for (const q of m.quiz) {
      if (Math.abs(q.target.x) > 1 || Math.abs(q.target.y) > 1) return m.id + ' 坐标越界';
    }
  }
  return true;
});

console.log('\n— 真山实景地形包（6处 SRTM 真实高程）—');
t('共有 6 处内置真山实景地形', () => SHAPAN_REAL.length === 6 ? true : '实为 ' + SHAPAN_REAL.length);
t('三僚村与明十三陵均已内置', () => {
  const ids = new Set(SHAPAN_REAL.map(r => r.id));
  return ids.has('real_sanliao') && ids.has('real_shisanling') ? true : [...ids].join(',');
});
t('全部真山解码后 65x65 有效且能自动提取水系与龙脉', () => {
  for (const r of SHAPAN_REAL) {
    const tr = shapan.buildTerrain(r);
    if (tr.grid.length !== 65 * 65) return r.id + ' 网格尺寸不对';
    if (tr.relief < 100) return `${r.id} 起伏异常 (${tr.relief})`;
    if (tr.autoRiverSegs.length < 15) return `${r.id} 自动水系过少 (${tr.autoRiverSegs.length})`;
    if (tr.ridgeSegs.length < 20) return `${r.id} 自动龙脉过少 (${tr.ridgeSegs.length})`;
    if (r.lec && !lecIds.has(r.lec)) return `${r.id} 精讲号 ${r.lec} 不存在`;
  }
  return true;
});

console.log('\n— 地盘二十四山与凹风环扫算法 —');
t('方位角转地盘二十四山精准（子0° 卯90° 午180° 酉270°）', () => {
  const c = [
    [0, '子'], [355, '子'], [7, '子'], [15, '癸'], [90, '卯'], [180, '午'], [270, '酉'], [315, '乾']
  ];
  for (const [deg, exp] of c) {
    const got = shapan.degToShan(deg).shan;
    if (got !== exp) return `${deg}° 期望 ${exp} 实得 ${got}`;
  }
  return true;
});
t('山界附近能自动识别骑线（如 7.4° → 子癸）', () => {
  const r = shapan.degToShan(7.4);
  return r.riding === '子癸' ? true : '实得 ' + JSON.stringify(r);
});
t('凹风环扫能在「吹胎·凹风口」检出缺口', () => {
  const aoModel = SHAPAN_MODELS.find(m => m.id === 'm_aofeng');
  const tr = shapan.buildTerrain(aoModel);
  const scan = shapan.scanAofeng(tr, 0, 0.08);
  return scan.gaps.length >= 1 ? true : '未检出凹风缺口';
});

console.log('\n— 站点接入与离线缓存检查 —');
const idxHtml = fs.readFileSync(D + 'index.html', 'utf8');
const swJs = fs.readFileSync(D + 'sw.js', 'utf8');
t('观山首页已挂接 shapan.html 入口', () => /href="shapan\.html"/.test(idxHtml) ? true : '首页缺少入口');
t('sw.js 已预缓存沙盘核心文件且版本 >= v50', () => {
  const m = swJs.match(/guanshan-v(\d+)/);
  if (!m || +m[1] < 50) return '版本未升到 v50';
  const reqs = ['shapan.html', 'shapan.js', 'data/shapan-models.js', 'data/shapan-real.js', 'data/kandi.js'];
  const miss = reqs.filter(f => !swJs.includes(f));
  return miss.length === 0 ? true : '缺少缓存: ' + miss.join(',');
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
// 给 jsdom 提供轻量 canvas 2d stub，验证渲染逻辑零报错
const noop = () => {};
const stubCtx = new Proxy({
  measureText: s => ({ width: (s || '').length * 10 }),
  createRadialGradient: () => ({ addColorStop: noop }),
  createLinearGradient: () => ({ addColorStop: noop })
}, { get: (o, k) => (k in o ? o[k] : noop) });
w.HTMLCanvasElement.prototype.getContext = () => stubCtx;

['data/kandi.js', 'data/shapan-models.js', 'data/shapan-real.js', 'shapan.js'].forEach(f => {
  const sc = d.createElement('script');
  sc.textContent = fs.readFileSync(D + f, 'utf8');
  d.body.appendChild(sc);
});

setTimeout(() => {
  t('shapan.html 加载零脚本报错', () => errs.length === 0 ? true : errs.slice(0, 2).join(' | '));
  t('默认渲染 19 张标准地形卡片', () => d.querySelectorAll('#terrain-list .tcard').length === 19 ? true : '实为 ' + d.querySelectorAll('#terrain-list .tcard').length);
  d.querySelector('[data-tab="real"]').click();
  t('切到真山实景页显示 6 处真山', () => d.querySelectorAll('#terrain-list .tcard').length === 6 ? true : '实为 ' + d.querySelectorAll('#terrain-list .tcard').length);
  d.querySelector('[data-rid="real_sanliao"]').click();
  t('点击三僚村成功切换标题与海拔', () => /三僚村/.test(d.getElementById('cur-title').textContent) ? true : d.getElementById('cur-title').textContent);
  d.querySelector('[data-mode="luopan"]').click();
  t('切到罗盘理气模式展开查表面板', () => d.getElementById('luopan-box').classList.contains('on') ? true : '未展开');

  console.log(`\n${fail ? '❌ ' + fail + ' 项未通过' : '✅ 全部 ' + pass + ' 项通过'}`);
  process.exit(fail ? 1 : 0);
}, 500);
