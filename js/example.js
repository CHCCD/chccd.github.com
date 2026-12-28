// 範例內頁：分頁、複製、示範控制
(() => {
  const tabs = [...document.querySelectorAll('.code-t [role=tab]')];
  const copy = document.querySelector('.copy'), status = document.querySelector('.copy-s');
  let on = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  const show = (t) => {
    on = t;
    tabs.forEach((x) => {
      const hit = x === t;
      x.setAttribute('aria-selected', String(hit)); x.tabIndex = hit ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !hit;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => {
      const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (n) { const to = tabs[(i + n + tabs.length) % tabs.length]; show(to); to.focus(); }
    });
  });
  let tm;
  const say = (s) => { copy.textContent = s; status.textContent = s; clearTimeout(tm); tm = setTimeout(() => { copy.textContent = '複製'; status.textContent = ''; }, 2000); };
  copy.addEventListener('click', async () => {
    const el = document.getElementById(on.getAttribute('aria-controls'));
    try { await navigator.clipboard.writeText(el.textContent); say('已複製'); }
    catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say('已選取'); }
  });

  // 示範放在 iframe，跑的就是頁面上那三段程式碼
  const frame = document.querySelector('.demo-in iframe'), ctl = document.querySelector('.ctls');
  if (!ctl) return;
  const { sel, prop, unit = '' } = ctl.dataset, range = ctl.querySelector('input'), out = ctl.querySelector('output');
  const btns = [...ctl.querySelectorAll('[data-v]')];
  const apply = (v) => {
    const el = frame.contentDocument && frame.contentDocument.querySelector(sel);
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    if (range) range.value = v;
    if (!el) return;
    el.style.setProperty(prop, v + unit);
    if (out) out.textContent = (prop === 'width' ? Math.round(el.getBoundingClientRect().width) : v) + ' px';
    if (ctl.dataset.click) { const b = frame.contentDocument.querySelector(ctl.dataset.click); if (ready) b.click(); }
  };
  let val = ctl.dataset.start, ready = false;
  btns.forEach((b) => b.addEventListener('click', () => apply(val = b.dataset.v)));
  if (range) range.addEventListener('input', () => apply(val = range.value));
  const init = () => { apply(val); ready = true; };
  frame.addEventListener('load', init);
  if (frame.contentDocument && frame.contentDocument.readyState === 'complete' && frame.contentDocument.querySelector(sel)) init();
  addEventListener('resize', () => { if (prop === 'width') apply(val); });
})();
