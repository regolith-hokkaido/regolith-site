// 相談日の予約：日にち選び・入力チェック・送信（受付は向井建装と共通の Google スプレッドシート）
(() => {
  const form = document.getElementById('yoyaku-form');
  if (!form) return;

  const demo = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
  const API = 'https://script.google.com/macros/s/AKfycbwAWADsBuRg23a_B63Habw9WOm7qs3IrCxA0tEDo988JHnoGFo3fWq8yeW_JzyWuyuL/exec';
  // 受付側（コード.gs）と同じ決まり：3日後〜90日先、月曜定休
  const MIN = 3, MAX = 90, OFF = 1, W = '日月火水木金土';
  const HOLIDAYS = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05'];
  const SLOTS = [['午前', '9:00〜12:00'], ['午後①', '13:00〜15:00'], ['午後②', '15:00〜17:00']];

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = new Date();
  const plus = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  const lo = plus(MIN), hi = plus(MAX);
  let blocked = new Set(HOLIDAYS);
  const full = (d, s) => blocked.has(`${d} ${s}`);
  const ok = (d) => d >= lo && d <= hi && d.getDay() !== OFF && !blocked.has(key(d)) && SLOTS.some(([a]) => !full(key(d), a));
  const label = (s) => { const d = new Date(`${s.date}T00:00:00`); return `${d.getMonth() + 1}月${d.getDate()}日（${W[d.getDay()]}）${s.slot}`; };

  const first = new Date(lo);
  while (!ok(first) && first < hi) first.setDate(first.getDate() + 1);
  const pick = { 1: {}, 2: {} };
  [1, 2].forEach((n) => { pick[n].m = new Date(first.getFullYear(), first.getMonth(), 1); });

  const draw = (n) => {
    const s = pick[n], y = s.m.getFullYear(), mo = s.m.getMonth();
    let h = `<div class="yk-mon"><button type="button" data-go="-1" aria-label="前の月" ${s.m <= new Date(lo.getFullYear(), lo.getMonth(), 1) ? 'disabled' : ''}>‹</button><span aria-live="polite">${y}年${mo + 1}月</span><button type="button" data-go="1" aria-label="次の月" ${new Date(y, mo + 1, 1) > hi ? 'disabled' : ''}>›</button></div><div class="yk-cal">${[...W].map((w) => `<span>${w}</span>`).join('')}${'<i></i>'.repeat(s.m.getDay())}`;
    for (let i = 1; i <= new Date(y, mo + 1, 0).getDate(); i++) {
      const d = new Date(y, mo, i), k = key(d);
      h += `<button type="button" data-d="${k}" aria-label="${mo + 1}月${i}日" aria-pressed="${s.date === k}" ${ok(d) ? '' : 'disabled'}>${i}</button>`;
    }
    h += `</div><div class="yk-slots">${SLOTS.map(([a, b]) => `<button type="button" data-s="${a}" aria-pressed="${s.slot === a}" ${full(s.date, a) ? 'disabled' : ''}>${a}<small>${full(s.date, a) ? '予約済み' : b}</small></button>`).join('')}</div>`;
    if (s.date && s.slot) h += `<p class="yk-sum">${label(s)}</p>`;
    $(`yk${n}`).querySelector('.yk-pick').innerHTML = h;
    if (s.date && s.slot) $(`yk${n}`).classList.remove('is-error');
  };
  [1, 2].forEach((n) => {
    draw(n);
    $(`yk${n}`).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const s = pick[n];
      let q = '';
      if (b.dataset.go) { s.m = new Date(s.m.getFullYear(), s.m.getMonth() + Number(b.dataset.go), 1); q = `[data-go="${b.dataset.go}"]`; }
      if (b.dataset.d) { s.date = b.dataset.d; if (full(s.date, s.slot)) delete s.slot; q = `[data-d="${s.date}"]`; }
      if (b.dataset.s) { s.slot = b.dataset.s; q = `[data-s="${s.slot}"]`; }
      draw(n);
      $(`yk${n}`).querySelector(q)?.focus();
    });
  });
  const update = (list) => {
    blocked = new Set([...HOLIDAYS, ...list]);
    [1, 2].forEach((n) => {
      const s = pick[n];
      if (s.date && !ok(new Date(`${s.date}T00:00:00`))) delete s.date;
      if (full(s.date, s.slot)) delete s.slot;
      draw(n);
    });
  };
  fetch(`${API}?blocked=1&b=r`).then((r) => r.json()).then(update).catch(() => {});

  // /yoyaku?topic=denki などで、相談したいことを選んだ状態にする
  const radios = [...form.elements.topic];
  const preset = { denki: 0, solar: 1, tsushin: 2, tosou: 3 }[new URLSearchParams(location.search).get('topic')];
  if (preset !== undefined) radios[preset].checked = true;
  radios.forEach((r) => r.addEventListener('change', () => $('yk-topic').classList.remove('is-error')));

  $('yk-demo').hidden = !demo;
  const result = $('yk-result'), btn = form.querySelector('button[type="submit"]');
  btn.disabled = false;
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const say = (t) => { result.textContent = t; result.className = `form__result${t ? ' is-warn' : ''}`; };
  const fields = {
    name: (v) => v.trim() !== '',
    tel: (v) => /^0\d{9,10}$/.test(v.normalize('NFKC').replace(/[^\d]/g, '')),
    email: (v) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v.trim()),
    address: (v) => v.trim() !== '',
  };
  const check = (k) => { const el = form.elements[k], good = fields[k](el.value); el.closest('.field').classList.toggle('is-error', !good); el.setAttribute('aria-invalid', !good); return good; };
  Object.keys(fields).forEach((k) => {
    form.elements[k].addEventListener('blur', (e) => { if (e.target.value) check(k); });
    form.elements[k].addEventListener('input', (e) => { if (e.target.closest('.field').classList.contains('is-error')) check(k); });
  });
  form.elements.agree.addEventListener('change', (e) => { if (e.target.checked) $('yk-agree').classList.remove('is-error'); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    say('');
    const a = pick[1], b = pick[2], same = a.date && a.slot && a.date === b.date && a.slot === b.slot, bad = [];
    const mark = (el, wrong) => { el.classList.toggle('is-error', wrong); if (wrong) bad.push(el); };
    mark($('yk-topic'), !radios.some((r) => r.checked));
    mark($('yk1'), !(a.date && a.slot));
    $('yk2e').textContent = same ? '第2希望は、第1希望と違う日か時間にしてください' : '第2希望の日にちと時間を選んでください';
    mark($('yk2'), !(b.date && b.slot) || same);
    Object.keys(fields).forEach((k) => { if (!check(k)) bad.push(form.elements[k]); });
    mark($('yk-agree'), !form.elements.agree.checked);
    if (bad.length) {
      say('まだ入っていない所、確かめてほしい所があります。赤い文字の所を見てください。');
      bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      (bad[0].matches('input') ? bad[0] : bad[0].querySelector('input, button:enabled'))?.focus({ preventScroll: true });
      return;
    }
    const v = Object.fromEntries(new FormData(form)), u = new URLSearchParams(location.search);
    const body = { ...v, brand: 'regolith', id, date1: a.date, slot1: a.slot, date2: b.date, slot2: b.slot, from: `レゴリスHP ${u.get('utm_content') || u.get('from') || ''}`.trim() };
    btn.disabled = true;
    btn.textContent = '送信しています…';
    try {
      if (!demo) {
        const j = await (await fetch(API, { method: 'POST', body: JSON.stringify(body) })).json();
        if (j.blocked) update(j.blocked);
        if (!j.ok) throw new Error(j.message || '');
        if (window.gtag) gtag('event', 'generate_lead', { place: 'yoyaku' });
      }
      $('yk-sum').append(`第1希望　${label(a)}`, document.createElement('br'), `第2希望　${label(b)}`);
      form.hidden = true;
      $('yk-done').hidden = false;
      $('yk-done').focus({ preventScroll: true });
      $('yk-done').scrollIntoView({ block: 'center' });
    } catch (x) {
      const own = /[ぁ-ん]/.test(x.message) ? x.message : '送信できませんでした。';
      say(`${own} もう一度押すか、011-398-5945 へお電話ください。`);
      btn.disabled = false;
      btn.textContent = 'この日にちで申し込む';
    }
  });
})();
