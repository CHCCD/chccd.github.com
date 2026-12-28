(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- hero ---------- */
  const hero = $('.hero'), cv = $('canvas', hero), g = cv.getContext('2d');
  const wide = $('.wide', hero), line = $('.line', hero), cta = $('.act .btn', hero), pause = $('.pause', hero);
  const picks = $$('.picker button', hero);
  const cats = picks.map((b) => ({ token: b.dataset.token, line: b.dataset.line, href: b.dataset.href, cta: b.dataset.cta }));
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let now = 0, playing = !mq.matches, auto = true, t = 0, px = -9999, py = -9999;
  let w, h, d, cell, cols, rows, cur, masks = {};

  function pick(i) {
    now = i;
    picks.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    line.textContent = cats[i].line; cta.textContent = cats[i].cta; cta.href = cats[i].href;
    if (!playing) draw(1);
  }
  function setPlay(on) {
    playing = on;
    pause.classList.toggle('off', !on);
    pause.setAttribute('aria-label', on ? '暫停背景動畫' : '播放背景動畫');
    if (!on) draw(1);
  }
  function size() {
    if (hero.clientWidth === w && hero.clientHeight === h) return;
    w = hero.clientWidth; h = hero.clientHeight; d = Math.min(devicePixelRatio || 1, 2);
    cell = w < 700 ? 7 : w < 1200 ? 9 : 11;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    cols = Math.ceil(w / cell); rows = Math.ceil(h / cell);
    cur = new Float32Array(cols * rows); masks = {};
    draw(1);
  }
  // 把程式碼文字畫成小圖，每個像素對應一個方塊
  function mask(i) {
    if (masks[i]) return masks[i];
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true }), big = w >= 992;
    const pad = big ? Math.max(20, Math.min(56, w * .039)) : 20;
    const side = Math.max(104, Math.min(172, w * .098, innerHeight * .162));
    const room = big ? w - pad * 2 - side * 3 - 30 : w - 40;
    const top = big ? side + 48 : 112, bot = Math.max(top + 40, wide.offsetTop - (big ? 26 : 14));
    x.font = "900 100px Archivo, 'Arial Black', sans-serif";
    const q = x.measureText(cats[i].token), up = q.actualBoundingBoxAscent / 100, dn = q.actualBoundingBoxDescent / 100;
    const fs = Math.min(room / (q.width / 100), (bot - top) / (up + dn)) / cell;
    x.font = '900 ' + fs + "px Archivo, 'Arial Black', sans-serif";
    x.fillStyle = '#fff';
    x.fillText(cats[i].token, pad / cell, (top + bot) / 2 / cell + fs * (up - dn) / 2);
    const a = x.getImageData(0, 0, cols, rows).data, out = new Float32Array(cols * rows);
    for (let n = 0; n < out.length; n++) out[n] = a[n * 4 + 3] / 255;
    return (masks[i] = out);
  }
  function wave(i, x, y) {
    if (i === 0) return .5 + .5 * Math.sin(x * .09 - t * 2.2);
    if (i === 1) return .5 + .5 * Math.sin(Math.hypot(x - cols * .3, y - rows * .35) * .22 - t * 2.6);
    if (i === 2) return Math.abs(Math.sin(x * .07 - t * 1.6)) * (1 - .3 * Math.sin(y * .1));
    if (i === 3) return .5 + .5 * Math.sin(Math.floor(x / 8) * 1.7 + Math.floor(y / 8) * 2.3 + t * 1.5);
    if (i === 4) return .5 + .5 * Math.sin((x + y * 1.4) * .075 - t * 1.8);
    return .5 + .5 * Math.sin(y * .2 + t * 2.8);
  }
  const ink = ['#2f463e', '#17c489', '#e8fff6', '#ff6a3d'];
  function draw(k) {
    if (!cols) return;
    const m = mask(now), lots = [[], [], [], []];
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    for (let y = 0, n = 0; y < rows; y++) for (let x = 0; x < cols; x++, n++) {
      const v = wave(now, x, y);
      const near = Math.max(0, 1 - Math.hypot(x * cell - px, y * cell - py) / 150);
      const to = .12 + .12 * v + m[n] * (.46 + .24 * v) + near * .4;
      cur[n] += (to - cur[n]) * k;
      lots[near > .12 ? 3 : m[n] > .4 ? (v > .62 ? 2 : 1) : 0].push(x, y, Math.min(.94, cur[n]));
    }
    lots.forEach((L, b) => {
      g.fillStyle = ink[b];
      for (let q = 0; q < L.length; q += 3) { const s = L[q + 2] * cell; g.fillRect(L[q] * cell + (cell - s) / 2, L[q + 1] * cell + (cell - s) / 2, s, s); }
    });
  }
  picks.forEach((b, i) => b.addEventListener('click', () => { auto = false; pick(i); }));
  pause.addEventListener('click', () => setPlay(!playing));
  mq.addEventListener('change', () => setPlay(!mq.matches));
  hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => { px = py = -9999; });
  let seen = true;
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; }).observe(hero);
  new ResizeObserver(size).observe(hero);
  size(); setPlay(playing);
  if (document.fonts) document.fonts.load('900 40px Archivo', '<nav>').then(() => { masks = {}; draw(1); }).catch(() => {});
  setInterval(() => { if (auto && playing && seen && !document.hidden) pick((now + 1) % cats.length); }, 7000);
  let last = 0;
  requestAnimationFrame(function loop(ts) {
    requestAnimationFrame(loop);
    if (!playing || !seen || ts - last < 30) return;
    t += Math.min(.05, (ts - last) / 1000); last = ts; draw(.13);
  });

  /* ---------- 捲過 hero 後固定頁首 ---------- */
  const stick = $('.stick');
  const onScroll = () => stick.classList.toggle('on', hero.getBoundingClientRect().bottom < 72);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- 首頁示範 ---------- */
  const live = (id, text) => { $('#' + id + ' .live').textContent = text; };

  const mock = $('#ex-nav .mock');
  $('#ex-nav input').addEventListener('input', (e) => { mock.style.width = e.target.value + '%'; live('ex-nav', '.site-header { width: ' + e.target.value + '%; } @container (max-width: 560px)'); });
  $('.burger', mock).addEventListener('click', (e) => { const b = e.currentTarget; b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')); });

  const form = $('#ex-form .form'), mail = $('input', form), msg = $('p', form);
  mail.addEventListener('input', () => {
    const v = mail.value, ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    form.classList.toggle('ok', ok); form.classList.toggle('bad', !!v && !ok);
    msg.textContent = !v ? '打一個信箱試試看，先故意打錯。' : ok ? '格式正確，可以送出。' : !v.includes('@') ? '少了 @，例如 name@example.com' : '@ 後面還要有網域，例如 example.com';
    live('ex-form', !v ? 'input:placeholder-shown' : ok ? 'input:valid' : 'input:invalid');
  });

  const run = $('#ex-motion .runner i'), path = $('#ex-motion .c'), es = $$('#ex-motion .pick button');
  let far = false;
  es.forEach((b) => b.addEventListener('click', () => {
    const c = b.dataset.c.split(',').map(Number), bez = 'cubic-bezier(' + c.join(', ') + ')';
    es.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    path.setAttribute('d', 'M0 150C' + c[0] * 300 + ' ' + (150 - c[1] * 150) + ' ' + c[2] * 300 + ' ' + (150 - c[3] * 150) + ' 300 0');
    far = !far; run.style.transitionTimingFunction = bez; run.style.left = far ? '100%' : '0';
    live('ex-motion', 'transition: transform 1s ' + bez + ';');
  }));

  const auto_ = $('#ex-grid .auto');
  $('#ex-grid input').addEventListener('input', (e) => { const v = e.target.value; auto_.style.setProperty('--min', v + 'px'); auto_.style.gridAutoRows = v > 200 ? '58px' : '96px'; live('ex-grid', 'grid-template-columns: repeat(auto-fit, minmax(' + v + 'px, 1fr));'); });

  const cmp = $('#ex-image .cmp');
  $('#ex-image input').addEventListener('input', (e) => { cmp.style.setProperty('--cut', e.target.value + '%'); live('ex-image', 'clip-path: inset(0 0 0 ' + e.target.value + '%);'); });

  const brk = $('#ex-title .brk'), setBrk = (v) => { brk.style.width = v + '%'; live('ex-title', 'h2 { width: ' + v + '%; word-break: keep-all; }'); };
  $('#ex-title input').addEventListener('input', (e) => setBrk(e.target.value));
  setBrk($('#ex-title input').value);

  const qa = $$('#ex-faq details');
  qa.forEach((x) => x.addEventListener('toggle', () => { const n = qa.findIndex((d) => d.open); live('ex-faq', n < 0 ? '<details name="faq"> 全部收合' : '<details name="faq" open> 第 ' + (n + 1) + ' 題'); }));

  const slot = $('#ex-card .slot'), setSlot = (v) => { slot.style.width = v + '%'; live('ex-card', '.slot { width: ' + v + '%; } /* ' + (slot.clientWidth >= 290 ? '橫式' : '直式') + ' */'); };
  $('#ex-card input').addEventListener('input', (e) => setSlot(e.target.value));
  setSlot($('#ex-card input').value);

  const tb = $('#ex-table .tb'), setTb = (v) => { tb.style.width = v + '%'; live('ex-table', '.table-box { width: ' + v + '%; } /* ' + (tb.clientWidth > 270 ? '表格' : '卡片') + ' */'); };
  $('#ex-table input').addEventListener('input', (e) => setTb(e.target.value));
  setTb($('#ex-table input').value);

  // 字型切片資料在第一次打字時才下載
  const fi = $('#demo-font'), fm = $('#demo-font-msg'); let font;
  fi.addEventListener('input', async () => {
    try { font = font || fetch('data/noto-sans-tc.json').then((r) => { if (!r.ok) throw 0; return r.json(); }); const { slices } = await font;
      const pts = [...new Set(fi.value)].filter((c) => c.trim()).map((c) => c.codePointAt(0));
      const hit = slices.filter((s) => s[0].split(',').some((r) => { const [a, b = a] = r.split('-').map((n) => parseInt(n, 16)); return pts.some((p) => p >= a && p <= b); }));
      fm.textContent = pts.length ? '不重複的字有 ' + pts.length + ' 個，要下載 ' + hit.length + ' 個字型檔，共 ' + Math.round(hit.reduce((n, s) => n + s[1][0], 0) / 1000).toLocaleString() + ' KB。' : '打幾個字試試看。';
      live('ex-font', 'font-display: swap; /* ' + hit.length + ' 個切片 */');
    } catch { font = null; fm.textContent = '字型資料讀取失敗，請重新整理頁面。'; }
  });

  const ask = $('#ex-dialog dialog');
  $('#ex-dialog .btn').addEventListener('click', () => { ask.returnValue = ''; ask.showModal(); live('ex-dialog', 'dialog.showModal();'); });
  ask.addEventListener('click', (e) => { if (e.target === ask) ask.close('cancel'); });
  ask.addEventListener('close', () => live('ex-dialog', "dialog.returnValue // '" + (ask.returnValue || 'cancel') + "'"));

  const soft = () => (mq.matches ? 'auto' : 'smooth');
  const sld = $('#ex-slide .sld'), sl = [...sld.children], [sp, sn] = $$('#ex-slide .sld-c button'); let at = 0;
  const slideTo = (i) => { if (sl[i]) sld.scrollTo({ left: sl[i].offsetLeft - (sld.clientWidth - sl[i].clientWidth) / 2, behavior: soft() }); };
  sp.addEventListener('click', () => slideTo(at - 1)); sn.addEventListener('click', () => slideTo(at + 1));
  const sw = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; at = sl.indexOf(e.target); $('#ex-slide .sld-c span').textContent = at + 1 + ' / ' + sl.length; sp.setAttribute('aria-disabled', String(at === 0)); sn.setAttribute('aria-disabled', String(at === sl.length - 1)); }), { root: sld, threshold: .6 });
  sl.forEach((x) => sw.observe(x));

  const stk = $('#ex-sticky .stk'), fix = $('#ex-sticky input'), heads = $$('strong', stk); let goal = 1;
  const jump = (i) => { goal = i; heads.forEach((x, n) => x.classList.toggle('now', n === i)); stk.scrollTop += heads[i].getBoundingClientRect().top - stk.getBoundingClientRect().top - (fix.checked ? 64 : 0); };
  $$('.stk-h button', stk).forEach((b, i) => b.addEventListener('click', () => jump(i)));
  fix.addEventListener('change', () => { live('ex-sticky', 'scroll-padding-top: ' + (fix.checked ? '64px' : '0') + ';'); jump(goal); });

  const lz = $$('#ex-lazy img'), lt = $('#ex-lazy .lzy-t'), got = new Set();
  const mark = (x) => { got.add(x); lt.textContent = '已下載 ' + got.size + ' / ' + lz.length + (got.size < lz.length ? ' 張，往下捲再看' : ' 張，全部下載完了'); };
  lz.forEach((x) => (x.complete && x.naturalWidth ? mark(x) : x.addEventListener('load', () => mark(x))));

  const fld = $('#ex-fluid .fld'), setFld = (v) => { const s = Math.min(56, Math.max(28, 17.0435 + .0304348 * v)); fld.style.fontSize = s + 'px'; live('ex-fluid', '/* ' + v + 'px 寬時是 ' + s.toFixed(1) + 'px */ clamp(1.75rem, 1.0652rem + 3.0435vw, 3.5rem)'); };
  $('#ex-fluid input').addEventListener('input', (e) => setFld(e.target.value));
  setFld($('#ex-fluid input').value);

  const rvl = $('#ex-reveal .rvl'), reveals = $$('p', rvl);
  const rw = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.remove('wait'); rw.unobserve(e.target); }), { root: rvl, rootMargin: '0px 0px -10% 0px' });
  const hide = () => reveals.forEach((x) => { if (x.offsetTop < rvl.clientHeight) return; x.classList.add('wait'); rw.observe(x); });
  $('#ex-reveal .rvl-b').addEventListener('click', () => { rvl.scrollTop = 0; reveals.forEach((x) => { rw.unobserve(x); x.classList.remove('wait'); }); hide(); });
  hide();

  const tl = $('#ex-tabs .tbs-l'), tabs = [...tl.children], tp = $('#ex-tabs .tbs-p');
  const says = ['椅背往後傾，坐著看書很舒服。', '寬 72 公分，深 90 公分，高 82 公分。', '羊毛布面，用乾布輕輕擦拭即可。', '由專人送到家裡，並協助組裝。'];
  const pickTab = (i) => {
    tabs.forEach((b, n) => { b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1; });
    tp.textContent = says[i]; tp.setAttribute('aria-labelledby', tabs[i].id);
    tl.scrollTo({ left: tabs[i].offsetLeft - (tl.clientWidth - tabs[i].clientWidth) / 2, behavior: soft() });
    live('ex-tabs', '第 ' + (i + 1) + ' 個 aria-selected="true"');
  };
  tabs.forEach((b, i) => b.addEventListener('click', () => pickTab(i)));
  tl.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); const n = (to + tabs.length) % tabs.length; pickTab(n); tabs[n].focus({ preventScroll: true });
  });

  $('#ex-align .chk input').addEventListener('change', (e) => { $('#ex-align .aln').classList.toggle('off', !e.target.checked); live('ex-align', 'grid-template-rows: ' + (e.target.checked ? 'subgrid' : 'none') + ';'); });

  const area = $('#demo-area'), addL = $('#ex-area .rvl-b'), lines = ['你好，我想詢問網站改版。', '目前手機上的字很小。', '希望保留原本的文章。', '想先了解流程和時間。', '謝謝！'];
  const growA = () => {
    if (!CSS.supports('field-sizing', 'content')) { const b = area.offsetHeight - area.clientHeight; area.style.height = 'auto'; area.style.height = area.scrollHeight + b + 'px'; }
    live('ex-area', 'field-sizing: content; /* 高 ' + area.offsetHeight + 'px */');
  };
  let lineN = 0;
  area.addEventListener('input', growA);
  addL.addEventListener('click', () => { if (lineN === lines.length) { area.value = ''; lineN = 0; } else area.value += (area.value ? '\n' : '') + lines[lineN++]; addL.textContent = lineN === lines.length ? '清空' : '再加一行'; growA(); });

  const pgL = $('#ex-page .pgs-l'), pgD = $('#ex-page .pgs-d'), pgI = $('img', pgD), pgB = $$('button', pgL); let pgAt = 0;
  // 名字只在切換的時候掛上，平常不留著
  const swap = (from, to, run) => {
    if (!document.startViewTransition || mq.matches) { run(); return; }
    from.style.viewTransitionName = 'home-photo';
    const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; run(); to.style.viewTransitionName = 'home-photo'; });
    t.ready.catch(() => {}); // 連點太快時，前一次會取消
    t.finished.finally(() => { to.style.viewTransitionName = ''; });
  };
  pgB.forEach((b, i) => b.addEventListener('click', () => { pgAt = i; const m = $('img', b); swap(m, pgI, () => { pgI.src = m.src; pgI.alt = b.getAttribute('aria-label').slice(3); pgL.hidden = true; pgD.hidden = false; $('button', pgD).focus({ preventScroll: true }); }); live('ex-page', 'view-transition-name: photo-' + (i + 1) + ';'); }));
  $('button', pgD).addEventListener('click', () => swap(pgI, $('img', pgB[pgAt]), () => { pgD.hidden = true; pgL.hidden = false; pgB[pgAt].focus({ preventScroll: true }); }));

  const vrt = $('#ex-vert .vrt'), [vDir, vNum] = $$('#ex-vert .chk input');
  const setV = () => { vrt.classList.toggle('flat', !vDir.checked); vrt.classList.toggle('lie', !vNum.checked); live('ex-vert', 'writing-mode: ' + (vDir.checked ? 'vertical-rl' : 'horizontal-tb') + '; ' + (vNum.checked ? '.upright { writing-mode: horizontal-tb; }' : '/* 數字躺著 */')); };
  vDir.addEventListener('change', setV); vNum.addEventListener('change', setV);

  const clm = $('#ex-calm .stage'), clmI = $('#ex-calm .chk input'), clmT = $('#ex-calm .clm-t'); let clmN = 0, clmW;
  const setClm = () => { clm.style.setProperty('--move', clmI.checked ? 0 : 1); live('ex-calm', '--move: ' + (clmI.checked ? 0 : 1) + ';'); };
  clmI.checked = mq.matches; setClm();
  clmI.addEventListener('change', setClm);
  mq.addEventListener('change', () => { clmI.checked = mq.matches; setClm(); });
  $('#ex-calm .rvl-b').addEventListener('click', () => { clearTimeout(clmW); clmT.classList.remove('show'); clmT.getBoundingClientRect(); clmT.textContent = '已加入，清單裡有 ' + ++clmN + ' 項'; clmT.classList.add('show'); clmW = setTimeout(() => clmT.classList.remove('show'), 4000); });

  /* ---------- 分類 ---------- */
  const cbar = $('.cats'), cbs = $$('button', cbar), exs = $('.exs'), cards = $$('.ex', exs), cs = $('[role=status]', cbar);
  const only = (c, quiet) => {
    cbs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === c)));
    let n = 0; cards.forEach((x) => { x.hidden = !!c && x.dataset.cat !== c; if (!x.hidden) n++; });
    exs.classList.toggle('some', !!c); if (!quiet) cs.textContent = '顯示 ' + n + ' 個範例';
    setTb($('#ex-table input').value); setSlot($('#ex-card input').value);
  };
  cbs.forEach((b) => { const c = b.dataset.c, k = document.createElement('small'); k.textContent = c ? cards.filter((x) => x.dataset.cat === c).length : cards.length; b.append(k); b.addEventListener('click', () => only(c)); });
  cbar.hidden = false;
  // 從其他地方跳到某個範例時，先恢復顯示全部
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#ex-"]'), to = a && $(a.getAttribute('href')); if (to && to.hidden) only('', true); }, true);

  const mixI = $('#demo-mix'), mixO = $('#demo-mix-out'), fullw = { ',': '，', '!': '！', '?': '？', ':': '：', ';': '；' };
  const tidy = (s) => s.replace(/["“]([^"“”]*\p{Script=Han}[^"“”]*)["”]/gu, '「$1」').replace(/\.{3,}|…+/g, '……')
    .replace(/([\p{Script=Han}」）])\s*([,!?:;])\s*/gu, (_, w, k) => w + fullw[k]).replace(/([,!?:;])\s*(?=[\p{Script=Han}「（])/gu, (k) => fullw[k.trim()])
    .replace(/(\p{Script=Han})\.(?=\s|$|[\p{Script=Han}」])/gu, '$1。');
  const setMix = () => { mixO.textContent = tidy(mixI.value) || '在上面打字，結果會出現在這裡。'; };
  mixI.addEventListener('input', setMix); setMix();
  $('#ex-mixed .chk input').addEventListener('change', (e) => { mixO.classList.toggle('tight', !e.target.checked); live('ex-mixed', 'text-autospace: ' + (e.target.checked ? 'normal' : 'no-autospace') + ';'); });

  const thm = $('#ex-dark .thm'), tbtn = $$('#ex-dark .thm-c button');
  tbtn.forEach((b) => b.addEventListener('click', () => { thm.dataset.t = b.dataset.t; tbtn.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); live('ex-dark', 'color-scheme: ' + (b.dataset.t || 'light dark') + ';'); }));

  $$('#ex-tip [popover]').forEach((x) => x.addEventListener('toggle', (e) => live('ex-tip', '<button popovertarget="tip"> // ' + (e.newState === 'open' ? '開啟' : '關閉'))));

  const box = $('#ex-scroll .read-t'), bar = $('#ex-scroll .read-bar i');
  box.addEventListener('scroll', () => { const r = box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight); bar.style.transform = 'scaleX(' + r + ')'; live('ex-scroll', 'transform: scaleX(' + Math.min(1, r).toFixed(2) + ');'); }, { passive: true });
})();
