// 观山 · 写实 3D 地形（A100 FLUX + 水力侵蚀高程 + Three.js）自动化测试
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

const { TERRAIN3D } = require(D + 'data/terrain3d.js');
const kandi = require(D + 'data/kandi.js');
global.KD_S24 = kandi.KD_S24;
global.kdCheck = kandi.kdCheck;
const app = require(D + 'shapan.js');

// 核对精讲节号真实存在
const lecCtx = {};
vm.runInNewContext(fs.readFileSync(D + 'data/lectures.js', 'utf8') + '\nthis._L = LECTURES;', lecCtx);
const lecIds = new Set();
lecCtx._L.forEach(c => c.items.forEach(it => lecIds.add(it.n)));

console.log('— 东灵 3D 地形馆全套资产检查（30局）—');
t('全套 30 个两本书 1:1 复刻 3D 地形齐全', () => TERRAIN3D.length === 30 ? true : '实为 ' + TERRAIN3D.length);
t('所有样板的 16-bit 高程图与 FLUX WebP 航拍贴图真实存在且非空', () => {
  for (const m of TERRAIN3D) {
    const hp = D + m.heightImg, tp = D + m.texImg;
    if (!fs.existsSync(hp) || fs.statSync(hp).size < 5000) return '高程图缺失或过小: ' + m.heightImg;
    if (!fs.existsSync(tp) || fs.statSync(tp).size < 5000) return '贴图缺失或过小: ' + m.texImg;
  }
  return true;
});
t('所有样板关联的体系精讲节号(lec)真实存在', () => {
  const bad = TERRAIN3D.filter(m => !lecIds.has(m.lec)).map(m => m.id + ':' + m.lec);
  return bad.length === 0 ? true : bad.join(',');
});
t('本地 Three.js 引擎文件存在', () => fs.existsSync(D + 'lib/three.min.js') && fs.statSync(D + 'lib/three.min.js').size > 200000 ? true : '缺少 lib/three.min.js');
t('方位角转地盘二十四山精准（子0° 卯90° 午180° 酉270°）', () => {
  for (const [d, s] of [[0,'子'],[90,'卯'],[180,'午'],[270,'酉'],[315,'乾']]) {
    if (app.degToShan(d).shan !== s) return `${d}° 错`;
  }
  return app.degToShan(7.4).riding === '子癸' ? true : '骑线未识别';
});

console.log('\n— 站点接入与缓存 —');
const idxHtml = fs.readFileSync(D + 'index.html', 'utf8');
const swJs = fs.readFileSync(D + 'sw.js', 'utf8');
t('观山首页已挂接 shapan.html', () => /href="shapan\.html"/.test(idxHtml) ? true : '缺少入口');
t('sw.js 已升至 v54 且缓存 three.min.js 与 terrain3d.js', () => {
  const m = swJs.match(/guanshan-v(\d+)/);
  return m && +m[1] >= 54 && swJs.includes('three.min.js') && swJs.includes('terrain3d.js') ? true : 'sw 未更新';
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
['data/kandi.js', 'data/terrain3d.js', 'shapan.js'].forEach(f => {
  const sc = d.createElement('script');
  sc.textContent = fs.readFileSync(D + f, 'utf8');
  d.body.appendChild(sc);
});

setTimeout(() => {
  t('shapan.html 零脚本报错', () => errs.length === 0 ? true : errs.slice(0, 2).join(' | '));
  t('顶部分类栏渲染 6 个分组（全部+5大类）', () => d.querySelectorAll('#cat-tabs .ctab').length === 6 ? true : '实为 ' + d.querySelectorAll('#cat-tabs .ctab').length);
  t('全部视图下渲染 30 个模型标签', () => d.querySelectorAll('#model-tabs .mtab').length === 30 ? true : '实为 ' + d.querySelectorAll('#model-tabs .mtab').length);
  t('默认展示第一个样板的教材解析与出处', () => /父母山/.test(d.getElementById('teach-title').textContent) ? true : d.getElementById('teach-title').textContent);
  d.querySelector('[data-grp="天机九星"]').click();
  t('点「天机九星」筛出 9 个星体模型并切到太阳金星', () => d.querySelectorAll('#model-tabs .mtab').length === 9 && /太阳金星/.test(d.getElementById('teach-title').textContent) ? true : '切换异常');
  d.querySelector('[data-drawer="liqi"]').click();
  t('点击地盘理气打开理气对照抽屉', () => d.getElementById('drawer-liqi').classList.contains('on') ? true : '未打开');

  console.log(`\n${fail ? '❌ ' + fail + ' 项未通过' : '✅ 全部 ' + pass + ' 项通过'}`);
  process.exit(fail ? 1 : 0);
}, 400);
