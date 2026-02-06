# Firechat

## What This Is

WebChat 앱을 만들면서 그 과정을 초보 개발자용 튜토리얼로 문서화하는 프로젝트.
실제 동작하는 채팅 앱과 함께, 처음 React/Firebase를 접하는 사람도 따라할 수 있는 한국어 mdBook 튜토리얼을 제공한다.

## Core Value

**초보 개발자가 튜토리얼을 따라하면 동작하는 WebChat을 배포할 수 있어야 한다.**

## Requirements

### Validated

(None yet — ship to validate)

### Active

**튜토리얼 (tutorial/):**
- [ ] mdBook 구조로 단계별 튜토리얼 작성
- [ ] 한국어로 초보자 친화적 설명
- [ ] 각 Phase마다 개념 설명 + 실습 코드 포함

**Phase 1 — Frontend MVP:**
- [ ] Vite + React 프로젝트 셋업
- [ ] Tailwind CSS 설정
- [ ] 채팅 UI 구현 (메시지 목록, 입력창, 전송 버튼)
- [ ] 모바일 반응형 레이아웃

**Phase 2 — Firebase 연동:**
- [ ] Firebase 프로젝트 생성/연결
- [ ] Firebase Auth (Google 로그인/로그아웃)
- [ ] Firestore에 chats/messages CRUD

**Phase 3 — Functions 연동:**
- [ ] HTTP Functions POST /chat 엔드포인트
- [ ] OpenAI API 연동
- [ ] 프론트에서 endpoint 호출 → assistant 응답 표시

**Phase 4 — Hosting 배포:**
- [ ] Firebase Hosting 설정
- [ ] 프론트엔드 빌드 → 배포
- [ ] 모바일에서 접속 테스트

**Phase 5 — 확장 기능:**
- [ ] SSE 스트리밍 응답
- [ ] 파일 업로드 (Storage)
- [ ] RAG (문서 검색 → 응답 생성)

### Out of Scope

- 네이티브 모바일 앱 — 웹 우선, 모바일 앱은 미래 과제
- 다국어 튜토리얼 — 한국어만 집중
- 유료 결제/구독 기능 — MVP 범위 밖
- 실시간 다자간 채팅 — 1:1 AI 채팅에 집중

## Context

**기술 스택:**
- Frontend: Vite + React + Tailwind CSS
- Backend: Firebase Functions (Node.js/TypeScript)
- Database: Cloud Firestore
- Storage: Firebase Storage
- Auth: Firebase Auth (Google OAuth)
- LLM: OpenAI API
- Hosting: Firebase Hosting

**폴더 구조 (계획):**
```
Firechat/
  frontend/           # Vite + React 앱
  backend/
    functions/        # Firebase Functions
  tutorial/           # mdBook 튜토리얼
  firebase.json
  .firebaserc
```

**튜토리얼 형식:**
- mdBook으로 구성
- 로컬에서 `mdbook serve`로 확인
- 각 Phase를 chapter로 분리

**대상 독자:**
- React/Firebase 처음 접하는 초보 개발자
- 개념 설명이 필요한 수준

## Constraints

- **Tech stack**: Vite + React + Tailwind + Firebase — 요구사항 문서에 명시됨
- **Language**: 튜토리얼은 한국어로 작성
- **LLM**: OpenAI API 사용 (Claude API 아님)
- **Tutorial format**: mdBook 사용

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| mdBook for tutorial | 웹 배포 가능, 깔끔한 문서 구조 | — Pending |
| OpenAI API over Claude | 사용자 선택 | — Pending |
| Phase 5 included | 스트리밍/파일/RAG까지 전체 커버 | — Pending |
| Korean only | 초보 개발자 대상, 한국어 집중 | — Pending |

---
*Last updated: 2026-02-06 after initialization*
