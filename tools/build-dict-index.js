// 국립국어원 한국수어사전 '일상생활 수어' 목록에서 표제어 번호와 한국어 대응표현만 모아
// js/dict-index.js 를 만듭니다. 영상 · 사진 · 설명은 가져오지 않습니다(링크로만 연결).
// 실행: node tools/build-dict-index.js        → 일상생활 수어(CTE) js/dict-index.js
//       node tools/build-dict-index.js SPE    → 전문용어 수어(SPE) js/dict-index-spe.js
// (사전 서버에 부담을 주지 않도록 한 쪽씩 쉬어 가며 받습니다)
const fs = require('fs');
const path = require('path');

const CAT = process.argv[2] || 'CTE';
const OUT = CAT === 'CTE' ? { file: 'dict-index.js', name: 'SonmalDictIndex', title: '일상생활 수어' } : { file: `dict-index-${CAT.toLowerCase()}.js`, name: 'SonmalDictIndex' + CAT[0] + CAT.slice(1).toLowerCase(), title: '전문용어 수어' };
const BASE = `https://sldict.korean.go.kr/front/sign/signList.do?top_category=${CAT}&pageIndex=`;
const RE = /<span class="tit">\s*<a href="javascript:fnSearchContentsView\('(\d+)'[^"]*">\s*([^<]+?)\s*<\/a>/g;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const map = new Map();
  let empty = 0;
  for (let p = 1; p < 5000; p++) { // 전문용어는 1,000쪽이 넘습니다
    let n = 0;
    // 가끔 빈 쪽이 오므로 세 번까지 다시 받아 봅니다
    for (let tryNo = 0; tryNo < 3 && !n; tryNo++) {
      if (tryNo) await sleep(1000);
      const html = await fetch(BASE + p).then((r) => r.text());
      let m;
      while ((m = RE.exec(html))) { map.set(Number(m[1]), m[2].replace(/\s+/g, ' ').trim()); n++; }
    }
    empty = n ? 0 : empty + 1;
    if (empty >= 2) break; // 빈 쪽이 두 번 이어지면 마지막을 지난 것
    if (p % 50 === 0) console.log('쪽', p, '·', map.size, '개');
    await sleep(150);
  }
  const rows = [...map.entries()].sort((a, b) => a[0] - b[0]);
  const today = new Date().toISOString().slice(0, 10);
  const out = `// 국립국어원 한국수어사전 '${OUT.title}' 색인: [표제어 번호, '한국어 대응표현'] (${rows.length}개, ${today} 수집)
// 출처: 국립국어원 한국수어사전 (CC BY-NC-ND 2.0 KR). tools/build-dict-index.js ${CAT} 로 다시 만들 수 있습니다.
(function (root) {
  const INDEX = ${JSON.stringify(rows)};
  if (typeof module !== 'undefined' && module.exports) module.exports = INDEX;
  else root.${OUT.name} = INDEX;
})(typeof window !== 'undefined' ? window : globalThis);
`;
  fs.writeFileSync(path.join(__dirname, '..', 'js', OUT.file), out);
  console.log('저장', rows.length, '개');
}

main().catch((e) => { console.error(e); process.exit(1); });
