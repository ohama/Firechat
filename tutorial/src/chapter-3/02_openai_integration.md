# 3.2 OpenAI API 연동

이 섹션에서는 Cloud Function에서 OpenAI API를 호출하는 방법을 배웁니다.

## 목표

- OpenAI SDK 초기화
- chat.completions API 사용법 이해
- 사용자 인증 검증 구현
- 기본 에러 처리

## 1단계: 타입 정의

먼저 `functions/src/openai/types.ts` 파일을 생성하여 타입을 정의합니다.

```typescript
// 클라이언트에서 받을 요청 데이터 타입
export interface ChatRequest {
  messages: ChatMessage[];
  conversationId: string;
}

// 대화 메시지 타입
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// 스트리밍 청크 타입
export interface ChatChunk {
  content: string;  // 이번 청크의 텍스트
  done: boolean;    // 스트리밍 완료 여부
  usage?: {         // 토큰 사용량 (완료 시에만)
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
```

**타입 설명:**
- `ChatRequest`: 프론트엔드가 보내는 요청 형식
- `ChatMessage`: OpenAI API 형식과 일치
- `ChatChunk`: 서버가 클라이언트에 보내는 스트리밍 데이터

## 2단계: OpenAI 클라이언트 초기화

`functions/src/openai/chatCompletion.ts` 파일을 생성합니다.

```typescript
import { onRequest } from 'firebase-functions/v2/https';
import { defineInt } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';
import type { ChatRequest, ChatChunk } from './types.js';

// Firebase Admin 초기화 (앱당 한 번만)
if (!admin.apps.length) {
  admin.initializeApp();
}

// 런타임 파라미터 (배포 시 설정 가능)
const timeoutSeconds = defineInt('CHAT_TIMEOUT_SECONDS', { default: 300 });

// OpenAI 클라이언트 초기화
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
```

**주요 개념:**
- `admin.initializeApp()`: Firebase Admin SDK 초기화 (서버에서 Firebase 제어)
- `defineInt()`: 환경별 설정값 (개발/운영 환경에서 다른 값 사용 가능)
- `process.env.OPENAI_API_KEY`: 환경 변수에서 API 키 로드

## 3단계: HTTP 엔드포인트 생성

```typescript
export const chatCompletion = onRequest(
  {
    timeoutSeconds,  // 300초 (5분) 타임아웃
    cors: true,      // CORS 허용 (프론트엔드에서 호출 가능)
  },
  async (request, response) => {
    // 여기서 요청 처리
  }
);
```

**onRequest 옵션:**
- `timeoutSeconds`: 함수 실행 최대 시간 (긴 스트리밍 응답을 위해 필요)
- `cors: true`: Cross-Origin 요청 허용 (프론트엔드 도메인에서 호출)

**onRequest vs onCall:**
- `onCall()`: Firebase SDK 전용, 간단한 요청/응답만 가능
- `onRequest()`: 일반 HTTP 엔드포인트, 스트리밍 가능

## 4단계: 요청 검증

```typescript
// POST 요청만 허용
if (request.method !== 'POST') {
  response.status(405).json({ error: 'Method not allowed' });
  return;
}

// Firebase Auth 토큰 검증
const authHeader = request.headers.authorization;
if (!authHeader || !authHeader.startsWith('Bearer ')) {
  response.status(401).json({ error: 'Unauthorized: Missing auth token' });
  return;
}

try {
  // 토큰 검증
  const idToken = authHeader.split('Bearer ')[1];
  await admin.auth().verifyIdToken(idToken);
} catch (error) {
  console.error('Auth verification failed:', error);
  response.status(401).json({ error: 'Unauthorized: Invalid token' });
  return;
}

const { messages, conversationId } = request.body as ChatRequest;

// 요청 데이터 검증
if (!messages || !Array.isArray(messages) || messages.length === 0) {
  response.status(400).json({ error: 'Messages array is required' });
  return;
}

if (!conversationId) {
  response.status(400).json({ error: 'Conversation ID is required' });
  return;
}
```

**검증 단계:**
1. **HTTP 메서드 확인**: POST만 허용
2. **인증 토큰 확인**: Authorization 헤더 존재 여부
3. **토큰 검증**: Firebase Admin으로 토큰 유효성 검증
4. **요청 데이터 검증**: messages 배열과 conversationId 필수

**왜 이렇게 많은 검증이 필요한가?**
- 보안: 인증된 사용자만 API 사용
- 비용 절감: 잘못된 요청으로 OpenAI API 호출 방지
- 안정성: 예상치 못한 데이터로 인한 오류 방지

## 5단계: OpenAI API 호출

```typescript
try {
  // OpenAI Chat Completion API 호출
  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',  // 모델 선택
    messages: messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    stream: true,  // 스트리밍 활성화
    stream_options: { include_usage: true },  // 토큰 사용량 포함
  });

  // 다음 섹션에서 스트리밍 처리
} catch (error) {
  // 에러 처리는 04_error_handling.md에서 다룸
}
```

**API 옵션 설명:**

| 옵션              | 설명                                          |
|-------------------|-----------------------------------------------|
| `model`           | 사용할 모델 (`gpt-4o-mini`, `gpt-4o` 등)     |
| `messages`        | 대화 내역 (시스템, 사용자, AI 메시지)        |
| `stream`          | 스트리밍 활성화 (true/false)                  |
| `stream_options`  | `include_usage: true`로 토큰 사용량 추적      |

**모델 선택 가이드:**
- `gpt-4o-mini`: 저렴하고 빠름, 일반적인 대화에 적합
- `gpt-4o`: 더 정확하고 복잡한 작업 가능, 비용 높음
- `gpt-3.5-turbo`: 구 버전, 비권장

## 6단계: 전체 함수 구조

지금까지의 코드를 합치면:

```typescript
import { onRequest } from 'firebase-functions/v2/https';
import { defineInt } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';
import type { ChatRequest, ChatChunk } from './types.js';

// 초기화
if (!admin.apps.length) {
  admin.initializeApp();
}

const timeoutSeconds = defineInt('CHAT_TIMEOUT_SECONDS', { default: 300 });
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const chatCompletion = onRequest(
  {
    timeoutSeconds,
    cors: true,
  },
  async (request, response) => {
    // 1. HTTP 메서드 검증
    if (request.method !== 'POST') {
      response.status(405).json({ error: 'Method not allowed' });
      return;
    }

    // 2. 인증 토큰 검증
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      response.status(401).json({ error: 'Unauthorized: Missing auth token' });
      return;
    }

    try {
      const idToken = authHeader.split('Bearer ')[1];
      await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      console.error('Auth verification failed:', error);
      response.status(401).json({ error: 'Unauthorized: Invalid token' });
      return;
    }

    // 3. 요청 데이터 검증
    const { messages, conversationId } = request.body as ChatRequest;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      response.status(400).json({ error: 'Messages array is required' });
      return;
    }
    if (!conversationId) {
      response.status(400).json({ error: 'Conversation ID is required' });
      return;
    }

    try {
      // 4. OpenAI API 호출
      const stream = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
        stream: true,
        stream_options: { include_usage: true },
      });

      // 5. 스트리밍 처리 (다음 섹션)

    } catch (error) {
      // 6. 에러 처리 (04_error_handling.md)
    }
  }
);
```

## API 키 관리

**로컬 개발:**
`functions/.env` 파일에 저장:
```
OPENAI_API_KEY=sk-your-key-here
```

**프로덕션 배포:**
Firebase CLI로 환경 변수 설정:
```bash
firebase functions:secrets:set OPENAI_API_KEY
```

입력 프롬프트에서 API 키를 입력하면 안전하게 저장됩니다.

**절대 하지 말아야 할 것:**
- ❌ 코드에 API 키 하드코딩
- ❌ Git에 `.env` 파일 커밋
- ❌ 프론트엔드에 API 키 노출

## 완료 체크리스트

- [ ] `types.ts` 파일 생성 및 타입 정의
- [ ] `chatCompletion.ts` 파일 생성
- [ ] Firebase Admin 초기화
- [ ] OpenAI 클라이언트 초기화
- [ ] HTTP 메서드 및 인증 검증 구현
- [ ] 요청 데이터 검증 구현
- [ ] OpenAI API 호출 코드 작성
- [ ] 환경 변수에 API 키 설정

다음 섹션에서는 OpenAI 응답을 실시간으로 스트리밍하는 방법을 배웁니다.

[이전: Functions 설정](./01_functions_setup.md) | [다음: 스트리밍 구현](./03_streaming.md)
