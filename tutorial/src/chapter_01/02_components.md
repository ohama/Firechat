# 1.2 React 컴포넌트 만들기

이 섹션에서는 Firechat의 핵심 채팅 컴포넌트를 만드는 방법을 배웁니다.

## 목표

- React 컴포넌트의 개념 이해
- Props와 State 사용법 배우기
- 채팅 UI 컴포넌트 구조 설계

## React 컴포넌트란?

컴포넌트는 UI의 **재사용 가능한 조각**입니다. 레고 블록처럼 작은 컴포넌트들을 조합하여 복잡한 UI를 만듭니다.

```typescript
function Welcome() {
  return <h1>안녕하세요!</h1>;
}
```

## 컴포넌트 구조 설계

Firechat은 다음과 같은 컴포넌트 구조를 가집니다:

```
App
└── ChatContainer (채팅 컨테이너)
    ├── MessageList (메시지 목록)
    │   └── ChatMessage (개별 메시지)
    └── ChatInput (입력 창)
```

## 1단계: 타입 정의하기

먼저 메시지의 타입을 정의합니다.

`src/types/chat.ts` 파일을 생성하고 다음 코드를 추가합니다:

```typescript
export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}
```

**설명:**
- `interface`: TypeScript에서 객체의 구조를 정의하는 키워드
- `id`: 메시지의 고유 식별자
- `content`: 메시지 내용
- `role`: 메시지 발신자 ('user' 또는 'assistant')
- `timestamp`: 메시지 작성 시간

## 2단계: ChatMessage 컴포넌트

개별 메시지를 표시하는 컴포넌트입니다.

`src/components/chat/ChatMessage.tsx` 파일을 생성합니다:

```typescript
import { Message } from "../../types/chat";

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[70%] rounded-lg px-4 py-2 ${
          isUser
            ? 'bg-primary text-white'
            : 'bg-surface-light dark:bg-surface-dark'
        }`}
      >
        <p className="text-sm">{message.content}</p>
        <span className="text-xs opacity-70 mt-1 block">
          {message.timestamp.toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </div>
  );
}
```

**Props란?**
- Props는 부모 컴포넌트에서 자식 컴포넌트로 전달하는 데이터입니다.
- `ChatMessageProps` 인터페이스로 어떤 props를 받을지 정의합니다.
- `{ message }: ChatMessageProps`는 구조 분해 할당(destructuring)입니다.

**조건부 렌더링:**
- `isUser` 변수로 사용자 메시지인지 확인
- 사용자 메시지는 오른쪽, AI 메시지는 왼쪽에 표시
- 배경색도 다르게 적용

## 3단계: MessageList 컴포넌트

메시지 목록을 표시하고 자동 스크롤 기능을 제공합니다.

`src/components/chat/MessageList.tsx` 파일을 생성합니다:

```typescript
import { useRef, useEffect } from "react";
import { Message } from "../../types/chat";
import { ChatMessage } from "./ChatMessage";

interface MessageListProps {
  messages: Message[];
}

export function MessageList({ messages }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-4">
      {messages.length === 0 ? (
        <div className="text-center text-gray-500 mt-8">
          메시지를 입력하여 대화를 시작하세요
        </div>
      ) : (
        messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}
```

**핵심 개념:**

**useRef:**
- DOM 요소에 직접 접근하기 위한 Hook
- `messagesEndRef`는 메시지 목록의 끝을 가리킴

**useEffect:**
- 컴포넌트가 렌더링된 후 실행되는 코드
- `[messages]`: messages가 변경될 때마다 실행
- 새 메시지가 추가되면 자동으로 스크롤

**map 함수:**
- 배열의 각 요소를 순회하며 컴포넌트 생성
- `key` prop은 React가 요소를 추적하는 데 사용 (필수!)

## 4단계: ChatInput 컴포넌트

사용자가 메시지를 입력하는 컴포넌트입니다.

`src/components/chat/ChatInput.tsx` 파일을 생성합니다:

```typescript
import { useState } from "react";

interface ChatInputProps {
  onSendMessage: (content: string) => void;
}

export function ChatInput({ onSendMessage }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-200 dark:border-gray-700 p-4">
      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="메시지를 입력하세요 (Shift + Enter로 줄바꿈)"
          className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600
                     bg-white dark:bg-surface-dark px-4 py-2 focus:outline-none focus:ring-2
                     focus:ring-primary"
          rows={1}
        />
        <button
          type="submit"
          className="px-6 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg
                     font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!input.trim()}
        >
          전송
        </button>
      </div>
    </form>
  );
}
```

**useState란?**
- 컴포넌트의 **상태(state)**를 관리하는 Hook
- `const [input, setInput] = useState('')`
  - `input`: 현재 상태 값
  - `setInput`: 상태를 변경하는 함수
  - `''`: 초기값 (빈 문자열)

**이벤트 핸들링:**
- `handleSubmit`: 폼 제출 시 실행
- `e.preventDefault()`: 페이지 새로고침 방지
- `handleKeyDown`: Enter 키 감지 (Shift+Enter는 줄바꿈)

**콜백 함수:**
- `onSendMessage`는 부모 컴포넌트에서 전달받은 함수
- 입력된 메시지를 부모에게 전달

## 5단계: ChatContainer 컴포넌트

모든 채팅 컴포넌트를 조합하고 상태를 관리합니다.

`src/components/chat/ChatContainer.tsx` 파일을 생성합니다:

```typescript
import { useState } from "react";
import { Message } from "../../types/chat";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";

export function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      role: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    // AI 응답 시뮬레이션 (나중에 실제 API로 교체)
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: `"${content}"에 대한 답변입니다. (AI 응답 예시)`,
        role: 'assistant',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    }, 500);
  };

  return (
    <div className="flex flex-col h-screen bg-bg-light dark:bg-bg-dark">
      <header className="bg-primary text-white p-4">
        <h1 className="text-xl font-bold">Firechat</h1>
      </header>
      <MessageList messages={messages} />
      <ChatInput onSendMessage={handleSendMessage} />
    </div>
  );
}
```

**상태 관리:**
- `messages` 배열에 모든 메시지 저장
- `setMessages((prev) => [...prev, newMessage])`
  - `prev`: 이전 상태
  - `[...prev, newMessage]`: 이전 메시지 + 새 메시지

**컴포넌트 조합:**
- `ChatContainer`가 상태를 소유
- 자식 컴포넌트에 props로 전달
- 단방향 데이터 흐름 (One-way data flow)

## Props vs State

| **Props** | **State** |
|-----------|-----------|
| 부모로부터 전달받음 | 컴포넌트 내부에서 관리 |
| 읽기 전용 (변경 불가) | `setState`로 변경 가능 |
| 컴포넌트 간 데이터 전달 | 컴포넌트의 동적 데이터 |

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] `types/chat.ts`에 Message 인터페이스 정의
- [ ] ChatMessage 컴포넌트 생성 (개별 메시지 표시)
- [ ] MessageList 컴포넌트 생성 (자동 스크롤 포함)
- [ ] ChatInput 컴포넌트 생성 (Enter 키 처리)
- [ ] ChatContainer 컴포넌트 생성 (상태 관리)
- [ ] Props와 State의 차이 이해
- [ ] 컴포넌트 조합 구조 이해

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: 1.3 Tailwind CSS 스타일링](./03_styling.md)
