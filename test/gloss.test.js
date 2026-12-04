// node --test 로 돌립니다 (패키지 설치 없음)
const test = require('node:test');
const assert = require('node:assert');
const { toSign, hasPastMark, isQuestion } = require('../js/gloss.js');
const { WORDS } = require('../js/data.js');

const glosses = (s) => toSign(s, WORDS).tokens.map((t) => t.gloss);

test('조사를 떼고 의문사는 맨 뒤로', () => {
  assert.deepStrictEqual(glosses('이름이 뭐예요?'), ['이름', '무엇']);
});

test('때를 나타내는 말은 맨 앞, 과거는 끝', () => {
  assert.deepStrictEqual(glosses('친구를 어제 만났어요'), ['어제', '친구', '만나다', '끝']);
});

test('있다는 과거로 보지 않는다', () => {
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

test('받침 ㅆ 확인 · 질문 확인', () => {
  assert.ok(hasPastMark('먹었'));
  assert.ok(!hasPastMark('먹어'));
  assert.ok(isQuestion('뭐 먹니'));
  assert.ok(!isQuestion('먹어요'));
});

test('빈 입력도 죽지 않는다', () => {
  assert.deepStrictEqual(toSign('', WORDS).tokens, []);
});
