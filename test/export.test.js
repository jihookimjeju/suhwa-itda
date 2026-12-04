const test = require('node:test');
const assert = require('node:assert');
const { buildExportHtml, fileName } = require('../js/export.js');
const { toSign } = require('../js/gloss.js');
const { WORDS } = require('../js/data.js');

test('저장 HTML에 문장 · 순서 · 수형 사진 · 출처가 들어간다', () => {
  const html = buildExportHtml('이름이 뭐예요?', toSign('이름이 뭐예요?', WORDS), '2026-12-04');
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('이름 → 무엇'));
  assert.ok(html.includes('origin_no=7059'));
  assert.ok(html.includes('_700X466.jpg'));
  assert.ok(html.includes('국립국어원 한국수어사전 (CC BY-NC-ND 2.0 KR'));
});

test('입력 글자는 이스케이프된다', () => {
  const html = buildExportHtml('<b>제주</b>', toSign('<b>제주</b>', WORDS), 'x');
  assert.ok(!html.includes('<b>제주'));
});

test('파일 이름에서 쓸 수 없는 글자를 뺀다', () => {
  assert.strictEqual(fileName('이름이 뭐예요?'), '수어잇다_이름이_뭐예요.html');
  assert.strictEqual(fileName(''), '수어잇다_결과.html');
});

test('색인 표제어는 모은 수형 사진 · 설명(원문)을 저장 파일에 싣는다', () => {
  const { toSign } = require('../js/gloss.js');
  const { WORDS } = require('../js/data.js');
  const { buildExportHtml } = require('../js/export.js');
  const r = toSign('형이 있어요', WORDS, [[1004, '형,형님']]);
  const html = buildExportHtml('형이 있어요', r, '지금', { 1004: [['20151121/213686/IMG000204379_700X466.jpg'], '두 주먹의 2지를 편다.', '[남성/위]'] });
  assert.ok(html.includes('IMG000204379_700X466.jpg'));
  assert.ok(html.includes('두 주먹의 2지를 편다.'));
});
