/*
  ===========================================================
   학원 정보 파일 — 홈페이지의 글은 모두 여기서 바꿔요
  ===========================================================
   따옴표(" ") 안의 글자만 바꿔 주세요.
   따옴표, 쉼표(,), 괄호 { } [ ] 는 지우지 마세요.
   [미정]이라고 적힌 곳은 아직 정보를 받지 못한 부분이에요.
   항목을 늘리려면 { ... }, 한 덩어리를 복사해서 붙여 넣으면 돼요.
  ===========================================================
*/

const ACADEMY = {
  // ---------- 기본 정보 ----------
  name: "이티영어학원",
  nameEn: "Expert Team",
  // 상단·하단에 보이는 로고 그림 (images 폴더)
  logo: "images/logo-green.png",
  // 첫 화면: 큰 글씨는 "E T → Expert Team" 으로 바뀌는 움직임, 아래 줄 문구
  heroSmall: "TOGETHER WE CAN DO GREAT THINGS",
  // 첫 화면 그림 (images 폴더의 파일 이름. 없으면 "" 로 두세요)
  heroImage: "",
  // 첫 화면 문구 3줄. [[ ]] 로 감싼 글자는 금색으로 강조돼요.
  slogan: "[[입시 영어]]의 가장 빠른 길",
  slogan2: "학년이 아닌 학생을 봅니다.",
  slogan3: "[[24]]단계 맞춤 레벨, 꼭 필요한 공부로 더 빠르게.",
  intro: "[미정] 한두 문장으로 학원을 소개해 주세요.",

  phone: "02-784-0579",
  address: "서울시 동작구 여의대방로 208, 2~4층",
  hours: "[미정] 평일 14:00 ~ 22:00",
  regNo: "교육청 학원등록번호 제2664호",

  // 교습비 게시표 (학원법 제15조제3항에 따른 게시). 숫자만 바꾸면 표가 바뀌어요.
  tuition: {
    date: "2024년 2월 6일 현재",
    capacity: "154명",
    groups: [
      { course: "보습", period: "1개월", extra: "없음", rows: [
        { subject: "초등", minutes: "1,386", fee: "250,000", total: "250,000" },
        { subject: "중등", minutes: "1,512", fee: "300,000", total: "300,000" },
        { subject: "고등영어 A", minutes: "1,764", fee: "350,000", total: "350,000" },
        { subject: "고등영어 B", minutes: "1,134", fee: "230,000", total: "230,000" },
        { subject: "고등내신", minutes: "2,142", fee: "380,000", total: "380,000" }
      ] },
      { course: "진학지도", period: "", extra: "재원생 할인", rows: [
        { subject: "진학상담 A", minutes: "480", fee: "200,000", total: "200,000" },
        { subject: "진학상담 B", minutes: "2,880", fee: "166,666", total: "1,000,000 (6개월)" }
      ] }
    ],
    law: "「학원의 설립·운영 및 과외교습에 관한 법률」 제15조제3항에 따라 교습비등을 위와 같이 게시합니다.",
    operator: "학원설립·운영자: 이보슬, 김용택"
  },

  // 링크 (없으면 "" 로 두세요)
  mapLink: "https://map.naver.com/p/search/%EC%84%9C%EC%9A%B8%20%EB%8F%99%EC%9E%91%EA%B5%AC%20%EC%97%AC%EC%9D%98%EB%8C%80%EB%B0%A9%EB%A1%9C%20208",
  kakaoLink: "",
  blogLink: "https://blog.naver.com/et-english",
  instagramLink: "https://www.instagram.com/_etenglish_/",
  cafeLink: "https://cafe.naver.com/etacademy",

  // 첫 화면 숫자 자랑 (없으면 [] 로 두세요)
  stats: [
    { number: "[미정]", label: "개원 연도" },
    { number: "[미정]", label: "누적 수강생" },
    { number: "[미정]", label: "한 반 정원" },
    { number: "[미정]", label: "전문 강사" }
  ],

  // ---------- 학원소개 메뉴 ----------
  greeting: {
    paragraphs: [
      "[미정] 원장님 인사말 첫 문단을 적어 주세요.",
      "[미정] 두 번째 문단을 적어 주세요."
    ],
    signature: "[미정] 이티영어학원 원장 ○○○"
  },

  aboutUs: [
    { title: "[미정] 소수 정예 수업", text: "[미정] 설명을 적어 주세요." },
    { title: "[미정] 체계적인 관리", text: "[미정] 설명을 적어 주세요." },
    { title: "[미정] 검증된 강사진", text: "[미정] 설명을 적어 주세요." }
  ],

  history: [
    { year: "[미정]", text: "[미정] 이티영어학원 개원" },
    { year: "[미정]", text: "[미정] 중등부 확장" },
    { year: "2026", text: "홈페이지 오픈" }
  ],

  vision: [
    { title: "[미정] 비전 1", text: "[미정] 설명을 적어 주세요." },
    { title: "[미정] 비전 2", text: "[미정] 설명을 적어 주세요." },
    { title: "[미정] 비전 3", text: "[미정] 설명을 적어 주세요." }
  ],

  // 강사진 (photo 에는 사진 파일 이름, 없으면 "" / 강사진 전체를 숨기려면 [] )
  teachers: [
    { name: "[미정] 원장", role: "대표 강사", text: "[미정] 경력과 소개", photo: "" },
    { name: "[미정] 선생님", role: "중등부", text: "[미정] 경력과 소개", photo: "" },
    { name: "[미정] 선생님", role: "고등부", text: "[미정] 경력과 소개", photo: "" }
  ],

  // 첫 화면 후기 (없으면 [] ). 앞에서 2개만 보여요.
  // reviewLink: '리뷰 더 보기' 버튼이 가는 주소 (네이버 플레이스 리뷰 주소를 넣어 주세요. 비어 있으면 지도 검색으로 가요)
  reviewLink: "",
  reviews: [
    { text: "[미정] 학생이나 학부모님 후기를 적어 주세요.", who: "중2 학부모" },
    { text: "[미정] 성적 향상 사례 등을 적어 주세요.", who: "고1 학생" },
    { text: "[미정] 후기를 적어 주세요.", who: "초6 학부모" }
  ],

  // ---------- 학부별 (초등부 / 중등부 / 고등부) ----------
  divisions: {
    elementary: {
      label: "초등부",
      en: "ELEMENTARY",
      intro: "[미정] 초등부 소개 한 문장",
      news: [
        { date: "2026-12-15", title: "홈페이지가 새로 열렸습니다." },
        { date: "[미정]", title: "[미정] 겨울방학 특강 안내" }
      ],
      programs: [
        { name: "[미정] 기초반", target: "초등 1~3학년", text: "[미정] 수업 내용" },
        { name: "[미정] 심화반", target: "초등 4~6학년", text: "[미정] 수업 내용" }
      ],
      system: [
        { title: "입학 테스트", text: "[미정] 레벨 테스트 방법을 적어 주세요." },
        { title: "학습 관리", text: "[미정] 숙제·단어 시험 관리 방법을 적어 주세요." },
        { title: "학부모 상담", text: "[미정] 상담 주기를 적어 주세요." }
      ],
      consult: "[미정] 초등부 상담 안내 문구 (예: 레벨 테스트는 전화 예약 후 진행합니다.)"
    },

    middle: {
      label: "중등부",
      en: "MIDDLE SCHOOL",
      intro: "[미정] 중등부 소개 한 문장",
      news: [
        { date: "2026-12-15", title: "홈페이지가 새로 열렸습니다." }
      ],
      programs: [
        { name: "[미정] 내신반", target: "중1~중3", text: "[미정] 수업 내용" },
        { name: "[미정] 선행반", target: "중2~중3", text: "[미정] 수업 내용" }
      ],
      system: [
        { title: "입학 테스트", text: "[미정] 레벨 테스트 방법" },
        { title: "내신 관리", text: "[미정] 학교별 내신 대비 방법" },
        { title: "학부모 상담", text: "[미정] 상담 주기" }
      ],
      consult: "[미정] 중등부 상담 안내 문구"
    },

    high: {
      label: "고등부",
      en: "HIGH SCHOOL",
      intro: "[미정] 고등부 소개 한 문장",
      news: [
        { date: "2026-12-15", title: "홈페이지가 새로 열렸습니다." }
      ],
      programs: [
        { name: "[미정] 내신반", target: "고1~고2", text: "[미정] 수업 내용" },
        { name: "[미정] 수능반", target: "고2~고3", text: "[미정] 수업 내용" }
      ],
      system: [
        { title: "입학 테스트", text: "[미정] 레벨 테스트 방법" },
        { title: "내신·수능 관리", text: "[미정] 관리 방법" },
        { title: "입시 상담", text: "[미정] 상담 방법" }
      ],
      consult: "[미정] 고등부 상담 안내 문구"
    }
  }
};
