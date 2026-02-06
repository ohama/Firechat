# Firechat

WebChat 앱을 만들면서 그 과정을 초보 개발자용 튜토리얼로 문서화하는 프로젝트입니다.

React와 Firebase를 처음 접하는 분도 따라할 수 있는 한국어 튜토리얼과 함께, 실제 동작하는 AI 채팅 앱을 만들어봅니다.

## Live Demo

[https://firechat-f7b9e.web.app](https://firechat-f7b9e.web.app)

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
│   └── src/
│       ├── components/ # React 컴포넌트
│       ├── hooks/      # Custom hooks
│       └── lib/        # Firebase 설정
├── functions/          # Firebase Functions (OpenAI API)
│   └── src/
├── tutorial/           # mdBook 튜토리얼
│   └── src/
├── docs/               # 빌드된 튜토리얼 (GitHub Pages)
├── firebase.json
└── firestore.rules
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
cd functions
npm install
npm run serve

# Tutorial (별도 터미널)
cd tutorial
mdbook serve --open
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

**Frontend** (`frontend/.env`):
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FUNCTIONS_URL=https://us-central1-<project-id>.cloudfunctions.net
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
| 1 | Frontend MVP (React + Tailwind) | ✅ 완료 |
| 2 | Firebase Backend (Auth + Firestore) | ✅ 완료 |
| 3 | AI Integration (Functions + OpenAI) | ✅ 완료 |
| 4 | Production Deployment (Hosting) | ✅ 완료 |

자세한 내용은 `.planning/ROADMAP.md` 참고.

## Deployment

```bash
# 전체 배포 (프로젝트 루트에서)
npm run deploy:all

# 개별 배포
npm run deploy:rules      # Firestore 규칙만
npm run deploy:functions  # Functions만
npm run deploy:hosting    # Hosting만
```

배포 후 `https://[project-id].web.app`에서 접속 가능합니다.

## License

MIT
