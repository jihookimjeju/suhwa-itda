// 한국어 문장 → 수어 문장 순서(글로스) 만들기. 화면 없이 테스트하려고 순수 함수로만 둡니다.
// 실제 수어 통역을 대신할 수 없는 '기본 규칙' 안내입니다:
//  1) 조사 · 어미는 손으로 옮기지 않는다  2) 때를 나타내는 말은 맨 앞에
//  3) 무엇 · 어디 같은 의문사는 맨 뒤에  4) 과거는 '끝', 부정은 '아니다/못하다'를 동사 뒤에
//  5) 질문 · 부정은 표정(비수지 신호)으로도 나타낸다
(function (root) {
  const PARTICLES = ['', '은', '는', '이', '가', '을', '를', '에', '에서', '에게', '한테', '께', '으로', '로', '와', '과',
    '도', '만', '의', '랑', '이랑', '하고', '부터', '까지', '요', '이에요', '예요', '에요', '입니다', '이야', '야',
    '이요', '인가요', '일까요', '니', '이니', '야?'];
  const STRIP_ORDER = PARTICLES.filter(Boolean).sort((a, b) => b.length - a.length);

  // 받침이 ㅆ 인 글자가 있으면 과거로 봅니다 (먹었, 갔, 했 …)
  function hasPastMark(text) {
    for (const ch of text) {
      const code = ch.charCodeAt(0) - 0xac00;
      if (code >= 0 && code < 11172 && code % 28 === 20) return true;
    }
    return false;
  }

  function splitWords(sentence) {
    return String(sentence || '')
      .replace(/[.,!~…·"'“”‘’()]/g, ' ')
      .replace(/\?/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  // 어절 하나를 사전 단어에 맞춥니다. 가장 긴 줄기를 고릅니다.
  function matchWord(eojeol, words) {
    let best = null;
    for (const w of words) {
      for (const stem of w.stems) {
        if (!eojeol.startsWith(stem)) continue;
        const rest = eojeol.slice(stem.length);
        if (w.type === 'noun' && !PARTICLES.includes(rest)) continue;
        if (!best || stem.length > best.stem.length) best = { entry: w, stem, rest };
      }
    }
    return best;
  }

  function stripParticle(eojeol) {
    for (const p of STRIP_ORDER) {
      if (eojeol.length > p.length && eojeol.endsWith(p)) return eojeol.slice(0, -p.length);
    }
    return eojeol;
  }

  function isQuestion(sentence) {
    const s = String(sentence || '').trim();
    return s.endsWith('?') || /(니|까|나요|가요|래)\s*$/.test(s);
  }

  function toSign(sentence, words) {
    const tokens = [];
    let negation = null;
    let past = false;
    // 문법 규칙이 붙이는 말(끝 · 아니다 · 원하다)도 사전 표제어와 이어 줍니다
    const known = (word, extra) => {
      const entry = words.find((w) => w.word === word) || null;
      return { gloss: word, entry, known: !!entry, ...extra };
    };

    for (const eojeol of splitWords(sentence)) {
      if (eojeol === '안' || eojeol === '못') { negation = eojeol === '못' ? '못하다' : '아니다'; continue; }
      if (eojeol.startsWith('않')) { negation = negation || '아니다'; if (hasPastMark(eojeol)) past = true; continue; }
      if (eojeol.startsWith('싶')) { if (hasPastMark(eojeol.slice(1))) past = true; tokens.push(known('원하다')); continue; }

      const m = matchWord(eojeol, words);
      if (m) {
        // '있다'처럼 줄기 자체에 ㅆ 받침이 있는 말은 과거가 아니므로, 기본 줄기와 비교합니다
        const stemIsPast = hasPastMark(m.stem) && !hasPastMark(m.entry.stems[0]);
        if (m.entry.type === 'verb' && (stemIsPast || hasPastMark(m.rest))) past = true;
        tokens.push({ gloss: m.entry.word, entry: m.entry, known: true, cat: m.entry.cat, type: m.entry.type });
      } else {
        // 과거 표시는 동사 끝에만 붙어서 사전에 없는 말도 받침으로 확인합니다
        if (hasPastMark(eojeol)) past = true;
        tokens.push({ gloss: stripParticle(eojeol), entry: null, known: false });
      }
    }

    const time = tokens.filter((t) => t.cat === 'time');
    const wh = tokens.filter((t) => t.cat === 'wh');
    const middle = tokens.filter((t) => t.cat !== 'time' && t.cat !== 'wh');
    if (past) middle.push(known('끝', { marker: 'past' }));
    if (negation) middle.push(known(negation, { marker: 'neg' }));
    const ordered = [...time, ...middle, ...wh];

    const question = isQuestion(sentence) || wh.length > 0;
    const face = [];
    if (wh.length) face.push('의문사 질문: 눈썹을 모으고 고개를 살짝 앞으로 내밀며 묻는 표정을 짓습니다.');
    else if (question) face.push('예/아니오 질문: 눈썹을 올리고 마지막 동작에서 잠깐 멈추며 상대를 바라봅니다.');
    if (negation) face.push('부정: 고개를 좌우로 가볍게 저으며 표현합니다.');

    const notes = [];
    if (time.length) notes.push('때를 나타내는 말을 맨 앞으로 옮겼어요.');
    if (wh.length) notes.push('의문사(무엇 · 어디 …)를 문장 맨 뒤로 옮겼어요.');
    if (past) notes.push('지난 일이라서 동사 뒤에 ‘끝(완료)’을 붙였어요.');
    if (tokens.some((t) => !t.known)) notes.push('사전에 없는 단어는 국립국어원 사전에서 찾아보거나, 이름처럼 수어가 없는 말은 지문자(손가락 글자)로 한 글자씩 표현해요.');

    return { tokens: ordered, question, face, notes };
  }

  // 사전 통합검색에 넣을 말. 사전 표제어는 '감사하다'가 아니라 '감사'처럼 올라 있어 '하다'를 뗍니다.
  // 규칙으로 안 맞는 말은 data.js 에 dict 값을 따로 적습니다 (사전에서 직접 검색해 확인한 값).
  function dictKeyword(token) {
    if (token.entry && token.entry.dict) return token.entry.dict;
    const g = token.gloss;
    return g.length > 2 && g.endsWith('하다') ? g.slice(0, -2) : g;
  }

  const api = { toSign, dictKeyword, matchWord, splitWords, hasPastMark, isQuestion, stripParticle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SonmalGloss = api;
})(typeof window !== 'undefined' ? window : globalThis);
