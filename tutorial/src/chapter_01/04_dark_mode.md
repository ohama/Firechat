# 1.4 다크 모드 구현하기

이 섹션에서는 사용자가 라이트 모드와 다크 모드를 전환할 수 있는 기능을 구현합니다.

## 목표

- next-themes 라이브러리 이해 및 설치
- ThemeProvider로 앱 래핑
- ThemeToggle 컴포넌트 구현
- 시스템 테마 감지 기능

## 1단계: next-themes 설치

next-themes는 React 앱에서 테마 전환을 쉽게 구현할 수 있는 라이브러리입니다.

```bash
npm install next-themes
```

**왜 next-themes를 사용하나요?**
- localStorage에 테마 선택 자동 저장
- 시스템 테마 감지 (사용자 OS 설정)
- SSR(서버 사이드 렌더링) 지원
- Hydration 깜빡임 방지

## 2단계: ThemeProvider 설정

`src/providers/ThemeProvider.tsx` 파일을 생성합니다:

```typescript
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { ReactNode } from "react";

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
    </NextThemesProvider>
  );
}
```

**Props 설명:**
- `attribute="class"`: HTML에 `class="dark"`로 적용
- `defaultTheme="system"`: 기본값은 시스템 테마
- `enableSystem`: 시스템 테마 감지 활성화

### App.tsx에 적용

`src/App.tsx`를 수정하여 ThemeProvider를 추가합니다:

```typescript
import { ThemeProvider } from "./providers/ThemeProvider";
import { ChatContainer } from "./components/chat/ChatContainer";

function App() {
  return (
    <ThemeProvider>
      <ChatContainer />
    </ThemeProvider>
  );
}

export default App;
```

## 3단계: ThemeToggle 컴포넌트 구현

테마를 전환하는 버튼 컴포넌트를 만듭니다.

`src/components/ui/ThemeToggle.tsx` 파일을 생성합니다:

```typescript
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 클라이언트에서만 렌더링되도록 보장
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      aria-label="테마 전환"
    >
      {theme === 'dark' ? (
        // 해 아이콘 (라이트 모드로 전환)
        <svg
          className="w-5 h-5 text-yellow-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ) : (
        // 달 아이콘 (다크 모드로 전환)
        <svg
          className="w-5 h-5 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      )}
    </button>
  );
}
```

**핵심 개념:**

**useTheme 훅:**
- `theme`: 현재 테마 ('light' | 'dark' | 'system')
- `setTheme(newTheme)`: 테마 변경 함수

**mounted 상태:**
- 서버와 클라이언트 렌더링 불일치 방지
- 클라이언트에서만 테마 버튼 표시

**조건부 렌더링:**
- 다크 모드일 때: 해 아이콘 (밝은 모드로 전환)
- 라이트 모드일 때: 달 아이콘 (어두운 모드로 전환)

## 4단계: ChatContainer에 통합

ThemeToggle을 헤더에 추가합니다.

`src/components/chat/ChatContainer.tsx` 수정:

```typescript
import { useState } from "react";
import { Message } from "../../types/chat";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { ThemeToggle } from "../ui/ThemeToggle";

export function ChatContainer() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = (content: string) => {
    // ... (이전 코드와 동일)
  };

  return (
    <div className="flex flex-col h-screen bg-bg-light dark:bg-bg-dark">
      <header className="bg-primary text-white p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Firechat</h1>
        <ThemeToggle />
      </header>
      <MessageList messages={messages} />
      <ChatInput onSendMessage={handleSendMessage} />
    </div>
  );
}
```

**변경사항:**
- `ThemeToggle` import 추가
- 헤더에 `flex items-center justify-between` 추가
- ThemeToggle 컴포넌트 배치

## 5단계: 테스트

브라우저에서 앱을 열고 다음을 확인합니다:

1. **테마 전환 버튼 클릭**
   - 아이콘이 변경되나요?
   - 배경색이 전환되나요?

2. **새로고침**
   - 선택한 테마가 유지되나요? (localStorage 덕분!)

3. **개발자 도구 확인**
   ```javascript
   // 콘솔에서 실행
   localStorage.getItem('theme')
   // "dark" 또는 "light" 반환
   ```

4. **HTML 확인**
   다크 모드일 때 `<html class="dark">`가 적용되어 있어야 합니다.

## 시스템 테마 감지

사용자의 OS 설정을 따르는 "시스템" 옵션을 추가해봅시다.

`src/components/ui/ThemeToggle.tsx` 업데이트:

```typescript
export function ThemeToggle() {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const currentTheme = theme === 'system' ? systemTheme : theme;

  return (
    <div className="flex gap-2 items-center">
      <button
        onClick={() => setTheme('light')}
        className={`p-2 rounded-lg transition-colors ${
          currentTheme === 'light'
            ? 'bg-yellow-200 dark:bg-yellow-900'
            : 'hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        aria-label="라이트 모드"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      </button>

      <button
        onClick={() => setTheme('dark')}
        className={`p-2 rounded-lg transition-colors ${
          currentTheme === 'dark'
            ? 'bg-gray-700'
            : 'hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        aria-label="다크 모드"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      </button>

      <button
        onClick={() => setTheme('system')}
        className={`p-2 rounded-lg transition-colors ${
          theme === 'system'
            ? 'bg-blue-200 dark:bg-blue-900'
            : 'hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        aria-label="시스템 테마"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      </button>
    </div>
  );
}
```

**systemTheme:**
- 사용자 OS의 현재 테마 설정
- `prefers-color-scheme` CSS 미디어 쿼리 사용

## 다크 모드 디버깅 팁

**문제: 다크 모드가 적용되지 않음**

1. **HTML 확인**
   ```javascript
   document.documentElement.classList.contains('dark')
   // true여야 함
   ```

2. **CSS 변수 확인**
   ```css
   /* 이게 있어야 함 */
   @custom-variant dark (&:where(.dark, .dark *));
   ```

3. **Tailwind 설정 확인**
   - `vite.config.ts`에 `tailwindcss()` 플러그인 있는지
   - `src/index.css`에 `@import "tailwindcss"` 있는지

**문제: 깜빡임 발생**

- `mounted` 상태를 사용하여 클라이언트 렌더링 보장
- ThemeProvider가 App 최상위에 있는지 확인

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] next-themes 설치 완료
- [ ] ThemeProvider 생성 및 App에 적용
- [ ] ThemeToggle 컴포넌트 구현
- [ ] ChatContainer 헤더에 ThemeToggle 추가
- [ ] 브라우저에서 테마 전환 동작 확인
- [ ] localStorage에 테마 선택 저장 확인
- [ ] 시스템 테마 감지 기능 (선택사항) 이해

## 축하합니다! 🎉

**Chapter 1: 프론트엔드 MVP 완료!**

여러분은 이제 다음을 할 수 있습니다:

✅ Vite로 React + TypeScript 프로젝트 설정
✅ Tailwind CSS v4로 스타일링
✅ React 컴포넌트 작성 및 조합
✅ Props와 State로 데이터 관리
✅ 다크 모드 구현

**완성된 기능:**
- 채팅 UI (메시지 목록, 입력 창)
- 자동 스크롤
- 다크/라이트 모드 전환
- 반응형 디자인

**다음 단계:**

Chapter 2에서는 Firebase를 연결하여 실시간 데이터베이스와 사용자 인증을 구현합니다.

잠깐 쉬었다가 다음 챕터로 넘어가세요! 🚀

[다음: Chapter 2 - Firebase 백엔드](../chapter_02/01_firebase_setup.md)
