// 단어 자료 · 사전 연결
const test = require('node:test');
const assert = require('node:assert');
const { WORDS } = require('../js/data.js');
const { toSign, dictKeyword } = require('../js/gloss.js');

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
