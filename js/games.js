/* ============================================================
   CodeKru — เอนจินเกมทั้ง 4 ด่าน
   ทุกด่านเรียกใช้ผ่าน GAMES[n].start(container, onFinish)
   onFinish({ score, max }) เมื่อเล่นครบทุกข้อ
   ============================================================ */

/* ---------- ตัวช่วยทั่วไป ---------- */
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* คะแนนต่อข้อ ลดลงตามจำนวนครั้งที่ตอบผิด */
function pointsFor(attempts) {
  if (attempts <= 1) return 100;
  if (attempts === 2) return 60;
  return 30;
}

/* โครงหน้าจอเกม: แถบความคืบหน้า + คะแนน + พื้นที่คำถาม */
function gameShell(container, total) {
  container.innerHTML = '';
  const head = el('div', 'game-head');
  const prog = el('div', 'game-progress');
  const score = el('div', 'game-score');
  head.append(prog, score);
  const body = el('div');
  container.append(head, body);
  return {
    body,
    update(qIndex, scoreVal) {
      prog.textContent = `ข้อ ${qIndex + 1} / ${total}`;
      score.textContent = `🪙 ${scoreVal}`;
    }
  };
}

function feedbackBox() {
  return el('div', 'feedback');
}
function showFeedback(box, good, msg) {
  box.className = 'feedback show ' + (good ? 'good' : 'bad');
  box.innerHTML = msg;
}

const CHEERS = ['เก่งมากเลย! 🎉', 'สุดยอดไปเลย! 🌟', 'ถูกต้องนะคร้าบ! 💯', 'เยี่ยมมาก! 🥳'];
const TRIES = ['ยังไม่ถูกนะ ลองใหม่อีกครั้ง! 💪', 'เกือบแล้ว สู้ ๆ! ✨', 'ไม่เป็นไร ลองคิดดูอีกที 🤔'];
const rand = (a) => a[Math.floor(Math.random() * a.length)];

/* ============================================================
   ด่าน 1 — การแยกย่อยปัญหา: เรียงลำดับขั้นตอน
   ============================================================ */
const Game1 = {
  start(container, onFinish) {
    const tasks = L1_TASKS;
    const shell = gameShell(container, tasks.length);
    let qi = 0, total = 0;

    const renderQ = () => {
      shell.update(qi, total);
      const t = tasks[qi];
      let attempts = 1;

      const card = el('div', 'card');
      card.append(
        el('div', 'question-title', t.title),
        el('div', 'question-sub', t.sub)
      );

      const targetLabel = el('div', 'seq-zone-label', '📋 ช่องคำตอบ — เรียงจากขั้นแรกไปขั้นสุดท้าย (แตะการ์ดเพื่อเอาออก)');
      const target = el('div', 'seq-target');
      const poolLabel = el('div', 'seq-zone-label', '🃏 การ์ดขั้นตอน — แตะเพื่อนำไปเรียง');
      const pool = el('div', 'seq-pool');
      const fb = feedbackBox();
      const actions = el('div', 'game-actions');
      const btnCheck = el('button', 'btn green', 'ตรวจคำตอบ ✓');
      btnCheck.disabled = true;
      actions.append(btnCheck);
      card.append(targetLabel, target, poolLabel, pool, fb, actions);
      shell.body.innerHTML = '';
      shell.body.append(card);

      // สับการ์ด (ถ้าบังเอิญเรียงถูกอยู่แล้ว ให้สับใหม่)
      let order = shuffle(t.steps);
      while (order.every((s, i) => s === t.steps[i])) order = shuffle(t.steps);

      const placed = [];   // ข้อความขั้นตอนตามที่ผู้เล่นเรียง

      const makeCard = (text, inPool) => {
        const b = el('button', 'seq-item' + (inPool ? ' in-pool' : ''));
        b.append(el('span', 'no', inPool ? '?' : ''), el('span', '', text));
        b.dataset.text = text;
        return b;
      };

      const renumber = () => {
        [...target.children].forEach((c, i) => (c.querySelector('.no').textContent = i + 1));
        btnCheck.disabled = placed.length !== t.steps.length;
      };

      const toTarget = (btn) => {
        btn.classList.remove('in-pool', 'wrong', 'right');
        placed.push(btn.dataset.text);
        target.append(btn);
        renumber();
      };
      const toPool = (btn) => {
        btn.classList.add('in-pool');
        btn.classList.remove('wrong', 'right');
        btn.querySelector('.no').textContent = '?';
        placed.splice(placed.indexOf(btn.dataset.text), 1);
        pool.append(btn);
        renumber();
        fb.className = 'feedback';
      };

      order.forEach((s) => {
        const b = makeCard(s, true);
        b.addEventListener('click', () => (b.parentElement === pool ? toTarget(b) : toPool(b)));
        pool.append(b);
      });

      btnCheck.addEventListener('click', () => {
        if (placed.length !== t.steps.length) return;
        let allRight = true;
        [...target.children].forEach((c, i) => {
          const ok = c.dataset.text === t.steps[i];
          c.classList.toggle('right', ok);
          c.classList.toggle('wrong', !ok);
          if (!ok) allRight = false;
        });
        if (allRight) {
          const pts = pointsFor(attempts);
          total += pts;
          shell.update(qi, total);
          CK.sound('good');
          showFeedback(fb, true, `${rand(CHEERS)} ได้ ${pts} คะแนน`);
          btnCheck.remove();
          const btnNext = el('button', 'btn', qi < tasks.length - 1 ? 'ข้อถัดไป ▶' : 'ดูสรุปผล 🏁');
          btnNext.addEventListener('click', () => {
            qi++;
            qi < tasks.length ? renderQ() : onFinish({ score: total, max: tasks.length * 100 });
          });
          actions.append(btnNext);
        } else {
          attempts++;
          CK.sound('bad');
          showFeedback(fb, false, rand(TRIES) + '<br><small>แตะการ์ดสีแดงเพื่อเอาออกมาเรียงใหม่</small>');
        }
      });
    };
    renderQ();
  }
};

/* ============================================================
   ด่าน 2 — การหารูปแบบ: เติมลำดับ / จับคู่โครงสร้าง
   ============================================================ */
const Game2 = {
  start(container, onFinish) {
    const qs = L2_QUESTIONS;
    const shell = gameShell(container, qs.length);
    let qi = 0, total = 0;

    const renderQ = () => {
      shell.update(qi, total);
      const q = qs[qi];
      let attempts = 1;

      const card = el('div', 'card');
      card.append(el('div', 'question-title', q.title), el('div', 'question-sub', q.sub));

      const strip = el('div', 'pattern-strip');
      q.strip.forEach((s) => {
        const slot = el('div', 'slot' + (s === '?' ? ' qmark' : ''), s === '?' ? '?' : s);
        strip.append(slot);
      });
      card.append(strip);

      const isText = q.type === 'match';
      const choices = el('div', 'choices');
      const fb = feedbackBox();
      const actions = el('div', 'game-actions');

      q.choices.forEach((c, i) => {
        const b = el('button', 'choice' + (isText ? ' textual' : ''), c);
        b.addEventListener('click', () => {
          if (i === q.answer) {
            b.classList.add('right');
            [...choices.children].forEach((x) => (x.disabled = true));
            // เติมคำตอบลงช่อง ?
            const qm = strip.querySelector('.qmark');
            if (qm && !isText) { qm.textContent = c; qm.classList.remove('qmark'); }
            const pts = pointsFor(attempts);
            total += pts;
            shell.update(qi, total);
            CK.sound('good');
            showFeedback(fb, true, `${rand(CHEERS)} ได้ ${pts} คะแนน`);
            const btnNext = el('button', 'btn', qi < qs.length - 1 ? 'ข้อถัดไป ▶' : 'ดูสรุปผล 🏁');
            btnNext.addEventListener('click', () => {
              qi++;
              qi < qs.length ? renderQ() : onFinish({ score: total, max: qs.length * 100 });
            });
            actions.append(btnNext);
          } else {
            attempts++;
            b.classList.add('wrong');
            b.disabled = true;
            CK.sound('bad');
            showFeedback(fb, false, rand(TRIES));
          }
        });
        choices.append(b);
      });

      card.append(choices, fb, actions);
      shell.body.innerHTML = '';
      shell.body.append(card);
    };
    renderQ();
  }
};

/* ============================================================
   ด่าน 3 — การคิดเชิงนามธรรม: คัดข้อมูลสำคัญ / เลือกสัญลักษณ์
   ============================================================ */
const Game3 = {
  start(container, onFinish) {
    const qs = L3_QUESTIONS;
    const shell = gameShell(container, qs.length);
    let qi = 0, total = 0;

    const next = (actions) => {
      const btnNext = el('button', 'btn', qi < qs.length - 1 ? 'ข้อถัดไป ▶' : 'ดูสรุปผล 🏁');
      btnNext.addEventListener('click', () => {
        qi++;
        qi < qs.length ? renderQ() : onFinish({ score: total, max: qs.length * 100 });
      });
      actions.append(btnNext);
    };

    const renderQ = () => {
      shell.update(qi, total);
      const q = qs[qi];
      let attempts = 1;

      const card = el('div', 'card');
      card.append(el('div', 'question-title', q.title), el('div', 'question-sub', q.sub));
      const fb = feedbackBox();
      const actions = el('div', 'game-actions');

      if (q.type === 'filter') {
        const needCount = q.items.filter((x) => x.need).length;
        const grid = el('div', 'pick-grid');
        const count = el('div', 'pick-count');
        const updateCount = () => {
          const n = grid.querySelectorAll('.picked').length;
          count.textContent = `เลือกแล้ว ${n} / ${needCount} ข้อ`;
          btnCheck.disabled = n !== needCount;
        };
        const btnCheck = el('button', 'btn green', 'ตรวจคำตอบ ✓');
        btnCheck.disabled = true;

        shuffle(q.items).forEach((item) => {
          const b = el('button', 'pick-item');
          b.append(el('span', 'em', item.em), el('span', '', item.text));
          b.dataset.need = item.need ? '1' : '0';
          b.addEventListener('click', () => {
            if (b.disabled) return;
            b.classList.toggle('picked');
            b.classList.remove('right', 'wrong');
            fb.className = 'feedback';
            updateCount();
          });
          grid.append(b);
        });

        btnCheck.addEventListener('click', () => {
          let allRight = true;
          [...grid.children].forEach((b) => {
            const picked = b.classList.contains('picked');
            const need = b.dataset.need === '1';
            b.classList.remove('right', 'wrong');
            if (picked && need) b.classList.add('right');
            if (picked && !need) { b.classList.add('wrong'); allRight = false; }
            if (!picked && need) allRight = false;
          });
          if (allRight) {
            const pts = pointsFor(attempts);
            total += pts;
            shell.update(qi, total);
            CK.sound('good');
            showFeedback(fb, true, `${rand(CHEERS)} คัดเฉพาะสาระสำคัญได้เยี่ยม ได้ ${pts} คะแนน`);
            [...grid.children].forEach((b) => (b.disabled = true));
            btnCheck.remove();
            next(actions);
          } else {
            attempts++;
            CK.sound('bad');
            showFeedback(fb, false, rand(TRIES) + '<br><small>ข้อที่เป็นสีแดงไม่จำเป็นต่อเป้าหมายนะ ลองสลับดู</small>');
          }
        });

        actions.append(btnCheck);
        card.append(grid, count, fb, actions);
        updateCount();
      } else {
        // แบบเลือกคำตอบเดียว (สัญลักษณ์ / แนวคิด)
        const choices = el('div', 'choices');
        shuffle(q.choices.map((c, i) => ({ ...c }))).forEach((c) => {
          const b = el('button', 'choice textual', `<span style="font-size:1.5rem">${c.em}</span><br>${c.text}`);
          b.addEventListener('click', () => {
            if (c.ok) {
              b.classList.add('right');
              [...choices.children].forEach((x) => (x.disabled = true));
              const pts = pointsFor(attempts);
              total += pts;
              shell.update(qi, total);
              CK.sound('good');
              showFeedback(fb, true, `${rand(CHEERS)} ได้ ${pts} คะแนน<br><small>${q.explain || ''}</small>`);
              next(actions);
            } else {
              attempts++;
              b.classList.add('wrong');
              b.disabled = true;
              CK.sound('bad');
              showFeedback(fb, false, rand(TRIES));
            }
          });
          choices.append(b);
        });
        card.append(choices, fb, actions);
      }

      shell.body.innerHTML = '';
      shell.body.append(card);
    };
    renderQ();
  }
};

/* ============================================================
   ด่าน 4 — การออกแบบอัลกอริทึม: บล็อกคำสั่งบนตาราง grid
   ============================================================ */
const Game4 = {
  start(container, onFinish) {
    const maps = L4_MAPS;
    const shell = gameShell(container, maps.length);
    let qi = 0, total = 0;

    const CMD_LABEL = {
      F: '⬆️ เดินหน้า',
      L: '↩️ เลี้ยวซ้าย',
      R: '↪️ เลี้ยวขวา',
      X2: '🔁 ซ้ำ ×2',
      X3: '🔁 ซ้ำ ×3'
    };
    // ทิศ: 0=ขวา 1=ลง 2=ซ้าย 3=ขึ้น  (มาสคอตมินิหันขวาเป็นค่าเริ่มต้น)
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

    const renderQ = () => {
      shell.update(qi, total);
      const m = maps[qi];
      let attempts = 1;
      const rows = m.grid.length, cols = m.grid[0].length;

      let start = null, goal = null;
      const cells = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const ch = m.grid[y][x];
          if (ch === 'S') start = { x, y };
          if (ch === 'G') goal = { x, y };
        }
      }

      const card = el('div', 'card');
      card.append(el('div', 'question-title', `แผนที่ ${qi + 1}: ${m.title}`), el('div', 'question-sub', m.sub));

      // ---- ตาราง ----
      const board = el('div', 'grid-board');
      board.style.gridTemplateColumns = `repeat(${cols}, auto)`;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const ch = m.grid[y][x];
          const c = el('div', 'cell' + (ch === '#' ? ' wall' : '') + (ch === 'G' ? ' goal' : ''));
          if (ch === '#') c.textContent = '🌳';
          if (ch === 'G') c.textContent = '🚩';
          cells[y * cols + x] = c;
          board.append(c);
        }
      }

      // ---- มาสคอตบนตาราง ----
      const bot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      bot.setAttribute('class', 'bot');
      bot.innerHTML = '<use href="#mascot-mini"></use>';
      let pos, dir;
      const placeBot = () => {
        bot.style.transform = `rotate(${dir * 90}deg)`;
        cells[pos.y * cols + pos.x].append(bot);
      };
      const resetBot = () => {
        pos = { ...start };
        dir = m.dir;
        bot.classList.remove('crash');
        placeBot();
      };

      // ---- โปรแกรม ----
      const progLabel = el('div', 'prog-label', '🧱 โปรแกรมของฉัน — แตะบล็อกในนี้เพื่อลบออก');
      const progArea = el('div', 'prog-area');
      const palLabel = el('div', 'prog-label', '👇 แตะเพื่อเพิ่มบล็อกคำสั่ง');
      const palette = el('div', 'cmd-palette');
      const hint = el('div', 'hint-line', '💡 บล็อก "ซ้ำ ×2 / ×3" หมายถึงทำคำสั่งก่อนหน้าซ้ำจนครบ 2 หรือ 3 ครั้ง');
      const fb = feedbackBox();
      const actions = el('div', 'game-actions');
      const btnRun = el('button', 'btn green', '▶ รันโปรแกรม');
      const btnClear = el('button', 'btn ghost', '🗑 ล้าง');
      actions.append(btnRun, btnClear);

      const program = []; // {cmd, chip}
      let running = false;

      const addChip = (cmd) => {
        if (running || program.length >= 12) return;
        if ((cmd === 'X2' || cmd === 'X3')) {
          const last = program[program.length - 1];
          if (!last || last.cmd === 'X2' || last.cmd === 'X3') {
            showFeedback(fb, false, 'บล็อกซ้ำต้องวางต่อจากคำสั่งเดิน/เลี้ยวนะ 😊');
            return;
          }
        }
        fb.className = 'feedback';
        const chip = el('button', 'prog-chip cmd-' + cmd, CMD_LABEL[cmd]);
        const item = { cmd, chip };
        chip.addEventListener('click', () => {
          if (running) return;
          program.splice(program.indexOf(item), 1);
          chip.remove();
        });
        program.push(item);
        progArea.append(chip);
      };

      ['F', 'L', 'R', 'X2', 'X3'].forEach((cmd) => {
        const b = el('button', 'cmd-btn cmd-' + cmd, CMD_LABEL[cmd]);
        b.addEventListener('click', () => addChip(cmd));
        palette.append(b);
      });

      btnClear.addEventListener('click', () => {
        if (running) return;
        program.length = 0;
        progArea.innerHTML = '';
        fb.className = 'feedback';
        resetBot();
      });

      // ขยายโปรแกรม: X2/X3 = ทำคำสั่งก่อนหน้าซ้ำเพิ่มจนครบ n ครั้ง
      const expand = () => {
        const steps = [];
        program.forEach((it) => {
          if (it.cmd === 'X2' || it.cmd === 'X3') {
            const n = it.cmd === 'X2' ? 1 : 2;
            const prev = steps[steps.length - 1];
            if (!prev) return; // บล็อกซ้ำที่ไม่มีคำสั่งก่อนหน้า (เกิดจากการลบบล็อก) ให้ข้ามไป
            for (let k = 0; k < n; k++) steps.push({ cmd: prev.cmd, chip: it.chip });
          } else {
            steps.push({ cmd: it.cmd, chip: it.chip });
          }
        });
        return steps;
      };

      const endRun = (won) => {
        running = false;
        program.forEach((it) => it.chip.classList.remove('running'));
        if (won) {
          const pts = pointsFor(attempts);
          total += pts;
          shell.update(qi, total);
          CK.sound('win');
          showFeedback(fb, true, `🎉 น้องโค้ดดี้ถึงธงแล้ว! ได้ ${pts} คะแนน (ใช้ ${program.length} บล็อก)`);
          btnRun.remove(); btnClear.remove();
          const btnNext = el('button', 'btn', qi < maps.length - 1 ? 'แผนที่ถัดไป ▶' : 'ดูสรุปผล 🏁');
          btnNext.addEventListener('click', () => {
            qi++;
            qi < maps.length ? renderQ() : onFinish({ score: total, max: maps.length * 100 });
          });
          actions.append(btnNext);
        }
      };

      btnRun.addEventListener('click', () => {
        if (running) return;
        if (!program.length) {
          showFeedback(fb, false, 'ยังไม่มีบล็อกคำสั่งเลย ลองเพิ่มดูนะ 😊');
          return;
        }
        fb.className = 'feedback';
        resetBot();
        running = true;
        const steps = expand();
        let i = 0;
        const timer = setInterval(() => {
          program.forEach((it) => it.chip.classList.remove('running'));
          if (i >= steps.length) {
            clearInterval(timer);
            running = false;
            attempts++;
            CK.sound('bad');
            showFeedback(fb, false, 'โปรแกรมจบแล้ว แต่ยังไปไม่ถึงธง 🚩 ลองปรับคำสั่งดูนะ');
            return;
          }
          const s = steps[i++];
          s.chip.classList.add('running');
          if (s.cmd === 'L') dir = (dir + 3) % 4;
          else if (s.cmd === 'R') dir = (dir + 1) % 4;
          else if (s.cmd === 'F') {
            const nx = pos.x + DX[dir], ny = pos.y + DY[dir];
            const blocked = nx < 0 || ny < 0 || nx >= cols || ny >= rows || m.grid[ny][nx] === '#';
            if (blocked) {
              clearInterval(timer);
              running = false;
              attempts++;
              bot.classList.add('crash');
              CK.sound('bad');
              showFeedback(fb, false, 'โอ๊ะ! ' + (m.grid[ny] && m.grid[ny][nx] === '#' ? 'ชนต้นไม้ 🌳' : 'ตกขอบตาราง') + ' ลองแก้โปรแกรมแล้วรันใหม่นะ');
              program.forEach((it) => it.chip.classList.remove('running'));
              setTimeout(resetBot, 900);
              return;
            }
            pos = { x: nx, y: ny };
          }
          placeBot();
          if (pos.x === goal.x && pos.y === goal.y) {
            clearInterval(timer);
            endRun(true);
          }
        }, 420);
      });

      card.append(board, progLabel, progArea, palLabel, palette, hint, fb, actions);
      shell.body.innerHTML = '';
      shell.body.append(card);
      resetBot();
    };
    renderQ();
  }
};

const GAMES = { 1: Game1, 2: Game2, 3: Game3, 4: Game4 };
