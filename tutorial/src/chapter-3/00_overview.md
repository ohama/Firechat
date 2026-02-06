# 챕터 3: AI 연동

이 챕터에서는 Firebase Cloud Functions를 사용하여 OpenAI API를 안전하게 연동하고, 실시간 스트리밍 응답을 구현하는 방법을 배웁니다.

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있게 됩니다:

- Firebase Cloud Functions로 백엔드 로직 구현하기
- OpenAI API를 안전하게 호출하기 (API 키 숨기기)
- Server-Sent Events (SSE)를 사용한 실시간 스트리밍 구현하기
- 에러 처리 및 사용자 피드백 제공하기

## 무엇을 만들 것인가

챕터 2에서 구축한 Firebase 백엔드에 AI 기능을 추가합니다:

- **Cloud Functions**: 서버리스 백엔드로 OpenAI API 호출
- **실시간 스트리밍**: ChatGPT처럼 응답이 실시간으로 나타나는 UX
- **보안**: API 키를 프론트엔드에 노출하지 않고 안전하게 관리
- **에러 핸들링**: 다양한 오류 상황에 대한 사용자 친화적 처리

## 왜 Cloud Functions를 사용하는가?

OpenAI API를 프론트엔드에서 직접 호출하면 **큰 보안 문제**가 발생합니다:

```typescript
// ❌ 절대 하지 마세요!
const apiKey = "sk-..."; // API 키가 브라우저에 노출됨
const response = await fetch("https://api.openai.com/...", {
  headers: { "Authorization": `Bearer ${apiKey}` }
});
```

**문제점:**
- API 키가 브라우저에 노출되어 누구나 볼 수 있음
- 악의적 사용자가 키를 복사해서 무제한으로 사용 가능
- 요금 폭탄 위험 (API 사용량 = 비용)

**Cloud Functions의 장점:**
- API 키를 서버에서만 관리 (환경 변수로 안전하게 저장)
- 사용자 인증 검증 (Firebase Auth 토큰 확인)
- 요청 제한, 로깅, 모니터링 가능
- 프론트엔드 코드는 간단하고 안전

## 사전 요구사항

- 챕터 2 완료: Firebase 인증 및 Firestore가 동작하는 상태
- OpenAI API 키: [platform.openai.com](https://platform.openai.com)에서 발급
- Firebase Blaze 플랜: Cloud Functions는 무료 플랜에서 제한적 (외부 API 호출 불가)
- Node.js 18 이상

## 챕터 구성

1. **Functions 프로젝트 설정**: Firebase Functions 초기화 및 TypeScript 설정
2. **OpenAI API 연동**: OpenAI SDK 설치 및 기본 호출 구현
3. **스트리밍 구현**: Server-Sent Events로 실시간 응답 스트리밍
4. **에러 핸들링**: 다양한 오류 상황 처리 및 사용자 피드백

## 아키텍처 개요

```
┌─────────────┐      ┌──────────────────┐      ┌──────────┐
│   Browser   │      │ Cloud Functions  │      │  OpenAI  │
│             │      │                  │      │   API    │
│ - Auth 토큰 │─────>│ - 토큰 검증      │─────>│          │
│ - fetch()   │<─────│ - OpenAI 호출    │<─────│          │
│ - SSE 수신  │ SSE  │ - 스트리밍 전달  │ SSE  │          │
└─────────────┘      └──────────────────┘      └──────────┘
```

**흐름:**
1. 사용자가 메시지 입력
2. 프론트엔드가 Firebase Auth 토큰과 함께 Cloud Function 호출
3. Cloud Function이 토큰 검증
4. OpenAI API 호출 (스트리밍 모드)
5. OpenAI 응답을 실시간으로 프론트엔드에 전달 (SSE)
6. 프론트엔드가 스트리밍 응답을 실시간으로 UI에 표시

준비되셨나요? 시작해봅시다!

[다음: Functions 프로젝트 설정](./01_functions_setup.md)
