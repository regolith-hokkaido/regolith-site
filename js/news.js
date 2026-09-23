// お知らせ：data/news.json を読み込んで表示する（管理画面から更新される）
(() => {
  const list = document.getElementById('news-list');
  if (!list) return;

  const jp = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  fetch('data/news.json', { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((data) => {
      const items = (data.items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!items.length) { list.closest('section').hidden = true; return; }
      list.innerHTML = '';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'news__item';
        const time = document.createElement('time');
        time.className = 'news__date';
        time.dateTime = item.date || '';
        time.textContent = jp(item.date || '');
        const tag = document.createElement('span');
        tag.className = 'news__tag' + (item.tag === '採用' ? ' news__tag--recruit' : '');
        tag.textContent = item.tag || 'お知らせ';
        const text = document.createElement('p');
        text.className = 'news__text';
        text.textContent = item.text || '';
        if (item.linkUrl && item.linkText) {
          const a = document.createElement('a');
          a.href = item.linkUrl;
          a.textContent = item.linkText;
          text.appendChild(a);
        }
        li.append(time, tag, text);
        list.appendChild(li);
      });
    })
    .catch(() => { /* 読み込めない場合は、お知らせは表示しない */ list.closest('section').hidden = true; });
})();
