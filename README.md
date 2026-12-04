# Overlap

일주일 중 각자 되는 시간을 칠하면, 모두가 겹치는 회의 시간을 찾아 "이 시간 어때요?" 하고 제안하는 웹앱이에요.

- 이름 + 생년월일 + 비밀번호로 가입·로그인 (Supabase Auth + Edge Function)
- 계정마다 초대 코드 발급, 코드로 친구 맺기, 친구를 회의에 바로 초대
- 가능 / 조율 가능 / 불가를 시간표에 칠하기, 요일·시간 줄 전체 칠하기, 키보드 입력
- 실시간 동기화 (Supabase Realtime)
- 전원 가능한 시간, 추천 시간, 회의 시간 확정
- 링크·이메일·친구로 회의 초대
- Google 캘린더에서 바쁜 시간만 가져오기 (선택 기능, free/busy만 읽어서 일정 제목·내용은 받지 않음)

## 기술 스택

React 18 + Vite, Tailwind CSS 3 + SCSS, Supabase (Postgres, Auth, Realtime), Vercel

## 로컬 실행

```bash
cp .env.example .env.local   # 저장소 루트에 둬요 (웹·앱이 같이 써요)
npm install                  # 루트에서 한 번이면 모든 워크스페이스가 설치돼요
npm run dev                  # 웹 개발 서버 (apps/web)
npm run build                # 웹 빌드 → apps/web/dist
```

### 앱 (React Native, Expo)

```bash
npm run mobile               # Expo 개발 서버 → Android 에뮬레이터나 폰의 Expo Go 앱으로 열기
```

- Supabase 주소·키는 루트 `.env.local`(`VITE_…`)을 그대로 읽어요 (`apps/mobile/app.config.js`)
- 로직·조회·색은 웹과 같은 `@overlap/core`를 써요

웹에만 옵션을 넘길 때는 `npm run dev -w @overlap/web -- --port 5180`처럼 써요.

## 폴더 구조

웹과 (앞으로 만들) 앱을 한 저장소에서 관리하는 npm workspaces 모노레포예요.

```
apps/
  web/                  웹앱 (Vite + React). Vercel이 여기를 빌드해요 (vercel.json → apps/web/dist)
  mobile/               앱 (Expo SDK 52 + React Native). iOS·Android
    src/
      components/       화면 컴포넌트 (Board = 약속 화면, TimeGrid = 시간표 등)
      hooks/            useMeeting (불러오기·실시간·저장), useToast
      lib/              supabase 클라이언트, 로그인, 시간 계산(schedule.js)
      styles/           Tailwind + SCSS (색 토큰, 시간표 무늬)
packages/core/          웹·앱 공통: 시간 계산·추천, 조회 함수, 로그인 규칙, 디자인 토큰 (테스트: npm test)
supabase/migrations/    DB 구조와 보안 규칙(RLS)
supabase/functions/     가입·푸시·탈퇴 등 Edge Function
android/                Play 스토어용 Android 앱 (TWA)
```

## 가입 방식

이메일 없이 이름·생년월일·비밀번호로 가입해요.

- 이름과 생년월일로 내부 로그인 식별자를 만들어요. 식별자는 `SHA-256(이름|생년월일)`로 만든 가짜 이메일이에요.
  - 같은 규칙이 `supabase/functions/signup/index.ts`와 `apps/web/src/lib/identity.js` 두 곳에 있어요. 한쪽을 바꾸면 다른 쪽도 같이 바꿔야 해요.
- 가입은 `signup` Edge Function이 서비스 키로 인증이 끝난 계정을 바로 만들어요. 그래서 이메일 인증 설정이 필요 없어요.
- 생년월일은 저장하지 않아요. 이름은 프로필에 저장해요.
- 이름과 생년월일이 같은 계정은 하나만 만들 수 있어요.
- 비밀번호를 잊으면 스스로 되찾을 수 없어요. 관리자가 Supabase 대시보드 Authentication 메뉴에서 해당 사용자의 비밀번호를 바꿔 줘야 해요.

## 첫 화면 성능

배포 사이트를 모바일 Lighthouse 12로 10번씩 잰 중앙값이에요 (2026-12).

| 항목 | 전 | 후 |
|---|---|---|
| 성능 점수 | 89점 | 90.5점 |
| 첫 화면 JS (gzip) | 166KB | 109KB |
| 첫 화면이 그려지기까지 (FCP) | 2.12초 | 1.86초 |
| 레이아웃 이동 (CLS) | 0 | 0 |

- 화면별 코드 분할(`React.lazy`), 글꼴 CSS 비차단, 마스코트 크기별 사본(264·396·640w) `srcset`과 미리 받기 (#82)
- 로그인 전 첫 화면(마스코트·제목·소개 문구)을 `index.html`의 `#landing-shell`로 JS보다 먼저 그리기 (#83)

이후 지킬 것:
- 마스코트 이미지를 바꾸면 크기별 사본을 다시 만들고 `Landing.jsx`의 `srcSet`·`sizes`와 `index.html`의 preload를 같이 바꿔요.
- 첫 화면 문구·마스코트를 바꾸면 `apps/web/index.html`의 `#landing-shell`도 같이 바꿔요 (다르면 첫 화면이 잠깐 다르게 보여요).

## 배포 설정

### Vercel 환경 변수
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`: 필수예요. 값은 `.env.example`을 참고해요.
- `VITE_GOOGLE_CLIENT_ID`: 선택이에요. 넣으면 "Google 캘린더에서 바쁜 시간 가져오기" 버튼이 보여요.

### (선택) Google 캘린더 가져오기 켜기
1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials)에서 **Google Calendar API**를 사용 설정해요.
2. OAuth 동의 화면에 범위 `https://www.googleapis.com/auth/calendar.freebusy`를 추가해요. 테스트 중에는 테스트 사용자를 등록해요.
3. OAuth 클라이언트 ID(웹 애플리케이션)를 만들고, 승인된 JavaScript 원본에 배포 주소를 넣어요. 예: `https://overlap-xxxx.vercel.app`
4. 만든 클라이언트 ID를 Vercel 환경 변수 `VITE_GOOGLE_CLIENT_ID`에 넣고 다시 배포해요.
