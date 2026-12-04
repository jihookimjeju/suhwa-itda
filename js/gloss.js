// 한국어 문장 → 수어 문장 순서(글로스) 만들기. 화면 없이 테스트하려고 순수 함수로만 둡니다.
// 실제 수어 통역을 대신할 수 없는 '기본 규칙' 안내입니다:
//  1) 조사 · 어미는 손으로 옮기지 않는다  2) 때를 나타내는 말은 맨 앞에
//  3) 무엇 · 어디 같은 의문사는 맨 뒤에  4) 부정은 '아니다/못하다'를 동사 뒤에
//  5) 질문 · 부정은 표정(비수지 신호)으로도 나타낸다
// 과거 · 미래는 따로 손짓을 붙이지 않습니다. 한국수어는 어제 · 오늘 같은 때 말과 문맥으로 시제를 나타내기 때문입니다.
// (예전에 과거형 뒤에 '끝'을 자동으로 붙였는데, '오늘 치킨 먹었어요 → 오늘 치킨 먹다'처럼 붙이지 않는 것이 맞아 뺐습니다)
(function (root) {
  const PARTICLES = ['', '은', '는', '이', '가', '을', '를', '에', '에서', '에게', '한테', '께', '으로', '로', '와', '과',
    '도', '만', '의', '랑', '이랑', '하고', '부터', '까지', '요', '이에요', '예요', '에요', '입니다', '이야', '야',
    '이요', '인가요', '일까요', '니', '이니', '야?'];
  // 명사 뒤에 붙는 높임 '이다'(누구세요 · 어디세요 · 누구십니까). 동사(가세요)와 헷갈리지 않게 조사 떼기에는 쓰지 않고
  // 이 사이트 단어(명사)를 찾을 때만 씁니다.
  const HONOR_COPULA = ['세요', '이세요', '신가요', '이신가요', '십니까', '이십니까', '셔요', '이셔요'];
  const STRIP_ORDER = PARTICLES.filter(Boolean).sort((a, b) => b.length - a.length);

  function splitWords(sentence) {
    return String(sentence || '')
      .replace(/[.,!~…·"'“”‘’()]/g, ' ')
      .replace(/\?/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  // 동사 줄기(가 · 갔 · 갈 · 먹 …) 뒤에 올 수 있는 어미
  const VERB_REST = new Set(['', '다', '요', '고', '고요', '서', '면', '면서', '자', '죠', '지', '지요', '지만', '지마', '네', '네요',
    '니', '니까', '냐', '나', '나요', '는', '는데', '는데요', '은', '을', '을까', '을까요', '을게', '을게요', '을래', '을래요', '기', '음',
    '어', '아', '어요', '아요', '어서', '아서', '어도', '아도', '었어', '았어', '었어요', '았어요', '었다', '았다', '었고', '았고',
    '었습니다', '았습니다', '습니다', '습니까', '세요', '셔요', '셨어요', '셨다', '십니다', '십니까', '시고', '려고', '러', '겠다',
    '겠어요', '겠습니다', '군요', '구나', '다가', '던', '도', '잖아', '잖아요', '어라', '아라', '으세요', '으면', '으니까', '으러', '은데',
    '어야', '아야', '었는데', '았는데', '에요', '라고', '라서', '었어요',
    // ㅂ 불규칙: 반가 + 워요, 고마 + 워요
    '워', '워요', '워서', '웠어', '웠어요', '웠다', '웠습니다', '운', '울',
    // 도와 + 주다: 도와주셔서 · 도와줘요
    '주다', '주세요', '주셔서', '주셨어요', '주고', '줘', '줘요', '줬어요', '줄래요', '주실래요', '주시겠어요']);
  // 감사 · 미안 · 사랑 + 하다 꼴은 '하다' 동사 줄기 뒤에서만 (오 + 해 = 오해 · 올 + 해 = 올해는 다른 단어)
  const HA_REST = new Set([
    '하다', '해', '해요', '합니다', '했어', '했어요', '했다', '했습니다', '하고', '해서', '하세요', '하셨어요', '하는', '한', '할',
    '해도', '하면', '하지', '하게', '하니', '하네요', '합니까', '했는데']);
  // '게 · 까 · 래'는 ㄹ 받침 줄기 뒤에서만 어미입니다(갈게 · 올까). 가게(가게) · 오래(오래)는 다른 단어
  const AFTER_RIEUL = new Set(['게', '게요', '까', '까요', '래', '래요', '거야', '거예요', '수', '때']);
  // 사전에 같은 모양의 단어가 있으면 그쪽을 먼저 보는 짧은 어미(가지 · 오기 · 가도 …)
  const WEAK_REST = new Set(['지', '기', '음', '도', '니', '나', '던', '네', '어', '아', '서', '고', '자', '은', '는', '을']);
  // 줄기만으로도 말이 되는 꼴(가! · 와 · 몰라 …). 나머지 줄기(배우 · 먹 · 간)만 홀로 오면 사전 단어(배우 · 먹 · 간)로 봅니다
  const STANDALONE = new Set(['가', '와', '아파', '몰라', '배워', '도와', '원해', '바래', '아니', '아뇨', '고마']);
  function verbRestOk(stem, rest, word) {
    if (VERB_REST.has(rest)) return true;
    if (rest === '야') return stem === '아니'; // 아니야 (오야 · 가야는 다른 말)
    if (HA_REST.has(rest)) return word.endsWith('하다') || word === '사랑';
    return AFTER_RIEUL.has(rest) && finalOf(stem[stem.length - 1]) === 8; // ㄹ 받침
  }

  // 어절 하나를 사전 단어에 맞춥니다. 가장 긴 줄기를 고릅니다.
  function matchWord(eojeol, words) {
    let best = null;
    for (const w of words) {
      for (const stem of w.stems) {
        if (!eojeol.startsWith(stem)) continue;
        const rest = eojeol.slice(stem.length);
        if (w.type === 'noun' && !PARTICLES.includes(rest) && !HONOR_COPULA.includes(rest)) continue;
        // 동사 줄기 뒤에는 어미만 와야 합니다: 가 + 방(가방) · 오 + 른쪽(오른쪽) · 알 + 리다(알리다)는 다른 단어
        if (w.type === 'verb' && !verbRestOk(stem, rest, w.word)) continue;
        // '-다'는 기본형 줄기 뒤에서만: 갈 + 다(갈다)는 가다가 아닙니다
        if (w.type === 'verb' && rest === '다' && stem + '다' !== w.word) continue;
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
    return s.endsWith('?') || /(니|까|나요|래)\s*$/.test(s); // '가요'는 가져가요 · 가요처럼 평서문에도 많아 뺍니다
  }

  // ---- 한글 글자 나누기 (받침 확인 · 바꾸기) ----
  const isHangul = (ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172; };
  const finalOf = (ch) => (isHangul(ch) ? (ch.charCodeAt(0) - 0xac00) % 28 : -1);
  const vowelOf = (ch) => Math.floor(((ch.charCodeAt(0) - 0xac00) % 588) / 28);
  const withFinal = (ch, f) => String.fromCharCode(ch.charCodeAt(0) - finalOf(ch) + f);
  const withVowel = (ch, v) => String.fromCharCode(0xac00 + Math.floor((ch.charCodeAt(0) - 0xac00) / 588) * 588 + v * 28 + finalOf(ch));
  const F_SS = 20; // ㅆ
  const F_B = 17; // ㅂ
  // 줄어든 모음을 되돌립니다: 봐→보, 줘→주, 셔→시, 돼→되
  const UNCONTRACT = { 9: 8, 14: 13, 6: 20, 10: 11 }; // ㅘ→ㅗ, ㅝ→ㅜ, ㅕ→ㅣ, ㅙ→ㅚ

  const HA_ENDINGS = ['했었어요', '했습니다', '했어요', '했어', '했다', '했고', '합니다', '해요', '해서', '하고', '하는', '해'];
  const VERB_ENDINGS = ['었었어요', '었습니다', '았습니다', '였습니다', '었어요', '았어요', '였어요', '습니다', '었어', '았어', '였어',
    '었다', '았다', '었고', '았고', '어요', '아요', '여요', '네요', '는데', '지만', '어서', '아서', '지요', '고요', '죠', '으면', '면', '고', '어', '아', '요', '다'];

  // 활용된 말 → 기본형 후보들 (먹었어요 → 먹다, 갔어요 → 가다, 봤어요 → 보다, 갑니다 → 가다)
  function endingBases(eojeol) {
    const out = [];
    for (const e of HA_ENDINGS) {
      if (eojeol.length > e.length && eojeol.endsWith(e)) { out.push(eojeol.slice(0, -e.length) + '하다'); break; }
    }
    for (const e of VERB_ENDINGS) {
      if (!(eojeol.length > e.length && eojeol.endsWith(e))) continue;
      let stem = eojeol.slice(0, -e.length);
      const last = stem[stem.length - 1];
      if (isHangul(last) && finalOf(last) === F_SS) {
        const open = withFinal(last, 0); // 갔 → 가
        out.push(stem.slice(0, -1) + open + '다');
        const v = vowelOf(open);
        if (UNCONTRACT[v] !== undefined) out.push(stem.slice(0, -1) + withVowel(open, UNCONTRACT[v]) + '다');
      }
      out.push(stem + '다');
      break;
    }
    // ㅂ니다: 갑니다 → 가다
    if (eojeol.endsWith('니다') && eojeol.length > 2) {
      const last = eojeol[eojeol.length - 3];
      if (isHangul(last) && finalOf(last) === F_B) out.push(eojeol.slice(0, -3) + withFinal(last, 0) + '다');
    }
    return [...new Set(out)];
  }

  // 어미가 줄기에 녹아든 말: 배고파 → 배고프다(ㅡ 탈락), 봐 → 보다, 해 → 하다.
  // 먼저 · 아마처럼 동사가 아닌 말도 같은 모양이라, 사전에서 찾을 때만 쓰고 못 찾으면 원래 말을 그대로 둡니다.
  function fusedBases(eojeol) {
    const out = [];
    const core = eojeol.endsWith('요') && eojeol.length > 1 ? eojeol.slice(0, -1) : eojeol;
    const tail = core[core.length - 1];
    if (!tail || !isHangul(tail) || finalOf(tail) !== 0) return out;
    const head = core.slice(0, -1);
    const v = vowelOf(tail);
    if (tail === '해') out.push(head + '하다');
    if (v === 0 || v === 4) out.push(head + withVowel(tail, 18) + '다', core + '다'); // ㅏ · ㅓ → ㅡ, 가 → 가다
    if (v === 9) out.push(head + withVowel(tail, 8) + '다'); // 봐 → 보다
    if (v === 14) out.push(head + withVowel(tail, 13) + '다'); // 줘 → 주다
    if (v === 6) out.push(head + withVowel(tail, 20) + '다'); // 마셔 → 마시다
    if (v === 10) out.push(head + withVowel(tail, 11) + '다'); // 돼 → 되다
    return out;
  }

  function verbBases(eojeol) {
    return [...new Set([...endingBases(eojeol), ...fusedBases(eojeol)])];
  }

  // 사전 대응표현을 찾기 쉽게 다듬습니다: "(동물)사자" → 사자, "부인(하다)" → 부인 · 부인하다, "-애"는 뺍니다
  function cleanAlias(a) {
    // 전문용어 표제어의 한자 '통신 [通信]'는 떼고 찾습니다
    const s = a.replace(/\s*\[[^\]]*\]/g, '').replace(/[?!.~]+$/, '').trim(); // 문장부호(말 다했어?)도 뗍니다
    if (!s || s.startsWith('-') || s.startsWith('※')) return []; // ※ 는 사용 주의 안내라 단어가 아닙니다
    const m = s.match(/^(.*?)\((.*?)\)(.*)$/);
    const out = m ? [m[1] + m[3], m[1] + m[2] + m[3]].map((x) => x.trim()).filter(Boolean) : [s];
    // '사회 통합'처럼 띄어 쓴 표제어는 붙여 쓴 꼴(사회통합)로도 찾습니다
    for (const x of [...out]) if (/\s/.test(x)) out.push(x.replace(/\s+/g, ''));
    return [...new Set(out)];
  }

  // 단어 찾기 표: 이 사이트 단어 → 그 단어의 사전 대응표현 → 사전 전체 색인 순서로 앞의 것이 이깁니다
  const lookupCache = new WeakMap();
  function buildLookup(words, index) {
    const key = index || words;
    const hit = lookupCache.get(key);
    if (hit && hit.words === words) return hit.map;
    const map = new Map();
    for (const w of words) map.set(w.word, w);
    for (const w of words) for (const a of (w.aka || [])) for (const c of cleanAlias(a)) if (!map.has(c)) map.set(c, w);
    for (const [id, names] of index || []) {
      const entry = { word: (cleanAlias(names.split(',')[0])[0] || names.split(',')[0]).trim(), sl: [id], aliases: names, indexed: true };
      for (const a of names.split(',')) for (const c of cleanAlias(a)) if (!map.has(c)) map.set(c, entry);
    }
    lookupCache.set(key, { words, map });
    return map;
  }

  // 사전에 표제어가 없지만 같은 뜻의 표제어가 있는 말 (사전 대응표현에서 확인: 10420 '처음, 시작, 우선, 초', 10419 '먹다, 식사')
  const SAME_MEANING = { '먼저': '우선', '밥': '식사' };

  // 이 사이트 단어 줄기로 못 찾은 어절을 기본형 · 대응표현 · 색인으로 다시 찾습니다
  function lookupEojeol(eojeol, map) {
    const noun = stripParticle(eojeol);
    const bases = verbBases(eojeol);
    for (const c of [eojeol, noun, ...bases]) {
      if (map.has(c)) return [{ base: c, entry: map.get(c) }];
      if (SAME_MEANING[c] && map.has(SAME_MEANING[c])) return [{ base: c, entry: map.get(SAME_MEANING[c]), via: SAME_MEANING[c] }];
    }
    // 사전 표제어는 '오해하다'가 아니라 '오해'처럼 올라 있는 일이 많습니다
    for (const b of bases) if (b.length > 2 && b.endsWith('하다') && map.has(b.slice(0, -2))) return [{ base: b, entry: map.get(b.slice(0, -2)) }];
    // 명사 + 있다/없다: 재미있었어요 → 재미, 재미없어요 → 재미 + 없다
    for (const b of bases) {
      const m = b.match(/^(.+?)(있|없)다$/);
      if (m && map.has(m[1])) {
        const parts = [{ base: m[1], entry: map.get(m[1]) }];
        if (m[2] === '없' && map.has('없다')) parts.push({ base: '없다', entry: map.get('없다') });
        return parts;
      }
    }
    // 끝내 못 찾으면: 조사가 붙은 명사(영화를 · 친구예요)는 조사만 떼고, 동사처럼 끝나면 기본형으로 보여 줍니다
    const suffix = eojeol.slice(noun.length);
    const nounLike = noun !== eojeol && !['요', '야', '니', '이니', '야?'].includes(suffix);
    const ending = endingBases(eojeol);
    return [{ base: nounLike || !ending.length ? noun : ending[0], entry: null }];
  }

  // 띄어쓰기를 수어 단어 단위로 맞춥니다.
  // '다음 주'처럼 떨어져 써도 사전에 한 단어(다음주)로 있으면 붙이고,
  // '주말동안'처럼 붙여 써도 '동안'은 따로 하는 수어라 뗍니다.
  function joinSplit(eojeols, map) {
    const out = [];
    for (let i = 0; i < eojeols.length; i++) {
      const next = eojeols[i + 1];
      const joined = next ? eojeols[i] + next : '';
      // 뒤 어절이 조사처럼만 붙는 경우(같이 + 가)는 붙이지 않습니다
      if (joined && stripParticle(joined).length > eojeols[i].length && map.has(stripParticle(joined))) { out.push(joined); i++; continue; }
      const m = !map.has(stripParticle(eojeols[i])) && eojeols[i].match(/^(.+?)(동안.*)$/); // 오랫동안은 한 단어
      if (m) out.push(m[1], m[2]);
      else out.push(eojeols[i]);
    }
    return out;
  }

  // 지문자: 한글을 자모로 풀어 한 글자씩 보여 줍니다. 조성현 → ㅈ ㅗ ㅅ ㅓ ㅇ ㅎ ㅕ ㄴ
  // 겹받침(ㄳ · ㄺ …)은 지문자에 따로 없으니 두 자음으로 나눕니다.
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function fingerspell(word) {
    const out = [];
    for (const ch of String(word)) {
      const c = ch.charCodeAt(0) - 0xac00;
      if (c < 0 || c > 11171) continue; // 한글 음절만
      out.push(CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)], ...JONG[c % 28]);
    }
    return out;
  }

  // 이름처럼 보이는 말: '이름은 ○○', '○○ 씨/님', 또는 흔한 성으로 시작하는 세 글자
  const SURNAMES = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예봉경';
  function looksLikeName(word, prev, next) {
    if (!/^[가-힣]{2,4}$/.test(word)) return false;
    if (prev && prev.startsWith('이름')) return true;
    if (next && /^(씨|님)/.test(next)) return true;
    // 끝이 말끝처럼 생긴 말(배고파 · 졸려 · 맛있네)은 성으로 시작해도 이름으로 보지 않습니다
    if (/[요다파퍼빠뻐워와해래까냐네죠봐줘려겠]$/.test(word)) return false;
    return word.length === 3 && SURNAMES.includes(word[0]);
  }

  // 부정어: 한국어의 '안 · 못'은 수어에 따로 없고, 부정의 종류에 맞는 부정어를 문장 끝에 둡니다.
  // 근거: 김만영 외 『한국수어학』(2018) 6장 · 표3 (의지 → 안하다, 능력 → 못하다 · 할수없다, 경험 → ~적없다,
  // 완료 → 아직, 금지 → 말다 · 금지). 사진 · 설명은 그 뜻의 사전 표제어(번호)로 잇습니다.
  const NEG = {
    '아니다': { word: '아니다' },
    '안하다': { id: 24036, via: '아니다 · 않다' },
    '못하다': { id: 10440 },
    '할수없다': { id: 10440, via: '못하다 · 할 수 없다' },
    '~적없다': { word: '없다', via: '없다' },
    '아직': { id: 3573 },
    '말다': { id: 11901 },
    '금지': { id: 11901 },
  };
  // 적 · 수 앞의 꾸밈꼴을 기본형으로: 간 → 가다, 먹은 → 먹다, 갈 → 가다, 먹을 → 먹다
  function adnominalBase(e) {
    if (e.length > 1 && (e.endsWith('은') || e.endsWith('을'))) return e.slice(0, -1) + '다';
    const last = e[e.length - 1];
    const f = finalOf(last);
    if (f === 4 || f === 8) return e.slice(0, -1) + withFinal(last, 0) + '다';
    return e;
  }

  // 붙여 쓴 말 나누기: 집가고 → 집 + 가고, 집에가고싶어 → 집에 + 가고 + 싶어.
  // 어절 그대로는 못 찾을 때만, 앞은 명사(조사 붙어도 됨) · 뒤는 동사로 둘 다 찾아질 때만 나눕니다.
  // (조성현이에요 → 조 + 성현이에요 처럼 이름을 자르지 않도록 뒤가 동사일 때만)
  function splitGlued(eojeols, words, map) {
    const inMap = (x) => map.has(x) || (SAME_MEANING[x] && map.has(SAME_MEANING[x]));
    const isNoun = (x) => {
      const m = matchWord(x, words);
      if (m && m.entry.type === 'noun') return true;
      // 한 글자 명사는 이 사이트 단어(집 · 물 …)나 같은 뜻 표(밥)만: 만지면 → 만 + 지면 처럼 자르지 않게
      const bare = stripParticle(x);
      if (bare.length < 2) return !!SAME_MEANING[bare];
      return inMap(x) || inMap(bare);
    };
    const baseIn = (b) => map.has(b) || (b.length > 2 && b.endsWith('하다') && map.has(b.slice(0, -2)));
    const isVerb = (x) => {
      const m = matchWord(x, words);
      // 명사 + 있다/없다(재미있었어요)는 따로 다루는 규칙이 있어 여기서 나누지 않습니다
      if (m && (m.entry.word === '있다' || m.entry.word === '없다')) return false;
      if (m && m.entry.type === 'verb' && m.rest) return true;
      return verbBases(x).some(baseIn);
    };
    // 동사 조각은 기본형으로 넘깁니다: 보고 → 보다 (사전의 명사 '보고'와 헷갈리지 않게)
    const verbForm = (x) => {
      const m = matchWord(x, words);
      if (m && m.entry.type === 'verb') return x;
      return verbBases(x).find(baseIn) || x;
    };
    const found = (x) => !!matchWord(x, words) || inMap(x) || inMap(stripParticle(x)) || verbBases(x).some(baseIn);
    const out = [];
    for (const e of eojeols) {
      // '가고싶어'처럼 붙은 '-고 싶다'는 먼저 뗍니다
      const want = e.match(/^(.+고)(싶.*)$/);
      const parts = want ? [want[1], want[2]] : [e];
      const nextIsWant = (eojeols[eojeols.indexOf(e) + 1] || '').startsWith('싶');
      for (const [n, x] of parts.entries()) {
        const beforeWant = (want && n === 0) || (!want && nextIsWant && x.endsWith('고'));
        if (x.startsWith('싶')) { out.push(x); continue; }
        if (found(x)) { out.push(beforeWant ? verbForm(x) : x); continue; } // '-고 싶다' 앞은 동사(보고 → 보다)
        // 앞(명사)을 짧은 것부터: 친구만나요 → 친구 + 만나요 (친구만 + 나요 가 아니라)
        let cut = null;
        for (let k = 1; k < x.length && !cut; k++) {
          if (isNoun(x.slice(0, k)) && isVerb(x.slice(k))) cut = [x.slice(0, k), verbForm(x.slice(k))];
        }
        out.push(...(cut || [x]));
      }
    }
    return out;
  }

  function toSign(sentence, words, index) {
    const map = buildLookup(words, index);
    const tokens = [];
    let negation = null;
    // 문법 규칙이 붙이는 말(아니다 · 원하다)도 사전 표제어와 이어 줍니다
    const known = (word, extra) => {
      const entry = words.find((w) => w.word === word) || null;
      return { gloss: word, entry, known: !!entry, sign: entry ? word : null, ...extra };
    };

    const eojeols = splitGlued(joinSplit(splitWords(sentence), map), words, map);
    const byId = (id) => {
      for (const [n, names] of index || []) if (n === id) return { word: names.split(',')[0].trim(), sl: [id], aliases: names, indexed: true };
      return null;
    };
    const negToken = (g) => {
      const d = NEG[g] || {};
      const entry = d.word ? words.find((w) => w.word === d.word) || null : byId(d.id);
      return { gloss: g, entry, known: !!entry, sign: entry && !entry.indexed ? entry.word : null, marker: 'neg', via: d.via };
    };
    // 어절 하나를 단어로: 이 사이트 단어 줄기 → 사전 색인
    const addWord = (eojeol, i) => {
      let m = matchWord(eojeol, words);
      // 어절 전체가 사전 표제어(제의 · 가지 · 오리 …)이면 줄기를 억지로 맞추지 않고 사전 단어를 씁니다
      if (m && map.has(eojeol) && (m.rest ? m.entry.type === 'noun' || WEAK_REST.has(m.rest)
        : m.entry.type === 'verb' && !STANDALONE.has(m.stem) && m.stem !== m.entry.word)) m = null;
      if (m) {
        tokens.push({ gloss: m.entry.word, entry: m.entry, known: true, cat: m.entry.cat, type: m.entry.type, sign: m.entry.word });
        return;
      }
      for (const p of lookupEojeol(eojeol, map)) {
        // 대응표현으로 찾으면 글로스는 그 말(재미)로, 동작 · 사진은 같은 수어(반갑다)의 것을 씁니다
        const e = p.entry;
        tokens.push(e
          ? { gloss: p.base, entry: e, known: true, cat: e.cat, sign: e.indexed ? null : e.word, via: p.via }
          : looksLikeName(p.base, eojeols[i - 1], eojeols[i + 1])
            ? { gloss: p.base, entry: null, known: false, name: true, spell: fingerspell(p.base) }
            : { gloss: p.base, entry: null, known: false });
      }
    };

    let conditional = false;
    for (let i = 0; i < eojeols.length; i++) {
      const eojeol = eojeols[i];
      const next = eojeols[i + 1] || '';
      const next2 = eojeols[i + 2] || '';
      // 문장 맨 앞의 '네 · 예'는 대답(그래요)입니다. '너'의 '네'와 헷갈리지 않게 먼저 봅니다
      if (i === 0 && (eojeol === '네' || eojeol === '예')) {
        const yes = map.get('끄덕이다');
        tokens.push(yes ? { gloss: '예', entry: yes, known: true, sign: yes.indexed ? null : yes.word } : { gloss: '예', entry: null, known: false });
        continue;
      }
      // 경험 부정: 간 적 없어요 → 가다 ~적없다
      if (/^적(이|은|도)?$/.test(next) && next2.startsWith('없')) { addWord(adnominalBase(eojeol), i); negation = '~적없다'; i += 2; continue; }
      // 능력 부정: 갈 수 없어요 → 가다 할수없다
      if (/^수(가|는|도)?$/.test(next) && next2.startsWith('없')) { addWord(adnominalBase(eojeol), i); negation = '할수없다'; i += 2; continue; }
      // 금지: 만지지 마세요 → 만지다 말다
      if (eojeol.length > 1 && eojeol.endsWith('지') && /^(마|말)/.test(next)) { addWord(eojeol.slice(0, -1) + '다', i); negation = '말다'; i += 1; continue; }
      // 금지: 만지면 안 돼요 → 만지다 금지
      if (eojeol.endsWith('면') && next === '안' && /^(돼|된|됩|되)/.test(next2)) { addWord(eojeol, i); negation = '금지'; i += 2; continue; }
      if (eojeol === '못') { negation = '못하다'; continue; }
      if (eojeol === '안') { negation = negation || '안하다'; continue; }
      if (eojeol.startsWith('않')) { negation = negation || '안하다'; continue; }
      if (eojeol.startsWith('싶')) { tokens.push(known('원하다')); continue; }
      if (eojeol.length > 1 && eojeol.endsWith('면')) conditional = true;
      addWord(eojeol, i);
    }

    // 완료 부정: 아직 안 봤어요 → 영화 보다 아직 (아직이 부정어 자리로 갑니다)
    const stillAt = tokens.findIndex((t) => t.gloss === '아직');
    if (negation === '안하다' && stillAt >= 0) { tokens.splice(stillAt, 1); negation = '아직'; }

    // 때를 나타내는 말은 맨 앞(시제는 동사가 아니라 때 말로 나타냅니다).
    // 의문사 자리는 문장 앞 · 가운데 · 끝 모두 쓰여 정해진 규칙이 없어, 한국어 문장의 자리를 그대로 둡니다.
    const time = tokens.filter((t) => t.cat === 'time');
    const wh = tokens.filter((t) => t.cat === 'wh');
    const rest = tokens.filter((t) => t.cat !== 'time');
    if (negation) rest.push(negToken(negation));
    const ordered = [...time, ...rest];

    // 표정 · 고개(비수지)는 단어와 함께 나타나는 문법입니다 (『한국수어학』 비수지 표지)
    const question = isQuestion(sentence) || wh.length > 0;
    const face = [];
    if (wh.length) face.push('의문사 질문: 묻는 표정으로 상대를 바라보며, 의문사에서 눈썹과 고개로 질문임을 드러냅니다.');
    else if (question) face.push('예/아니오 질문(q): 눈썹을 올리고 눈을 크게 뜬 채 상대를 바라보며, 머리나 어깨를 살짝 앞으로 내밉니다. 질문 단어를 따로 넣지 않습니다.');
    if (conditional) face.push('조건(-면): 조건 부분에서 시선을 아래로 하고 눈썹을 올리며 턱을 당기고, 고개를 끄덕인 뒤 뒷말로 넘어갑니다.');
    if (negation) face.push('부정(neg): 부정어와 함께 고개를 좌우로 젓고 눈썹을 내립니다.');

    const notes = [];
    if (time.length) notes.push('때를 나타내는 말을 맨 앞으로 옮겼어요. 수어는 동사 모양이 아니라 때 말로 시제를 나타내요.');
    if (negation) notes.push(`부정은 ‘안 · 못’ 같은 말 대신, 뜻에 맞는 부정어(${negation})를 문장 끝에 둬요.`);
    if (tokens.some((t) => t.name)) notes.push('이름은 수어 단어가 없어 지문자(손가락 글자)로 자모를 한 글자씩 표현해요.');
    if (tokens.some((t) => !t.known && !t.name)) notes.push('사전에 없는 단어는 국립국어원 사전에서 찾아보거나, 이름처럼 수어가 없는 말은 지문자(손가락 글자)로 한 글자씩 표현해요.');

    return { tokens: ordered, question, face, notes };
  }

  // 사전 통합검색에 넣을 말. 사전 표제어는 '감사하다'가 아니라 '감사'처럼 올라 있어 '하다'를 뗍니다.
  // 규칙으로 안 맞는 말은 data.js 에 dict 값을 따로 적습니다 (사전에서 직접 검색해 확인한 값).
  function dictKeyword(token) {
    if (token.entry && token.entry.dict) return token.entry.dict;
    const g = token.gloss;
    return g.length > 2 && g.endsWith('하다') ? g.slice(0, -2) : g;
  }

  const api = { toSign, dictKeyword, matchWord, splitWords, isQuestion, stripParticle, verbBases, cleanAlias, fingerspell };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SonmalGloss = api;
})(typeof window !== 'undefined' ? window : globalThis);
