const test = require('node:test');
const assert = require('node:assert');
const A = require('../js/avatar.js');
const { WORDS } = require('../js/data.js');
const { toSign, dictKeyword } = require('../js/gloss.js');

test('팔 길이를 지키며 손에 닿는다', () => {
  const arm = A.solveArm('R', { x: 146, y: 192 });
  assert.ok(Math.abs(Math.hypot(arm.elbow.x - 110, arm.elbow.y - 150) - A.UPPER) < 0.01);
  assert.ok(Math.abs(Math.hypot(arm.wrist.x - arm.elbow.x, arm.wrist.y - arm.elbow.y) - A.FORE) < 0.01);
  assert.ok(Math.abs(arm.wrist.x - 146) < 0.01);
});

test('닿지 않는 곳은 팔을 쭉 뻗는 데서 멈춘다', () => {
  const arm = A.solveArm('L', { x: 290, y: 320 });
  assert.ok(Math.hypot(arm.wrist.x - 190, arm.wrist.y - 150) <= A.UPPER + A.FORE);
});

test('동작이 있는 단어와 아바타 동작이 서로 맞다 (지어낸 동작 없음)', () => {
  const withMotion = WORDS.filter((w) => w.motion).map((w) => w.word).sort();
  assert.deepStrictEqual(Object.keys(A.SIGNS).sort(), withMotion);
});

test('시간표: 처음과 끝은 쉬는 자세, 단어 순서대로 진행', () => {
  const r = toSign('이름이 뭐예요?', WORDS);
  const tl = A.buildTimeline(r.tokens, r.question);
  assert.deepStrictEqual(A.poseAt(tl, 0).pose.R, A.REST.R);
  assert.strictEqual(A.poseAt(tl, 100).index, 0);
  assert.ok(A.poseAt(tl, A.totalTime(tl) + 1).done);
  const whFace = tl.find((f) => f.index === 1).face;
  assert.strictEqual(whFace.brow, -1);
});

test('모든 단어가 사전 표제어 번호 · 수형 사진 · 동작 설명을 가진다', () => {
  for (const w of WORDS) {
    assert.ok(w.motion && Number.isInteger(w.sl[0]) && /_700X466\.jpg$/.test(w.sl[1]), w.word);
  }
});

test('문법 규칙이 붙인 아니다 · 원하다도 표제어와 이어지고, 끝은 붙지 않는다', () => {
  const g = toSign('어제 밥 안 먹고 싶었어요', WORDS).tokens;
  assert.ok(!g.some((t) => t.gloss === '끝'));
  for (const word of ['아니다', '원하다']) {
    assert.ok(g.find((t) => t.gloss === word).entry.sl, word);
  }
});

test('사전 검색어: 하다를 떼고, 따로 적은 값은 그대로', () => {
  assert.strictEqual(dictKeyword({ gloss: '감사하다' }), '감사');
  assert.strictEqual(dictKeyword({ gloss: '먹다' }), '먹다');
  assert.strictEqual(dictKeyword({ gloss: '도와주다', entry: { dict: '돕다' } }), '돕다');
});
