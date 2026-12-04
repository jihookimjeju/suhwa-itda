// 지금 결과를 혼자 열리는 HTML 한 장으로 만듭니다 (순수 함수 — 화면 없이 테스트).
// 수형 사진은 원본 주소를 그대로 걸고(변경 금지) 출처를 함께 적습니다.
(function (root) {
  const SL = 'https://sldict.korean.go.kr';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function wordHtml(t, i, detail) {
    const e = t.entry;
    // 색인 표제어는 사전에서 모은 수형 사진 · 설명(원문)을 씁니다
    const d = e && e.indexed && detail ? detail[e.sl[0]] : null;
    const paths = d ? d[0] : e && e.sl && e.sl[1] ? [e.sl[1]] : [];
    const photo = paths.length
      ? `<figure>${paths.map((p) => `<img src="${SL}/multimedia/multimedia_files/convert/${esc(p)}" alt="‘${esc(t.gloss)}’ 수형 사진">`).join('')}<figcaption>수형 사진: 국립국어원 한국수어사전 (CC BY-NC-ND)</figcaption></figure>`
      : '';
    const link = e && e.sl
      ? `${SL}/front/sign/signContentsView.do?origin_no=${e.sl[0]}&top_category=CTE`
      : `${SL}/front/search/searchAllList.do?searchKeyword=${encodeURIComponent(t.gloss)}`;
    const motion = e && e.motion ? esc(e.motion)
      : d && d[1] ? `${esc(d[1])} (수형 설명: 국립국어원 한국수어사전 원문)`
      : e && e.indexed ? `국립국어원 한국수어사전에 있는 수어예요(대응표현: ${esc(e.aliases)}). 수형 사진 · 설명 · 영상은 아래 링크에서 보세요.`
        : t.name ? `이름이라 지문자로 한 글자씩 표현해요: ${esc(t.spell.join(', '))}`
          : '이 사이트에 없는 단어예요. 사전에서 찾아보세요.';
    return `<section><h2>${i + 1}. ${esc(t.gloss)}</h2>${photo}<p>${motion}</p><p><a href="${esc(link)}">국립국어원 한국수어사전에서 영상 보기</a></p></section>`;
  }

  // 파일 이름에 쓸 수 없는 글자를 빼고 앞 20자만 씁니다
  function fileName(text) {
    const base = String(text || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);
    return `수어잇다_${base || '결과'}.html`;
  }

  function buildExportHtml(text, result, savedAt, detail) {
    const order = result.tokens.map((t) => esc(t.gloss)).join(' → ');
    const lines = [...result.notes, ...result.face].map((n) => `<li>${esc(n)}</li>`).join('');
    return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>수어잇다 — ${esc(text)}</title>
<style>
body{font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#111827;line-height:1.6}
h1{font-size:26px;margin:0 0 4px}.order{font-size:20px;font-weight:800;color:#2563eb}
section{border:1px solid #e5e7eb;border-radius:14px;padding:18px 20px;margin:16px 0}h2{font-size:18px;margin:0 0 8px}
img{width:100%;max-width:480px;border:1px solid #e5e7eb;border-radius:10px}figcaption,footer{font-size:12px;color:#6b7280}
a{color:#2563eb}footer{border-top:1px solid #e5e7eb;margin-top:32px;padding-top:16px}
</style></head><body>
<p style="color:#6b7280;font-size:13px">수어잇다 · ${esc(savedAt)} 저장</p>
<h1>“${esc(text)}”</h1>
<p>한국수어 단어 순서</p><p class="order">${order}</p>
${lines ? `<ul>${lines}</ul>` : ''}
${result.tokens.map((t, i) => wordHtml(t, i, detail)).join('\n')}
<footer>아직 완벽하지 않은 참고용 순서이며, 수어 어순이나 단어 · 문장이 잘못됐을 수도 있습니다. 실제 통역을 대신하지 않습니다. 동작 설명은 국립국어원 한국수어사전의 수형 설명과 같은 동작이 되도록 쓴 문장입니다.<br>
출처: 국립국어원 한국수어사전 (CC BY-NC-ND 2.0 KR · 비영리 · 변경 금지). 비영리 학습용으로만 사용해 주세요.</footer>
</body></html>`;
  }

  const api = { buildExportHtml, fileName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SonmalExport = api;
})(typeof window !== 'undefined' ? window : globalThis);
