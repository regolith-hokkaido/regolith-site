// ヘッダーの影・スマホメニュー・スクロール表示・数字のカウントアップ
(() => {
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (menuBtn && nav) {
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    window.addEventListener('resize', () => { if (window.innerWidth > 900) setOpen(false); });
  }

  // 営業パートナーの紹介リンク（?ref=名前）から来た人を30日間記録し、お問い合わせに添える
  try {
    const ref = new URLSearchParams(location.search).get('ref');
    if (ref) localStorage.setItem('regolith_ref', JSON.stringify({ v: ref.slice(0, 60), t: Date.now() }));
  } catch { /* 保存できない環境では記録しない */ }

  // スマホでは画像・動画を、画面に入ったときに1度だけ左からスライドして表示する
  // 枠付きの写真・動画は枠ごと動かす（中の画像だけだと枠で切れるため）
  const frames = '.message__photo, .video-block__media';
  const slideTargets = [...document.querySelectorAll(frames), ...[...document.querySelectorAll('main img')].filter((img) => !img.closest(frames))];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.matchMedia('(max-width: 900px)').matches && !reduceMotion && 'IntersectionObserver' in window) {
    const slideIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-slid');
        slideIo.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    slideTargets.forEach((el) => { el.classList.add('slide-in'); slideIo.observe(el); });
  }

  const countUp = (el) => {
    const target = Number(el.dataset.count);
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const targets = document.querySelectorAll('.reveal, [data-count]');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      if (entry.target.dataset.count) countUp(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  targets.forEach((el) => io.observe(el));
})();
