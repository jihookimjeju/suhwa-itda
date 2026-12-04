// node --test 로 돌립니다 (패키지 설치 없음)
const test = require('node:test');
const assert = require('node:assert');
const { toSign, isQuestion } = require('../js/gloss.js');
const { WORDS } = require('../js/data.js');

const glosses = (s) => toSign(s, WORDS).tokens.map((t) => t.gloss);

test('조사를 떼고 의문사는 맨 뒤로', () => {
  assert.deepStrictEqual(glosses('이름이 뭐예요?'), ['이름', '무엇']);
});

test('때를 나타내는 말은 맨 앞, 과거형이어도 끝을 붙이지 않는다', () => {
  assert.deepStrictEqual(glosses('친구를 어제 만났어요'), ['어제', '친구', '만나다']);
  assert.deepStrictEqual(glosses('오늘 치킨 먹었어요'), ['오늘', '치킨', '먹다']);
  assert.deepStrictEqual(glosses('밥 안 먹었어요'), ['밥', '먹다', '아니다']);
});

test('있어요는 있다로', () => {
  assert.deepStrictEqual(glosses('집에 있어요'), ['집', '있다']);
});

test('부정은 동사 뒤에', () => {
  assert.deepStrictEqual(glosses('밥 안 먹어요'), ['밥', '먹다', '아니다']);
});

test('나 · 저녁처럼 앞글자가 같은 말을 구분', () => {
  assert.deepStrictEqual(glosses('저는 저녁에 와요'), ['저녁', '나', '오다']);
});

test('사전에 없는 말은 조사만 떼고 known=false', () => {
  const r = toSign('제주도에 가요', WORDS);
  assert.strictEqual(r.tokens[0].gloss, '제주도');
  assert.strictEqual(r.tokens[0].known, false);
});

test('질문이면 표정 안내가 붙는다', () => {
  assert.ok(toSign('괜찮아요?', WORDS).face.length > 0);
  assert.strictEqual(toSign('괜찮아요', WORDS).face.length, 0);
});

test('질문 확인', () => {
  assert.ok(isQuestion('뭐 먹니'));
  assert.ok(!isQuestion('먹어요'));
});

test('빈 입력도 죽지 않는다', () => {
  assert.deepStrictEqual(toSign('', WORDS).tokens, []);
});

test('이름은 지문자로 자모를 풀어 준다', () => {
  const { fingerspell } = require('../js/gloss.js');
  assert.deepStrictEqual(fingerspell('조성현'), ['ㅈ', 'ㅗ', 'ㅅ', 'ㅓ', 'ㅇ', 'ㅎ', 'ㅕ', 'ㄴ']);
  assert.deepStrictEqual(fingerspell('닭'), ['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
  const REAL = require('../js/dict-index.js');
  const { WORDS } = require('../js/data.js');
  for (const s of ['저는 조성현이에요', '제 이름은 조성현입니다', '조성현 씨 만나요']) {
    const t = toSign(s, WORDS, REAL).tokens.find((x) => x.gloss === '조성현');
    assert.ok(t && t.name, s);
    assert.strictEqual(t.spell.join(''), 'ㅈㅗㅅㅓㅇㅎㅕㄴ');
  }
  // 이름이 아닌 모르는 말(주말)은 지문자로 바꾸지 않는다
  assert.ok(!toSign('주말동안 쉬어요', WORDS, REAL).tokens[0].name);
});

test('높임말 의문: 누구세요? → 누구, 어디세요? → 어디', () => {
  const { WORDS } = require('../js/data.js');
  for (const [s, g] of [['누구세요?', '누구'], ['누구십니까?', '누구'], ['어디세요?', '어디']]) {
    const r = toSign(s, WORDS);
    assert.deepStrictEqual(r.tokens.map((t) => t.gloss), [g], s);
    assert.ok(r.question);
  }
});

test('배고파 → 배고프다 (이름으로 보지 않는다)', () => {
  const REAL = require('../js/dict-index.js');
  const { WORDS } = require('../js/data.js');
  for (const [s, g] of [['배고파', '배고프다'], ['배고파요', '배고프다'], ['너무 바빠요', '바쁘다'], ['머리 아파', '아프다']]) {
    const t = toSign(s, WORDS, REAL).tokens.find((x) => x.gloss === g);
    assert.ok(t && t.entry && !t.name, s);
  }
  assert.strictEqual(toSign('배고파', WORDS, REAL).tokens[0].entry.sl[0], 9387);
  assert.ok(toSign('저는 조성현이에요', WORDS, REAL).tokens.some((x) => x.name));
});
