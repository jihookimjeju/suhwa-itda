// 화면 조립: 검색 → 수어 문장 카드, 농문화 카드 돌리기
(function () {
  const { WORDS, EXAMPLES, CULTURE } = window.SonmalData;
  const { toSign, dictKeyword } = window.SonmalGloss;
  // 사전 통합검색 주소에 단어를 넣으면 그 단어의 영상 목록이 바로 뜹니다 (브라우저에서 확인함)
  const dictUrl = (word) => `https://sldict.korean.go.kr/front/search/searchAllList.do?searchKeyword=${encodeURIComponent(word)}`;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- 예시 문장 ----
  $('examples').innerHTML = EXAMPLES.map((e) => `<button type="button" class="chip" data-text="${esc(e)}">"${esc(e)}"</button>`).join('');
  $('examples').addEventListener('click', (ev) => {
    const b = ev.target.closest('.chip');
    if (!b) return;
    $('q').value = b.dataset.text;
    $('clear').hidden = false;
    show(b.dataset.text);
  });

  // 입력이 있을 때만 지우기(×) 버튼을 보여 줍니다
  $('q').addEventListener('input', () => { $('clear').hidden = !$('q').value; });
  $('clear').addEventListener('click', () => { $('q').value = ''; $('clear').hidden = true; $('q').focus(); });

  $('search').addEventListener('submit', (ev) => {
    ev.preventDefault();
    show($('q').value);
  });

  // 표제어 화면(영상 · 수형 사진 · 수형 설명)으로 바로 갑니다 (origin_no 로 열리는 것 확인함)
  const entryUrl = (no) => `https://sldict.korean.go.kr/front/sign/signContentsView.do?origin_no=${no}&top_category=CTE`;
  const photoUrl = (path) => `https://sldict.korean.go.kr/multimedia/multimedia_files/convert/${path}`;

  // 수형 사진은 바꾸지 않고(변경 금지) 원본 그대로 보여 주며 출처를 붙입니다. 못 불러오면 사진 칸만 숨깁니다.
  function photoHtml(t) {
    if (!t.entry || !t.entry.sl || !t.entry.sl[1]) return '';
    return `<figure class="photo">
        <img src="${esc(photoUrl(t.entry.sl[1]))}" alt="‘${esc(t.gloss)}’ 수형 사진" loading="lazy" onerror="this.closest('figure').hidden=true">
        <figcaption>수형 사진: 국립국어원 한국수어사전 (CC BY-NC-ND)</figcaption>
      </figure>`;
  }

  function motionHtml(t) {
    const note = t.marker === 'neg' ? '<p class="marker">앞 동작을 부정해요. 고개를 저으며 함께 표현해요.</p>' : '';
    // 대응표현으로 찾은 말(재미)은 어느 수어와 같은지 알려 줍니다
    const same = t.entry && !t.entry.indexed && t.entry.word !== t.gloss ? `<p class="marker">‘${esc(t.entry.word)}’와 같은 수어예요.</p>` : '';
    if (t.entry && t.entry.motion) return `${note}${same}<p class="motion">${esc(t.entry.motion)}</p>`;
    if (t.entry && t.entry.indexed) return `${note}<p class="motion">국립국어원 한국수어사전에 있는 수어예요. 이 사이트에는 아직 동작 설명이 없어, 수형 사진 · 설명 · 영상은 아래 링크의 사전 화면에서 볼 수 있어요.</p><p class="muted aka">사전 대응표현: ${esc(t.entry.aliases)}</p>`;
    return `${note}<p class="motion muted">이 사이트에 없는 단어예요. 사전에서 찾아보거나, 이름처럼 수어가 없는 말은 지문자로 표현해요.</p>`;
  }

  function show(sentence) {
    const box = $('result');
    const text = String(sentence || '').trim();
    box.hidden = false;
    if (!text) {
      box.innerHTML = '<p class="empty">한국어 문장을 입력해 주세요.</p>';
      return;
    }
    const r = toSign(text, WORDS, window.SonmalDictIndex);
    if (!r.tokens.length) {
      box.innerHTML = '<p class="empty">바꿀 수 있는 단어를 찾지 못했어요. 다른 문장으로 해 볼까요?</p>';
      return;
    }

    const seq = r.tokens.map((t, i) => `${i ? '<span class="arrow" aria-hidden="true">→</span>' : ''}<button type="button" class="seq-item${t.known ? '' : ' unknown'}" data-i="${i}"><span class="num">${i + 1}</span>${esc(t.gloss)}</button>`).join('');

    const notes = r.notes.map((n) => `<p class="info-line">ⓘ ${esc(n)}</p>`).join('');
    const face = r.face.map((f) => `<p class="face-line">☺ 핵심 비수지 기호(표정 · 고개): ${esc(f)}</p>`).join('');

    box.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <span class="tag-pill">입력한 한국어 문장</span>
            <p class="said">"${esc(text)}"</p>
          </div>
          <button type="button" id="copy" class="ghost-btn">⧉ 수어 어순 복사</button>
        </div>
        <hr>
        <p class="panel-title">☰ 한국수어(KSL) 단어 순서 <span>(누르면 그 동작과 수형 사진을 다시 보여 줍니다)</span></p>
        <div class="seq">${seq}</div>
        ${notes || face ? `<div class="info">${notes}${face}</div>` : ''}
      </div>
      <div class="panel stage">
        <div class="avatar-card">
          <div id="avatar" class="avatar"></div>
          <p id="av-now" class="av-now">준비</p>
          <p id="av-sub" class="av-sub">&nbsp;</p>
          <div class="av-ctrl">
            <button type="button" id="av-replay">▶ 전체 다시 보기</button>
            <button type="button" class="speed on" data-speed="1">보통</button>
            <button type="button" class="speed" data-speed="0.5">천천히</button>
          </div>
        </div>
        <article id="detail" class="detail"></article>
      </div>
      <p class="disclaimer">자동으로 만든 참고용 순서예요. 실제 수어는 상황과 지역에 따라 달라질 수 있어요.</p>`;
    last = { text, r };
    startAvatar(r);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---- HTML 저장: 지금 결과를 파일 한 장으로 내려받기 ----
  let last = null;
  $('save-html').addEventListener('click', () => {
    const btn = $('save-html');
    if (!last) {
      // 결과가 없으면 저장할 것이 없으니 검색창으로 안내합니다
      btn.lastChild.textContent = ' 먼저 문장을 넣어 주세요';
      setTimeout(() => { btn.lastChild.textContent = ' HTML 저장'; }, 2000);
      $('q').focus();
      return;
    }
    const { buildExportHtml, fileName } = window.SonmalExport;
    const html = buildExportHtml(last.text, last.r, new Date().toLocaleString('ko-KR'));
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(last.text);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // 지금 보는 단어의 수형 사진 · 설명 · 사전 링크
  function detailHtml(t, i) {
    return `
      <header><span class="num">${i + 1}</span><h3>${esc(t.gloss)}</h3></header>
      ${photoHtml(t)}
      ${motionHtml(t)}
      ${t.entry && t.entry.sl
        ? `<a class="dict" href="${esc(entryUrl(t.entry.sl[0]))}" target="_blank" rel="noopener">사전에서 ‘${esc(t.gloss)}’ 영상 보기 ↗</a>`
        : `<a class="dict" href="${esc(dictUrl(dictKeyword(t)))}" target="_blank" rel="noopener">사전에서 ‘${esc(t.gloss)}’ 찾기 ↗</a>`}`;
  }

  // ---- 아바타: 지금 하는 단어를 순서 칩 · 도해 칸에 함께 표시 ----
  let player = null;
  function startAvatar(r) {
    if (player) player.stop();
    const items = [...document.querySelectorAll('.seq-item')];
    let shown = -1;
    const showDetail = (i) => {
      if (i === shown || !r.tokens[i]) return;
      shown = i;
      $('detail').innerHTML = detailHtml(r.tokens[i], i);
    };
    showDetail(0);
    player = window.SonmalAvatarView.create($('avatar'), (i) => {
      items.forEach((el, n) => el.classList.toggle('now', n === i));
      showDetail(i);
      const t = r.tokens[i];
      $('av-now').textContent = t ? t.gloss : i === -1 ? '다 봤어요' : '준비';
      $('av-sub').textContent = !t ? ' '
        : t.sign && window.SonmalAvatar.hasSign(t.sign) ? '수형 설명을 옮긴 참고용 동작'
          : t.entry && t.entry.indexed ? '사전에 있는 수어 · 영상으로 확인'
          : '이 사이트에 없는 단어 · 사전에서 확인';
    });
    player.play(r.tokens, r.question);
    $('av-replay').addEventListener('click', () => player.play(r.tokens, r.question));
    items.forEach((el, i) => el.addEventListener('click', () => player.play(r.tokens, r.question, i)));
    document.querySelectorAll('.speed').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.speed').forEach((x) => x.classList.toggle('on', x === b));
      player.setSpeed(Number(b.dataset.speed));
    }));
    $('copy').addEventListener('click', async () => {
      const order = r.tokens.map((t) => t.gloss).join(' → ');
      try { await navigator.clipboard.writeText(order); $('copy').textContent = '✓ 복사했어요'; }
      catch { $('copy').textContent = order; } // 복사가 막힌 환경에서는 글자로라도 보여 줍니다
    });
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
