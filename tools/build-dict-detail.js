// 색인(js/dict-index.js)의 표제어마다 사전 화면에서 수형 사진 경로 · 수형 설명 · 결합정보 · 이용 조건을 모아
// js/dict-detail.js 를 만듭니다. 사진은 경로만 적고(원본 주소로 걸기), 설명은 바꾸지 않고 원문 그대로 둡니다.
// '저작자표시-비영리-변경금지'처럼 비영리로 쓸 수 있는 표제어만 담고, 아닌 것은 링크로만 연결합니다.
// 실행: node tools/build-dict-detail.js       → js/dict-index.js 의 표제어 → js/dict-detail.js
//       node tools/build-dict-detail.js SPE   → js/dict-index-spe.js 의 표제어 → js/dict-detail-spe.js
// (사전 서버에 부담을 주지 않도록 두 개씩 쉬어 가며 받습니다)
const fs = require('fs');
const path = require('path');
const CAT = process.argv[2] || 'CTE';
const SUFFIX = CAT === 'CTE' ? '' : '-' + CAT.toLowerCase();
const GLOBAL = 'SonmalDictDetail' + (CAT === 'CTE' ? '' : CAT[0] + CAT.slice(1).toLowerCase());

const URL = (id) => `https://sldict.korean.go.kr/front/sign/signContentsView.do?origin_no=${id}&top_category=CTE`;
const OK_LICENSE = ['저작자표시', '저작자표시-비영리', '저작자표시-변경금지', '저작자표시-비영리-변경금지'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// 한 표제어 화면에서 필요한 것만 뽑습니다 (테스트에서도 씁니다)
function parse(html) {
  const lic = (html.match(/<span class="copy">\[([^\]]+)\]/) || [])[1] || '';
  const part = (name) => {
    const m = html.match(new RegExp(`>${name}</dt>([\\s\\S]*?)(?=<dt|</dl>)`));
    return m ? m[1] : '';
  };
  const imgs = [...new Set(part('수형 사진').match(/convert\/(\d+\/\d+\/(?:IMG|PIC)\w+\.jpg)/g) || [])].map((s) => s.slice(8));
  const desc = [...part('수형 설명').matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((m) => clean(m[1])).filter(Boolean).join(' ');
  const combo = [...part('결합정보').matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((m) => clean(m[1])).filter(Boolean).join(' ');
  return { lic, imgs, desc, combo };
}

async function get(id) {
  for (let tryNo = 0; tryNo < 4; tryNo++) {
    try {
      const html = await fetch(URL(id)).then((r) => r.text());
      if (html.includes('content_view_dis')) return parse(html);
    } catch (e) { /* 잠깐 쉬고 다시 */ }
    await sleep(1500);
  }
  return null;
}

async function main() {
  const out = {};
  const missed = [];
  let skip = 0;
  const INDEX = require(`../js/dict-index${SUFFIX}.js`);
  const ids = INDEX.map(([id]) => id);
  for (let i = 0; i < ids.length; i += 2) {
    const pair = ids.slice(i, i + 2);
    const got = await Promise.all(pair.map(get));
    pair.forEach((id, n) => {
      const d = got[n];
      if (!d) return missed.push(id);
      if (!OK_LICENSE.includes(d.lic)) { skip++; return; }
      out[id] = [d.imgs, d.desc, d.combo];
    });
    if (i % 200 === 0) console.log(i, '/', ids.length, '· 담음', Object.keys(out).length);
    await sleep(150);
  }
  const today = new Date().toISOString().slice(0, 10);
  const text = `// 국립국어원 한국수어사전 표제어별 [수형 사진 경로들, 수형 설명(원문), 결합정보] (${Object.keys(out).length}개, ${today} 수집)
// 출처: 국립국어원 한국수어사전. 비영리로 쓸 수 있는 표제어(${OK_LICENSE.join(' / ')})만 담았고, 사진 · 설명은 바꾸지 않고 그대로 씁니다.
// tools/build-dict-detail.js ${CAT} 로 다시 만들 수 있습니다.
(function (root) {
  const DETAIL = ${JSON.stringify(out)};
  if (typeof module !== 'undefined' && module.exports) module.exports = DETAIL;
  else root.${GLOBAL} = DETAIL;
})(typeof window !== 'undefined' ? window : globalThis);
`;
  fs.writeFileSync(path.join(__dirname, '..', 'js', `dict-detail${SUFFIX}.js`), text);
  console.log('저장', Object.keys(out).length, '개 · 조건 달라 뺀 것', skip, '· 못 받은 것', missed.length, missed.join(','));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { parse };
