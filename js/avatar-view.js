// SVG 아바타 그리기 · 재생. 계산은 avatar.js 의 순수 함수에 맡깁니다.
(function () {
  const A = window.SonmalAvatar;
  const NS = 'http://www.w3.org/2000/svg';

  // 손 모양은 손목을 원점으로, 손가락이 위(-y)를 향하게 그립니다
  const HANDS = {
    flat: '<rect x="-9" y="-20" width="18" height="20" rx="7"/><rect x="-8" y="-36" width="16" height="20" rx="6"/><ellipse cx="-11" cy="-12" rx="4" ry="7"/>',
    fist: '<rect x="-10" y="-22" width="20" height="22" rx="9"/>',
    point: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="-3.5" y="-42" width="7" height="24" rx="3.5"/>',
    pinky: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="3" y="-36" width="6" height="18" rx="3"/>',
    thumb: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="-3.5" y="-38" width="7" height="20" rx="3.5"/>',
    pinch: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><circle cx="0" cy="-28" r="7" fill="none" stroke-width="5"/>',
    L: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="-1" y="-42" width="7" height="24" rx="3.5"/><rect x="-24" y="-17" width="18" height="7" rx="3.5"/>',
    y: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="4" y="-38" width="6" height="20" rx="3"/><rect x="-24" y="-17" width="18" height="7" rx="3.5"/>',
    v: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="-8" y="-42" width="7" height="24" rx="3.5" transform="rotate(-10 -4 -20)"/><rect x="1" y="-42" width="7" height="24" rx="3.5" transform="rotate(10 4 -20)"/>',
    three: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><rect x="-8" y="-42" width="7" height="24" rx="3.5"/><rect x="1" y="-42" width="7" height="24" rx="3.5"/><rect x="-24" y="-17" width="18" height="7" rx="3.5"/>',
    claw: '<rect x="-10" y="-22" width="20" height="22" rx="9"/><path d="M-8 -20 q0 -14 8 -14 q8 0 8 14" fill="none" stroke-width="6" stroke-linecap="round"/>',
    open: '<rect x="-10" y="-20" width="20" height="20" rx="7"/><rect x="-11" y="-38" width="5" height="20" rx="2.5" transform="rotate(-12 -8 -20)"/><rect x="-4" y="-41" width="5" height="22" rx="2.5"/><rect x="3" y="-40" width="5" height="21" rx="2.5" transform="rotate(10 6 -20)"/><rect x="-26" y="-15" width="16" height="6" rx="3"/><rect x="8" y="-30" width="5" height="14" rx="2.5" transform="rotate(25 10 -18)"/>',
  };

  const SVG = `
    <svg viewBox="0 0 300 320" class="av" role="img" aria-label="수어 동작을 보여 주는 아바타">
      <path class="av-shirt" d="M58 320 Q60 172 112 146 L188 146 Q240 172 242 320 Z"/>
      <rect class="av-skin" x="137" y="104" width="26" height="46" rx="8"/>
      <g data-part="head">
        <path class="av-hair" d="M110 82 Q108 34 150 34 Q192 34 190 82 Q186 56 150 54 Q114 56 110 82 Z"/>
        <circle class="av-skin" cx="150" cy="82" r="38"/>
        <path class="av-hair" d="M113 72 Q118 42 150 42 Q182 42 187 72 Q170 56 150 58 Q130 56 113 72 Z"/>
        <line data-part="browR" class="av-line" x1="128" y1="72" x2="144" y2="72"/>
        <line data-part="browL" class="av-line" x1="156" y1="72" x2="172" y2="72"/>
        <circle class="av-eye" cx="136" cy="84" r="3.5"/><circle class="av-eye" cx="164" cy="84" r="3.5"/>
        <path class="av-line" d="M140 102 Q150 109 160 102" fill="none"/>
      </g>
      <line data-part="R-up" class="av-arm"/><line data-part="R-fore" class="av-arm fore"/>
      <line data-part="L-up" class="av-arm"/><line data-part="L-fore" class="av-arm fore"/>
      <g data-part="R-hand" class="av-hand"></g>
      <g data-part="L-hand" class="av-hand"></g>
    </svg>`;

  function create(container, onIndex) {
    container.innerHTML = SVG;
    const part = (n) => container.querySelector(`[data-part="${n}"]`);
    const els = {};
    ['head', 'browR', 'browL', 'R-up', 'R-fore', 'L-up', 'L-fore', 'R-hand', 'L-hand'].forEach((n) => { els[n] = part(n); });
    const shapeNow = { R: '', L: '' };
    let raf = 0;
    let speed = 1;
    let tl = null;
    let start = 0;
    let lastIndex = null;

    const setLine = (el, a, b) => { el.setAttribute('x1', a.x); el.setAttribute('y1', a.y); el.setAttribute('x2', b.x); el.setAttribute('y2', b.y); };

    function drawArm(side, hand) {
      const arm = A.solveArm(side, hand);
      setLine(els[`${side}-up`], arm.shoulder, arm.elbow);
      setLine(els[`${side}-fore`], arm.elbow, arm.wrist);
      const g = els[`${side}-hand`];
      if (shapeNow[side] !== hand.h) { g.innerHTML = HANDS[hand.h] || HANDS.flat; shapeNow[side] = hand.h; }
      const deg = (Math.atan2(arm.wrist.y - arm.elbow.y, arm.wrist.x - arm.elbow.x) * 180) / Math.PI + 90;
      g.setAttribute('transform', `translate(${arm.wrist.x} ${arm.wrist.y}) rotate(${deg}) scale(${hand.z})`);
    }

    function drawFace(face, t) {
      // 올림(예/아니오 질문)은 눈썹 전체를 위로, 모음(의문사)은 안쪽 끝을 아래로 내립니다
      const outer = 72 - (face.brow > 0 ? 6 : 0);
      const inner = face.brow < 0 ? 77 : outer;
      els.browR.setAttribute('y1', outer); els.browR.setAttribute('y2', inner);
      els.browL.setAttribute('y1', inner); els.browL.setAttribute('y2', outer);
      const rot = face.shake ? Math.sin(t / 90) * 7 : face.brow * -3;
      els.head.setAttribute('transform', `rotate(${rot} 150 110)`);
    }

    function draw(state, t) {
      drawArm('R', state.pose.R);
      drawArm('L', state.pose.L);
      drawFace(state.face, t);
      if (state.index !== lastIndex) { lastIndex = state.index; onIndex(state.index); }
    }

    function tick(now) {
      const t = (now - start) * speed;
      const state = A.poseAt(tl, t);
      draw(state, t);
      if (!state.done) raf = requestAnimationFrame(tick);
    }

    // only 를 주면 그 단어 하나만 보여 줍니다 (순서 칩을 눌렀을 때)
    function play(tokens, question, only) {
      stop();
      if (Number.isInteger(only)) {
        const one = A.buildTimeline([tokens[only]], question && only === tokens.length - 1);
        tl = one.map((f) => ({ ...f, index: f.index === 0 ? only : -1 }));
      } else {
        tl = A.buildTimeline(tokens, question);
      }
      start = performance.now();
      lastIndex = null;
      raf = requestAnimationFrame(tick);
    }
    function replay() { if (!tl) return; stop(); start = performance.now(); lastIndex = null; raf = requestAnimationFrame(tick); }
    function stop() { cancelAnimationFrame(raf); }
    // 재생 중에 속도를 바꿔도 지금 장면에서 이어지도록 시작 시각을 다시 맞춥니다
    function setSpeed(s) { const now = performance.now(); const t = (now - start) * speed; speed = s; start = now - t / s; }

    draw({ pose: A.REST, index: -1, face: { brow: 0, shake: false } }, 0);
    return { play, replay, stop, setSpeed };
  }

  window.SonmalAvatarView = { create, NS };
})();
