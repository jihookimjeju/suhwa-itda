// node --test 로 돌립니다 (패키지 설치 없음)
const test = require('node:test');
const assert = require('node:assert');
const { toSign, isQuestion } = require('../js/gloss.js');
const { WORDS } = require('../js/data.js');

const glosses = (s) => toSign(s, WORDS).tokens.map((t) => t.gloss);

test('조사를 떼고, 의문사는 한국어 문장 자리 그대로 (위치 규칙이 정해져 있지 않음)', () => {
  assert.deepStrictEqual(glosses('이름이 뭐예요?'), ['이름', '무엇']);
  assert.deepStrictEqual(glosses('어디 가요?'), ['어디', '가다']);
});

test('때를 나타내는 말은 맨 앞, 과거형이어도 끝을 붙이지 않는다', () => {
  assert.deepStrictEqual(glosses('친구를 어제 만났어요'), ['어제', '친구', '만나다']);
  assert.deepStrictEqual(glosses('오늘 치킨 먹었어요'), ['오늘', '치킨', '먹다']);
  assert.deepStrictEqual(glosses('밥 안 먹었어요'), ['밥', '먹다', '안하다']);
});

test('있어요는 있다로', () => {
  assert.deepStrictEqual(glosses('집에 있어요'), ['집', '있다']);
});

test('부정은 동사 뒤에, 뜻에 맞는 부정어로 (『한국수어학』 표3)', () => {
  const REAL = require('../js/dict-index.js');
  const g = (s) => toSign(s, WORDS, REAL).tokens.map((t) => t.gloss);
  assert.deepStrictEqual(g('밥 안 먹어요'), ['밥', '먹다', '안하다']);       // 의지 부정
  assert.deepStrictEqual(g('저는 학생이 아니에요'), ['나', '학생', '아니다']); // 명사 부정
  assert.deepStrictEqual(g('농인은 못 들어요').slice(-1), ['못하다']);  // 능력 부정
  assert.deepStrictEqual(g('비행기를 탄 적이 없어요'), ['비행기', '타다', '~적없다']); // 경험 부정
  assert.deepStrictEqual(g('아직 영화 안 봤어요'), ['영화', '보다', '아직']);  // 완료 부정
  assert.deepStrictEqual(g('만지지 마세요'), ['만지다', '말다']);              // 금지
  assert.deepStrictEqual(g('만지면 안 돼요'), ['만지다', '금지']);
  assert.deepStrictEqual(g('지금 갈 수 없어요'), ['지금', '가다', '할수없다']);
  const neg = toSign('밥 안 먹어요', WORDS, REAL).tokens[2];
  assert.strictEqual(neg.marker, 'neg');
  assert.strictEqual(neg.entry.sl[0], 24036);
});

test('조건(-면)과 질문은 표정 안내가 붙는다', () => {
  const REAL = require('../js/dict-index.js');
  assert.ok(toSign('비가 오면 집에 있어요', WORDS, REAL).face.some((f) => f.startsWith('조건')));
  assert.ok(toSign('집에 가요?', WORDS, REAL).face.some((f) => f.includes('q')));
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

test('마셔요 → 마시다, 가져가요는 질문이 아님, 밥 → 식사 수어', () => {
  const REAL = require('../js/dict-index.js');
  const r = toSign('저는 술을 안 마셔요', WORDS, REAL);
  assert.deepStrictEqual(r.tokens.map((t) => t.gloss), ['나', '술', '마시다', '안하다']);
  assert.strictEqual(toSign('비가 오면 우산 가져가요', WORDS, REAL).question, false);
  const b = toSign('밥 먹었어요', WORDS, REAL).tokens[0];
  assert.strictEqual(b.gloss, '밥');
  assert.strictEqual(b.entry.sl[0], 10419);
});

test('붙여 쓴 말도 나눈다: 집가고 싶다 → 집 · 가다 · 원하다', () => {
  const REAL = [...require('../js/dict-index.js'), ...require('../js/dict-index-spe.js')];
  const g = (s) => toSign(s, WORDS, REAL).tokens.map((t) => t.gloss);
  assert.deepStrictEqual(g('집가고 싶다'), ['집', '가다', '원하다']);
  assert.deepStrictEqual(g('집에가고싶어'), ['집', '가다', '원하다']);
  assert.deepStrictEqual(g('친구만나요'), ['친구', '만나다']);
  assert.deepStrictEqual(g('영화보고 싶어요'), ['영화', '보다', '원하다']);
  assert.deepStrictEqual(g('영화 보고 싶어요'), ['영화', '보다', '원하다']);
  assert.deepStrictEqual(g('밥먹고 싶어'), ['밥', '먹다', '원하다']);
  // 나누면 안 되는 말
  assert.deepStrictEqual(g('가방'), ['가방']);
  assert.deepStrictEqual(g('시집가다'), ['시집가다']);
  assert.deepStrictEqual(g('만지면 안 돼요'), ['만지다', '금지']);
  assert.deepStrictEqual(g('영화 재미있었어요'), ['영화', '재미']);
  assert.ok(toSign('저는 조성현이에요', WORDS, REAL).tokens.some((t) => t.name));
});
