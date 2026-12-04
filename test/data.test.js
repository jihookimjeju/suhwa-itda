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

test('문법 규칙이 붙인 부정어(안하다) · 원하다도 표제어와 이어지고, 끝은 붙지 않는다', () => {
  const g = toSign('어제 밥 안 먹고 싶었어요', WORDS, require('../js/dict-index.js')).tokens;
  assert.ok(!g.some((t) => t.gloss === '끝'));
  for (const word of ['안하다', '원하다']) {
    assert.ok(g.find((t) => t.gloss === word).entry.sl, word);
  }
});

test('사전 검색어: 하다를 떼고, 따로 적은 값은 그대로', () => {
  assert.strictEqual(dictKeyword({ gloss: '감사하다' }), '감사');
  assert.strictEqual(dictKeyword({ gloss: '먹다' }), '먹다');
  assert.strictEqual(dictKeyword({ gloss: '도와주다', entry: { dict: '돕다' } }), '돕다');
});

test('지문자: 풀어 낸 자모마다 사전 표제어 · 수형 사진이 있다', () => {
  const { FINGER } = require('../js/data.js');
  const { fingerspell } = require('../js/gloss.js');
  const all = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  for (const j of all) {
    assert.ok(FINGER[j] && Number.isInteger(FINGER[j][0]) && FINGER[j].length >= 2, j);
    assert.ok(FINGER[j].slice(1).every((p) => /^\d+\/\d+\/IMG\d+_700X466\.jpg$/.test(p)), j);
  }
  // 겹받침까지 풀어도 모두 표에 있는 자모만 나온다
  for (const j of fingerspell('조성현닭값읽꽃쫓')) assert.ok(FINGER[j], j);
});

test('사전 색인의 모든 표제어에 수형 사진 · 수형 설명이 있다 (빠짐없이)', () => {
  const INDEX = require('../js/dict-index.js');
  const DETAIL = require('../js/dict-detail.js');
  const miss = INDEX.filter(([id]) => !(DETAIL[id] && DETAIL[id][0].length && DETAIL[id][1])).map(([id]) => id);
  assert.deepStrictEqual(miss, []);
});
