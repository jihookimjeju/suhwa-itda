// 단어 · 농문화 자료.
// 동작 설명은 국립국어원 사전 문구를 옮기지 않고 직접 쓴 '참고용' 설명입니다.
// (사전 자료는 CC BY-NC-ND — 변경 금지라서 바꿔 쓰거나 잘라 쓰지 않고 링크로만 잇습니다)
// motion 이 null 이면 화면에서 "사전 영상에서 확인"으로 안내합니다. 모르는 동작을 지어내지 않기 위해서입니다.
(function (root) {
  // type: noun(뒤에 조사만 붙음) · verb(뒤에 어미가 붙음) / cat: time(앞으로) · wh(뒤로)
  const WORDS = [
    { word: '안녕하세요', stems: ['안녕'], type: 'verb', motion: '오른 손바닥으로 왼팔을 팔꿈치에서 손목 쪽으로 쓸어내린 뒤, 두 주먹을 가슴 앞에서 가볍게 아래로 내린다.' },
    { word: '감사하다', stems: ['감사', '고맙', '고마'], type: 'verb', motion: '왼손 손등을 위로 두고, 그 위를 오른손 손날로 두 번 가볍게 두드린다.' },
    { word: '미안하다', stems: ['미안', '죄송'], type: 'verb', motion: '엄지와 검지 끝을 맞댄 오른손을 이마에 댔다가, 손을 펴며 아래로 내린다.' },
    { word: '사랑', stems: ['사랑'], type: 'verb', motion: '엄지를 세운 왼 주먹 위를 오른 손바닥으로 둥글게 쓰다듬는다.' },
    { word: '좋다', stems: ['좋'], type: 'verb', motion: '주먹 쥔 오른손을 코끝에 가볍게 댄다.' },
    { word: '괜찮다', stems: ['괜찮'], type: 'verb', motion: '새끼손가락을 편 오른손으로 턱을 두 번 가볍게 두드린다.' },
    { word: '아니다', stems: ['아니', '아뇨'], type: 'verb', motion: '편 손바닥을 얼굴 앞에서 좌우로 흔든다.' },
    { word: '이름', stems: ['이름', '성함'], type: 'noun', motion: '엄지와 검지로 동그라미를 만들어 왼쪽 가슴(이름표 자리)에 댄다.' },
    { word: '나', stems: ['나', '내', '저', '제'], type: 'noun', motion: '검지로 자기 가슴을 가리킨다.' },
    { word: '너', stems: ['너', '네', '당신'], type: 'noun', motion: '검지로 상대를 가리킨다.' },
    { word: '집', stems: ['집'], type: 'noun', motion: '두 손끝을 비스듬히 맞대 지붕 모양을 만든다.' },
    { word: '가다', stems: ['가', '갔', '갈', '간'], type: 'verb', motion: '검지를 세워 몸 앞쪽(가는 방향)으로 내민다.' },
    { word: '오다', stems: ['오', '왔', '올', '온', '와'], type: 'verb', motion: '검지를 세워 자기 쪽으로 당긴다.' },
    { word: '만나다', stems: ['만나', '만났', '만날', '만난'], type: 'verb', motion: '두 검지를 세워 양쪽에서 가운데로 모아 맞댄다.' },
    { word: '먹다', stems: ['먹'], type: 'verb', motion: '손끝을 모아 입 쪽으로 두어 번 가져간다.' },
    { word: '도와주다', stems: ['도와', '돕', '도움'], type: 'verb', dict: '돕다', motion: '엄지를 세운 왼 주먹을 오른 손바닥으로 받쳐 앞으로 밀어준다.' },
    { word: '수어', stems: ['수어', '수화'], type: 'noun', motion: '두 손 검지를 펴서 가슴 앞에서 서로 번갈아 돌린다.' },
    { word: '어제', stems: ['어제'], type: 'noun', cat: 'time', motion: '검지를 세워 얼굴 옆에서 어깨 뒤쪽으로 넘긴다(지난 시간은 몸 뒤쪽).' },
    { word: '내일', stems: ['내일'], type: 'noun', cat: 'time', motion: '검지를 세워 얼굴 옆에서 앞으로 내민다(다가올 시간은 몸 앞쪽).' },
    { word: '오늘', stems: ['오늘'], type: 'noun', cat: 'time', motion: null },
    { word: '지금', stems: ['지금'], type: 'noun', cat: 'time', motion: null },
    { word: '아침', stems: ['아침'], type: 'noun', cat: 'time', motion: null },
    { word: '저녁', stems: ['저녁'], type: 'noun', cat: 'time', motion: null },
    { word: '무엇', stems: ['무엇', '뭐', '뭘', '무슨'], type: 'noun', cat: 'wh', motion: '검지를 세워 가슴 앞에서 좌우로 가볍게 흔든다.' },
    { word: '어디', stems: ['어디'], type: 'noun', cat: 'wh', motion: null },
    { word: '언제', stems: ['언제'], type: 'noun', cat: 'wh', motion: null },
    { word: '누구', stems: ['누구', '누가'], type: 'noun', cat: 'wh', motion: null },
    { word: '왜', stems: ['왜'], type: 'noun', cat: 'wh', motion: null },
    { word: '어떻게', stems: ['어떻게', '어때'], type: 'noun', cat: 'wh', motion: null },
    { word: '몇', stems: ['몇'], type: 'noun', cat: 'wh', motion: null },
    { word: '반갑다', stems: ['반갑', '반가'], type: 'verb', motion: null },
    { word: '친구', stems: ['친구'], type: 'noun', motion: null },
    { word: '학교', stems: ['학교'], type: 'noun', motion: null },
    { word: '물', stems: ['물'], type: 'noun', motion: null },
    { word: '밥', stems: ['밥'], type: 'noun', motion: null },
    { word: '화장실', stems: ['화장실'], type: 'noun', motion: null },
    { word: '병원', stems: ['병원'], type: 'noun', motion: null },
    { word: '있다', stems: ['있'], type: 'verb', motion: null },
    { word: '없다', stems: ['없'], type: 'verb', motion: null },
    { word: '알다', stems: ['알', '압'], type: 'verb', motion: null },
    { word: '모르다', stems: ['모르', '몰라', '몰랐'], type: 'verb', motion: null },
    { word: '배우다', stems: ['배우', '배워', '배웠'], type: 'verb', motion: null },
    { word: '아프다', stems: ['아프', '아파', '아팠'], type: 'verb', motion: null },
    { word: '농인', stems: ['농인'], type: 'noun', motion: null },
  ];

  const EXAMPLES = [
    '안녕하세요, 만나서 반가워요',
    '이름이 뭐예요?',
    '어제 친구를 만났어요',
    '화장실 어디예요?',
    '수어를 배우고 싶어요',
    '도와주셔서 감사합니다',
  ];

  // 농문화 — 직접 정리한 일반 상식. 날짜 · 법 이름은 확인한 것만 적습니다.
  const CULTURE = [
    { title: '한국수어는 한국어와 같은 공용어예요', body: '2016년 「한국수화언어법」이 만들어지면서 한국수어는 농인의 고유한 언어로 인정받았어요. 한국어를 손으로 옮긴 것이 아니라, 고유한 문법을 가진 독립된 언어예요.' },
    { title: '2월 3일은 한국수어의 날', body: '한국수화언어법이 공포된 날(2016년 2월 3일)을 기념해 매년 2월 3일을 한국수어의 날로 정했어요.' },
    { title: '수어는 나라마다 달라요', body: '한국수어, 미국수어(ASL), 일본수어는 서로 다른 언어예요. 나라가 달라도 같은 수어를 쓴다는 것은 흔한 오해랍니다.' },
    { title: '표정도 문법이에요', body: '눈썹 · 입 모양 · 고개 움직임 같은 비수지 신호가 질문인지, 부정인지, 얼마나 강한지를 알려 줘요. 무표정으로 수어를 하면 뜻이 달라질 수 있어요.' },
    { title: '박수 대신 반짝반짝', body: '농사회에서는 두 손을 머리 위로 들어 손목을 돌리며 흔드는 것이 박수예요. 눈으로 보이는 응원이죠.' },
    { title: '부를 땐 어깨를 톡톡', body: '농인을 부를 때는 어깨를 가볍게 두드리거나, 시야 안에서 손을 흔들거나, 불을 깜빡이거나, 바닥을 두드려 진동으로 알려요.' },
    { title: '눈을 맞추는 것이 예의', body: '수어는 눈으로 듣는 언어라서 대화 중 시선을 돌리면 이야기를 그만 듣겠다는 뜻으로 받아들여질 수 있어요.' },
    { title: '이름 수어가 따로 있어요', body: '농사회에서는 사람의 특징을 담은 이름 수어(사인 네임)를 지어 불러요. 보통 농인 친구가 지어 준답니다.' },
    { title: '‘농인’이라는 말', body: '농인은 수어를 쓰는 언어 · 문화 공동체의 정체성을 담은 말이에요. 낮추어 부르는 옛 표현은 쓰지 않아요.' },
    { title: '코다(CODA)를 아시나요?', body: '농인 부모에게서 태어난 청인 자녀를 코다(Child of Deaf Adults)라고 불러요. 두 문화와 두 언어 사이에서 자라요.' },
  ];

  const data = { WORDS, EXAMPLES, CULTURE };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.SonmalData = data;
})(typeof window !== 'undefined' ? window : globalThis);
