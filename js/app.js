// 화면 조립: 검색 → 수어 문장 카드, 농문화 카드 돌리기
(function () {
  const { WORDS, EXAMPLES, CULTURE, FINGER } = window.SonmalData;
  const { toSign, dictKeyword } = window.SonmalGloss;
  // 사전 통합검색 주소에 단어를 넣으면 그 단어의 영상 목록이 바로 뜹니다 (브라우저에서 확인함)
  const dictUrl = (word) => `https://sldict.korean.go.kr/front/search/searchAllList.do?searchKeyword=${encodeURIComponent(word)}`;

  // 규칙으로 자동으로 만든 결과라 틀릴 수 있다는 점을 결과마다 알립니다
  const CAUTION = '아직 완벽하지 않은 참고용 순서예요. 수어 어순이나 단어 · 문장이 잘못됐을 수도 있어요.';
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

  // 색인으로 찾은 표제어도 사전의 수형 사진 · 수형 설명(원문)을 보여 줍니다 (js/dict-detail.js)
  // 일상생활 수어를 먼저, 없는 말은 전문용어 수어에서 찾습니다 (앞의 것이 이깁니다). 표는 한 번만 만듭니다.
  const ALL_INDEX = [...(window.SonmalDictIndex || []), ...(window.SonmalDictIndexSpe || [])];
  // 전문용어 상세(사진 · 설명)는 커서 화면을 연 뒤에 따로 받습니다. 받기 전에는 사전 링크만 보여 줍니다.
  const speDetail = () => window.SonmalDictDetailSpe || {};
  const ALL_DETAIL = new Proxy({}, { get: (_, id) => (window.SonmalDictDetail || {})[id] || speDetail()[id] });
  const isSpe = (t) => !!(t.entry && t.entry.indexed && !(window.SonmalDictDetail || {})[t.entry.sl[0]] && speDetail()[t.entry.sl[0]]);
  const speScript = document.createElement('script');
  speScript.src = 'js/dict-detail-spe.js';
  speScript.onload = () => { if (last) show(last.text, true); };
  document.body.appendChild(speScript);
  const detailOf = (t) => (t.entry && t.entry.indexed && ALL_DETAIL[t.entry.sl[0]]) || null;
  const photosOf = (t) => {
    const d = detailOf(t);
    if (d) return d[0];
    return t.entry && t.entry.sl && t.entry.sl[1] ? [t.entry.sl[1]] : [];
  };

  // 수형 사진은 바꾸지 않고(변경 금지) 원본 그대로 보여 주며 출처를 붙입니다. 못 불러오면 그 사진만 숨깁니다.
  function photoHtml(t) {
    const list = photosOf(t);
    if (!list.length) return '';
    const imgs = list.map((p, n) => `<img src="${esc(photoUrl(p))}" alt="‘${esc(t.gloss)}’ 수형 사진${list.length > 1 ? ` ${n + 1}` : ''}" loading="lazy" onerror="this.hidden=true">`).join('');
    return `<figure class="photo${list.length > 1 ? ' many' : ''}">
        ${imgs}
        <figcaption>수형 사진: 국립국어원 한국수어사전 (CC BY-NC-ND)</figcaption>
      </figure>`;
  }

  // 지문자: 자모마다 사전의 수형 사진을 원본 그대로 보여 주고, 누르면 그 자모의 사전 화면(영상)으로 갑니다
  function spellHtml(spell) {
    const cards = spell.map((j, n) => {
      const f = FINGER[j];
      const imgs = f ? f.slice(1).map((p) => `<img src="${esc(photoUrl(p))}" alt="지문자 ‘${esc(j)}’ 수형 사진" loading="lazy" onerror="this.hidden=true">`).join('') : '';
      const body = `<span class="spell-no">${n + 1}</span><strong>${esc(j)}</strong>${imgs}`;
      return f ? `<a class="spell-card" href="${esc(entryUrl(f[0]))}" target="_blank" rel="noopener" title="사전에서 ‘${esc(j)}’ 영상 보기">${body}</a>` : `<span class="spell-card">${body}</span>`;
    }).join('');
    return `<div class="spell" aria-label="지문자 순서">${cards}</div><p class="muted spell-src">지문자 수형 사진: 국립국어원 한국수어사전 (CC BY-NC-ND) · 사진을 누르면 사전 영상으로 이동해요</p>`;
  }

  function motionHtml(t) {
    const note = t.marker === 'neg' ? '<p class="marker">부정어예요. 한국어의 ‘안 · 못’ 대신 뜻에 맞는 부정어를 문장 끝에 두고, 고개를 좌우로 저으며 눈썹을 내려요.</p>' : '';
    // 대응표현으로 찾은 말(재미)은 어느 수어와 같은지 알려 줍니다
    const same = t.entry && !t.entry.indexed && !t.via && t.entry.word !== t.gloss ? `<p class="marker">‘${esc(t.entry.word)}’와 같은 수어예요.</p>` : '';
    const via = t.via ? `<p class="marker">사전에 ‘${esc(t.gloss)}’ 표제어가 따로 없어, 같은 뜻(${esc(t.via)})의 수어를 보여 줘요.</p>` : '';
    if (t.entry && t.entry.motion) return `${note}${via}${same}<p class="motion">${esc(t.entry.motion)}</p>`;
    const d = detailOf(t);
    const spe = isSpe(t) ? '<p class="marker">국립국어원 한국수어사전 ‘전문용어 수어’에 있는 단어예요.</p>' : '';
    if (d && d[1]) return `${note}${via}${spe}<p class="motion">${esc(d[1])}</p>${d[2] ? `<p class="muted aka">결합정보: ${esc(d[2])}</p>` : ''}<p class="muted aka">수형 설명: 국립국어원 한국수어사전 원문 · 사전 대응표현: ${esc(t.entry.aliases)}</p>`;
    if (t.entry && t.entry.indexed) return `${note}<p class="motion">국립국어원 한국수어사전에 있는 수어예요. 이 사이트에는 아직 동작 설명이 없어, 수형 사진 · 설명 · 영상은 아래 링크의 사전 화면에서 볼 수 있어요.</p><p class="muted aka">사전 대응표현: ${esc(t.entry.aliases)}</p>`;
    if (t.name) return `<p class="motion">이름이라 수어 단어 대신 <strong>지문자</strong>로 한 글자씩 표현해요. 순서대로 따라 해 보세요.</p>${spellHtml(t.spell)}`;
    return `${note}<p class="motion muted">이 사이트에 없는 단어예요. 사전에서 찾아보거나, 이름처럼 수어가 없는 말은 지문자로 표현해요.</p>`;
  }

  function show(sentence, quiet) {
    const box = $('result');
    const text = String(sentence || '').trim();
    box.hidden = false;
    if (!text) {
      box.innerHTML = '<p class="empty">한국어 문장을 입력해 주세요.</p>';
      return;
    }
    const r = toSign(text, WORDS, ALL_INDEX);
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
        <p class="panel-title">☰ 한국수어(KSL) 단어 순서 <span>(누르면 그 단어의 수형 사진과 설명을 보여 줍니다)</span></p>
        <p class="caution">⚠ ${esc(CAUTION)}</p>
        <div class="seq">${seq}</div>
        ${notes || face ? `<div class="info">${notes}${face}</div>` : ''}
      </div>
      <div class="panel">
        <article id="detail" class="detail"></article>
      </div>
      <p class="disclaimer">${esc(CAUTION)} 실제 수어는 상황 · 지역 · 사람에 따라 달라지니, 농인이나 수어 통역사에게 확인해 보세요.</p>`;
    last = { text, r };
    bindResult(r);
    if (!quiet) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); // 전문용어 상세를 받은 뒤 다시 그릴 때는 움직이지 않습니다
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
    const html = buildExportHtml(last.text, last.r, new Date().toLocaleString('ko-KR'), ALL_DETAIL);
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

  // ---- 순서 칩을 누르면 그 단어의 수형 사진 · 설명을 보여 줍니다 ----
  function bindResult(r) {
    const items = [...document.querySelectorAll('.seq-item')];
    const showDetail = (i) => {
      items.forEach((el, n) => el.classList.toggle('now', n === i));
      $('detail').innerHTML = detailHtml(r.tokens[i], i);
    };
    showDetail(0);
    items.forEach((el, i) => el.addEventListener('click', () => showDetail(i)));
    $('copy').addEventListener('click', async () => {
      const order = r.tokens.map((t) => (t.name ? `${t.gloss}(지문자 ${t.spell.join(', ')})` : t.gloss)).join(' → ');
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
