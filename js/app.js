/* ============================================================
   CodeKru — แกนหลักของแอป: เมนู แผนที่ ระบบเซฟ เสียง และ PWA
   ============================================================ */

/* ---------- ระบบเสียงเบา ๆ ด้วย WebAudio (ไม่ใช้ไฟล์ภายนอก) ---------- */
const CK = {
  _ctx: null,
  _beep(freq, dur, delay, type = 'sine', vol = 0.15) {
    try {
      if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      const t = this._ctx.currentTime + delay;
      const o = this._ctx.createOscillator();
      const g = this._ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this._ctx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (e) { /* อุปกรณ์ไม่รองรับเสียง ก็เล่นต่อได้ */ }
  },
  sound(kind) {
    if (kind === 'good') { this._beep(660, .15, 0); this._beep(880, .2, .12); }
    else if (kind === 'bad') { this._beep(220, .25, 0, 'square', 0.08); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => this._beep(f, .22, i * .13)); }
    else if (kind === 'tap') { this._beep(500, .07, 0, 'triangle', 0.08); }
  }
};

/* ---------- ระบบบันทึกความก้าวหน้า (localStorage) ---------- */
const SAVE_KEY = 'codekru-save-v1';

function defaultSave() {
  return { levels: { 1: blank(), 2: blank(), 3: blank(), 4: blank() } };
  function blank() { return { done: false, stars: 0, best: 0 }; }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const s = JSON.parse(raw);
    const d = defaultSave();
    for (const k of [1, 2, 3, 4]) s.levels[k] = { ...d.levels[k], ...(s.levels && s.levels[k]) };
    return s;
  } catch (e) { return defaultSave(); }
}

function persist() { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); }

let SAVE = loadSave();

const totalScore = () => [1, 2, 3, 4].reduce((s, k) => s + SAVE.levels[k].best, 0);
const isUnlocked = (n) => n === 1 || SAVE.levels[n - 1].done;
const starsFor = (pct) => (pct >= 0.85 ? 3 : pct >= 0.6 ? 2 : 1);

/* ---------- โครงหน้าจอ ---------- */
const screensEl = document.getElementById('screens');
const topbar = document.getElementById('topbar');
const topbarTitle = document.getElementById('topbar-title');
const topbarScore = document.getElementById('topbar-score');
const btnBack = document.getElementById('btn-back');

let backTarget = null;
btnBack.addEventListener('click', () => { CK.sound('tap'); if (backTarget) backTarget(); });

function setTopbar(title, backFn) {
  if (title === null) { topbar.classList.add('hidden'); return; }
  topbar.classList.remove('hidden');
  topbarTitle.textContent = title;
  topbarScore.textContent = `⭐ ${totalScore()}`;
  backTarget = backFn;
}

function clearScreen() {
  screensEl.innerHTML = '';
  const sec = document.createElement('section');
  sec.className = 'screen';
  screensEl.append(sec);
  window.scrollTo(0, 0);
  return sec;
}

const mascotSVG = (cls, symbol = 'mascot') =>
  `<svg class="${cls}" viewBox="0 0 200 225" role="img" aria-label="น้องโค้ดดี้ มาสคอตประจำเกม"><use href="#${symbol}"></use></svg>`;

/* ---------- หน้าเมนูหลัก ---------- */
function showMenu() {
  setTopbar(null);
  const s = clearScreen();
  s.innerHTML = `
    <div class="menu-hero">
      <div class="logo">Code<span class="kru">Kru</span></div>
      <div class="tagline">โค้ดครู — เกมฝึกแนวคิดเชิงคำนวณ</div>
      ${mascotSVG('menu-mascot')}
      <div class="speech">สวัสดีคร้าบ ผม "น้องโค้ดดี้" 🤖<br>มาฝึกคิดแบบนักวิทยาการคำนวณไปด้วยกันนะ!</div>
      <div class="menu-buttons">
        <button class="btn big pink" id="m-play">▶ เริ่มเล่น</button>
        <button class="btn ghost" id="m-howto">📖 วิธีเล่น</button>
        <button class="btn ghost" id="m-about">ℹ️ เกี่ยวกับ</button>
      </div>
    </div>`;
  s.querySelector('#m-play').addEventListener('click', () => { CK.sound('tap'); showMap(); });
  s.querySelector('#m-howto').addEventListener('click', () => { CK.sound('tap'); showHowto(); });
  s.querySelector('#m-about').addEventListener('click', () => { CK.sound('tap'); showAbout(); });
}

/* ---------- แผนที่เส้นทาง 4 ด่าน ---------- */
function showMap() {
  setTopbar('แผนที่การผจญภัย', showMenu);
  const s = clearScreen();
  const wrap = document.createElement('div');
  wrap.className = 'map-wrap';
  wrap.innerHTML = `
    <div class="map-title">🗺️ เส้นทางนักคิด 4 ด่าน</div>
    <div class="map-sub">ผ่านด่านเพื่อปลดล็อกด่านถัดไป — เก็บดาวให้ครบ 12 ดวง!</div>`;
  const path = document.createElement('div');
  path.className = 'map-path';

  [1, 2, 3, 4].forEach((n) => {
    const meta = LEVEL_META[n];
    const lv = SAVE.levels[n];
    const unlocked = isUnlocked(n);
    const node = document.createElement('button');
    node.className = `map-node n${n}` + (unlocked ? '' : ' locked');
    const stars = '★'.repeat(lv.stars) + `<span class="off">${'★'.repeat(3 - lv.stars)}</span>`;
    node.innerHTML = `
      <div class="badge">${unlocked ? meta.icon : '🔒'}</div>
      <div class="info">
        <div class="lv">ด่านที่ ${n}</div>
        <div class="nm">${meta.name}</div>
        <div class="en">${meta.en}</div>
      </div>
      <div class="stars">${unlocked ? stars : ''}</div>`;
    if (unlocked) node.addEventListener('click', () => { CK.sound('tap'); showIntro(n); });
    path.append(node);
    if (n < 4) {
      const con = document.createElement('div');
      con.className = 'map-connector';
      con.textContent = '┆';
      path.append(con);
    }
  });

  wrap.append(path);

  const foot = document.createElement('div');
  foot.className = 'center';
  foot.innerHTML = `<button class="btn ghost" id="m-reset" style="font-size:.85rem;padding:10px 20px">🔄 เริ่มความก้าวหน้าใหม่</button>`;
  foot.querySelector('#m-reset') && (foot.style.marginTop = '6px');
  wrap.append(foot);
  s.append(wrap);

  foot.querySelector('#m-reset').addEventListener('click', () => {
    if (confirm('ล้างความก้าวหน้าและคะแนนทั้งหมด แล้วเริ่มใหม่ใช่ไหม?')) {
      SAVE = defaultSave();
      persist();
      showMap();
    }
  });
}

/* ---------- หน้าวิธีเล่น ---------- */
function showHowto() {
  setTopbar('วิธีเล่น', showMenu);
  const s = clearScreen();
  const pillars = HOWTO_PILLARS.map((p) => `
    <div class="pillar p${p.n}">
      <div class="ic">${p.icon}</div>
      <div><b>ด่าน ${p.n}: ${p.name} (${p.en})</b><small>${p.desc}</small></div>
    </div>`).join('');
  s.innerHTML = `
    <div class="page-title">📖 วิธีเล่น</div>
    <div class="card">
      <p>เกมนี้พาเราฝึก <b>แนวคิดเชิงคำนวณ (Computational Thinking)</b> ทั้ง 4 เสาหลัก ผ่านด่านทั้ง 4 ด่าน โดยมีน้องโค้ดดี้เป็นไกด์นำทาง</p>
    </div>
    <div class="card">${pillars}</div>
    <div class="card">
      <b>กติกา</b>
      <ul style="padding-left:1.3em;margin-top:6px">
        <li>ตอบถูกครั้งแรกได้ <b>100 คะแนน</b> ถ้าพลาดจะได้ลดลง (60 / 30 คะแนน) — ผิดได้ ไม่มีตกรอบ!</li>
        <li>จบด่านจะได้ <b>ดาว 1–3 ดวง</b> ตามคะแนน (ดาว 3 = คะแนนตั้งแต่ 85% ขึ้นไป)</li>
        <li>ผ่านด่านแล้วด่านถัดไปจะปลดล็อก และเล่นซ้ำเพื่อทำคะแนนให้ดีขึ้นได้เสมอ</li>
        <li>ความก้าวหน้าถูกบันทึกในเครื่องอัตโนมัติ ปิดแล้วกลับมาเล่นต่อได้เลย</li>
      </ul>
    </div>
    <div class="center"><button class="btn pink" id="h-play">▶ เริ่มเล่นเลย</button></div>`;
  s.querySelector('#h-play').addEventListener('click', () => { CK.sound('tap'); showMap(); });
}

/* ---------- หน้าเกี่ยวกับ ---------- */
function showAbout() {
  setTopbar('เกี่ยวกับ', showMenu);
  const s = clearScreen();
  s.innerHTML = `
    <div class="page-title">ℹ️ เกี่ยวกับ CodeKru</div>
    <div class="card center">
      ${mascotSVG('intro-hero mascot-sm').replace('class="intro-hero mascot-sm"', 'class="mascot-sm" style="width:120px"')}
      <p style="margin-top:8px"><b>CodeKru (โค้ดครู)</b> เป็นสื่อนวัตกรรมการเรียนรู้รูปแบบเกม<br>สำหรับฝึก <b>แนวคิดเชิงคำนวณ (Computational Thinking)</b></p>
    </div>
    <div class="card">
      <p>🎯 <b>กลุ่มเป้าหมาย:</b> นักศึกษาครู สาขานวัตกรรมและคอมพิวเตอร์ศึกษา ชั้นปีที่ 2 ในรายวิชาวิทยาการคำนวณ</p>
      <p style="margin-top:8px">💡 <b>แนวคิด:</b> เรียนรู้ผ่านการเล่น (Learning by Playing) แต่ละด่านจบด้วยข้อความสะท้อนคิด เพื่อเชื่อมโยงสู่การออกแบบกิจกรรมการสอนของตนเอง</p>
      <p style="margin-top:8px">📱 <b>เทคโนโลยี:</b> Progressive Web App (PWA) — ติดตั้งลงหน้าจอมือถือ/คอมพิวเตอร์ได้ และเล่นแบบออฟไลน์ได้หลังเปิดครั้งแรก</p>
    </div>
    <div class="card center" style="font-size:.9rem;color:#6b6f8d">
      พัฒนาด้วย HTML + CSS + JavaScript ล้วน ๆ 🧡<br>ภาพทั้งหมดวาดด้วย CSS/SVG จึงเบาและทำงานออฟไลน์ได้เต็มรูปแบบ
    </div>`;
}

/* ---------- หน้าอธิบายก่อนเข้าด่าน ---------- */
function showIntro(n) {
  setTopbar(`ด่านที่ ${n}`, showMap);
  const meta = LEVEL_META[n];
  const s = clearScreen();
  s.innerHTML = `
    <div class="intro-hero">
      ${mascotSVG('mascot-sm')}
      <div class="page-title" style="margin-top:2px">${meta.icon} ด่านที่ ${n}: ${meta.name}</div>
      <div style="color:#8a8fae;margin-top:-10px;margin-bottom:12px">${meta.en}</div>
    </div>
    <div class="card">
      <div class="concept-box"><b>📌 แนวคิดคืออะไร?</b><br>${meta.definition}</div>
      <div class="example-box"><b>🌍 ${meta.example.split(':')[0]}:</b>${meta.example.split(':').slice(1).join(':')}</div>
      <p style="margin-top:10px"><b>🎮 วิธีเล่นด่านนี้:</b> ${meta.howto}</p>
    </div>
    <div class="center"><button class="btn big green" id="i-start">เริ่มภารกิจ! 🚀</button></div>`;
  s.querySelector('#i-start').addEventListener('click', () => { CK.sound('tap'); startLevel(n); });
}

/* ---------- เริ่มเล่นด่าน ---------- */
function startLevel(n) {
  setTopbar(`ด่าน ${n}: ${LEVEL_META[n].name}`, () => {
    if (confirm('ออกจากด่านตอนนี้ ความคืบหน้าของด่านนี้จะไม่ถูกบันทึกนะ')) showMap();
  });
  const s = clearScreen();
  GAMES[n].start(s, ({ score, max }) => showSummary(n, score, max));
}

/* ---------- หน้าสรุปผลหลังจบด่าน ---------- */
function showSummary(n, score, max) {
  const meta = LEVEL_META[n];
  const pct = max ? score / max : 0;
  const stars = starsFor(pct);

  // บันทึกผล (เก็บคะแนน/ดาวที่ดีที่สุด)
  const lv = SAVE.levels[n];
  lv.done = true;
  lv.best = Math.max(lv.best, score);
  lv.stars = Math.max(lv.stars, stars);
  persist();

  setTopbar('สรุปผล', showMap);
  const s = clearScreen();
  const starHTML = [1, 2, 3].map((i) => `<span class="s ${i <= stars ? 'on' : ''}">⭐</span>`).join('');
  const cheer = stars === 3 ? 'สุดยอดนักคิดตัวจริง!' : stars === 2 ? 'เก่งมาก! อีกนิดเดียวได้ 3 ดาวแล้ว' : 'ผ่านด่านแล้ว! ลองเล่นซ้ำเพื่อเก็บดาวเพิ่มนะ';
  const hasNext = n < 4;

  s.innerHTML = `
    <div class="summary-hero">
      ${mascotSVG('mascot-sm')}
      <div class="page-title" style="margin:4px 0 0">ผ่านด่านที่ ${n}: ${meta.name} 🎊</div>
      <div class="summary-stars">${starHTML}</div>
      <div class="summary-score">ได้ ${score} / ${max} คะแนน</div>
      <div style="color:#6b6f8d;margin-top:4px">${cheer}</div>
    </div>
    <div class="card">
      <div class="reflect-box"><b>💬 ชวนคิดต่อสำหรับว่าที่คุณครู</b><br>${meta.reflection}</div>
    </div>
    <div class="game-actions">
      <button class="btn ghost" id="s-retry">🔄 เล่นด่านนี้อีกครั้ง</button>
      <button class="btn ghost" id="s-map">🗺️ กลับแผนที่</button>
      ${hasNext ? `<button class="btn pink" id="s-next">ด่านถัดไป ▶</button>` : `<button class="btn pink" id="s-menu">🏠 หน้าหลัก</button>`}
    </div>
    ${!hasNext ? `<div class="card center" style="margin-top:14px">🏆 <b>ยินดีด้วย! เล่นครบทั้ง 4 ด่านแล้ว</b><br>คะแนนรวมสูงสุดของคุณคือ <b>${totalScore()}</b> คะแนน — ลองกลับไปเก็บดาวให้ครบ 12 ดวงดูสิ!</div>` : ''}`;

  s.querySelector('#s-retry').addEventListener('click', () => { CK.sound('tap'); showIntro(n); });
  s.querySelector('#s-map').addEventListener('click', () => { CK.sound('tap'); showMap(); });
  if (hasNext) s.querySelector('#s-next').addEventListener('click', () => { CK.sound('tap'); showIntro(n + 1); });
  else s.querySelector('#s-menu').addEventListener('click', () => { CK.sound('tap'); showMenu(); });

  if (stars >= 2) CK.sound('win');
}

/* ---------- PWA: service worker + ปุ่มติดตั้ง ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (document.getElementById('btn-install')) return;
  const b = document.createElement('button');
  b.id = 'btn-install';
  b.className = 'btn teal';
  b.textContent = '📲 ติดตั้งแอป';
  b.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    b.remove();
  });
  document.body.append(b);
});
window.addEventListener('appinstalled', () => {
  const b = document.getElementById('btn-install');
  if (b) b.remove();
});

/* ---------- เริ่มต้น (รองรับ hash เพื่อเปิดหน้าเฉพาะ เช่น #map, #level3) ---------- */
(function boot() {
  const h = location.hash;
  const mLevel = h.match(/^#level([1-4])$/);
  const mIntro = h.match(/^#intro([1-4])$/);
  if (h === '#map') showMap();
  else if (mIntro) showIntro(+mIntro[1]);
  else if (mLevel) startLevel(+mLevel[1]);
  else showMenu();
})();
