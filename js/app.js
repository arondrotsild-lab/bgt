/* BGT — корректоры. Мобильное веб-приложение. Без зависимостей. */
(() => {
'use strict';
const C = window.CONFIG, P = window.PRODUCTS;
const $app = document.getElementById('app');
const LOGOS = new Set('AITO ALFA_ROMEO ASTON_MARTIN AUDI AURUS BENTLEY BMW CADILLAC CHANGAN CHERY CHERYEXEED CHEVROLET CHRYSLER DODGE FERRARI FORD GAC GEELY GENESIS GMC HAVAL HIPHI HONDA HONGQI HUMMER HYUNDAI INFINITI JAC JAECOO JAGUAR JEEP JETOUR KIA LAMBORGHINI LAND_ROVER LEXUS LINCOLN LIXIANG LYNK_CO MARUSSIA MAYBACH MAZDA MERCEDES MG MINI MITSUBISHI M_HERO NISSAN OMODA OPEL PEUGEOT PORSCHE RAM ROLLS_ROYCE SAAB SKODA SUBARU SUZUKI TANK TESLA TOYOTA UAZ VAZ VOLKSWAGEN VOLVO VOYAH WEY ZEEKR'.split(' '));
// популярные в России — показываем сеткой с логотипами
const TOP = ['VAZ','TOYOTA','KIA','HYUNDAI','CHERY','HAVAL','GEELY','VOLKSWAGEN','BMW','MERCEDES','SKODA','NISSAN','RENAULT','MITSUBISHI','LEXUS','AUDI','MAZDA','CHANGAN','CHERYEXEED','TANK','OMODA','LAND_ROVER','FORD','PORSCHE'];
const CARS = window.CARS.map(c => (c[2] = c[2] || '', c[4] = c[4] || '', c[5].forEach(m => { m[1] = m[1] || ''; }), c)); // [id,name,cyr,popular,country,[[model,cyr,class,yf,yt]]]
const BY_ID = Object.fromEntries(CARS.map(c => [c[0], c]));
const OTHER = '__OTHER';

/* ---------------- state ---------------- */
const KEY = 'bgt.app.v1';
const def = () => ({ done:false, car:{ brandId:'', brand:'', model:'', cls:'', fuel:'petrol', vol:2.0, mileage:'', oilL:null, tankL:null, gbL:2 }, eng:[], fs:[], sel:{ fuel:true, oil:true }, qty:{ fuel:null, oil:null }, contact:{ name:'', phone:'', deliv:'pickup', city:'', comment:'' }, orders:[] });
let S;
try { S = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(e) { S = def(); }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

/* ---------------- helpers ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const num = (n, d=1) => (+n).toLocaleString('ru-RU', { maximumFractionDigits:d, minimumFractionDigits:0 });
const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const logo = (id, name) => LOGOS.has(id) ? `<img src="assets/brands/${id}.png" alt="" loading="lazy">` : `<span>${esc((name||'?').slice(0,2))}</span>`;
const go = h => { if (location.hash === h) render(); else location.hash = h; };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
const FUELS = { petrol:'Бензин', diesel:'Дизель', hybrid:'Гибрид', gas:'Газ + бензин', electric:'Электро' };
const MILEAGE = [['new','до 50 тыс. км'],['mid','50–150 тыс.'],['high','150–250 тыс.'],['vhigh','250 тыс.+']];

/* ---------------- расчёты ---------------- */
function oilEstimate(v, fuel) {
  const t = [[1.2,3.2],[1.5,3.8],[1.8,4.2],[2.0,4.5],[2.5,5.0],[3.0,5.8],[3.6,6.5],[4.5,7.5],[5.5,8.5],[6.5,9.5],[99,11]];
  let l = t.find(x => v <= x[0])[1];
  if (fuel === 'diesel') l += v >= 2.8 ? 1.5 : 0.7;
  return Math.round(l * 2) / 2;
}
function tankEstimate(cls, v) {
  const base = { A:35, B:45, C:52, D:60, E:70, F:85, J:65, M:65, S:60 }[cls] || 55;
  let t = base;
  if (v >= 2.5) t = Math.max(t, 65);
  if (v >= 3.5) t = Math.max(t, 75);
  if (v >= 4.5) t = Math.max(t, 85);
  if (v >= 6) t = Math.max(t, 100);
  if (v <= 1.0) t = Math.min(t, 40);
  return t;
}
const car = () => S.car;
const oilL = () => S.car.oilL ?? oilEstimate(S.car.vol, S.car.fuel);
const tankL = () => S.car.tankL ?? tankEstimate(S.car.cls, S.car.vol);
const isEl = () => S.car.fuel === 'electric';
const hasGb = () => S.eng.includes('gearbox') || isEl();
const fuelDose = () => S.car.fuel === 'diesel' ? C.dose.diesel : C.dose.petrol;
function fuelCalc() {
  const perTank = tankL() * fuelDose() / 10;
  const course = perTank * 3; // старт: первые 3 заправки (активация 3–5 заправок)
  const auto = Math.max(1, Math.ceil(course / C.prices.fuelSyringeMl));
  const n = S.qty.fuel ?? auto;
  const ml = n * C.prices.fuelSyringeMl;
  return { perTank, course, auto, n, ml, tanks: ml / perTank, litres: ml / fuelDose() * 10, price: n * C.prices.fuelSyringePrice };
}
function kit(need) { // минимальный набор шприцев 12/18 мл, покрывающий need
  const [a, b] = C.prices.oilSyringes; let best = null;
  for (let j = 0; j <= Math.ceil(need / b) + 1; j++) for (let i = 0; i <= Math.ceil(need / a) + 1; i++) {
    const t = i * a + j * b; if (t < need - 0.01) continue;
    if (!best || t < best.t || (t === best.t && i + j < best.i + best.j)) best = { i, j, t };
  }
  return best;
}
function oilCalc() {
  const eng = isEl() ? 0 : oilL() * C.dose.oil;
  const gb = hasGb() ? (S.car.gbL || 2) * C.dose.oil : 0;
  const need = eng + gb;
  const k = kit(need);
  const extra = S.qty.oil || 0; // доп. шприцы 12 мл (повтор/второе авто)
  const t = k.t + extra * C.prices.oilSyringes[0];
  return { eng, gb, need, k, extra, ml: t, price: t * C.prices.oilPerMl };
}
const kitText = k => [k.i ? `${k.i}×12 мл` : '', k.j ? `${k.j}×18 мл` : ''].filter(Boolean).join(' + ');
function totals() {
  const f = fuelCalc(), o = oilCalc();
  const useF = !isEl(), useO = true;
  return { f, o, useF, useO, sum: (useF ? f.price : 0) + (useO ? o.price : 0) };
}
function reasons(prod) {
  const all = [...window.ENGINE_SYMPTOMS.filter(s => S.eng.includes(s.id)), ...window.FUEL_SYMPTOMS.filter(s => S.fs.includes(s.id))];
  let r = all.filter(s => s.p.includes(prod)).map(s => ({ icon: s.icon, t: `<b>${esc(s.title)}.</b> ${esc(s.r)}`, w: s.warn }));
  const v = S.car.vol, mil = S.car.mileage;
  if (prod === 'oil') {
    if (mil === 'high' || mil === 'vhigh') r.push({ icon:'road', t:'<b>Пробег больше 150 тыс. км.</b> На моторе с пробегом дополнительно проявляется эффект стабилизации изношенных поверхностей.' });
    if (v >= 3) r.push({ icon:'engine', t:`<b>Большой объём — ${num(v)} л.</b> Больше пар трения и масла (≈${num(oilL())} л) — снижение внутренних потерь заметнее.` });
    if (isEl()) r.unshift({ icon:'bolt', t:'<b>Электромобиль.</b> Двигателю масло не нужно, но корректор применяется в редукторе — 3 мл на 1 л масла.' });
    if (!r.length) r.push({ icon:'shield', t:'<b>Профилактика.</b> Снижение трения и защита от износа — для нового или исправного двигателя это основная задача.' });
  } else {
    if (S.car.fuel === 'diesel') r.push({ icon:'drop', t:'<b>Дизель.</b> Защита ТНВД и форсунок, снижение дымности — на дизелях эффект особенно заметен.' });
    if (S.car.fuel === 'gas') r.push({ icon:'flame', t:'<b>ГБО.</b> Корректор работает с жидким топливом — добавляйте в бензин при заправке.' });
    if (v >= 3) r.push({ icon:'pump', t:`<b>Объём ${num(v)} л.</b> Большой мотор — большой расход: каждый процент экономии ощутим в рублях.` });
    if (!r.length) r.push({ icon:'flask', t:'<b>Защита от некачественного топлива.</b> На АЗС качество не проверишь — корректор снижает риски для форсунок, ТНВД и турбины.' });
  }
  return r;
}
function primary() {
  let o = 0, f = 0;
  [...window.ENGINE_SYMPTOMS.filter(s => S.eng.includes(s.id)), ...window.FUEL_SYMPTOMS.filter(s => S.fs.includes(s.id))].forEach(s => { if (s.p[0] === 'oil') o++; else f++; });
  return isEl() ? 'oil' : (f > o ? 'fuel' : 'oil');
}

/* ---------------- onboarding ---------------- */
const FLOW = ['welcome','brand','model','engine','q-engine','q-fuel'];
function shell(step, inner, foot) {
  const i = FLOW.indexOf(step), n = FLOW.length - 1;
  return `<div class="ob">
    <div class="ob-top"><button class="ob-back" data-act="back">${glyph('back')}</button><div class="ob-prog"><i style="width:${Math.round(i / n * 100)}%"></i></div><div class="ob-step">${i}/${n}</div></div>
    <div class="ob-body">${inner}</div>${foot ? `<div class="ob-foot">${foot}</div>` : ''}</div>`;
}
function vWelcome() {
  const sparks = Array.from({ length: 22 }, () => `<i class="spark" style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(5 + Math.random() * 6).toFixed(1)}s;--dl:${(Math.random() * 7).toFixed(1)}s;--dx:${(Math.random() * 80 - 40).toFixed(0)}px"></i>`).join('');
  return `<div class="welcome">
    <div class="wfx"><div class="aura"></div><i class="beam"></i><i class="beam"></i><i class="beam"></i><div class="grid"></div>${sparks}</div>
    <h1 class="wh"><span class="ln hi h">Здравствуйте!</span><span class="ln sub">Вас приветствует компания</span></h1>
    <div class="logo-wrap grey"><img src="assets/img/logo.png" alt="BGT"></div>
    <p class="hello">Мы производим собственные <b style="white-space:nowrap">нано‑составы</b> —<br><em>масляный</em> и <em>топливный</em> корректоры.<span>За 1 минуту подберём, что нужно именно вашему автомобилю, и сколько.</span></p>
    <div class="vid vert" id="wv" style="background:#000 url(https://i.ytimg.com/vi/${C.welcomeVideo}/hqdefault.jpg) center/cover"><iframe src="https://www.youtube.com/embed/${C.welcomeVideo}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${C.welcomeVideo}&rel=0&modestbranding=1&controls=0&enablejsapi=1" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="Видео BGT"></iframe><button class="vsnd" aria-label="Звук">${glyph('noise')}<span>Включить звук</span></button></div>
        <div class="wl-points">
      <div>${ico('car','silver',42)}<span>Укажите марку, модель и двигатель</span></div>
      <div>${ico('checklist','green',42)}<span>Отметьте, что беспокоит в машине</span></div>
      <div>${ico('target','red',42)}<span>Получите подбор, дозировку и цену — и купите в 1 клик</span></div>
    </div>
    <div style="margin-top:auto;position:relative"><button class="btn" data-go="#/brand">Далее →</button>
    ${S.done ? `<button class="btn ghost sm" style="margin-top:8px" data-go="#/home">Перейти на главную</button>` : ''}</div>
  </div>`;
}
let brandQ = '';
const CLS = { A:'Мини', B:'Компакт', C:'Гольф-класс', D:'Средний', E:'Бизнес', F:'Премиум', J:'Внедорожник', M:'Минивэн', S:'Спорт' };
const isKnown = c => TOP.includes(c[0]) || LOGOS.has(c[0]) || c[3];
const mono = name => { const w = name.replace(/\(.*?\)/g, '').trim().split(/[\s-]+/); return (w.length > 1 && w[1] ? w[0][0] + w[1][0] : name.slice(0, 2)).toUpperCase(); };
const tileBrand = c => `<button class="tile${S.car.brandId === c[0] ? ' on' : ''}" data-brand="${c[0]}">
  <div class="tl">${LOGOS.has(c[0]) ? `<img src="assets/brands/${c[0]}.png" alt="" loading="lazy">` : `<span class="mono">${esc(mono(c[1]))}</span>`}</div>
  <b>${esc(c[1].replace(' (ВАЗ)', ''))}</b><small>${esc(c[4] || '—')}</small></button>`;
const tileOther = () => `<button class="tile other" data-brand="${OTHER}"><div class="tl"><span class="mono">+</span></div><b>Другая техника</b><small>мото, грузовик, катер</small></button>`;
const tileModel = (m, brandId, showBrand) => `<button class="mtile${S.car.model === m[0] && S.car.brandId === brandId ? ' on' : ''}" data-pick="${brandId}" data-model="${esc(m[0])}" data-cls="${m[2]}">
  ${showBrand ? `<div class="mb">${LOGOS.has(brandId) ? `<img src="assets/brands/${brandId}.png" alt="">` : ''}${esc(BY_ID[brandId][1])}</div>` : ''}
  <b>${esc(m[0])}</b><small>${m[3] || '?'}–${m[4] >= 2026 ? 'н.в.' : m[4] || '?'}</small>${m[2] && CLS[m[2]] ? `<span class="cl">${CLS[m[2]]}</span>` : ''}</button>`;
function brandList(q) {
  q = q.trim().toLowerCase();
  if (!q) {
    const top = TOP.map(id => BY_ID[id]).filter(Boolean);
    const known = CARS.filter(c => isKnown(c) && !TOP.includes(c[0]));
    const rare = CARS.filter(c => !isKnown(c));
    return `<div class="gh"><h3 class="h">Популярные в России</h3><span>${top.length}</span></div><div class="tiles">${top.map(tileBrand).join('')}</div>
      <div class="gh"><h3 class="h">Известные марки</h3><span>${known.length}</span></div><div class="tiles">${known.map(tileBrand).join('')}</div>
      <div class="gh"><h3 class="h">Редкие и малоизвестные</h3><span>${rare.length}</span></div><p class="gsub">Китайские новинки, нишевые, ретро и экзотика — всё из каталога auto.ru</p><div class="tiles">${rare.map(tileBrand).join('')}${tileOther()}</div>`;
  }
  const qs = q.split(/\s+/);
  const br = CARS.filter(c => qs.some(w => c[1].toLowerCase().includes(w) || c[2].toLowerCase().includes(w)));
  const md = [];
  CARS.forEach(c => c[5].forEach(m => {
    const hay = (c[1] + ' ' + c[2] + ' ' + m[0] + ' ' + m[1]).toLowerCase();
    const mm = (m[0] + ' ' + m[1]).toLowerCase();
    if (qs.every(w => hay.includes(w)) && qs.some(w => mm.includes(w))) md.push([m, c[0]]);
  }));
  md.sort((x, y) => (y[0][4] >= 2020) - (x[0][4] >= 2020) || isKnown(BY_ID[y[1]]) - isKnown(BY_ID[x[1]]));
  if (!br.length && !md.length) return `<div class="empty">Ничего не нашли по «${esc(q)}».<br>Выберите «Другая техника» и впишите вручную.</div><div class="tiles">${tileOther()}</div>`;
  return (br.length ? `<div class="gh"><h3 class="h">Марки</h3><span>${br.length}</span></div><div class="tiles">${br.slice(0, 24).map(tileBrand).join('')}</div>` : '')
    + (md.length ? `<div class="gh"><h3 class="h">Модели</h3><span>${md.length}</span></div><div class="mtiles">${md.slice(0, 40).map(([m, id]) => tileModel(m, id, true)).join('')}</div>` : '');
}
function vBrand() {
  return shell('brand', `<h1 class="h">Какой у вас автомобиль?</h1><p class="lead">${CARS.length} марок и ${CARS.reduce((a, c) => a + c[5].length, 0).toLocaleString('ru-RU')} моделей. Найдите свою — по марке или сразу по модели</p>
    <div class="search big"><input id="bq" type="search" placeholder="Например: Camry, Haval, Лада Веста" value="${esc(brandQ)}" autocomplete="off" enterkeyhint="search"></div>
    <div id="blist">${brandList(brandQ)}</div>`);
}
let modelQ = '';
function vModel() {
  const b = BY_ID[S.car.brandId];
  if (!b) return vOtherModel();
  const q = modelQ.trim().toLowerCase();
  const ms = b[5].filter(m => !q || m[0].toLowerCase().includes(q) || m[1].toLowerCase().includes(q)).sort((x, y) => x[0].localeCompare(y[0], 'en', { numeric:true }));
  const cur = ms.filter(m => m[4] >= 2020), old = ms.filter(m => m[4] < 2020);
  return shell('model', `<div class="bhead"><div class="tl">${LOGOS.has(b[0]) ? `<img src="assets/brands/${b[0]}.png" alt="">` : `<span class="mono">${esc(mono(b[1]))}</span>`}</div><div><h1 class="h">${esc(b[1])}</h1><p class="lead" style="margin:0">${esc(b[4])} · ${b[5].length} моделей</p></div></div>
    <div class="search big"><input id="mq" type="search" placeholder="Поиск модели ${esc(b[1])}" value="${esc(modelQ)}" autocomplete="off" enterkeyhint="search"></div>
    ${cur.length ? `<div class="gh"><h3 class="h">Актуальные модели</h3><span>${cur.length}</span></div><div class="mtiles">${cur.map(m => tileModel(m, b[0])).join('')}</div>` : ''}
    ${old.length ? `<div class="gh"><h3 class="h">Снятые с производства</h3><span>${old.length}</span></div><div class="mtiles">${old.map(m => tileModel(m, b[0])).join('')}</div>` : ''}
    ${!ms.length ? `<div class="empty">Нет совпадений</div>` : ''}
    <div class="gh"><h3 class="h">Нет в списке?</h3></div><div class="custom"><input id="mcustom" placeholder="Впишите модель" value=""><button class="btn sm" style="width:auto;padding:0 18px" data-act="mcustom">OK</button></div>`);
}
function vOtherModel() {
  return shell('model', `<h1 class="h">Что за техника?</h1><p class="lead">Корректоры BGT работают в любой технике с ДВС, коробкой или редуктором</p>
    <label class="fld"><span>Марка и модель</span><input id="omodel" placeholder="Напр.: Yamaha R1, КамАЗ 5490, Sea-Doo" value="${esc(S.car.brandId === OTHER ? S.car.model : '')}"></label>
    <div class="chips" style="margin-top:14px">${['Мотоцикл','Грузовик','Автобус','Спецтехника','Трактор','Катер / лодка','Генератор','Квадроцикл'].map(x => `<span data-otype="${x}" style="cursor:pointer">${x}</span>`).join('')}</div>`,
    `<button class="btn" data-act="omodel">Далее →</button>`);
}
function vEngine() {
  const c = S.car, v = c.vol, p = ((v - 0.5) / 9.5 * 100).toFixed(1);
  const el = isEl();
  return shell('engine', `<h1 class="h">Двигатель</h1><p class="lead">${esc(c.brand)} ${esc(c.model)}</p>
    <div class="lbl" style="margin-top:0">Топливо</div>
    <div class="seg">${Object.entries(FUELS).map(([k, t]) => `<button class="${c.fuel === k ? 'on' : ''}" data-fuel="${k}">${t}</button>`).join('')}</div>
    ${el ? '' : `<div class="lbl">Объём двигателя</div>
    <div class="volbox"><div class="volbig"><span id="vv">${v.toFixed(1)}</span><small>л</small></div><div class="volsub" id="vs">${volHint(v)}</div>
      <input type="range" id="vol" min="0.5" max="10" step="0.1" value="${v}" style="--p:${p}%">
      <div class="ticks"><span>0,5</span><span>2,5</span><span>5</span><span>7,5</span><span>10 л</span></div>
      <div class="steprow"><button data-dv="-0.1">−</button><button data-dv="0.1">+</button></div>
      <div class="quick">${[1.0,1.4,1.5,1.6,2.0,2.4,2.5,3.0,3.5,4.4,5.0,6.2].map(x => `<button data-vol="${x}" class="${Math.abs(x - v) < .05 ? 'on' : ''}">${x.toFixed(1)}</button>`).join('')}</div>
    </div>`}
    <div class="lbl">Пробег</div>
    <div class="seg">${MILEAGE.map(([k, t]) => `<button class="${c.mileage === k ? 'on' : ''}" data-mil="${k}">${t}</button>`).join('')}</div>`,
    `<button class="btn" data-act="engine">Далее →</button>`);
}
const volHint = v => v < 1.2 ? 'Малолитражный' : v < 1.8 ? 'Компактный' : v < 2.6 ? 'Средний' : v < 3.6 ? 'Большой' : v < 5.5 ? 'Мощный V6–V8' : 'Огромный V8–V12';
function vChecks(step, list, sel, title, lead, next) {
  return shell(step, `<h1 class="h">${title}</h1><p class="lead">${lead}</p>
    <div class="checks">${list.map(s => `<button class="ck${sel.includes(s.id) ? ' on' : ''}" data-ck="${s.id}">${ico(s.icon, 'red', 44)}<div class="t"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></div><div class="box"></div></button>`).join('')}</div>`,
    `<button class="btn" data-act="${next}">${sel.length ? `Далее <span class="cnt">${sel.length}</span>` : 'Ничего из этого — далее'} →</button>`);
}
const vQEngine = () => vChecks('q-engine', window.ENGINE_SYMPTOMS, S.eng, 'Что беспокоит в двигателе?', 'Отметьте всё, что замечали. Можно несколько.', 'qeng');
const vQFuel = () => vChecks('q-fuel', window.FUEL_SYMPTOMS, S.fs, 'А что с топливом и тягой?', 'Расход, разгон, отклик педали, выхлоп', 'qfuel');

function vAnalyse() {
  const c = S.car;
  setTimeout(() => {
    const items = [...document.querySelectorAll('.anal-l div')], pct = document.querySelector('.scan .pct');
    items.forEach((d, i) => setTimeout(() => { d.classList.add('ok'); buzz(6); }, 520 * (i + 1)));
    const t0 = performance.now(), T = 2400;
    const tick = t => { const k = Math.min(1, (t - t0) / T); if (pct) pct.textContent = Math.round((1 - Math.pow(1 - k, 2.2)) * 100) + '%'; if (k < 1 && document.body.contains(pct)) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    setTimeout(() => { S.done = true; S.qty = { fuel:null, oil:null }; S.sel = { fuel:!isEl(), oil:true }; save(); go('#/result'); }, 520 * (items.length + 1) + 500);
  }, 50);
  return `<div class="anal"><div class="scan"><svg class="ring" viewBox="0 0 190 190"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b72"/><stop offset="1" stop-color="#a8121a"/></linearGradient></defs><circle class="trk" cx="95" cy="95" r="86" fill="none" stroke-width="6"/><circle class="prg" cx="95" cy="95" r="86" fill="none" stroke-width="6" stroke-linecap="round"/></svg><div class="orb"></div><div class="core">${ico('gear', 'red', 76)}</div><div class="pct">0%</div></div>
    <h1 class="h" style="font-size:26px;margin-top:20px">Подбираем корректоры</h1><p class="mu">${esc(c.brand)} ${esc(c.model)}${isEl() ? '' : ` · ${num(c.vol)} л`}</p>
    <div class="anal-l"><div>${ico('checklist', 'silver', 34)}Анализируем ваши ответы</div><div>${ico('oil', 'gold', 34)}Считаем дозу по объёму масла</div><div>${ico(isEl() ? 'gear' : 'pump', 'red', 34)}${isEl() ? 'Проверяем редуктор' : `Считаем бак — ≈${tankL()} л`}</div><div>${ico('shield', 'green', 34)}Собираем ваш комплект</div></div></div>`;
}

/* ---------------- result ---------------- */
function carCard(edit = true) {
  const c = S.car;
  return `<div class="res-car"><div class="lg">${logo(c.brandId, c.brand)}</div><div><b>${esc(c.brand)} ${esc(c.model)}</b><small>${FUELS[c.fuel]}${isEl() ? '' : ` · ${num(c.vol)} л`}${c.mileage ? ' · ' + MILEAGE.find(m => m[0] === c.mileage)[1] : ''}</small></div>${edit ? `<button class="ed" data-go="#/brand">Изменить</button>` : ''}</div>`;
}
function prodBlock(key, idx) {
  const p = P[key], t = totals();
  const rs = reasons(key);
  let calc, qty;
  if (key === 'fuel') {
    const f = t.f;
    qty = `${f.n} шприц${f.n === 1 ? '' : f.n < 5 ? 'а' : 'ей'} по 15 мл`;
    calc = `<div class="calc">
      <div class="r"><span>Объём бака (≈ по классу авто)</span><div class="stp"><button data-tank="-5">−</button><b>${tankL()} л</b><button data-tank="5">+</button></div></div>
      <div class="r"><span>Дозировка</span><b>${fuelDose()} мл на 10 л ${S.car.fuel === 'diesel' ? 'дизеля' : 'бензина'}</b></div>
      <div class="r"><span>На один полный бак</span><b>${num(f.perTank)} мл</b></div>
      <div class="r"><span>Шприцы по 15 мл</span><div class="stp"><button data-fq="-1">−</button><b>${f.n} шт</b><button data-fq="1">+</button></div></div>
      <div class="r"><span>Хватит на</span><b>≈${num(f.tanks)} бака · ${num(f.litres, 0)} л топлива</b></div>
    </div>
    <div class="hint">Стартовый комплект — на первые 3 заправки. Первые 3–5 раз после заливки дайте машине постоять 8–12 часов (лучше ночь), дальше — прямо при заправке.</div>`;
  } else {
    const o = t.o;
    qty = `${kitText(o.k)}${o.extra ? ` + ${o.extra}×12 мл` : ''}`;
    calc = `<div class="calc">
      ${isEl() ? '' : `<div class="r"><span>Сколько масла в вашем моторе — для расчёта дозы</span><div class="stp"><button data-oil="-0.5">−</button><b>${num(oilL())} л</b><button data-oil="0.5">+</button></div></div>`}
      ${hasGb() ? `<div class="r"><span>${isEl() ? 'Редуктор — для расчёта дозы' : 'КПП / редуктор — для расчёта дозы'}</span><div class="stp"><button data-gb="-0.5">−</button><b>${num(S.car.gbL || 2)} л</b><button data-gb="0.5">+</button></div></div>` : ''}
      <div class="r"><span>Нужно корректора (3 мл на 1 л)</span><b>${num(o.need)} мл</b></div>
      <div class="r"><span>Шприцы корректора</span><b>${kitText(o.k)}</b></div>
      <div class="r"><span>Доп. шприц 12 мл (второе авто, КПП)</span><div class="stp"><button data-oq="-1">−</button><b>${o.extra} шт</b><button data-oq="1">+</button></div></div>
    </div>
    <div class="hint">Корректор добавляется в масло, которое уже залито в двигатель — лучше за 100–300 км до плановой замены. 15–20 минут на холостых, повтор через 50–70 тыс. км.</div>`;
  }
  const pr = key === 'fuel' ? t.f.price : t.o.price;
  return `<div class="prod">
    <div class="prod-hd"><img src="${p.hero}" alt=""><span class="badge">${idx + 1} · ${key === 'oil' ? 'Двигатель и трение' : 'Топливо и сгорание'}</span></div>
    <div class="prod-in"><h3 class="h">${p.name}</h3><div class="mu" style="font-size:13px">${p.tagline}</div>
      <div class="lbl" style="margin-top:14px">Почему именно вам</div>
      <ul class="why">${rs.map(r => `<li>${ico(r.icon, 'red', 38)}<div>${r.t}${r.w ? `<span class="w">${glyph('warn')} ${esc(r.w)}</span>` : ''}</div></li>`).join('')}</ul>
      <div class="lbl">Что вы получите</div>
      <ul class="plus">${p.plus.map(x => S.car.fuel === 'diesel' ? x.replace('Всего около 13 ₽ на литр бензина', 'Всего около 10 ₽ на литр дизеля').replace('Можно заправлять 92-й вместо 95/98/100', 'Защита ТНВД от некачественной солярки') : x).map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="price"><div><small>${qty}</small><div class="v">${rub(pr)}</div></div><a class="red" style="font-weight:700;font-size:13px" href="#/p/${key}">О составе ›</a></div>
      <details class="calcd"><summary>Как мы посчитали количество</summary>${calc}</details>
    </div></div>`;
}
function whyBoth() {
  return `<div class="both">
    <h2 class="h">Почему нужны <span class="red">оба</span> корректора</h2>
    <p class="mu" style="font-size:13.5px;margin:6px 0 14px">Двигатель теряет энергию в двух местах: топливо сгорает не полностью, а часть мощности съедает трение. Один корректор закрывает только одну половину проблемы.</p>
    <div class="vs bad"><div class="vh">${glyph('x')} Только масляный, без топливного</div><ul>
      <li>Трение снизится, но топливо по-прежнему сгорает не полностью — сажа и смолы продолжают оседать на форсунках, кольцах и в ЦПГ</li>
      <li>Продукты неполного сгорания попадают в масло — защитный слой работает в грязной среде</li>
      <li>Плохое топливо (сера, смолы, микрочастицы) продолжает убивать форсунки, ТНВД и турбину — масляный корректор их не защищает</li>
      <li>Экономия топлива — только за счёт трения: 5–15% по наблюдениям, а не до 25%, как в комплексе</li>
    </ul></div>
    <div class="vs bad"><div class="vh">${glyph('x')} Только топливный, без масляного</div><ul>
      <li>Топливо горит полнее, но дополнительную энергию «съедают» механические потери на трение</li>
      <li>Шум, вибрации, стук гидрокомпенсаторов, угар масла — топливный корректор с ними не работает</li>
      <li>На трущихся парах не формируется защитный слой — износ двигателя идёт как прежде</li>
      <li>Не облегчается холодный пуск и не стабилизируется давление масла</li>
    </ul></div>
    <div class="vs good"><div class="vh">${glyph('check')} Масляный + топливный вместе</div><ul>
      <li>Чистое, полное сгорание + минимум трения — двигатель работает на полную</li>
      <li>Защищены и топливная система, и трущиеся пары</li>
      <li>Именно комплексное применение в испытаниях дало экономию топлива до 25%</li>
      <li>Тише, мягче, отзывчивее — эффект чувствуется сразу</li>
    </ul></div>
    <div class="fine">Результаты испытаний зависят от состояния двигателя и условий эксплуатации и не являются гарантией для каждого автомобиля.</div>
  </div>`;
}
function vResult() {
  const t = totals();
  const el = isEl();
  const nSel = S.eng.length + S.fs.length;
  return `<div class="ob" style="padding-bottom:0">
    <div class="ob-top"><button class="ob-back" data-go="#/q-fuel">${glyph('back')}</button><div style="flex:1;text-align:center"><img src="assets/img/logo.png" style="height:26px;margin:0 auto" alt=""></div><button class="ob-back" data-go="#/home" title="На главную">${glyph('home')}</button></div>
    <div class="ob-body" style="padding-top:12px">
      <h1 class="h" style="font-size:28px">Мы подобрали для вас</h1>
      ${el ? `<p class="lead">Масляный корректор BGT для редуктора вашего электромобиля</p>` : `<div class="duo"><div><img src="${P.oil.hero}" alt=""><b>Масляный корректор</b></div><i>+</i><div><img src="${P.fuel.hero}" alt=""><b>Топливный корректор</b></div></div>
      <p class="lead">${nSel ? `Комплект под ваш автомобиль с учётом ${nSel} ${nSel === 1 ? 'отмеченного пункта' : 'отмеченных пунктов'}` : 'Комплект для защиты вашего двигателя'}. Работают в паре: один — с трением, другой — с топливом.</p>`}
      ${carCard()}
      ${(el ? ['oil'] : ['oil', 'fuel']).map(prodBlock).join('')}
      ${el ? '' : whyBoth()}
      <div class="total"><div class="tr"><span class="mu">${el ? 'Итого' : 'Комплект: масляный + топливный'}</span><b>${rub(t.sum)}</b></div>
        <button class="btn" data-act="buy">${glyph('bolt')} Купить ${el ? '' : 'комплект '}в 1 клик</button></div>
    </div></div>`;
}

/* ---------------- buy sheet ---------------- */
function orderLines() {
  const t = totals(), L = [];
  if (t.useF) L.push([`Топливный корректор BGT — ${t.f.n} × 15 мл`, t.f.price]);
  if (t.useO) L.push([`Масляный корректор BGT — ${kitText(t.o.k)}${t.o.extra ? ` + ${t.o.extra}×12 мл` : ''} (${num(t.o.ml)} мл)`, t.o.price]);
  return { L, sum: t.sum };
}
const DELIV = [['pickup', 'Самовывоз', 'Москва, ул. Обручева 36 к 2'], ['courier', 'Курьер по Москве', 'в день обращения, при возможности'], ['cdek', 'СДЭК по России', 'отправка транспортной компанией']];
function orderText() {
  const { L, sum } = orderLines(), c = S.car, k = S.contact;
  const sy = [...window.ENGINE_SYMPTOMS.filter(s => S.eng.includes(s.id)), ...window.FUEL_SYMPTOMS.filter(s => S.fs.includes(s.id))].map(s => s.title);
  return [`Заказ из приложения BGT`, ``, ...L.map(([n, p]) => `• ${n} — ${rub(p)}`), `Итого: ${rub(sum)}`, ``,
    `Авто: ${c.brand} ${c.model}, ${FUELS[c.fuel]}${isEl() ? '' : `, ${num(c.vol)} л, масло ≈${num(oilL())} л`}`,
    sy.length ? `Беспокоит: ${sy.join(', ')}` : '',
    `Имя: ${k.name}`, `Телефон: ${k.phone}`, `Получение: ${DELIV.find(d => d[0] === k.deliv)[1]}${k.deliv === 'cdek' && k.city ? ', ' + k.city : ''}`, k.comment ? `Комментарий: ${k.comment}` : ''].filter(x => x !== '').join('\n');
}
function openBuy() {
  const { L, sum } = orderLines(); const k = S.contact;
  if (!sum) return toast('Выберите хотя бы один корректор');
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="sheet"><div class="grab"></div><h2 class="h">Купить в 1 клик</h2><div class="mu" style="font-size:13px">Менеджер свяжется с вами в течение 15 минут</div>
    <div class="osum">${L.map(([n, p]) => `<div><span>${esc(n)}</span><b>${rub(p)}</b></div>`).join('')}<div class="tt"><span>Итого</span><span>${rub(sum)}</span></div></div>
    <label class="fld"><span>Телефон *</span><input id="o-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" value="${esc(k.phone)}"></label>
    <label class="fld"><span>Имя</span><input id="o-name" autocomplete="given-name" placeholder="Как к вам обращаться" value="${esc(k.name)}"></label>
    <div class="fld"><span>Получение</span><div class="deliv">${DELIV.map(([id, t, s]) => `<button data-dl="${id}" class="${k.deliv === id ? 'on' : ''}"><i></i><div><b>${t}</b><small>${s}</small></div></button>`).join('')}</div></div>
    <label class="fld" id="o-cityw" ${k.deliv === 'cdek' ? '' : 'hidden'}><span>Город и пункт СДЭК</span><input id="o-city" placeholder="Город, адрес ПВЗ" value="${esc(k.city)}"></label>
    <div style="display:grid;gap:8px;margin-top:16px">
      <button class="btn" id="o-send">Оформить заказ · ${rub(sum)}</button>
      <a class="btn ghost sm" href="tel:${C.phone}">${glyph('phone')} Или позвонить: ${C.phoneView}</a>
    </div>
    <div class="fine" style="text-align:center">Нажимая кнопку, вы принимаете условия политики конфиденциальности</div></div>`;
  document.body.appendChild(ov);
  const $ = s => ov.querySelector(s);
  ov.addEventListener('click', e => {
    if (e.target === ov) return ov.remove();
    const d = e.target.closest('[data-dl]');
    if (d) { S.contact.deliv = d.dataset.dl; ov.querySelectorAll('[data-dl]').forEach(b => b.classList.toggle('on', b === d)); $('#o-cityw').hidden = S.contact.deliv !== 'cdek'; save(); }
  });
  const ph = $('#o-phone');
  ph.addEventListener('input', () => { let d = ph.value.replace(/\D/g, ''); if (d[0] === '8') d = '7' + d.slice(1); if (d && d[0] !== '7') d = '7' + d; d = d.slice(0, 11); let s = d ? '+7' : ''; if (d.length > 1) s += ' (' + d.slice(1, 4); if (d.length >= 4) s += ') ' + d.slice(4, 7); if (d.length >= 7) s += '-' + d.slice(7, 9); if (d.length >= 9) s += '-' + d.slice(9, 11); ph.value = s; });
  $('#o-send').onclick = async () => {
    S.contact.phone = ph.value.trim(); S.contact.name = $('#o-name').value.trim(); S.contact.city = $('#o-city').value.trim(); save();
    if (S.contact.phone.replace(/\D/g, '').length < 11) { ph.focus(); ph.style.borderColor = 'var(--red)'; return toast('Укажите телефон'); }
    const text = orderText();
    const payload = { text, car: S.car, engine: S.eng, fuel: S.fs, contact: S.contact, lines: orderLines(), at: new Date().toISOString() };
    let sent = false;
    if (C.orderEndpoint) { try { const r = await fetch(C.orderEndpoint, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(payload) }); sent = r.ok; } catch(e) {} }
    S.orders.unshift({ at: payload.at, sum: payload.lines.sum }); save();
    try { await navigator.clipboard.writeText(text); } catch(e) {}
    ov.querySelector('.sheet').innerHTML = `<div class="grab"></div><div class="done"><div class="ok">${glyph('check')}</div><h2 class="h">${sent ? 'Заказ принят!' : 'Заказ готов!'}</h2>
      <p class="mu" style="font-size:14px">${sent ? 'Менеджер BGT свяжется с вами в течение 15 минут.' : 'Текст заказа скопирован. Отправьте его менеджеру BGT — одно нажатие:'}</p>
      <div style="display:grid;gap:8px;margin-top:14px">
        <a class="btn tg" href="${C.telegramBuy}" target="_blank" rel="noopener">${glyph('send')} Отправить в Telegram</a>
        ${C.whatsapp ? `<a class="btn green" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
        <a class="btn ghost sm" href="sms:${C.phone}?&body=${encodeURIComponent(text)}">SMS на ${C.phoneView}</a>
        <a class="btn ghost sm" href="tel:${C.phone}">${glyph('phone')} Позвонить</a>
        <button class="btn ghost sm" data-close>Готово</button></div></div>`;
    ov.querySelector('[data-close]').onclick = () => ov.remove();
  };
}

/* ---------------- main app ---------------- */
const ICON = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  prod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3L14 8V3"/><path d="M7.5 14h9"/></svg>',
  cart:'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="15" height="14" rx="3"/><path d="m17 10 5-3v10l-5-3"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
};
function frame(tab, title, body) {
  return `<header class="top"><a href="#/home"><img src="assets/img/logo.png" alt="BGT"></a><div class="ttl"><b>${title}</b>Корректоры для масла и топлива</div><a class="ib red" href="tel:${C.phone}" aria-label="Позвонить">${glyph('phone')}</a></header>
  <main class="page">${body}<div class="foot"><img src="assets/img/logo.png" alt=""><div>BGT · Центр авторестайлинга BGT Workshop</div><div>${C.address} · ${C.hours}</div></div></main>
  <nav class="tabs">
    <a href="#/home" class="${tab === 'home' ? 'on' : ''}">${ICON.home}Главная</a>
    <a href="#/products" class="${tab === 'products' ? 'on' : ''}">${ICON.prod}Корректоры</a>
    <a href="#/result" class="buy"><span>${ICON.cart}</span>Мой подбор</a>
    <a href="#/videos" class="${tab === 'videos' ? 'on' : ''}">${ICON.video}Видео</a>
    <a href="#/contacts" class="${tab === 'contacts' ? 'on' : ''}">${ICON.info}Контакты</a>
  </nav>`;
}
const vcard = id => { const v = window.VIDEOS.find(x => x.id === id); return `<button class="vcard" style="text-align:left" data-yt="${id}"${v.v ? ' data-vert="1"' : ''}><div class="vthumb${v.v ? ' v' : ''}"><img src="${ytThumb(id)}" alt="" loading="lazy"><span class="tag">${v.tag}</span><div class="play"><i></i></div></div><b>${esc(v.title)}</b><small>${esc(v.sub)}</small></button>`; };
function howto(which = 'fuel') {
  const fuel = `<ol class="steps"><li>Залейте корректор в бак: <b>4 мл на 10 л бензина</b> или <b>3 мл на 10 л дизеля</b> (шприц 15 мл ≈ 37 л бензина / 50 л дизеля)</li><li><b>Первые 3–5 заправок</b> — дайте активатору 8–12 часов, лучше оставить машину на ночь</li><li>Дальше — заливайте прямо во время заправки и сразу езжайте</li></ol>`;
  const oil = `<ol class="steps"><li>В чистую ёмкость налейте <b>до 200 мл масла</b></li><li>Добавьте корректор из шприца — <b>3 мл на 1 л</b> масла в системе</li><li>Перемешайте и залейте в масляную горловину</li><li>Запустите двигатель на <b>15–20 минут</b> на холостом ходу</li><li>Идеально — за 100–300 км до плановой замены масла</li></ol>`;
  return `<div class="htabs"><button class="${which === 'fuel' ? 'on' : ''}" data-how="fuel">Топливный</button><button class="${which === 'oil' ? 'on' : ''}" data-how="oil">Масляный</button></div><div id="howb">${which === 'fuel' ? fuel : oil}</div>`;
}
function vHome() {
  const c = S.car, t = totals();
  const my = S.done ? `<div class="mycar"><div class="l1"><div class="lg">${logo(c.brandId, c.brand)}</div><div><small>Мой автомобиль</small><h3 class="h">${esc(c.brand)} ${esc(c.model)}</h3><div class="mu" style="font-size:12.5px">${FUELS[c.fuel]}${isEl() ? '' : ` · ${num(c.vol)} л · масло ≈${num(oilL())} л`}</div></div></div>
    <div class="kit">${t.useF ? `<div><b>Топливный</b>${t.f.n} × 15 мл</div>` : ''}${t.useO ? `<div><b>Масляный</b>${kitText(t.o.k)}</div>` : ''}<div><b>${rub(t.sum)}</b>итого</div></div>
    <div class="acts"><button class="btn sm" data-act="buy">${glyph('bolt')} Купить в 1 клик</button><a class="btn ghost sm" style="width:auto;padding:0 14px" href="#/result">Подбор</a></div>
    <div style="text-align:center;margin-top:10px"><a href="#/brand" class="mu" style="font-size:12.5px">${glyph('refresh')} Пройти подбор заново / другое авто</a></div></div>`
    : `<div class="mycar"><h3 class="h">Подберите корректор для своего авто</h3><p class="mu" style="font-size:13px">1 минута: марка, двигатель, что беспокоит — и готовый комплект с ценой</p><button class="btn sm" data-go="#/brand">Начать подбор →</button></div>`;
  return frame('home', 'BGT', `${my}
    <div class="sec"><h2 class="h">Наши корректоры</h2><a href="#/products">Все ›</a></div>
    <div class="pcards">${['fuel', 'oil'].map(k => `<a class="pcard" href="#/p/${k}"><img src="${P[k].hero}" alt=""><div><b>${P[k].short}<br>корректор</b><small>${P[k].tagline}</small><div class="pr">${k === 'fuel' ? 'от 500 ₽ · 15 мл' : '160 ₽/мл · 12/18 мл'}</div></div></a>`).join('')}</div>
    <div class="sec"><h2 class="h">Видео</h2><a href="#/videos">Все ›</a></div>
    <div class="hscroll">${window.VIDEOS.slice(0, 5).map(v => vcard(v.id)).join('')}</div>
    <div class="sec"><h2 class="h">Результаты испытаний</h2></div>
    <div class="stats"><div class="stat"><b class="red">до 25%</b><span>экономия топлива — комплексный эффект в испытаниях</span></div><div class="stat"><b>+7,8%</b><span>крутящий момент на стенде после масляного корректора</span></div><div class="stat"><b>−7–8%</b><span>расход на двух собственных авто BGT</span></div><div class="stat"><b>~30%</b><span>экономия у клиента на Kia Carnival</span></div></div>
    <div class="fine">Результаты конкретных испытаний и наблюдений, а не гарантированный эффект для каждого автомобиля.</div>
    <div class="card" style="margin-top:12px;padding:12px"><b style="font-size:14px">Сравнение на машине трения</b><table class="tbl"><tr><th>Состав</th><th>Износ ролика, мг</th><th>Износ пластины, мг</th><th>Коэф. трения</th></tr>${window.FRICTION_TEST.map((r, i, a) => `<tr class="${i === a.length - 1 ? 'me' : ''}">${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>
    <div class="sec"><h2 class="h">Как применять</h2></div>${howto()}
    <div class="sec"><h2 class="h">Масло или топливо?</h2></div>
    <div class="effects"><div><b>Масляный</b><span>Добавляется в масло. Работает в зоне трения двигателя, КПП, редуктора.</span></div><div><b>Топливный</b><span>Добавляется в топливо. Улучшает сгорание и защищает топливную систему.</span></div></div>
    <div class="fine">Для комплексного подхода оба продукта применяются на одной машине — каждый строго по назначению.</div>
    <div class="sec"><h2 class="h">Акции</h2></div>
    <div class="hscroll">${window.PROMOS.map(p => `<div class="promo"><img src="${p.img}" alt="${esc(p.title)}" data-zoom></div>`).join('')}</div>
    <div class="sec"><h2 class="h">Не только легковые</h2></div>
    <div class="chips">${['Грузовики','Автобусы','Мотоциклы','Тракторы и комбайны','Спецтехника','Катера и суда','Тепловозы','Дизель-генераторы','Компрессоры','Станки','Садовая техника'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="card" style="margin-top:12px"><b>Автопаркам и компаниям</b><p class="mu" style="font-size:13px;margin:6px 0 10px">Таксопарки, грузовые и автобусные парки, агро, стройка, судовладельцы. Снижение потерь даже на несколько процентов заметно влияет на расходы парка. Готовы к индивидуальным программам испытаний — в т.ч. с нужным вам испытательным центром.</p><a class="btn ghost sm" href="tel:${C.phone}">Обсудить испытания</a></div>
    <div class="sec"><h2 class="h">Сертификаты</h2><a href="#/docs">Все ›</a></div>
    <div class="hscroll">${window.DOCS.filter(d => d.img).map(d => `<img src="${d.img}" style="height:170px;width:auto;border-radius:12px" data-zoom alt="${esc(d.title)}">`).join('')}</div>
    <div class="sec"><h2 class="h">Мы в соцсетях</h2></div>${socials()}
    <div class="sec"><h2 class="h">О компании</h2><a href="#/about">Подробнее ›</a></div>
    <div class="stats">${window.ABOUT.facts.map(([a, b]) => `<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`);
}
const socials = () => `<div class="soc">${window.SOCIAL.map(s => `<a href="${s.url}" target="_blank" rel="noopener"><div class="si ${s.id}">${glyph({ yt:'youtube', tg:'send', dzen:'dzen', d2:'d2' }[s.id])}</div><div><b>${s.name}</b><small>${s.sub}</small></div></a>`).join('')}</div>`;
function vProducts() {
  return frame('products', 'Корректоры', `<h1 class="h" style="font-size:28px">Триботехнические составы BGT</h1>
    <p class="mu" style="font-size:14px">Собственная линейка специализированных Нано составов для работы с топливом, моторными и трансмиссионными маслами. Применяются для защиты механизмов, улучшения работы трущихся пар и снижения негативного воздействия топлива — в легковой, грузовой, коммерческой, специальной, сельскохозяйственной, железнодорожной, водной и промышленной технике.</p>
    ${['fuel', 'oil'].map(k => `<a class="prod" style="display:block" href="#/p/${k}"><div class="prod-hd"><img src="${P[k].hero}" alt=""></div><div class="prod-in"><h3 class="h">${P[k].name}</h3><div class="mu" style="font-size:13px">${P[k].tagline}</div><div class="bul">${P[k].bullets.map(b => `<span>${b}</span>`).join('')}</div><div class="btn sm ghost">Подробнее →</div></div></a>`).join('')}
    <div class="sec"><h2 class="h">Калькулятор</h2></div>${calcWidget()}
    <div class="sec"><h2 class="h">Документы</h2><a href="#/docs">Все ›</a></div>${window.DOCS.slice(0, 3).map(docRow).join('')}`);
}
function calcWidget() {
  return `<div class="card"><div class="htabs"><button class="on" data-cw="fuel">Топливо</button><button data-cw="oil">Масло</button></div>
    <div id="cwb">${cwBody('fuel')}</div></div>`;
}
function cwBody(k, v) {
  if (k === 'fuel') {
    v = v || { l:50, t:'petrol' };
    const d = v.t === 'diesel' ? C.dose.diesel : v.t === 'kerosene' ? C.dose.kerosene : C.dose.petrol, ml = v.l * d / 10;
    return `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['petrol','Бензин'],['diesel','Дизель'],['kerosene','Керосин']].map(([a, b]) => `<button class="${v.t === a ? 'on' : ''}" data-cwt="${a}">${b}</button>`).join('')}</div>
      <div class="volbox" style="margin-top:10px"><div class="volbig">${v.l}<small>л топлива</small></div><input type="range" min="10" max="200" step="5" value="${v.l}" data-cwl style="--p:${(v.l - 10) / 190 * 100}%"></div>
      <div class="calc" style="margin-top:10px"><div class="r"><span>Корректора</span><b>${num(ml)} мл</b></div><div class="r"><span>Стоимость (33,4 ₽/мл)</span><b>${rub(ml * C.prices.fuelPerMl)}</b></div><div class="r"><span>На 1 литр</span><b>${num(d / 10 * C.prices.fuelPerMl)} ₽</b></div></div>`;
  }
  v = v || { l:5 };
  const ml = v.l * 3, kk = kit(ml);
  return `<div class="volbox"><div class="volbig">${num(v.l)}<small>л масла</small></div><input type="range" min="1" max="20" step="0.5" value="${v.l}" data-cwo style="--p:${(v.l - 1) / 19 * 100}%"></div>
    <div class="calc" style="margin-top:10px"><div class="r"><span>Корректора (3 мл/л)</span><b>${num(ml)} мл</b></div><div class="r"><span>По цене 160 ₽/мл</span><b>${rub(ml * C.prices.oilPerMl)}</b></div><div class="r"><span>Шприцы</span><b>${kitText(kk)} · ${rub(kk.t * C.prices.oilPerMl)}</b></div></div>`;
}
function vProduct(k) {
  const p = P[k]; if (!p) return vHome();
  return frame('products', p.short + ' корректор', `<div class="phero"><img src="${p.hero}" alt=""></div>
    <div class="ptitle"><h1 class="h">${p.name}</h1><p class="mu" style="margin:6px 0 0">${p.tagline}</p></div>
    <div class="bul">${p.bullets.map(b => `<span>${b}</span>`).join('')}</div>
    <button class="btn" data-act="${S.done ? 'buy' : 'start'}">${S.done ? glyph('bolt') + ' Купить в 1 клик' : 'Подобрать для моего авто'}</button>
    <div class="sec"><h2 class="h">Инфографика</h2></div>
    <div class="gal">${p.gallery.map(g => `<img src="${g}" alt="" data-zoom loading="lazy">`).join('')}</div>
    <div class="sec"><h2 class="h">Всё о составе</h2></div>
    ${p.sections.map((s, i) => `<details class="acc"${i < 1 ? ' open' : ''}><summary>${s.h}</summary><div class="ab">${s.html}</div></details>`).join('')}
    <div class="sec"><h2 class="h">Видео</h2></div><div class="hscroll">${p.videos.map(vcard).join('')}</div>
    ${p.faq ? `<div class="sec"><h2 class="h">Частые вопросы</h2></div>${p.faq.map(([q, a]) => `<details class="acc"><summary>${q}</summary><div class="ab"><p>${a}</p></div></details>`).join('')}` : ''}
    <div class="sec"><h2 class="h">Сертификат</h2></div>${window.DOCS.filter(d => d.sub.includes(k === 'fuel' ? 'Топлив' : 'Масл')).map(docRow).join('')}
    <div style="margin-top:16px"><a class="btn ghost" href="#/p/${k === 'fuel' ? 'oil' : 'fuel'}">${k === 'fuel' ? 'Масляный' : 'Топливный'} корректор →</a></div>`);
}
const docRow = d => `<a class="doc" href="${d.file || d.img}" ${d.file ? 'target="_blank" rel="noopener"' : 'data-zoomsrc="' + d.img + '"'}><div class="th">${d.img ? `<img src="${d.img}" alt="">` : 'PDF'}</div><div><b>${esc(d.title)}</b><small>${esc(d.sub)}</small></div></a>`;
function vVideos() {
  return frame('videos', 'Видео', `<div class="vid vt" data-yt="${window.VIDEOS[0].id}" data-vert="1"><img src="${ytThumb(window.VIDEOS[0].id)}" alt=""><div class="play"><i></i></div><div class="cap">${glyph('star')} Самое популярное: ${window.VIDEOS[0].title}</div></div>
    <div class="sec"><h2 class="h">Корректоры BGT</h2></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${window.VIDEOS.map(v => vcard(v.id).replace('class="vcard"', 'class="vcard" style="width:auto"')).join('')}</div>
    <div class="sec"><h2 class="h">YouTube-канал</h2></div>
    <a class="card" style="display:flex;gap:12px;align-items:center" href="https://www.youtube.com/c/BGTWorkshopChannel" target="_blank" rel="noopener"><div class="si yt" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:20px;background:#ff0033">${glyph('play')}</div><div><b>BGT Workshop Channel</b><div class="mu" style="font-size:12.5px">Проекты, тюнинг, тесты — подписывайтесь</div></div></a>
    <div class="sec"><h2 class="h">Нам доверяют</h2></div>
    <div class="hscroll">${window.STAR_VIDEOS.map(v => `<button class="vcard" style="text-align:left" data-yt="${v.yt}"><div class="vthumb"><img src="https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg" alt="" loading="lazy"><div class="play"><i></i></div></div><b>${esc(v.title)}</b></button>`).join('')}</div>
    <div class="sec"><h2 class="h">Соцсети</h2></div>${socials()}`);
}
function vContacts() {
  return frame('contacts', 'Контакты', `<h1 class="h" style="font-size:28px">Где купить</h1>
    <p class="mu" style="font-size:14px">Купить корректоры в Москве можно в Центре авторестайлинга BGT: здесь рассчитают количество для вашего двигателя или агрегата и проконсультируют по применению. Доставка по Москве — курьером в день обращения (при возможности), по России — СДЭК.</p>
    <div class="ct">
      <a href="tel:${C.phone}">${ico('phone','red',40)}<div><b>${C.phoneView}</b><small>Звонок / заказ корректоров</small></div></a>
      <a href="tel:${C.phoneFree}">${ico('phone','silver',40)}<div><b>${C.phoneFreeView}</b><small>Бесплатно по России</small></div></a>
      <a href="${C.telegramBuy}" target="_blank" rel="noopener">${ico('send','blue',40)}<div><b>Купить в Telegram</b><small>t.me/BGT_workshop</small></div></a>
      <a href="${C.mapUrl}" target="_blank" rel="noopener">${ico('pin','red',40)}<div><b>${C.address}</b><small>Установочный центр · открыть в Яндекс Картах</small></div></a>
      <div>${ico('clock','silver',40)}<div><b>${C.hours}</b><small>График работы</small></div></div>
      <a href="mailto:${C.email}">${ico('mail','silver',40)}<div><b>${C.email}</b><small>Почта</small></div></a>
      <a href="${C.reviewsUrl}" target="_blank" rel="noopener">${ico('star','gold',40)}<div><b>Оставить отзыв</b><small>Яндекс Карты</small></div></a>
    </div>
    <div class="sec"><h2 class="h">Соцсети</h2></div>${socials()}
    <div class="sec"><h2 class="h">Филиалы</h2><a href="#/about">О компании ›</a></div>
    <div class="card"><div class="branches">${window.BRANCHES.map(([a, b]) => `<div><b>${a}</b><span class="mu">${b}</span></div>`).join('')}</div></div>
    <div class="sec"><h2 class="h">Документы</h2><a href="#/docs">Все ›</a></div>${window.DOCS.slice(0, 2).map(docRow).join('')}
    <div style="margin-top:20px"><button class="btn ghost sm" data-act="reset">Сбросить подбор и начать с приветствия</button></div>`);
}
function vDocs() {
  return frame('products', 'Документы', `<h1 class="h" style="font-size:28px">Сертификаты и протоколы испытаний</h1><p class="mu" style="font-size:14px">Сертификаты соответствия, отчёт по индицированию главных двигателей т/х «ALICE», дополнение к протоколу испытания и заключение с выводами.</p>${window.DOCS.map(docRow).join('')}`);
}
function vAbout() {
  const A = window.ABOUT;
  return frame('contacts', 'О компании', `<img src="assets/img/logo.png" style="width:140px;margin:6px auto 14px" alt="BGT">
    <h1 class="h" style="font-size:26px;text-align:center">Центр авторестайлинга BGT</h1>
    <p class="mu" style="text-align:center;font-size:14px">В Москве и в 26 филиалах по России и СНГ. С реальной гарантией. Опыт работы более 15 лет.</p>
    <div class="stats" style="margin-top:14px">${A.facts.map(([a, b]) => `<div class="stat"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    <div class="sec"><h2 class="h">Преимущества</h2></div>
    <div class="effects">${A.advantages.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    <div class="sec"><h2 class="h">Услуги центра</h2></div><div class="svc">${A.services.map(s => `<span>${s}</span>`).join('')}</div>
    <div class="sec"><h2 class="h">Филиалы</h2></div><div class="card"><div class="branches">${window.BRANCHES.map(([a, b]) => `<div><b>${a}</b><span class="mu">${b}</span></div>`).join('')}</div></div>
    <div class="sec"><h2 class="h">Акции</h2></div><div class="hscroll">${window.PROMOS.map(p => `<div class="promo"><img src="${p.img}" alt="" data-zoom></div>`).join('')}</div>`);
}

/* ---------------- router ---------------- */
function render() {
  const h = location.hash.replace(/^#\/?/, '') || (S.done ? 'home' : 'welcome');
  const [r, a] = h.split('/');
  const V = { welcome:vWelcome, brand:vBrand, model:vModel, engine:vEngine, 'q-engine':vQEngine, 'q-fuel':vQFuel, analyse:vAnalyse,
    result: () => S.done ? vResult() : vWelcome(), home:vHome, products:vProducts, p: () => vProduct(a), videos:vVideos, contacts:vContacts, docs:vDocs, about:vAbout };
  const y = r === lastRoute ? window.scrollY : 0;
  $app.classList.toggle('still', r === lastRoute);
  $app.innerHTML = (V[r] || vHome)();
  window.scrollTo(0, y);
  lastRoute = r;
  bindDynamic();
  fx();
}
let lastRoute = '';
function rerenderKeep() { const y = window.scrollY; $app.classList.add('still'); $app.innerHTML = ({ result:vResult, engine:vEngine })[lastRoute](); window.scrollTo(0, y); bindDynamic(); fx(true); }

function bindDynamic() {
  const bq = document.getElementById('bq');
  if (bq) bq.oninput = () => { brandQ = bq.value; document.getElementById('blist').innerHTML = brandList(brandQ); };
  const mq = document.getElementById('mq');
  if (mq) mq.oninput = () => { modelQ = mq.value; const y = mq.selectionStart; render(); const n = document.getElementById('mq'); n.focus(); n.setSelectionRange(y, y); };
  const vol = document.getElementById('vol');
  if (vol) vol.oninput = () => setVol(+vol.value, false);
  document.querySelectorAll('[data-cwl],[data-cwo]').forEach(bindCw);
}
function bindCw(inp) {
  inp.oninput = () => {
    const box = document.getElementById('cwb');
    if (inp.dataset.cwl !== undefined) { const t = box.querySelector('[data-cwt].on').dataset.cwt; box.innerHTML = cwBody('fuel', { l:+inp.value, t }); }
    else box.innerHTML = cwBody('oil', { l:+inp.value });
    const n = box.querySelector('input[type=range]'); bindCw(n); n.focus();
  };
}
function setVol(v, full = true) {
  v = Math.min(10, Math.max(0.5, Math.round(v * 10) / 10));
  S.car.vol = v; S.car.oilL = null; S.car.tankL = null; save();
  if (full) return rerenderKeep();
  document.getElementById('vv').textContent = v.toFixed(1);
  document.getElementById('vs').textContent = volHint(v);
  const r = document.getElementById('vol'); r.style.setProperty('--p', ((v - 0.5) / 9.5 * 100) + '%');
  document.querySelectorAll('[data-vol]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.vol - v) < .05));
}


/* ---------------- premium FX ---------------- */
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} };
let io;
function fx(still) {
  // stagger
  document.querySelectorAll('.tiles,.mtiles,.checks,.plus,.why,.stats,.effects,.wl-points,.pcards,.list,.ct,.soc,.dose,.steps,.branches').forEach(g => {
    g.classList.add('stg'); [...g.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 14)));
  });
  // reveal on scroll
  if (io) io.disconnect();
  if (!still && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.page > *, .ob-body > .prod, .ob-body > .both, .ob-body > .card').forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight * .9) return;
      el.classList.add('rv'); io.observe(el);
    });
  }
  // count-up numbers
  if (!still) document.querySelectorAll('.price .v, .total .tr b, .mycar .kit b:last-child').forEach(el => {
    const m = el.textContent.match(/^([\d\s ]+)\s?₽$/); if (!m) return;
    const target = +m[1].replace(/\D/g, ''), t0 = performance.now(), T = 1100;
    const step = t => { const k = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - k, 3); el.textContent = rub(target * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('.tile,.mtile,.ck,.row,.btn,.pcard,.doc,.soc a,.ct a,.bcell,.seg button,.quick button,.deliv button'); if (!t) return;
  const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  t.appendChild(s); setTimeout(() => s.remove(), 650); buzz(5);
}, { passive: true });

/* ---------------- media overlays ---------------- */
function zoom(src) { const d = document.createElement('div'); d.className = 'lb'; d.innerHTML = `<img src="${src}" alt=""><button class="x">${glyph('x')}</button>`; d.onclick = () => d.remove(); document.body.appendChild(d); }
function playYT(id, vert) {
  const d = document.createElement('div'); d.className = 'vm' + (vert ? ' vert' : '');
  d.innerHTML = `<button class="x">${glyph('x')}</button><div class="fr"><iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe></div><div class="ext"><a class="red" href="https://youtu.be/${id}" target="_blank" rel="noopener">Открыть на YouTube</a></div>`;
  d.querySelector('.x').onclick = () => d.remove(); document.body.appendChild(d);
}

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-zoom],[data-yt],[data-otype],[data-zoomsrc]'); if (!t) return;
  const d = t.dataset;
  if (d.go) { e.preventDefault(); return go(d.go); }
  if (d.zoom !== undefined) return zoom(t.src);
  if (d.zoomsrc) { e.preventDefault(); return zoom(d.zoomsrc); }
  if (d.yt) return playYT(d.yt, d.vert);
  if (t.id === 'wv' || t.closest('#wv')) return;
  if (d.brand) {
    if (d.brand === OTHER) { S.car = Object.assign(S.car, { brandId:OTHER, brand:'Другая техника', model:'', cls:'' }); }
    else { const b = BY_ID[d.brand]; if (S.car.brandId !== b[0]) S.car.model = ''; Object.assign(S.car, { brandId:b[0], brand:b[1] }); }
    modelQ = ''; save(); return go('#/model');
  }
  if (d.pick) { const b = BY_ID[d.pick]; Object.assign(S.car, { brandId:b[0], brand:b[1] }); }
  if (d.model) { Object.assign(S.car, { model:d.model, cls:d.cls || '', oilL:null, tankL:null }); save(); return go('#/engine'); }
  if (d.otype) { const i = document.getElementById('omodel'); i.value = (i.value ? i.value + ' ' : '') ; i.placeholder = d.otype + ': марка и модель'; S.car.cls = ''; S.car.brand = d.otype; i.focus(); return; }
  if (d.fuel) { S.car.fuel = d.fuel; S.car.oilL = null; save(); return rerenderKeep(); }
  if (d.mil) { S.car.mileage = d.mil; save(); return rerenderKeep(); }
  if (d.vol) return setVol(+d.vol);
  if (d.dv) return setVol(S.car.vol + +d.dv);
  if (d.ck) {
    const step = lastRoute === 'q-engine' ? S.eng : S.fs, i = step.indexOf(d.ck);
    if (i >= 0) step.splice(i, 1); else step.push(d.ck);
    if (d.ck === 'protect' && i < 0) S.eng = S.eng.filter(x => x === 'protect');
    if (d.ck !== 'protect' && step === S.eng) S.eng = S.eng.filter(x => x !== 'protect');
    save(); return updChecks();
  }
  if (d.tank) { S.car.tankL = Math.min(400, Math.max(10, tankL() + +d.tank)); S.qty.fuel = null; save(); return rerenderKeep(); }
  if (d.oil) { S.car.oilL = Math.min(60, Math.max(1, oilL() + +d.oil)); save(); return rerenderKeep(); }
  if (d.gb) { S.car.gbL = Math.min(20, Math.max(0.5, (S.car.gbL || 2) + +d.gb)); save(); return rerenderKeep(); }
  if (d.fq) { S.qty.fuel = Math.max(1, fuelCalc().n + +d.fq); save(); return rerenderKeep(); }
  if (d.oq) { S.qty.oil = Math.max(0, (S.qty.oil || 0) + +d.oq); save(); return rerenderKeep(); }
  if (d.how) { document.querySelector('.htabs [data-how].on')?.classList.remove('on'); t.classList.add('on'); const tmp = document.createElement('div'); tmp.innerHTML = howto(d.how); document.getElementById('howb').innerHTML = tmp.querySelector('#howb').innerHTML; return; }
  if (d.cw) { t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); document.getElementById('cwb').innerHTML = cwBody(d.cw); document.querySelectorAll('[data-cwl],[data-cwo]').forEach(bindCw); return; }
  if (d.cwt) { const l = +document.querySelector('[data-cwl]').value; document.getElementById('cwb').innerHTML = cwBody('fuel', { l, t:d.cwt }); document.querySelectorAll('[data-cwl]').forEach(bindCw); return; }
  const a = d.act; if (!a) return;
  if (a === 'back') return history.length > 1 ? history.back() : go('#/welcome');
  if (a === 'mcustom') { const v = document.getElementById('mcustom').value.trim(); if (!v) return toast('Впишите модель'); S.car.model = v; S.car.cls = ''; save(); return go('#/engine'); }
  if (a === 'omodel') { const v = document.getElementById('omodel').value.trim(); if (!v) return toast('Впишите марку и модель'); S.car.model = v; save(); return go('#/engine'); }
  if (a === 'engine') { if (!S.car.mileage) S.car.mileage = 'mid'; save(); return go('#/q-engine'); }
  if (a === 'qeng') return go(isEl() ? '#/analyse' : '#/q-fuel');
  if (a === 'qfuel') return go('#/analyse');
  if (a === 'buy') return openBuy();
  if (a === 'start') return go('#/brand');
  if (a === 'reset') { if (confirm('Сбросить подбор?')) { localStorage.removeItem(KEY); S = def(); go('#/welcome'); } return; }
});
function updChecks() {
  const sel = lastRoute === 'q-engine' ? S.eng : S.fs;
  document.querySelectorAll('[data-ck]').forEach(b => b.classList.toggle('on', sel.includes(b.dataset.ck)));
  const btn = document.querySelector('.ob-foot .btn');
  if (btn) btn.innerHTML = sel.length ? `Далее <span class="cnt">${sel.length}</span> →` : 'Ничего из этого — далее →';
}
document.addEventListener('change', e => {
  const k = e.target.dataset.sel; if (!k) return;
  S.sel[k] = e.target.checked; save(); rerenderKeep();
});
document.addEventListener('click', e => {
  const w = e.target.closest('#wv'); if (!w) return;
  const f = w.querySelector('iframe'); if (!f) return;
  const cmd = (func, args = []) => f.contentWindow.postMessage(JSON.stringify({ event:'command', func, args }), '*');
  if (!w.classList.contains('sound')) { cmd('unMute'); cmd('setVolume', [100]); cmd('playVideo'); w.classList.add('sound'); w.classList.remove('paused'); }
  else if (w.classList.toggle('paused')) cmd('pauseVideo'); else cmd('playVideo');
});
window.addEventListener('hashchange', () => { document.querySelectorAll('.ov,.lb,.vm').forEach(x => x.remove()); render(); });
/* ---------------- установка на экран «Домой» (iPhone + Android): на весь экран, без панелей браузера ---------------- */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(navigator.userAgent);
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; const b = document.querySelector('.instbar .ibtn'); if (b) b.textContent = 'Установить'; });
window.addEventListener('appinstalled', () => { document.querySelector('.instbar')?.remove(); document.querySelector('.ov.gd')?.remove(); toast('Готово! BGT на главном экране'); });
function showInstallBar() {
  if (!(isIOS() || isAndroid()) || isStandalone() || sessionStorage.getItem('bgt.inst.x') || document.querySelector('.instbar')) return;
  const d = document.createElement('div'); d.className = 'instbar';
  d.innerHTML = `<div class="ii"><img src="assets/icons/icon-192.png" alt=""></div><div class="it"><b>Откройте как приложение</b><small>На весь экран, без панелей браузера</small></div><button class="ibtn" data-inst>${deferredPrompt ? 'Установить' : 'Как?'}</button><button class="ix" data-instx aria-label="Закрыть">${glyph('x')}</button>`;
  document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on'));
}
const GUIDE = {
  ios: { bar: 'Safari', caps: ['Нажмите <b>«Поделиться»</b> на панели Safari', 'Выберите <b>«На экран „Домой“»</b> и нажмите <b>«Добавить»</b>', 'Готово! Открывайте <b>BGT</b> с рабочего стола — на весь экран'], item: 'На экран «Домой»', others: ['Скопировать', 'Добавить в «Избранное»', 'Добавить закладку'] },
  android: { bar: 'браузера', caps: ['Нажмите <b>меню ⋮</b> в правом верхнем углу браузера', 'Выберите <b>«Установить приложение»</b> или <b>«Добавить на гл. экран»</b>', 'Готово! Открывайте <b>BGT</b> с главного экрана — на весь экран'], item: 'Установить приложение', others: ['Новая вкладка', 'Закладки', 'Поделиться…'] }
};
function guide() {
  const os = isIOS() ? 'ios' : 'android', G = GUIDE[os];
  document.querySelector('.instbar')?.classList.remove('on');
  const apps = Array.from({ length: 11 }, (_, i) => `<i style="--h:${(i * 37) % 360}"></i>`).join('');
  const scene0 = os === 'ios'
    ? `<div class="pagefake"><span></span><span></span><span></span></div><div class="sbar"><span>${glyph('back')}</span><span class="dim">${glyph('back')}</span><span class="hl">${glyph('share')}<em class="tap"></em></span><span>${glyph('doc')}</span><span>${glyph('addsq')}</span></div>`
    : `<div class="abar"><span class="url">${glyph('home')}<i>arondrotsild-lab.github.io/bgt</i></span><span class="hl">${glyph('dots', 'vdots')}<em class="tap"></em></span></div><div class="pagefake a"><span></span><span></span><span></span></div>`;
  const scene1 = os === 'ios'
    ? `<div class="ssheet"><div class="shd"><img src="assets/icons/icon-192.png" alt=""><div><b>BGT — корректоры</b><small>arondrotsild-lab.github.io</small></div></div>${G.others.slice(0, 2).map(x => `<div class="srow">${x}</div>`).join('')}<div class="srow hl"><span>${G.item}</span>${glyph('addsq')}<em class="tap"></em></div><div class="srow">${G.others[2]}</div></div>`
    : `<div class="amenu">${G.others.map(x => `<div class="srow">${x}</div>`).join('')}<div class="srow hl"><span>${G.item}</span>${glyph('addsq')}<em class="tap"></em></div><div class="srow">Настройки</div></div>`;
  const ov = document.createElement('div'); ov.className = 'ov gd';
  ov.innerHTML = `<div class="sheet guide"><div class="grab"></div>
    <h2 class="h" style="text-align:center">BGT — как приложение</h2>
    <p class="mu" style="text-align:center;font-size:13px;margin:4px 0 14px">Без адресной строки и кнопок ${G.bar}. Займёт 5 секунд</p>
    <div class="gstage ${os}" data-s="0"><div class="gsc s0">${scene0}</div><div class="gsc s1">${scene1}</div>
      <div class="gsc s2"><div class="home">${apps}<div class="bgt"><img src="assets/icons/icon-192.png" alt=""><small>BGT</small></div></div></div></div>
    <div class="gcap" id="gcap"><span class="gn">1</span><div>${G.caps[0]}</div></div>
    <div class="gdots"><i class="on"></i><i></i><i></i></div>
    <button class="btn" style="margin-top:14px" data-close>Понятно</button></div>`;
  document.body.appendChild(ov);
  const st = ov.querySelector('.gstage'), cap = ov.querySelector('#gcap'), dots = ov.querySelectorAll('.gdots i');
  let k = 0;
  const show = n => { k = n; st.dataset.s = n; cap.innerHTML = `<span class="gn">${n + 1}</span><div>${G.caps[n]}</div>`; cap.classList.remove('sw'); void cap.offsetWidth; cap.classList.add('sw'); dots.forEach((d, i) => d.classList.toggle('on', i === n)); };
  const timer = setInterval(() => show((k + 1) % 3), 3000);
  dots.forEach((d, i) => d.onclick = () => show(i));
  const close = () => { clearInterval(timer); ov.remove(); document.querySelector('.instbar')?.classList.add('on'); };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) close(); });
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-instx]')) { sessionStorage.setItem('bgt.inst.x', '1'); document.querySelector('.instbar')?.remove(); return; }
  if (!e.target.closest('[data-inst]')) return;
  if (deferredPrompt) { const p = deferredPrompt; deferredPrompt = null; p.prompt(); try { const r = await p.userChoice; if (r.outcome === 'accepted') document.querySelector('.instbar')?.remove(); } catch (er) {} }
  else guide();
});
if (isStandalone()) document.documentElement.classList.add('standalone');
setTimeout(showInstallBar, 3500);

// Каждое новое открытие (QR, ссылка, иконка на экране «Домой», восстановленная вкладка Safari)
// — всегда новый подбор с приветствия и видео. Обновление страницы посреди подбора ответы не теряет.
// Контакты (имя, телефон, доставка) сохраняем, чтобы «купить в 1 клик» оставался в 1 клик.
function freshStart() {
  const keep = S.contact; S = def(); S.contact = keep; save(); brandQ = ''; modelQ = '';
  document.querySelectorAll('.ov,.lb,.vm').forEach(x => x.remove());
  history.replaceState(null, '', location.pathname + location.search + '#/welcome');
}
const navType = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
if (navType !== 'reload' || !location.hash || location.hash === '#' || location.hash === '#/') freshStart();
window.addEventListener('pageshow', e => { if (e.persisted) { freshStart(); render(); } });
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000) { freshStart(); render(); }
});
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; location.reload(); } });
}
})();
