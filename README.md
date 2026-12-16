# 이티학원 홈페이지

학원 소개, 학부별(초등부·중등부·고등부) 안내, 회원 전용 수업 영상이 있는 홈페이지예요.

## 페이지 구성

| 메뉴 | 파일 | 내용 |
|---|---|---|
| 홈 | `index.html` | 첫 화면, 학부 안내, 후기, 상담 문의 |
| 학원소개 | `about.html` | 인사말, ABOUT US, HISTORY, OUR VISION, 강사진 |
| 초등부 / 중등부 / 고등부 | `elementary.html` / `middle.html` / `high.html` | 학원소식, 교육프로그램, 입학/관리 시스템, 상담/문의 |
| 수업영상 | `videos.html` | 회원가입·로그인, 승인된 학생만 선생님별 영상 보기 |
| 관리자 | `admin.html` | 원장님 전용: 회원 승인, 수업 영상 추가·삭제 |

## 글 바꾸는 법

홈페이지의 글은 모두 **`info.js`** 한 파일에 있어요.
GitHub에서 `info.js` 를 열고 연필 아이콘(✏️)을 눌러 따옴표 안의 글자만 바꾼 뒤 **Commit changes** 를 누르면 1~2분 뒤 홈페이지에 반영돼요.

## 학원소식 올리는 법

1. 홈페이지 주소 뒤에 `/admin.html` 을 붙여 관리자 페이지로 들어가요.
2. **학원소식 올리기**에서 초등부·중등부·고등부 중 올릴 곳(여러 개 가능), 날짜, 제목, 내용, 사진(선택)을 넣고 **소식 올리기**를 눌러요.
3. 아래 목록의 **수정** / **삭제** 버튼으로 언제든 고치거나 지울 수 있어요.

## 수업 영상 올리는 법

1. 유튜브에 영상을 올릴 때 공개 범위를 **일부 공개**로 하면 검색에 나오지 않아요.
2. 홈페이지 주소 뒤에 `/admin.html` 을 붙여 관리자 페이지로 들어가요.
3. **수업 영상 관리** 탭에서 선생님 이름, 제목, 유튜브 주소를 넣고 **영상 추가**를 눌러요.
   선생님 이름을 새로 적으면 그 선생님 탭이 자동으로 생겨요.

## 학생 회원 승인하는 법

1. 학생이 **수업영상** 페이지에서 회원가입을 해요.
2. 원장님이 관리자 페이지의 **회원 승인** 탭에서 **승인**을 눌러요.
3. 학생이 다시 들어오면 영상이 보여요.

## 처음 한 번만 하는 설정 (Firebase)

회원가입과 영상 목록은 Google의 무료 서비스 Firebase에 저장돼요.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 **프로젝트 만들기** (Google 애널리틱스는 꺼도 돼요).
2. 왼쪽 **Authentication** → 시작하기 → **이메일/비밀번호** 사용 설정.
3. **Authentication → 설정 → 승인된 도메인**에 `etenglish.com`, `www.etenglish.com`, `yongtaxi70-lgtm.github.io` 추가.
4. 왼쪽 **Firestore Database** → 데이터베이스 만들기 → 위치 **asia-northeast3 (서울)** → **프로덕션 모드**.
5. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여 넣고, `ADMIN_EMAIL` 을 원장님 이메일로 바꾼 뒤 **게시**.
6. **프로젝트 설정(톱니바퀴) → 내 앱 → 웹(</>)** 으로 앱을 추가하고, 나오는 `firebaseConfig` 값을 `firebase-config.js` 에 붙여 넣기.
7. 수업영상 페이지에서 원장님 이메일로 회원가입 → `admin.html` 에서 로그인 → **인증 메일 보내기** → 메일의 링크 클릭 → 로그아웃 후 다시 로그인.

## 파일 설명

- `info.js` 학원 정보와 글 (여기만 고치면 돼요)
- `firebase-config.js` Firebase 연결 정보
- `firestore.rules` 회원·영상 보안 규칙 (Firebase 콘솔에 붙여 넣는 용도)
- `style.css` 색과 모양 (맨 위의 색 값만 바꿔도 분위기가 바뀌어요)
- `script.js`, `members.js`, `admin.js`, `fb.js` 동작 코드 (고칠 필요 없어요)

## 도메인 (etenglish.com)

- 저장소의 `CNAME` 파일에 `etenglish.com` 이 들어 있어요.
- 가비아 DNS: `@` A 레코드 4개(185.199.108.153 / 185.199.109.153 / 185.199.110.153 / 185.199.111.153), `www` CNAME → `yongtaxi70-lgtm.github.io.`
- GitHub 저장소 Settings → Pages 에서 Custom domain 확인, Enforce HTTPS 체크.
