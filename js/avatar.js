// 아바타 동작 데이터와 계산(순수 함수). 그리기는 avatar-view.js 가 맡습니다.
// 좌표는 SVG(300×320) 기준, 아바타가 우리를 보고 있으므로 아바타의 오른손(R)이 화면 왼쪽에 있습니다.
// 동작은 data.js 의 '참고용 설명'을 손 위치로 옮긴 단순한 그림이라 실제 수어 영상을 대신하지 못합니다.
(function (root) {
  const SHOULDER = { R: { x: 110, y: 150 }, L: { x: 190, y: 150 } };
  const UPPER = 64; // 위팔 길이
  const FORE = 60; // 아래팔 길이

  // 손: x, y 위치 · h 손 모양 · z 크기(1보다 크면 앞으로 내민 손)
  const H = (x, y, h, z) => ({ x, y, h: h || 'flat', z: z || 1 });
  const REST = { R: H(104, 262), L: H(196, 262) };
  const k = (t, R, L) => ({ t, R, L: L || REST.L }); // t: 앞 장면에서 이 장면까지 걸리는 시간(ms)

  const SIGNS = {
    '안녕하세요': [
      k(350, H(186, 196), H(128, 222)),
      k(500, H(136, 222), H(128, 222)),
      k(300, H(122, 200, 'fist'), H(178, 200, 'fist')),
      k(350, H(122, 230, 'fist'), H(178, 230, 'fist')),
    ],
    '감사하다': [
      k(350, H(160, 192), H(165, 218)),
      k(180, H(160, 210), H(165, 218)),
      k(180, H(160, 192), H(165, 218)),
      k(180, H(160, 210), H(165, 218)),
    ],
    '미안하다': [k(400, H(142, 60, 'pinch')), k(250, H(142, 60, 'pinch')), k(500, H(136, 185, 'flat'))],
    '사랑': [
      k(350, H(165, 196), H(165, 214, 'thumb')),
      k(250, H(178, 200), H(165, 214, 'thumb')),
      k(250, H(165, 205), H(165, 214, 'thumb')),
      k(250, H(152, 200), H(165, 214, 'thumb')),
      k(250, H(165, 196), H(165, 214, 'thumb')),
    ],
    '좋다': [k(400, H(146, 92, 'fist')), k(400, H(146, 92, 'fist'))],
    '괜찮다': [k(400, H(148, 124, 'pinky')), k(160, H(148, 116, 'pinky')), k(160, H(148, 124, 'pinky')), k(160, H(148, 116, 'pinky'))],
    '아니다': [k(350, H(140, 112)), k(160, H(122, 112)), k(160, H(150, 112)), k(160, H(122, 112)), k(160, H(140, 112))],
    '이름': [k(450, H(172, 182, 'pinch')), k(400, H(172, 182, 'pinch'))],
    '나': [k(400, H(146, 192, 'point')), k(400, H(146, 192, 'point'))],
    '너': [k(400, H(138, 222, 'point', 1.4)), k(400, H(138, 222, 'point', 1.4))],
    '집': [k(450, H(140, 160), H(160, 160)), k(400, H(140, 160), H(160, 160))],
    '가다': [k(350, H(128, 200, 'point')), k(450, H(118, 232, 'point', 1.5))],
    '오다': [k(350, H(118, 232, 'point', 1.5)), k(450, H(132, 196, 'point'))],
    '만나다': [k(350, H(100, 205, 'point'), H(200, 205, 'point')), k(450, H(143, 205, 'point'), H(157, 205, 'point'))],
    '먹다': [k(350, H(140, 150, 'pinch')), k(250, H(148, 106, 'pinch')), k(200, H(140, 150, 'pinch')), k(250, H(148, 106, 'pinch'))],
    '도와주다': [
      k(400, H(155, 236), H(155, 216, 'thumb')),
      k(450, H(150, 240, 'flat', 1.4), H(150, 220, 'thumb', 1.4)),
    ],
    '수어': [
      k(350, H(128, 182, 'point'), H(172, 198, 'point')),
      k(220, H(128, 198, 'point'), H(172, 182, 'point')),
      k(220, H(128, 182, 'point'), H(172, 198, 'point')),
      k(220, H(128, 198, 'point'), H(172, 182, 'point')),
    ],
    '어제': [k(350, H(112, 86, 'point')), k(450, H(100, 72, 'point', 0.8))],
    '내일': [k(350, H(112, 86, 'point')), k(450, H(122, 104, 'point', 1.4))],
    '무엇': [k(350, H(135, 190, 'point')), k(160, H(122, 190, 'point')), k(160, H(146, 190, 'point')), k(160, H(122, 190, 'point')), k(160, H(135, 190, 'point'))],
  };

  // 두 마디 팔을 손 위치에 맞추기(역기구학). 팔꿈치는 바깥 · 아래쪽을 고릅니다.
  function solveArm(side, target) {
    const s = SHOULDER[side];
    let dx = target.x - s.x;
    let dy = target.y - s.y;
    let d = Math.hypot(dx, dy) || 0.001;
    const max = UPPER + FORE - 0.5;
    const min = Math.abs(UPPER - FORE) + 1;
    const clamped = Math.min(max, Math.max(min, d));
    dx = (dx / d) * clamped;
    dy = (dy / d) * clamped;
    d = clamped;
    const a = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    const bx = s.x + (dx / d) * a;
    const by = s.y + (dy / d) * a;
    const px = -dy / d;
    const py = dx / d;
    const e1 = { x: bx + px * h, y: by + py * h };
    const e2 = { x: bx - px * h, y: by - py * h };
    const out = side === 'R' ? -1 : 1;
    const score = (e) => out * e.x + 0.5 * e.y;
    return { shoulder: s, elbow: score(e1) >= score(e2) ? e1 : e2, wrist: { x: s.x + dx, y: s.y + dy } };
  }

  const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const lerp = (a, b, p) => a + (b - a) * p;
  function lerpHand(a, b, p) {
    return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p), h: p < 0.5 ? a.h : b.h };
  }

  // 표정: 의문사 → 눈썹 내림, 마지막 단어의 예/아니오 질문 → 눈썹 올림, 부정 → 고개 젓기
  function faceFor(token, i, tokens, question) {
    if (token.cat === 'wh') return { brow: -1, shake: false };
    if (token.marker === 'neg') return { brow: 0, shake: true };
    const hasWh = tokens.some((t) => t.cat === 'wh');
    if (question && !hasWh && i === tokens.length - 1) return { brow: 1, shake: false };
    return { brow: 0, shake: false };
  }

  // 글로스 목록 → 시간표. 동작이 없는 단어는 쉬는 자세로 잠깐 멈춥니다(지어내지 않기).
  function buildTimeline(tokens, question) {
    const neutral = { brow: 0, shake: false };
    const tl = [{ pose: REST, dur: 0, index: -1, face: neutral }];
    tokens.forEach((tok, i) => {
      const face = faceFor(tok, i, tokens, question);
      const frames = SIGNS[tok.gloss];
      if (frames) {
        frames.forEach((f) => tl.push({ pose: { R: f.R, L: f.L }, dur: f.t, index: i, face }));
        tl.push({ pose: tl[tl.length - 1].pose, dur: 250, index: i, face });
      } else {
        tl.push({ pose: REST, dur: 350, index: i, face });
        tl.push({ pose: REST, dur: 800, index: i, face });
      }
    });
    tl.push({ pose: REST, dur: 500, index: -1, face: neutral });
    return tl;
  }

  const totalTime = (tl) => tl.reduce((s, f) => s + f.dur, 0);

  function poseAt(tl, t) {
    let acc = 0;
    for (let i = 1; i < tl.length; i++) {
      const f = tl[i];
      if (t <= acc + f.dur) {
        const p = ease(f.dur ? (t - acc) / f.dur : 1);
        const prev = tl[i - 1].pose;
        return { pose: { R: lerpHand(prev.R, f.pose.R, p), L: lerpHand(prev.L, f.pose.L, p) }, index: f.index, face: f.face, done: false };
      }
      acc += f.dur;
    }
    const last = tl[tl.length - 1];
    return { pose: last.pose, index: -1, face: last.face, done: true };
  }

  const hasSign = (gloss) => Object.prototype.hasOwnProperty.call(SIGNS, gloss);
  const api = { SIGNS, REST, SHOULDER, UPPER, FORE, solveArm, buildTimeline, poseAt, totalTime, hasSign };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SonmalAvatar = api;
})(typeof window !== 'undefined' ? window : globalThis);
