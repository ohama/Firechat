# 3.4 에러 핸들링 및 사용자 경험

이 섹션에서는 다양한 오류 상황을 처리하고 사용자에게 명확한 피드백을 제공하는 방법을 배웁니다.

## 목표

- 백엔드 에러 분류 및 적절한 HTTP 상태 코드 반환
- 프론트엔드 에러 처리 및 사용자 친화적 메시지 표시
- 스트리밍 취소 기능 구현
- 토큰 사용량 추적

## 1단계: 백엔드 에러 분류

`chatCompletion.ts`의 에러 핸들링 부분입니다.

```typescript
} catch (error: any) {
  console.error('OpenAI API error:', error);

  // 에러 분류 및 상태 코드/메시지 결정
  let statusCode = 500;
  let errorMessage = '알 수 없는 오류가 발생했습니다';
  let errorCode = 'internal';

  if (error.status === 401) {
    statusCode = 401;
    errorMessage = 'OpenAI API 키가 유효하지 않습니다';
    errorCode = 'unauthenticated';
  } else if (error.status === 429) {
    statusCode = 429;
    errorMessage = 'API 사용량 한도 초과. 잠시 후 다시 시도하세요';
    errorCode = 'resource-exhausted';
  } else if (error.status && error.status >= 500) {
    statusCode = 500;
    errorMessage = 'OpenAI 서비스 오류. 잠시 후 다시 시도하세요';
    errorCode = 'internal';
  } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    statusCode = 503;
    errorMessage = '네트워크 연결을 확인하세요';
    errorCode = 'unavailable';
  } else if (error.message) {
    errorMessage = error.message;
  }

  // 헤더가 아직 전송되지 않았으면 JSON 에러 응답
  if (!response.headersSent) {
    response.status(statusCode).json({
      error: errorMessage,
      code: errorCode
    });
  } else {
    // 스트리밍이 이미 시작된 경우 SSE로 에러 전송
    const errorChunk: ChatChunk = {
      content: `Error: ${errorMessage}`,
      done: true,
    };
    response.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
    response.end();
  }
}
```

**에러 분류 로직:**

| HTTP 상태 | 원인                      | 사용자 메시지                          |
|-----------|---------------------------|----------------------------------------|
| 401       | OpenAI API 키 오류        | OpenAI API 키가 유효하지 않습니다      |
| 429       | 사용량 한도 초과          | API 사용량 한도 초과. 잠시 후 다시 시도하세요 |
| 500       | OpenAI 서버 오류          | OpenAI 서비스 오류. 잠시 후 다시 시도하세요 |
| 503       | 네트워크 연결 실패        | 네트워크 연결을 확인하세요             |

**중요한 점:**
- `response.headersSent` 체크: 스트리밍이 시작된 후에는 HTTP 상태 코드를 변경할 수 없음
- 스트리밍 중 에러 발생 시 SSE 형식으로 에러 메시지 전송

## 2단계: 프론트엔드 에러 처리

`useStreamingChat.ts`의 에러 핸들링:

```typescript
const sendToAI = useCallback(async (
  messages: ChatMessage[],
  conversationId: string,
  onChunk?: (chunk: ChatChunk) => void
) => {
  try {
    // ... 스트리밍 로직 ...

  } catch (error: any) {
    // 사용자가 취소한 경우
    if (error.name === 'AbortError') {
      console.log('Stream cancelled by user');
      return null;
    }
    // 그 외 에러는 상위로 전달
    throw error;
  } finally {
    // 항상 상태 정리
    setStreaming(false);
    setAbortController(null);
    setCurrentMessage(null);
  }
}, []);
```

**에러 처리 전략:**
1. `AbortError`: 사용자가 의도적으로 취소한 경우 (에러 아님)
2. 그 외 에러: 상위 컴포넌트에서 처리하도록 throw
3. `finally`: 항상 상태 정리 (메모리 누수 방지)

## 3단계: 컴포넌트에서 에러 표시

```typescript
import { useStreamingChat } from '@/hooks/useStreamingChat';
import { useState } from 'react';

export function ChatContainer() {
  const { sendToAI, cancelStream, streaming, currentMessage } = useStreamingChat();
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (message: string) => {
    setError(null);  // 이전 에러 초기화

    try {
      const result = await sendToAI(messages, conversationId);

      if (result) {
        // 성공: Firestore에 저장
        await saveMessage(result);
      } else {
        // 사용자가 취소함
        console.log('User cancelled');
      }
    } catch (err: any) {
      // 에러 메시지 표시
      setError(getErrorMessage(err));
    }
  };

  const getErrorMessage = (error: any): string => {
    // HTTP 응답 에러
    if (error.message.includes('401')) {
      return '인증에 실패했습니다. 다시 로그인해주세요.';
    }
    if (error.message.includes('429')) {
      return 'API 사용량 한도를 초과했습니다. 잠시 후 다시 시도하세요.';
    }
    if (error.message.includes('500')) {
      return 'AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도하세요.';
    }
    if (error.message.includes('Failed to fetch')) {
      return '네트워크 연결을 확인해주세요.';
    }

    // 기본 에러 메시지
    return error.message || '알 수 없는 오류가 발생했습니다.';
  };

  return (
    <div>
      {error && (
        <div className="bg-red-100 text-red-800 p-3 rounded-lg">
          {error}
        </div>
      )}

      {/* 메시지 UI */}
    </div>
  );
}
```

**사용자 친화적 에러 메시지:**
- 기술 용어 피하기 ("401 Unauthorized" → "인증에 실패했습니다")
- 해결 방법 제시하기 ("다시 로그인해주세요", "잠시 후 다시 시도하세요")
- 한국어로 명확하게 표현

## 4단계: 스트리밍 취소 UI

```typescript
export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const { streaming, cancelStream } = useStreamingChat();

  return (
    <div className="flex gap-2">
      <textarea
        disabled={streaming || disabled}
        placeholder={streaming ? "AI가 답변 중입니다..." : "메시지를 입력하세요"}
      />

      {streaming ? (
        <button
          onClick={cancelStream}
          className="bg-red-500 hover:bg-red-600"
        >
          취소
        </button>
      ) : (
        <button
          onClick={() => onSend(message)}
          disabled={disabled}
          className="bg-blue-500 hover:bg-blue-600"
        >
          전송
        </button>
      )}
    </div>
  );
}
```

**UX 개선 포인트:**
- 스트리밍 중에는 입력 비활성화 (중복 요청 방지)
- 전송 버튼이 취소 버튼으로 교체 (같은 위치, 명확한 상태 변화)
- 플레이스홀더로 현재 상태 표시

## 5단계: 토큰 사용량 추적

```typescript
export function ChatContainer() {
  const [tokenUsage, setTokenUsage] = useState<ChatChunk['usage'] | null>(null);

  const handleSend = async (message: string) => {
    await sendToAI(
      messages,
      conversationId,
      (chunk) => {
        // 완료 시 토큰 사용량 저장
        if (chunk.done && chunk.usage) {
          setTokenUsage(chunk.usage);
        }
      }
    );
  };

  return (
    <div>
      {tokenUsage && (
        <div className="text-xs text-gray-500">
          토큰: {tokenUsage.total_tokens}
          (입력: {tokenUsage.prompt_tokens}, 출력: {tokenUsage.completion_tokens})
        </div>
      )}
    </div>
  );
}
```

**토큰 사용량 표시:**
- 사용자에게 비용 인지시키기
- 디버깅 시 유용 (긴 대화는 토큰이 많이 소모됨)
- 완료 후에만 표시 (스트리밍 중에는 unknown)

## 6단계: 로딩 상태 표시

```typescript
export function MessageList({ streaming, currentMessage }: MessageListProps) {
  return (
    <div>
      {messages.map((msg) => (
        <Message key={msg.id} message={msg} />
      ))}

      {streaming && currentMessage && (
        <div className="bg-gray-100 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
            <span className="text-sm text-gray-600">AI가 답변 중...</span>
          </div>
          <div>{currentMessage.content}</div>
        </div>
      )}
    </div>
  );
}
```

**로딩 인디케이터:**
- 애니메이션으로 진행 중임을 표시
- 실시간으로 누적되는 텍스트 표시
- 일반 메시지와 구분되는 스타일

## 에러 처리 체크리스트

**백엔드:**
- [ ] OpenAI API 에러를 적절한 HTTP 상태 코드로 변환
- [ ] 한국어 에러 메시지 제공
- [ ] 스트리밍 중 에러 발생 시 SSE로 에러 전송
- [ ] 모든 에러 로깅 (Cloud Functions 로그에서 확인 가능)

**프론트엔드:**
- [ ] `AbortError` 처리 (취소 시 에러 표시 안 함)
- [ ] 사용자 친화적 에러 메시지
- [ ] 스트리밍 취소 버튼 구현
- [ ] 입력 비활성화 (스트리밍 중)
- [ ] 토큰 사용량 표시
- [ ] 로딩 인디케이터

## 완료 확인

이제 다음을 테스트해보세요:

1. **정상 스트리밍**: 메시지를 보내고 실시간 응답 확인
2. **취소 기능**: 스트리밍 중 취소 버튼 클릭
3. **네트워크 오류**: 개발자 도구에서 오프라인 모드 활성화
4. **인증 오류**: 로그아웃 후 메시지 전송 시도
5. **토큰 사용량**: 응답 완료 후 토큰 수 표시 확인

모든 경우에 사용자에게 명확한 피드백이 표시되어야 합니다!

[이전: 스트리밍 구현](./03_streaming.md)
