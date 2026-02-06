# Firechat

WebChat 앱을 만들면서 그 과정을 초보 개발자용 튜토리얼로 문서화하는 프로젝트입니다.

React와 Firebase를 처음 접하는 분도 따라할 수 있는 한국어 튜토리얼과 함께, 실제 동작하는 AI 채팅 앱을 만들어봅니다.

## Documentation

[Firechat 튜토리얼](https://ohama.github.io/Firechat/)

## Tech Stack

| 영역 | 기술 |
|------|------|
| Frontend | Vite + React + Tailwind CSS |
| Backend | Firebase Functions (Node.js/TypeScript) |
| Database | Cloud Firestore |
| Auth | Firebase Auth (Google OAuth) |
| LLM | OpenAI API |
| Hosting | Firebase Hosting |
| Tutorial | mdBook |

## Project Structure

```
Firechat/
├── frontend/           # Vite + React 앱
│   ├── src/
│   │   ├── components/ # React 컴포넌트
│   │   ├── lib/        # Firebase 설정 등
│   │   └── pages/      # 페이지 컴포넌트
│   └── ...
├── backend/
│   └── functions/      # Firebase Functions
├── tutorial/           # mdBook 튜토리얼
│   └── src/
├── .planning/          # 프로젝트 계획 문서
├── firebase.json
└── .firebaserc
```

## Features

- Google OAuth / 이메일 로그인
- 실시간 채팅 (Firestore)
- OpenAI API 연동 (스트리밍 응답)
- 마크다운 & 코드 하이라이팅
- 다크/라이트 모드
- 모바일 반응형
- 채팅 히스토리 저장/내보내기

## Getting Started

### Prerequisites

- Node.js 20+
- Firebase CLI (`npm install -g firebase-tools`)
- mdBook (`cargo install mdbook` 또는 [releases](https://github.com/rust-lang/mdBook/releases))

### Local Development

```bash
# Frontend
cd frontend
npm install
npm run dev

# Functions (별도 터미널)
cd backend/functions
npm install
npm run serve

# Tutorial (별도 터미널)
cd tutorial
mdbook serve
```

### Firebase Setup

1. [Firebase Console](https://console.firebase.google.com)에서 프로젝트 생성
2. Authentication에서 Google 로그인 활성화
3. Firestore Database 생성
4. 프로젝트 설정에서 웹 앱 추가 후 config 복사

```bash
firebase login
firebase init
```

### Environment Variables

**Frontend** (`frontend/.env.local`):
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

**Functions** (Firebase Secret Manager):
```bash
firebase functions:secrets:set OPENAI_API_KEY
```

## Tutorial

`tutorial/` 디렉토리에 mdBook 형식의 한국어 튜토리얼이 있습니다.

```bash
cd tutorial
mdbook serve --open
```

### 목차

1. **Frontend MVP** - React 채팅 UI 구축
2. **Firebase Backend** - 인증과 실시간 DB
3. **AI Integration** - OpenAI API 연동
4. **Production Deployment** - Firebase Hosting 배포

## Roadmap

| Phase | 내용 | 상태 |
|-------|------|------|
| 1 | Frontend MVP (React + Tailwind) | 예정 |
| 2 | Firebase Backend (Auth + Firestore) | 예정 |
| 3 | AI Integration (Functions + OpenAI) | 예정 |
| 4 | Production Deployment (Hosting) | 예정 |

자세한 내용은 `.planning/ROADMAP.md` 참고.

## Deployment

```bash
# Frontend 빌드
cd frontend
npm run build

# Firebase 배포
firebase deploy
```

배포 후 `https://[project-id].web.app`에서 접속 가능합니다.

## License

MIT
