// お問い合わせフォーム：入力チェック・パートナー欄の出し分け・送信
(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const prefs = ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'];
  const prefSelect = document.getElementById('f-pref');
  prefs.forEach((p) => prefSelect.add(new Option(p, p)));

  // 種別が「営業パートナーへの応募」のときだけ ③応募者情報 を表示
  const partnerGroup = document.getElementById('group-partner');
  const numMessage = document.getElementById('num-message');
  const typeGroup = document.getElementById('group-type');
  const radios = form.querySelectorAll('input[name="type"]');
  const updateType = () => {
    const checked = form.querySelector('input[name="type"]:checked');
    const isPartner = checked && checked.value === '営業パートナーへの応募';
    partnerGroup.hidden = !isPartner;
    numMessage.textContent = isPartner ? '4' : '3';
    if (checked) typeGroup.classList.remove('is-error');
  };
  radios.forEach((r) => r.addEventListener('change', updateType));

  // ?type=partner / ?type=business で種別を選んだ状態にする
  const preset = new URLSearchParams(location.search).get('type');
  if (preset === 'partner') radios[0].checked = true;
  if (preset === 'business') radios[1].checked = true;
  updateType();

  const message = document.getElementById('f-message');
  const count = document.getElementById('count');
  message.addEventListener('input', () => { count.textContent = message.value.length; });

  // 営業パートナーの紹介リンク経由なら、紹介者を送信内容に含める（30日以内）
  try {
    const saved = JSON.parse(localStorage.getItem('regolith_ref') || 'null');
    if (saved && Date.now() - saved.t < 30 * 24 * 60 * 60 * 1000) document.getElementById('f-referral').value = saved.v;
  } catch { /* 読み込めない環境では記録しない */ }

  const checkField = (input) => {
    const field = input.closest('.field');
    const ok = input.checkValidity();
    if (field) field.classList.toggle('is-error', !ok);
    return ok;
  };
  form.querySelectorAll('.field input, .field textarea, .field select').forEach((input) => {
    input.addEventListener('blur', () => { if (input.value) checkField(input); });
    input.addEventListener('input', () => { if (input.closest('.field')?.classList.contains('is-error')) checkField(input); });
    input.addEventListener('change', () => { if (input.type === 'checkbox') checkField(input); });
  });

  const result = document.getElementById('form-result');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    result.className = 'form__result';

    let firstError = null;
    const typeOk = !!form.querySelector('input[name="type"]:checked');
    typeGroup.classList.toggle('is-error', !typeOk);
    if (!typeOk) firstError = typeGroup;
    form.querySelectorAll('.field [required]').forEach((input) => {
      if (!checkField(input) && !firstError) firstError = input;
    });
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (firstError.focus) firstError.focus({ preventScroll: true });
      return;
    }

    // 手元の確認用サーバーでは Netlify Forms が動かないため送信しない
    if (['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:') {
      result.textContent = '【確認用】手元のPCでは送信されません。Netlifyに公開したページから送信すると届きます。入力チェックは正常に通過しました。';
      result.classList.add('is-warn');
      return;
    }

    submitBtn.disabled = true;
    try {
      // Netlify Forms：フォームの内容を URL エンコードしてトップ（/）へ送る
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      updateType();
      count.textContent = '0';
      result.textContent = '送信が完了しました。2営業日以内に担当者よりご連絡します。';
      result.classList.add('is-ok');
    } catch {
      result.textContent = '送信できませんでした。時間をおいて再度お試しいただくか、お電話（011-398-5945）でご連絡ください。';
      result.classList.add('is-warn');
    } finally {
      submitBtn.disabled = false;
    }
  });
})();
