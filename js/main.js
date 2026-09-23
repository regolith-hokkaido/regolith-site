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

// 躍動感：先頭バナーをスクロールに合わせてゆっくり動かす
(() => {
  const banner = document.querySelector('.hero__banner');
  if (!banner || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let ticking = false;
  const update = () => {
    const y = Math.min(window.scrollY, 600);
    banner.style.transform = `translate3d(0, ${y * 0.06}px, 0) scale(${1 + y * 0.00008})`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
})();

// アニメーション風：見出しの一文字ずつ表示・順番に出るカード・スクロール量の表示
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // 1. スクロールの進み具合を上部のバーで表示
  const bar = document.createElement('div');
  bar.className = 'scroll-bar';
  document.body.appendChild(bar);
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 2. 見出しを一文字ずつに分ける（<em> や <br> はそのまま残す）
  const splitChars = (el) => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...child.textContent].forEach((ch) => {
            if (ch === '\n' || ch === ' ') { frag.appendChild(document.createTextNode(ch)); return; }
            const span = document.createElement('span');
            span.className = 'char';
            span.textContent = ch;
            span.style.transitionDelay = `${i * 0.035}s`;
            i += 1;
            frag.appendChild(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && !child.classList.contains('char')) {
          walk(child);
        }
      });
    };
    walk(el);
  };

  const headings = document.querySelectorAll('.page-hero__title, .sec-head__ja, .about__title, .detail__title, .cta__title, .video-block__title');
  headings.forEach(splitChars);

  // 3. 並んだカードを順番に出す
  document.querySelectorAll('.merits, .links, .creed, .news, .supports, .flow, .process, .targets, .services').forEach((group) => {
    [...group.children].forEach((child, idx) => {
      child.classList.remove('reveal', 'is-visible', 'reveal-d1', 'reveal-d2', 'reveal-d3');
      child.classList.add('stagger');
      child.style.transitionDelay = `${Math.min(idx, 8) * 0.08}s`;
    });
  });

  // 4. 画面に入ったら動かす
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.page-hero__title, .sec-head__ja, .about__title, .detail__title, .cta__title, .video-block__title, .stagger, .sec-head, .message__photo, .video-block__media').forEach((el) => io.observe(el));
})();
