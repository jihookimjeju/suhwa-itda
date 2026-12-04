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

  // 사전 '수형 설명'의 손 위치 · 손 모양 · 움직임을 옮긴 장면들 (얼굴 중심 150,82 · 가슴 중앙 150,190)
  // 손 모양: flat 편 손 · fist 주먹 · point 검지 · L 엄지+검지 · pinch 엄지·검지 동그라미 · pinky 새끼
  //         thumb 엄지 · y 엄지+새끼 · v 검지+중지 · three 엄지·검지·중지 · claw 구부린 손 · open 벌린 손
  const BOTH_FIST = (y) => k(300, H(122, y, 'fist'), H(178, y, 'fist'));
  const ROOF = [k(400, H(140, 160), H(160, 160)), k(400, H(140, 160), H(160, 160))];
  const WHICH = [k(300, H(140, 185, 'point')), k(200, H(158, 185, 'point')), k(200, H(140, 185, 'point'))]; // '어느'
  const FOLD = (x, y, extraL) => [ // 엄지부터 손가락을 하나씩 접는 모습
    k(300, H(x, y, 'open'), extraL), k(250, H(x, y, 'flat'), extraL),
    k(250, H(x, y, 'claw'), extraL), k(300, H(x, y, 'fist'), extraL),
  ];

  const SIGNS = {
    '안녕하세요': [
      k(350, H(186, 196), H(130, 222, 'fist')),
      k(500, H(138, 222), H(130, 222, 'fist')),
      BOTH_FIST(200),
      k(350, H(122, 230, 'fist'), H(178, 230, 'fist')),
    ],
    '감사하다': [
      k(350, H(160, 192), H(165, 218)),
      k(180, H(160, 210), H(165, 218)), k(180, H(160, 192), H(165, 218)), k(180, H(160, 210), H(165, 218)),
    ],
    '미안하다': [k(400, H(142, 58, 'pinch')), k(250, H(142, 58, 'pinch')), k(550, H(158, 210), H(165, 222))],
    '사랑': [
      k(350, H(165, 196), H(165, 214, 'fist')),
      k(250, H(178, 200), H(165, 214, 'fist')), k(250, H(165, 205), H(165, 214, 'fist')),
      k(250, H(152, 200), H(165, 214, 'fist')), k(250, H(165, 196), H(165, 214, 'fist')),
    ],
    '좋다': [k(400, H(146, 94, 'fist')), k(400, H(146, 94, 'fist'))],
    '괜찮다': [k(400, H(148, 124, 'pinky')), k(160, H(148, 116, 'pinky')), k(160, H(148, 124, 'pinky')), k(160, H(148, 116, 'pinky'))],
    '아니다': [k(350, H(142, 205, 'L'), H(158, 205, 'L')), k(350, H(126, 200, 'L'), H(174, 200, 'L')), k(250, H(126, 200, 'L'), H(174, 200, 'L'))],
    '이름': [k(450, H(172, 182, 'L')), k(400, H(172, 182, 'L'))],
    '나': [k(400, H(150, 190, 'flat')), k(400, H(150, 190, 'flat'))],
    '너': [k(400, H(138, 222, 'point', 1.4)), k(400, H(138, 222, 'point', 1.4))],
    '집': ROOF,
    '가다': [k(350, H(130, 215, 'flat')), k(450, H(124, 222, 'flat', 1.5))],
    '오다': [k(350, H(118, 232, 'point', 1.5)), k(450, H(132, 196, 'point'))],
    '만나다': [k(350, H(100, 205, 'point'), H(200, 205, 'point')), k(450, H(143, 205, 'point'), H(157, 205, 'point'))],
    '먹다': [k(350, H(140, 160)), k(250, H(148, 112)), k(200, H(140, 160)), k(250, H(148, 112))],
    '도와주다': [
      k(400, H(140, 214), H(160, 210, 'thumb')),
      k(180, H(152, 212), H(160, 210, 'thumb')), k(180, H(140, 214), H(160, 210, 'thumb')), k(180, H(152, 212), H(160, 210, 'thumb')),
    ],
    '수어': [
      k(350, H(142, 178, 'point'), H(158, 206, 'point')),
      k(220, H(128, 192, 'point'), H(172, 192, 'point')), k(220, H(142, 206, 'point'), H(158, 178, 'point')),
      k(220, H(128, 192, 'point'), H(172, 192, 'point')), k(220, H(142, 178, 'point'), H(158, 206, 'point')),
    ],
    '어제': [k(350, H(124, 112, 'point')), k(450, H(100, 92, 'point', 0.8))],
    '내일': [k(350, H(122, 82, 'point')), k(450, H(126, 102, 'point', 1.4))],
    '오늘': [k(350, H(128, 200), H(172, 200)), k(400, H(128, 222), H(172, 222))],
    '지금': [k(350, H(128, 200, 'three'), H(172, 200, 'three')), k(400, H(128, 218, 'three'), H(172, 218, 'three'))],
    '아침': [k(350, H(150, 226, 'pinch'), H(152, 205)), k(500, H(132, 192, 'pinch'), H(152, 205))],
    '저녁': [k(350, H(150, 188, 'L')), k(450, H(126, 208, 'L'))],
    '무엇': [k(350, H(135, 190, 'point')), k(160, H(122, 190, 'point')), k(160, H(146, 190, 'point')), k(160, H(122, 190, 'point')), k(160, H(135, 190, 'point'))],
    '어디': [...WHICH, k(300, H(140, 196, 'claw')), k(350, H(140, 214, 'claw'))],
    '언제': FOLD(152, 196, H(160, 214)),
    '누구': [k(350, H(126, 94, 'claw')), k(160, H(126, 106, 'claw')), k(160, H(126, 94, 'claw')), k(160, H(126, 106, 'claw'))],
    '왜': [k(400, H(118, 70, 'point')), k(500, H(118, 70, 'point'))],
    '어떻게': [...WHICH, k(300, H(138, 205, 'v'), H(162, 205, 'v')), k(150, H(146, 205, 'v'), H(154, 205, 'v')),
      k(150, H(138, 205, 'v'), H(162, 205, 'v')), k(150, H(146, 205, 'v'), H(154, 205, 'v'))],
    '몇': FOLD(140, 205),
    '반갑다': [
      k(350, H(130, 180, 'claw'), H(170, 198, 'claw')), k(220, H(130, 198, 'claw'), H(170, 180, 'claw')),
      k(220, H(130, 180, 'claw'), H(170, 198, 'claw')), k(220, H(130, 198, 'claw'), H(170, 180, 'claw')),
    ],
    '친구': [
      k(350, H(140, 205), H(160, 205)), k(200, H(147, 205, 'fist'), H(153, 205, 'fist')),
      k(200, H(140, 205), H(160, 205)), k(200, H(147, 205, 'fist'), H(153, 205, 'fist')),
    ],
    '학교': [k(400, H(134, 112, 'flat', 1.3), H(166, 112, 'flat', 1.3)), k(400, H(134, 118, 'flat', 1), H(166, 118, 'flat', 1))],
    '물': [k(350, H(144, 135, 'L')), k(400, H(148, 110, 'L'))],
    '화장실': [k(400, H(134, 172, 'open')), k(500, H(134, 172, 'open'))],
    '병원': [
      k(350, H(158, 194, 'v'), H(166, 206)), k(160, H(162, 204, 'v'), H(166, 206)),
      k(160, H(158, 194, 'v'), H(166, 206)), k(160, H(162, 204, 'v'), H(166, 206)),
      ...ROOF,
    ],
    '있다': [k(400, H(146, 94, 'y')), k(400, H(146, 94, 'y'))],
    '없다': [k(350, H(150, 200), H(166, 200)), k(180, H(138, 200), H(166, 200)), k(180, H(152, 200), H(166, 200)), k(180, H(138, 200), H(166, 200))],
    '알다': [k(350, H(148, 175)), k(220, H(148, 205)), k(150, H(148, 175)), k(220, H(148, 205))],
    '모르다': [k(350, H(128, 205)), k(220, H(128, 178)), k(150, H(128, 205)), k(220, H(128, 178))],
    '배우다': [k(350, H(150, 118, 'point', 1.3)), k(200, H(149, 100, 'point')), k(200, H(150, 118, 'point', 1.3)), k(200, H(149, 100, 'point'))],
    '아프다': [k(350, H(140, 200, 'claw')), k(160, H(126, 200, 'claw')), k(160, H(150, 200, 'claw')), k(160, H(126, 200, 'claw'))],
    '농인': [k(400, H(112, 86)), k(250, H(112, 86)), k(300, H(146, 200, 'y'), H(154, 200, 'y')), k(400, H(124, 200, 'y'), H(176, 200, 'y'))],
    '끝': [k(350, H(140, 194), H(166, 206)), k(350, H(160, 204), H(166, 206))],
    '영화': [k(350, H(142, 166), H(158, 186)), k(220, H(142, 186), H(158, 166)), k(220, H(142, 166), H(158, 186)), k(220, H(142, 186), H(158, 166))],
    '지하철': [k(350, H(160, 214, 'three'), H(152, 196)), k(250, H(150, 214, 'fist'), H(152, 196)), k(250, H(140, 214, 'three'), H(152, 196)), k(250, H(130, 214, 'fist'), H(152, 196))],
    '정말': [k(400, H(150, 124, 'flat')), k(400, H(150, 124, 'flat'))],
    '맛있다': [k(350, H(160, 120, 'fist')), k(450, H(138, 120, 'fist'))],
    '보다': [k(350, H(138, 182, 'point'), H(162, 200, 'point')), k(250, H(138, 200, 'point'), H(162, 182, 'point')), k(250, H(138, 182, 'point'), H(162, 200, 'point'))],
    '싫다': [k(400, H(148, 124, 'L')), k(400, H(148, 124, 'L'))],
    '원하다': [k(400, H(150, 136, 'L')), k(450, H(144, 166, 'pinch', 1.3))],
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
      // 대응표현(재미)으로 찾은 말도 같은 수어(반갑다)의 동작을 씁니다
      const frames = tok.sign ? SIGNS[tok.sign] : null;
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
