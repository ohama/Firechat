# 3.3 실시간 스트리밍 구현

이 섹션에서는 Server-Sent Events (SSE)를 사용하여 OpenAI 응답을 실시간으로 스트리밍하는 방법을 배웁니다.

## 목표

- Server-Sent Events (SSE) 이해하기
- 백엔드에서 SSE 응답 전송
- 프론트엔드에서 SSE 수신 및 파싱
- useStreamingChat 훅 구현

## Server-Sent Events (SSE)란?

SSE는 서버에서 클라이언트로 실시간 데이터를 전송하는 HTML5 표준입니다.

**SSE vs WebSocket:**

| 기능           | SSE                  | WebSocket            |
|----------------|----------------------|----------------------|
| 통신 방향      | 단방향 (서버→클라이언트) | 양방향               |
| 프로토콜       | HTTP                 | WebSocket 프로토콜   |
| 재연결         | 자동                 | 수동 구현 필요       |
| 브라우저 지원  | 모든 모던 브라우저   | 모든 모던 브라우저   |
| 사용 사례      | 알림, 스트리밍       | 채팅, 게임           |

**왜 SSE를 사용하는가?**
- ChatGPT 같은 AI 응답 스트리밍에 최적화
- HTTP 기반이라 Firebase Hosting과 호환
- 단방향 통신으로 충분 (AI가 답변, 사용자는 듣기)
- 구현이 간단

## 1단계: 백엔드 SSE 응답 설정

`chatCompletion.ts`에서 SSE 헤더를 설정합니다.

```typescript
try {
  // SSE 헤더 설정
  response.setHeader('Content-Type', 'text/event-stream');
  response.setHeader('Cache-Control', 'no-cache');
  response.setHeader('Connection', 'keep-alive');

  // OpenAI 스트리밍 호출
  const stream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    stream: true,
    stream_options: { include_usage: true },
  });

  // 다음 단계: 스트리밍 처리
}
```

**SSE 헤더 설명:**
- `Content-Type: text/event-stream`: SSE 형식임을 명시
- `Cache-Control: no-cache`: 캐싱 방지 (실시간 데이터)
- `Connection: keep-alive`: 연결 유지

## 2단계: OpenAI 스트림 처리 및 전달

```typescript
// OpenAI 스트림을 클라이언트에 전달
for await (const chunk of stream) {
  const delta = chunk.choices[0]?.delta;
  const usage = chunk.usage;

  // 텍스트 청크 전송
  if (delta?.content) {
    const chatChunk: ChatChunk = {
      content: delta.content,
      done: false,
    };
    response.write(`data: ${JSON.stringify(chatChunk)}\n\n`);
  }

  // 완료 청크 전송 (토큰 사용량 포함)
  if (usage) {
    const finalChunk: ChatChunk = {
      content: '',
      done: true,
      usage: {
        prompt_tokens: usage.prompt_tokens,
        completion_tokens: usage.completion_tokens,
        total_tokens: usage.total_tokens,
      },
    };
    response.write(`data: ${JSON.stringify(finalChunk)}\n\n`);
  }
}

response.end();
```

**코드 설명:**
1. `for await...of`: OpenAI 스트림을 비동기 순회
2. `delta?.content`: 이번 청크의 텍스트 (단어 몇 개 수준)
3. `response.write()`: SSE 형식으로 클라이언트에 전송
4. `data: {...}\n\n`: SSE 프로토콜 형식 (줄바꿈 2개 필수)
5. `usage`: 스트리밍 완료 시 토큰 사용량

**SSE 메시지 형식:**
```
data: {"content":"안녕","done":false}

data: {"content":"하세요","done":false}

data: {"content":"","done":true,"usage":{...}}

```

## 3단계: 프론트엔드 타입 정의

`frontend/src/types/ai.ts` 파일을 생성합니다.

```typescript
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatChunk {
  content: string;
  done: boolean;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
```

## 4단계: useStreamingChat 훅 구현

`frontend/src/hooks/useStreamingChat.ts` 파일을 생성합니다.

```typescript
import { useState, useCallback } from 'react';
import { auth } from '@/lib/firebase';
import type { ChatChunk, ChatMessage } from '@/types/ai';

const FUNCTIONS_URL = import.meta.env.VITE_FUNCTIONS_URL ||
  'http://127.0.0.1:5001/firechat-f7b9e/us-central1';

interface StreamingMessage {
  id: string;
  content: string;
  done: boolean;
  usage?: ChatChunk['usage'];
}

export function useStreamingChat() {
  const [streaming, setStreaming] = useState(false);
  const [currentMessage, setCurrentMessage] = useState<StreamingMessage | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const sendToAI = useCallback(async (
    messages: ChatMessage[],
    conversationId: string,
    onChunk?: (chunk: ChatChunk) => void
  ) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');

    // Firebase Auth 토큰 가져오기
    const token = await user.getIdToken();

    // 취소를 위한 AbortController
    const controller = new AbortController();
    setAbortController(controller);
    setStreaming(true);

    const messageId = crypto.randomUUID();
    setCurrentMessage({ id: messageId, content: '', done: false });

    try {
      // Cloud Function 호출
      const response = await fetch(`${FUNCTIONS_URL}/chatCompletion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ messages, conversationId }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'API request failed');
      }

      // ReadableStream으로 SSE 파싱
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // 버퍼에 데이터 추가
        buffer += decoder.decode(value, { stream: true });

        // 줄바꿈으로 분리 (SSE는 \n\n으로 메시지 구분)
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';  // 마지막 불완전한 줄은 버퍼에 유지

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);  // "data: " 제거
            if (data === '[DONE]') continue;

            try {
              const chunk: ChatChunk = JSON.parse(data);
              accumulated += chunk.content;

              // 상태 업데이트
              setCurrentMessage({
                id: messageId,
                content: accumulated,
                done: chunk.done,
                usage: chunk.usage,
              });

              // 콜백 호출 (선택적)
              onChunk?.(chunk);
            } catch (e) {
              console.error('Failed to parse chunk:', data);
            }
          }
        }
      }

      return { id: messageId, content: accumulated };
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Stream cancelled by user');
        return null;
      }
      throw error;
    } finally {
      setStreaming(false);
      setAbortController(null);
      setCurrentMessage(null);
    }
  }, []);

  const cancelStream = useCallback(() => {
    abortController?.abort();
  }, [abortController]);

  return { sendToAI, cancelStream, streaming, currentMessage };
}
```

**코드 설명:**

**1. 인증 토큰:**
```typescript
const token = await user.getIdToken();
```
Firebase Auth 토큰을 가져와 Authorization 헤더에 포함.

**2. AbortController:**
```typescript
const controller = new AbortController();
signal: controller.signal,
```
사용자가 스트리밍을 중단할 수 있게 함.

**3. ReadableStream:**
```typescript
const reader = response.body?.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  // 데이터 처리
}
```
HTTP 응답을 스트림으로 읽음.

**4. SSE 파싱:**
```typescript
buffer += decoder.decode(value, { stream: true });
const lines = buffer.split('\n');
buffer = lines.pop() || '';
```
네트워크 청크가 메시지 중간에서 끊길 수 있으므로 버퍼 사용.

**5. 상태 누적:**
```typescript
accumulated += chunk.content;
```
각 청크를 누적하여 전체 메시지를 만듦.

## 5단계: 컴포넌트에서 사용하기

```typescript
import { useStreamingChat } from '@/hooks/useStreamingChat';

export function ChatContainer() {
  const { sendToAI, cancelStream, streaming, currentMessage } = useStreamingChat();

  const handleSend = async (message: string) => {
    try {
      await sendToAI(
        [{ role: 'user', content: message }],
        conversationId,
        (chunk) => {
          // 각 청크마다 호출됨 (선택적)
          console.log('Received chunk:', chunk);
        }
      );
    } catch (error) {
      console.error('Streaming error:', error);
    }
  };

  return (
    <div>
      {currentMessage && (
        <div>{currentMessage.content}</div>
      )}
      {streaming && (
        <button onClick={cancelStream}>취소</button>
      )}
    </div>
  );
}
```

## 아키텍처 흐름

```
1. 사용자 메시지 입력
   ↓
2. sendToAI() 호출
   ↓
3. Firebase Auth 토큰 가져오기
   ↓
4. fetch로 Cloud Function 호출
   ↓
5. Cloud Function
   - 토큰 검증
   - OpenAI API 호출 (stream: true)
   - SSE 형식으로 응답 전달
   ↓
6. ReadableStream으로 SSE 수신
   ↓
7. 각 청크 파싱 및 상태 업데이트
   ↓
8. UI 실시간 업데이트 (currentMessage)
   ↓
9. 완료되면 Firestore에 저장
```

## 환경 변수 설정

`frontend/.env` 파일:
```
VITE_FUNCTIONS_URL=http://127.0.0.1:5001/firechat-f7b9e/us-central1
```

**프로덕션:**
```
VITE_FUNCTIONS_URL=https://us-central1-firechat-f7b9e.cloudfunctions.net
```

또는 Firebase Hosting rewrites를 사용하면 환경 변수 불필요:
```json
{
  "hosting": {
    "rewrites": [
      {
        "source": "/api/**",
        "function": "chatCompletion"
      }
    ]
  }
}
```

## 완료 체크리스트

- [ ] 백엔드에 SSE 헤더 설정
- [ ] OpenAI 스트림을 SSE로 전달
- [ ] 프론트엔드 타입 정의 (`types/ai.ts`)
- [ ] `useStreamingChat` 훅 구현
- [ ] ReadableStream으로 SSE 파싱
- [ ] 스트리밍 취소 기능 구현
- [ ] 환경 변수 설정

다음 섹션에서는 다양한 오류 상황을 처리하는 방법을 배웁니다.

[이전: OpenAI 연동](./02_openai_integration.md) | [다음: 에러 핸들링](./04_error_handling.md)
