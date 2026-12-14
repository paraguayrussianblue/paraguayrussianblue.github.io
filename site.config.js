// 블로그 전체 설정 — 대부분의 개인화는 이 파일과 content/profile.yml 에서 끝납니다.

export default {
  // 배포 주소 (끝에 / 없이)
  url: 'https://paraguayrussianblue.github.io',
  lang: 'ko',
  timezone: '+09:00',

  // 내비게이션 왼쪽 로고 텍스트이자 <title> 뒤에 붙는 이름
  title: 'Kihyun.log',
  description: '임기현의 기술 블로그',

  author: {
    name: 'Kihyun Lim',
    github: 'paraguayrussianblue', // GitHub 아이디
    email: 'dlarlgus0619@khu.ac.kr', // 비워두면 노출하지 않습니다
    linkedin: 'https://www.linkedin.com/in/kihyunlim0619', // 전체 URL
  },

  // 홈 상단 문구. title 은 줄 단위 배열이고 마지막 줄이 포인트 색으로 강조됩니다. eyebrow 는 제목 위 작은 글씨 (비우면 숨김)
  hero: {
    eyebrow: '',
    title: ['임기현의', '기술 블로그'],
    subtitle: '개발하며 마주친 문제와 공부한 내용을 이곳에 정리합니다.',
  },

  // 카테고리별 색/아이콘(선택). 없으면 이름으로 색을 자동 배정합니다.
  // 여기 적은 순서대로 메뉴와 글 목록에 나타납니다.
  // color: blue | indigo | purple | pink | red | orange | green | teal | gray
  // subcategories: 하위 카테고리 목록. 글의 front matter 에 subcategory 로 적습니다.
  categories: {
    CS: {
      color: 'purple',
      icon: 'C',
      description: '컴퓨터과학 기초',
      subcategories: ['자료구조', '운영체제', '알고리즘', '데이터베이스', '네트워크'],
    },
    Essay: { color: 'orange', icon: 'E', description: '회고와 생각 정리' },
    Web: { color: 'blue', icon: 'W', description: 'HTTP, 브라우저, 프론트엔드' },
    Project: { color: 'teal', icon: 'P', description: '만든 것과 고민한 것' },
  },
  defaultCategory: '기타',

  // 홈 '최근 글' 선반에 보여줄 개수
  homeShelfCount: 10,

  // 푸터 상단 안내 문구
  footerNote: '이 블로그의 글은 개인적인 학습 기록입니다. 잘못된 내용이 있다면 알려주세요.',

  // 댓글 (giscus) — https://giscus.app 에서 값을 발급받아 채우면 글 하단에 댓글이 켜집니다.
  giscus: {
    repo: '', // 예: 'paraguayrussianblue/paraguayrussianblue.github.io'
    repoId: '',
    category: '',
    categoryId: '',
  },

  // 선택: Google Analytics 4 측정 ID (예: 'G-XXXXXXX'), Search Console 소유확인 코드
  googleAnalyticsId: '',
  googleSiteVerification: '',
};
