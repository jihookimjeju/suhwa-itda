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
