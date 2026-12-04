// 화면 조립: 검색 → 수어 문장 카드, 농문화 카드 돌리기
(function () {
  const { WORDS, EXAMPLES, CULTURE } = window.SonmalData;
  const { toSign, dictKeyword } = window.SonmalGloss;
  // 사전 통합검색 주소에 단어를 넣으면 그 단어의 영상 목록이 바로 뜹니다 (브라우저에서 확인함)
  const dictUrl = (word) => `https://sldict.korean.go.kr/front/search/searchAllList.do?searchKeyword=${encodeURIComponent(word)}`;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- 예시 문장 ----
  $('examples').innerHTML = EXAMPLES.map((e) => `<button type="button" class="chip">${esc(e)}</button>`).join('');
  $('examples').addEventListener('click', (ev) => {
    const b = ev.target.closest('.chip');
    if (!b) return;
    $('q').value = b.textContent;
    show(b.textContent);
  });

  $('search').addEventListener('submit', (ev) => {
    ev.preventDefault();
    show($('q').value);
  });

  function motionHtml(t) {
    if (t.marker === 'past') return '<p class="motion">지난 일을 마쳤다는 뜻으로 동사 뒤에 붙여요.</p>';
    if (t.marker === 'neg') return '<p class="motion">앞 동작을 부정해요. 고개를 저으며 함께 표현해요.</p>';
    if (t.entry && t.entry.motion) return `<p class="motion">${esc(t.entry.motion)}</p>`;
    return '<p class="motion muted">동작 설명이 아직 없어요. 사전 영상에서 확인해 주세요.</p>';
  }

  function show(sentence) {
    const box = $('result');
    const text = String(sentence || '').trim();
    box.hidden = false;
    if (!text) {
      box.innerHTML = '<p class="empty">한국어 문장을 입력해 주세요.</p>';
      return;
    }
    const r = toSign(text, WORDS);
    if (!r.tokens.length) {
      box.innerHTML = '<p class="empty">바꿀 수 있는 단어를 찾지 못했어요. 다른 문장으로 해 볼까요?</p>';
      return;
    }

    const seq = r.tokens.map((t, i) =>
      `<li class="seq-item${t.known || t.marker ? '' : ' unknown'}"><span class="num">${i + 1}</span>${esc(t.gloss)}</li>`).join('');

    const cards = r.tokens.map((t, i) => `
      <article class="sign">
        <header><span class="num">${i + 1}</span><h3>${esc(t.gloss)}</h3></header>
        ${motionHtml(t)}
        ${`<a class="dict" href="${esc(dictUrl(dictKeyword(t)))}" target="_blank" rel="noopener">사전에서 ‘${esc(t.gloss)}’ 영상 찾기 ↗</a>`}
      </article>`).join('');

    const face = r.face.length
      ? `<div class="face"><strong>표정도 함께</strong>${r.face.map((f) => `<p>${esc(f)}</p>`).join('')}</div>` : '';
    const notes = r.notes.length ? `<ul class="notes">${r.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '';

    box.innerHTML = `
      <div class="stage">
        <div class="avatar-card">
          <div id="avatar" class="avatar"></div>
          <p id="av-now" class="av-now">준비</p>
          <p id="av-sub" class="av-sub">&nbsp;</p>
          <div class="av-ctrl">
            <button type="button" id="av-replay">다시 보기</button>
            <button type="button" class="speed on" data-speed="1">보통</button>
            <button type="button" class="speed" data-speed="0.5">천천히</button>
          </div>
        </div>
        <div class="stage-text">
          <p class="label">입력한 문장</p>
          <p class="said">“${esc(text)}”</p>
          <p class="label">수어 문장 순서</p>
          <ol class="seq">${seq}</ol>
          ${face}
          ${notes}
        </div>
      </div>
      <p class="label">동작 하나씩 보기</p>
      <div class="signs">${cards}</div>
      <p class="disclaimer">자동으로 만든 참고용 순서예요. 실제 수어는 상황과 지역에 따라 달라질 수 있어요.</p>`;
    startAvatar(r);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---- 아바타: 지금 하는 단어를 순서 칩 · 카드에서 함께 강조 ----
  let player = null;
  function startAvatar(r) {
    if (player) player.stop();
    const items = [...document.querySelectorAll('.seq-item')];
    const cards = [...document.querySelectorAll('.sign')];
    player = window.SonmalAvatarView.create($('avatar'), (i) => {
      items.forEach((el, n) => el.classList.toggle('now', n === i));
      cards.forEach((el, n) => el.classList.toggle('now', n === i));
      const t = r.tokens[i];
      $('av-now').textContent = t ? t.gloss : i === -1 ? '끝' : '준비';
      $('av-sub').textContent = !t ? ' '
        : window.SonmalAvatar.hasSign(t.gloss) ? '참고용 동작'
          : t.marker === 'neg' ? '고개를 저으며 표현'
            : '동작 준비 중 · 사전 영상에서 확인';
    });
    player.play(r.tokens, r.question);
    $('av-replay').addEventListener('click', () => player.replay());
    document.querySelectorAll('.speed').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.speed').forEach((x) => x.classList.toggle('on', x === b));
      player.setSpeed(Number(b.dataset.speed));
    }));
  }

  // ---- 농문화: 7초마다 번갈아 보여 주기 ----
  let idx = Math.floor(Math.random() * CULTURE.length);
  let timer = null;
  $('dots').innerHTML = CULTURE.map((_, i) => `<button type="button" aria-label="${i + 1}번째 이야기"></button>`).join('');

  function render() {
    const c = CULTURE[idx];
    const card = $('culture-card');
    card.classList.remove('in');
    void card.offsetWidth; // 애니메이션을 다시 걸기 위해
    card.innerHTML = `<p class="tag">농문화 ${idx + 1} / ${CULTURE.length}</p><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p>`;
    card.classList.add('in');
    [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i === idx));
  }
  function go(step) { idx = (idx + step + CULTURE.length) % CULTURE.length; render(); restart(); }
  function restart() {
    clearInterval(timer);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => { idx = (idx + 1) % CULTURE.length; render(); }, 7000);
  }
  $('prev').addEventListener('click', () => go(-1));
  $('next').addEventListener('click', () => go(1));
  $('dots').addEventListener('click', (ev) => {
    const i = [...$('dots').children].indexOf(ev.target);
    if (i >= 0) { idx = i; render(); restart(); }
  });
  $('culture').addEventListener('mouseenter', () => clearInterval(timer));
  $('culture').addEventListener('mouseleave', restart);
  render();
  restart();
})();
