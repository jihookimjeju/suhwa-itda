// 기본형 만들기 · 대응표현 · 사전 색인 찾기
const test = require('node:test');
const assert = require('node:assert');
const { toSign, verbBases, cleanAlias } = require('../js/gloss.js');
const { WORDS } = require('../js/data.js');

// 실제 색인 대신 작은 가짜 색인으로 규칙만 확인합니다
const INDEX = [[999, '치킨,닭튀김'], [998, '마시다,음료'], [997, '(온도를)내리다']];
const glosses = (s) => toSign(s, WORDS, INDEX).tokens.map((t) => t.gloss);

test('활용된 말을 기본형으로', () => {
  assert.ok(verbBases('먹었어요').includes('먹다'));
  assert.ok(verbBases('갔어요').includes('가다'));
  assert.ok(verbBases('봤어요').includes('보다'));
  assert.ok(verbBases('갑니다').includes('가다'));
  assert.ok(verbBases('공부했어요').includes('공부하다'));
});

test('대응표현 다듬기', () => {
  assert.deepStrictEqual(cleanAlias('(온도를)내리다'), ['내리다', '온도를내리다']);
  assert.deepStrictEqual(cleanAlias('-애'), []);
});

test('명사 + 있다 → 명사, 대응표현(재미)은 같은 수어(반갑다)로', () => {
  const r = toSign('영화 재미있었어요', WORDS, INDEX);
  assert.deepStrictEqual(r.tokens.map((t) => t.gloss), ['영화', '재미']);
  assert.strictEqual(r.tokens[1].sign, '반갑다');
});

test('명사 + 없다 → 명사 + 없다', () => {
  assert.deepStrictEqual(glosses('영화 재미없어요'), ['영화', '재미', '없다']);
});

test('사전 색인에 있는 말은 표제어로 이어진다', () => {
  const r = toSign('오늘 치킨 마셨어요', WORDS, INDEX);
  assert.deepStrictEqual(r.tokens.map((t) => t.gloss), ['오늘', '치킨', '마시다']);
  assert.strictEqual(r.tokens[1].entry.sl[0], 999);
  assert.ok(r.tokens[1].entry.indexed);
});

test('끝내 없는 동사도 기본형으로 보여 준다', () => {
  assert.deepStrictEqual(glosses('어제 산책했어요'), ['어제', '산책하다']);
});

test('실제 사전 색인: 영화 · 치킨 같은 단어도 표제어로 찾는다', () => {
  const REAL = require('../js/dict-index.js');
  assert.ok(REAL.length > 3000);
  const r = toSign('영화 재미있었어요', WORDS, REAL);
  assert.deepStrictEqual(r.tokens.map((t) => t.gloss), ['영화', '재미']);
  assert.strictEqual(r.tokens[0].entry.sl[0], 7145);
  const y = toSign('네, 맞아요', WORDS, REAL).tokens;
  assert.strictEqual(y[0].gloss, '예');
  assert.strictEqual(y[0].entry.sl[0], 10824);
  assert.strictEqual(toSign('네가 왔어요', WORDS, REAL).tokens[0].gloss, '너');
  const s = toSign('주말에 비빔밥 먹었어요', WORDS, REAL).tokens;
  assert.strictEqual(s.find((t) => t.gloss === '비빔밥').entry.sl[0], 5354);
});

test('봤어요 → 보다 (줄기 없이 대응표현으로)', () => {
  assert.deepStrictEqual(glosses('영화 봤어요'), ['영화', '보다']);
});

test('띄어쓰기를 수어 단어로: 다음 주 → 다음주, 주말동안 → 주말 · 동안', () => {
  const REAL = require('../js/dict-index.js');
  const r = toSign('주말동안 잘 쉬고 다음 주 월요일에 만나요', WORDS, REAL).tokens;
  assert.deepStrictEqual(r.map((t) => t.gloss), ['주말', '동안', '잘', '쉬다', '다음주', '월요일', '만나다']);
  assert.strictEqual(r[4].entry.sl[0], 6443);
});

test('사전에서 모은 수형 사진 · 설명 파서', () => {
  const { parse } = require('../tools/build-dict-detail.js');
  const html = '<dl class="content_view_dis"><dt class="x">수형 사진</dt><dd><a href="http://x/convert/20151121/213686/IMG000204379_700X466.jpg"><img src="http://x/convert/20151121/213686/IMG000204379_700X466.jpg"></a></dd>'
    + '<dt class="x">수형 설명</dt><dd>두 주먹의 2지를 편다.</dd><br/><dt class="x">결합정보</dt><dd>[남성/위]</dd></dl><span class="copy">[저작자표시-비영리-변경금지] ...</span>';
  assert.deepStrictEqual(parse(html), { lic: '저작자표시-비영리-변경금지', imgs: ['20151121/213686/IMG000204379_700X466.jpg'], desc: '두 주먹의 2지를 편다.', combo: '[남성/위]' });
});

test('먼저 갈게 → 먼저 · 가다 (먼즈다 아님), 같이 가 · 나중에 봐 · 빨리 와', () => {
  const REAL = require('../js/dict-index.js');
  const g = (s) => toSign(s, WORDS, REAL).tokens.map((t) => t.gloss);
  assert.deepStrictEqual(g('먼저 갈게'), ['먼저', '가다']);
  assert.strictEqual(toSign('먼저 갈게', WORDS, REAL).tokens[0].entry.sl[0], 10420);
  assert.deepStrictEqual(g('같이 가'), ['같이', '가다']);
  assert.deepStrictEqual(g('나중에 봐'), ['나중', '보다']);
  assert.deepStrictEqual(g('빨리 와'), ['빨리', '오다']);
  // 못 찾은 말은 지어낸 기본형 대신 원래 말 그대로
  assert.deepStrictEqual(glosses('먼저'), ['먼저']);
});

test('전체 점검: 사전 색인의 모든 대응표현을 검색하면 그 말(또는 같은 모양의 다른 표제어)로 나온다', () => {
  const REAL = require('../js/dict-index.js');
  const { cleanAlias: clean } = require('../js/gloss.js');
  // 일부러 다르게 보여 주는 말: 동사 활용(가요 · 가면 · 와), 대답(네), 부정(안 · 못 · 않다), 같은 수어(당신 → 너, 저 → 나)
  const ALLOWED = new Set(['가요', '가면', '와', '네', '안', '못', '않다', '당신', '저']);
  const bad = [];
  for (const [, names] of REAL) for (const raw of names.split(',')) for (const w of clean(raw)) {
    if (/\s/.test(w) || ALLOWED.has(w)) continue;
    const t = toSign(w, WORDS, REAL).tokens;
    if (t.length !== 1 || !t[0].entry) { bad.push(`${w} → ${t.map((x) => x.gloss).join(' · ')}`); continue; }
    const e = t[0].entry;
    const names2 = [e.word, ...(e.aka || []).flatMap(clean), ...String(e.aliases || '').split(',').flatMap(clean)];
    if (!names2.includes(w)) bad.push(`${w} → ${t[0].gloss}`);
  }
  assert.deepStrictEqual(bad, []);
});

test('줄기가 다른 단어 앞부분과 겹쳐도 엉뚱한 단어로 바꾸지 않는다', () => {
  const REAL = require('../js/dict-index.js');
  const g = (s) => toSign(s, WORDS, REAL).tokens.map((t) => t.gloss);
  assert.deepStrictEqual(g('가방'), ['가방']);
  assert.deepStrictEqual(g('가격'), ['가격']);
  assert.deepStrictEqual(g('오른쪽'), ['오른쪽']);
  assert.deepStrictEqual(g('오랫동안'), ['오랫동안']);
  assert.deepStrictEqual(g('갈게요'), ['가다']);
  assert.deepStrictEqual(g('왔어요'), ['오다']);
  assert.deepStrictEqual(g('알아요'), ['알다']);
});

test('X했어요 → 사전 표제어 X (오해했어요 → 오해), 올해 · 오해는 오다가 아님', () => {
  const REAL = require('../js/dict-index.js');
  const t = toSign('오해했어요', WORDS, REAL).tokens;
  assert.strictEqual(t[0].gloss, '오해하다');
  assert.ok(t[0].entry);
  assert.deepStrictEqual(toSign('올해 여름', WORDS, REAL).tokens.map((x) => x.gloss), ['올해', '여름']);
});

test('전문용어 수어 10,268개도 빠짐없이: 사진 · 설명이 있고, 검색하면 그 말로 나온다', () => {
  const CTE = require('../js/dict-index.js');
  const SPE = require('../js/dict-index-spe.js');
  const DETAIL = require('../js/dict-detail-spe.js');
  const { cleanAlias: clean } = require('../js/gloss.js');
  assert.ok(SPE.length >= 10000);
  // 사전에 수형 설명은 모두 있고, 사진이 없는 표제어는 사전 자체에 사진이 없는 2개(18032 · 19546)뿐
  assert.deepStrictEqual(SPE.filter(([id]) => !(DETAIL[id] && DETAIL[id][1])).map(([id]) => id), []);
  assert.deepStrictEqual(SPE.filter(([id]) => !DETAIL[id][0].length).map(([id]) => id), [18032, 19546]);
  const ALL = [...CTE, ...SPE];
  const bad = [];
  for (const [, names] of SPE) for (const raw of names.split(',')) for (const w of clean(raw)) {
    if (/\s/.test(w) || ['가요', '가면', '와', '네', '안', '못', '않다', '당신', '저'].includes(w)) continue;
    const t = toSign(w, WORDS, ALL).tokens;
    const e = t.length === 1 && t[0].entry;
    const names2 = e ? [e.word, ...(e.aka || []).flatMap(clean), ...String(e.aliases || '').split(',').flatMap(clean)] : [];
    if (!names2.includes(w)) bad.push(w);
  }
  assert.deepStrictEqual(bad, []);
  // 한자 · 띄어쓰기를 떼고 찾는다: '사회 통합' → 사회통합
  assert.strictEqual(toSign('사회 통합', WORDS, ALL).tokens[0].entry.sl[0], 13196);
});
