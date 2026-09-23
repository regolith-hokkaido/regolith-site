// 映画のような演出：開幕タイトル・場面転換・ゆっくりした表示
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('cinema');
  if (reduce) return;

  // 1. 開幕タイトル（同じタブでは最初の1回だけ）
  let shown = true;
  try { shown = sessionStorage.getItem('regolith_intro') === '1'; } catch { shown = false; }
  if (!shown && document.body.dataset.intro !== 'off') {
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.innerHTML = `
      <div class="intro__inner">
        <img class="intro__logo" src="images/logo-on-dark.png" alt="" width="740" height="147">
        <p class="intro__text">次世代のエネルギーを、もっと身近に。</p>
      </div>`;
    document.body.appendChild(intro);
    document.body.classList.add('is-intro');
    const end = () => {
      intro.classList.add('is-out');
      document.body.classList.remove('is-intro');
      setTimeout(() => intro.remove(), 1200);
      try { sessionStorage.setItem('regolith_intro', '1'); } catch { /* 保存できない環境では毎回表示 */ }
    };
    setTimeout(end, 2300);
    intro.addEventListener('click', end);
  }

  // 2. 場面転換（サイト内のページ移動を暗転でつなぐ）
  document.body.classList.add('page-in');
  setTimeout(() => document.body.classList.remove('page-in'), 900);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (a.target === '_blank' || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || /^https?:/.test(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.body.classList.add('page-out');
    setTimeout(() => { location.href = href; }, 420);
  });
})();

// 流れるような動き：スクロールに連動して、要素が止まらず動き続ける
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // 動かす対象と、その「奥行き」（数値が大きいほど大きく動く）
  const layers = [];
  const add = (sel, depth, opts = {}) => {
    document.querySelectorAll(sel).forEach((el) => layers.push({ el, depth, ...opts }));
  };
  add('.hero__glow', .22);
  add('.hero__grid', .12);
  add('.hero__ray', .3);
  add('.section--tint::before', .1);
  add('.sec-head', .05);
  add('.about', .04);
  add('.detail__head', .06);
  add('.message__photo, .video-block__media', .09, { scale: true });
  add('.creed__item, .merit, .link-card, .news__item, .support', .025);
  add('.marquee__track', .0);

  const hero = document.querySelector('.hero');
  const heroInner = hero ? hero.querySelector('.hero__inner') : null;

  let current = window.scrollY;
  let target = window.scrollY;
  const vh = () => window.innerHeight;

  const frame = () => {
    target = window.scrollY;
    // ゆっくり追従させることで、ぬるっとした動きにする
    current += (target - current) * 0.085;
    const diff = current;

    layers.forEach((layer) => {
      const rect = layer.el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = (center - vh() / 2) / vh(); // -1〜1程度
      const move = -offset * layer.depth * 120;
      const scale = layer.scale ? 1 + Math.max(0, 0.06 - Math.abs(offset) * 0.04) : 1;
      layer.el.style.transform = `translate3d(0, ${move.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
    });

    // 1ページ目は、スクロールとともに奥へ引いていく
    if (heroInner) {
      const p = Math.min(diff / (vh() * 0.9), 1);
      heroInner.style.transform = `translate3d(0, ${(p * 90).toFixed(1)}px, 0) scale(${(1 - p * 0.06).toFixed(3)})`;
      heroInner.style.opacity = String(Math.max(0, 1 - p * 1.25));
    }

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // 画面に入るたびに、ゆっくり現れて、出るときは静かに薄くなる
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('in-scene', entry.isIntersecting));
    }, { threshold: 0, rootMargin: "-8% 0px -8% 0px" });
    document.querySelectorAll('.section, .cta, .partner').forEach((el) => { el.classList.add('scene'); io.observe(el); });
  }
})();
