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

console.log('— 东灵 3D 地形馆全套资产检查（90局）—');
t('全套 90 个两本书 1:1 复刻 3D 地形齐全（书一40 + 书二50）', () => {
  const v1 = TERRAIN3D.filter(m => m.vol === '书一·流星赶穴').length;
  const v2 = TERRAIN3D.filter(m => m.vol === '书二·阴阳定穴').length;
  return (TERRAIN3D.length === 90 && v1 === 40 && v2 === 50) ? true : `实为 ${TERRAIN3D.length} (书一${v1}/书二${v2})`;
});
t('所有样板的 16-bit 高程图与 FLUX WebP 航拍贴图真实存在且非空', () => {
  for (const m of TERRAIN3D) {
    const hp = D + m.heightImg, tp = D + m.texImg;
    if (!fs.existsSync(hp) || fs.statSync(hp).size < 4000) return '高程图缺失或过小: ' + m.heightImg;
    if (!fs.existsSync(tp) || fs.statSync(tp).size < 4000) return '贴图缺失或过小: ' + m.texImg;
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
t('sw.js 已升至 v61 且缓存 three.min.js、terrain3d.js 与 dongling.html', () => {
  const m = swJs.match(/guanshan-v(\d+)/);
  return m && +m[1] >= 61 && swJs.includes('three.min.js') && swJs.includes('terrain3d.js') && swJs.includes('dongling.html') ? true : 'sw 未更新';
});
t('首页已引入 terrain3d.js 并挂接东灵原版精排教材 dongling.html', () => idxHtml.includes('data/terrain3d.js') && idxHtml.includes('href="dongling.html"') ? true : '首页缺少入口');
t('东灵两卷原版精排教材数据齐全且无广告水印', () => {
  const raw = fs.readFileSync(D + 'data/dongling_books.js', 'utf8');
  if (/18139878273|heluoyishi|获取更多易学/.test(raw)) return '含未清理广告词';
  const { DONGLING_BOOKS } = require(D + 'data/dongling_books.js');
  const chs = DONGLING_BOOKS.reduce((s, b) => s + b.chapters.length, 0);
  const chars = DONGLING_BOOKS.reduce((s, b) => s + b.chapters.reduce((a, c) => a + c.chars, 0), 0);
  return (DONGLING_BOOKS.length === 2 && chs === 22 && chars > 80000) ? true : `异常: ${DONGLING_BOOKS.length}卷/${chs}章/${chars}字`;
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
  t('底部菜单栏为 5 个极简双字按钮（选局/讲解/切面/理气/光影）', () => d.querySelectorAll('.dock .dbtn').length === 5 ? true : '实为 ' + d.querySelectorAll('.dock .dbtn').length);
  d.getElementById('btn-catalog').click();
  t('点顶栏局名打开选局目录，含 3 个卷切换与 90 局卡片', () => d.getElementById('drawer-catalog').classList.contains('on') && d.querySelectorAll('#cat-vol-chips .vbtn').length === 3 && d.querySelectorAll('#cat-list .cat-item').length === 90 ? true : '目录渲染异常');
  d.querySelector('[data-cvol="书一·流星赶穴"]').click();
  t('切到「书一·流星赶穴」筛出 40 个模型与 5 个章节', () => d.querySelectorAll('#cat-list .cat-item').length === 40 && d.querySelectorAll('#cat-tabs .ctab').length === 6 ? true : '筛选异常');
  d.querySelector('[data-cvol="书二·阴阳定穴"]').click();
  t('切到「书二·阴阳定穴」筛出 50 个模型与 6 个章节', () => d.querySelectorAll('#cat-list .cat-item').length === 50 && d.querySelectorAll('#cat-tabs .ctab').length === 7 ? true : '筛选异常');
  d.querySelector('[data-grp="六、太极晕与十六葬法"]').click();
  t('点「六、太极晕与十六葬法」筛出 7 个葬法模型', () => d.querySelectorAll('#cat-list .cat-item').length === 7 ? true : '实为 ' + d.querySelectorAll('#cat-list .cat-item').length);
  const box = d.getElementById('cat-search');
  box.value = '盖粘';
  box.dispatchEvent(new w.Event('input'));
  t('选局目录支持关键词检索（盖粘）', () => d.querySelectorAll('#cat-list .cat-item').length >= 1 ? true : '检索异常');
  d.querySelector('[data-drawer="liqi"]').click();
  t('点击地盘理气打开理气对照抽屉并展示地标吸附按钮', () => d.getElementById('drawer-liqi').classList.contains('on') && d.querySelectorAll('#lq-snap-pins [data-snap]').length >= 1 ? true : '未渲染吸附按钮');
  const snapBtn = d.querySelector('#lq-snap-pins [data-snap]');
  if (snapBtn) snapBtn.click();
  t('点击地标吸附按钮将罗盘磁吸至标点并更新 HUD', () => /已吸附/.test(d.getElementById('hud-read').textContent) ? true : d.getElementById('hud-read').textContent);
  t('讲解卡提供直达东灵原书本页链接', () => /dongling\.html\?b=[12]&p=\d+/.test(d.getElementById('teach-book').getAttribute('href') || '') ? true : d.getElementById('teach-book').getAttribute('href'));

  // 新五项交互功能冒烟
  d.getElementById('btn-quiz').click();
  t('点「考·点穴」进入点穴实战模式并隐藏地标与脉线', () => d.getElementById('quiz-bar').classList.contains('on') && !d.getElementById('btn-labels').classList.contains('on') && !d.getElementById('btn-lines').classList.contains('on') ? true : '测验模式未生效');
  d.getElementById('btn-quiz-reveal').click();
  t('点「直接看答案」恢复地标与脉线并展示解析提示', () => d.getElementById('btn-labels').classList.contains('on') && d.getElementById('btn-lines').classList.contains('on') ? true : '未恢复答案');
  d.getElementById('btn-quiz-exit').click();
  t('退出点穴测验关闭悬浮条', () => !d.getElementById('quiz-bar').classList.contains('on') ? true : '未关闭');

  d.getElementById('btn-rain').click();
  t('点「雨·验水」激活下雨验水状态', () => d.getElementById('btn-rain').classList.contains('rain-on') ? true : '未激活');

  d.getElementById('btn-eye').click();
  t('点「立·环顾」进入立穴 360° 环顾模式并更新方位 HUD', () => d.getElementById('btn-eye').classList.contains('on') && /立穴环顾/.test(d.getElementById('hud-read').textContent) ? true : d.getElementById('hud-read').textContent);

  const beforeName = d.getElementById('cur-name').textContent;
  d.getElementById('btn-contrast').click();
  t('点「吉凶/正反对照」一键切到对照局', () => d.getElementById('cur-name').textContent !== beforeName ? true : '未切换对照局');

  d.getElementById('btn-learned').click();
  d.getElementById('btn-fav').click();
  t('点击「已学」与「收藏」实时更新状态与目录计数', () => /已掌握/.test(d.getElementById('btn-learned').textContent) && /已收藏/.test(d.getElementById('btn-fav').textContent) && /1/.test(d.getElementById('cat-prog-txt').textContent) ? true : '打卡状态未更新');

  console.log(`\n${fail ? '❌ ' + fail + ' 项未通过' : '✅ 全部 ' + pass + ' 项通过'}`);
  process.exit(fail ? 1 : 0);
}, 400);
