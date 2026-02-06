# 1.3 Tailwind CSS 스타일링

이 섹션에서는 Tailwind CSS를 사용하여 Firechat UI를 스타일링하는 방법을 배웁니다.

## 목표

- Tailwind CSS의 유틸리티 클래스 개념 이해
- Tailwind v4의 @theme 시스템 활용
- 반응형 디자인 기초
- 조건부 스타일링 패턴

## Tailwind CSS란?

Tailwind CSS는 **유틸리티-우선(utility-first)** CSS 프레임워크입니다.

**전통적인 CSS:**
```css
/* styles.css */
.button {
  background-color: purple;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
}
```

**Tailwind CSS:**
```html
<button class="bg-purple-500 text-white px-4 py-2 rounded-lg">
  버튼
</button>
```

클래스 이름을 직접 HTML에 작성하여 빠르게 스타일링할 수 있습니다.

## Tailwind v4의 새로운 기능

### @theme 시스템

`src/index.css`에서 이미 설정한 `@theme` 블록을 다시 살펴봅시다:

```css
@theme {
  --color-primary: #7c3aed;
  --color-primary-dark: #6d28d9;
  --color-secondary: #ec4899;
  --color-secondary-dark: #db2777;

  --color-bg-light: #ffffff;
  --color-bg-dark: #1a1a1a;
  --color-surface-light: #f3f4f6;
  --color-surface-dark: #2d2d2d;

  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
}
```

**사용 방법:**

```html
<!-- primary 색상 사용 -->
<div class="bg-primary text-white">
  기본 색상
</div>

<!-- bg-light 색상 사용 -->
<div class="bg-bg-light dark:bg-bg-dark">
  배경 색상 (다크 모드 지원)
</div>
```

Tailwind가 자동으로 CSS 변수를 클래스로 변환합니다!

## 주요 유틸리티 클래스

### 레이아웃

| 클래스 | 설명 | CSS 속성 |
|--------|------|----------|
| `flex` | Flexbox 레이아웃 | `display: flex` |
| `flex-col` | 세로 방향 정렬 | `flex-direction: column` |
| `justify-center` | 가로 중앙 정렬 | `justify-content: center` |
| `items-center` | 세로 중앙 정렬 | `align-items: center` |
| `gap-4` | 자식 요소 간격 (1rem) | `gap: 1rem` |

**예시:**
```html
<div class="flex flex-col items-center gap-4">
  <div>첫 번째</div>
  <div>두 번째</div>
</div>
```

### 간격 (Spacing)

| 클래스 | 설명 | 크기 |
|--------|------|------|
| `p-4` | 모든 방향 padding | 1rem |
| `px-4` | 좌우 padding | 1rem |
| `py-2` | 상하 padding | 0.5rem |
| `m-4` | 모든 방향 margin | 1rem |
| `mb-4` | 하단 margin | 1rem |

**간격 단위:**
- `1` = 0.25rem (4px)
- `2` = 0.5rem (8px)
- `4` = 1rem (16px)
- `8` = 2rem (32px)

### 색상

```html
<!-- 배경 색상 -->
<div class="bg-primary">기본 색상</div>
<div class="bg-gray-100">회색 배경</div>

<!-- 텍스트 색상 -->
<p class="text-white">흰색 텍스트</p>
<p class="text-gray-700">회색 텍스트</p>
```

### 텍스트

| 클래스 | 설명 |
|--------|------|
| `text-sm` | 작은 텍스트 (0.875rem) |
| `text-base` | 기본 텍스트 (1rem) |
| `text-xl` | 큰 텍스트 (1.25rem) |
| `font-bold` | 굵은 글씨 |
| `font-medium` | 중간 굵기 |

### 테두리와 모서리

```html
<!-- 둥근 모서리 -->
<div class="rounded">조금 둥근</div>
<div class="rounded-lg">많이 둥근</div>
<div class="rounded-full">완전 둥근 (원)</div>

<!-- 테두리 -->
<div class="border border-gray-300">테두리</div>
<div class="border-t">상단만 테두리</div>
```

## 반응형 디자인

Tailwind는 모바일-우선(mobile-first) 접근 방식을 사용합니다.

```html
<div class="w-full md:w-1/2 lg:w-1/3">
  <!--
    모바일: 전체 너비 (w-full)
    태블릿: 절반 너비 (md:w-1/2)
    데스크톱: 1/3 너비 (lg:w-1/3)
  -->
</div>
```

**브레이크포인트:**
- `sm`: 640px 이상
- `md`: 768px 이상
- `lg`: 1024px 이상
- `xl`: 1280px 이상

## 다크 모드 스타일링

`@custom-variant dark`를 사용하여 다크 모드를 지원합니다.

```html
<div class="bg-white dark:bg-gray-800 text-black dark:text-white">
  라이트 모드: 흰 배경 + 검정 텍스트
  다크 모드: 회색 배경 + 흰 텍스트
</div>
```

**작동 방식:**
1. HTML에 `.dark` 클래스가 있으면 다크 모드 스타일 적용
2. `dark:` 접두사가 붙은 클래스가 활성화됨

## 실전 예제: 메시지 카드 스타일링

```typescript
export function MessageCard({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`
      flex                              // Flexbox 사용
      ${isUser ? 'justify-end' : 'justify-start'}  // 조건부 정렬
      mb-4                              // 하단 여백
    `}>
      <div className={`
        max-w-[70%]                     // 최대 너비 70%
        rounded-lg                      // 둥근 모서리
        px-4 py-2                       // 내부 여백
        ${isUser
          ? 'bg-primary text-white'     // 사용자: 보라색 배경
          : 'bg-surface-light dark:bg-surface-dark'  // AI: 회색 배경
        }
      `}>
        <p className="text-sm">{message.content}</p>
        <span className="text-xs opacity-70 mt-1 block">
          {message.timestamp.toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}
```

## cn() 헬퍼 함수

여러 클래스를 조건부로 결합할 때 유용한 유틸리티 함수입니다.

먼저 필요한 패키지를 설치합니다:

```bash
npm install clsx tailwind-merge
```

`src/utils/cn.ts` 파일을 생성합니다:

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**사용 예시:**

```typescript
import { cn } from '@/utils/cn';

export function Button({ variant, className }: ButtonProps) {
  return (
    <button
      className={cn(
        // 기본 스타일
        'px-4 py-2 rounded-lg font-medium',
        // 변형에 따른 스타일
        variant === 'primary' && 'bg-primary text-white',
        variant === 'secondary' && 'bg-gray-200 text-gray-800',
        // 추가 클래스
        className
      )}
    >
      버튼
    </button>
  );
}
```

**장점:**
- `clsx`: 조건부 클래스를 쉽게 결합
- `twMerge`: 충돌하는 Tailwind 클래스를 자동으로 해결 (예: `p-4 p-2` → `p-2`)

## 호버 및 상태 스타일

```html
<!-- 호버 효과 -->
<button class="bg-primary hover:bg-primary-dark transition-colors">
  호버해보세요
</button>

<!-- 포커스 효과 -->
<input class="border border-gray-300 focus:ring-2 focus:ring-primary" />

<!-- 비활성 상태 -->
<button class="disabled:opacity-50 disabled:cursor-not-allowed">
  비활성 버튼
</button>
```

**transition-colors:**
색상 변화를 부드럽게 애니메이션합니다.

## 실습: ChatInput 스타일 분석

`ChatInput` 컴포넌트의 스타일을 분석해봅시다:

```typescript
<form className="border-t border-gray-200 dark:border-gray-700 p-4">
  {/*
    border-t: 상단 테두리만
    border-gray-200: 라이트 모드 테두리 색상
    dark:border-gray-700: 다크 모드 테두리 색상
    p-4: 모든 방향 1rem padding
  */}

  <div className="flex gap-2">
    {/*
      flex: Flexbox 레이아웃
      gap-2: 자식 요소 간격 0.5rem
    */}

    <textarea
      className="
        flex-1                          // 남은 공간 모두 차지
        resize-none                     // 크기 조절 비활성화
        rounded-lg                      // 둥근 모서리
        border border-gray-300          // 테두리
        dark:border-gray-600            // 다크 모드 테두리
        bg-white dark:bg-surface-dark   // 배경 색상
        px-4 py-2                       // 내부 여백
        focus:outline-none              // 기본 포커스 테두리 제거
        focus:ring-2                    // 포커스 시 ring 추가
        focus:ring-primary              // ring 색상
      "
    />
  </div>
</form>
```

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] Tailwind의 유틸리티-우선 개념 이해
- [ ] @theme 시스템으로 커스텀 색상 정의 방법 이해
- [ ] 주요 유틸리티 클래스 (레이아웃, 간격, 색상) 숙지
- [ ] 반응형 디자인 브레이크포인트 이해
- [ ] 다크 모드 스타일링 방법 이해
- [ ] cn() 헬퍼 함수 설치 및 사용법 이해
- [ ] 호버, 포커스 등 상태 스타일링 방법 이해

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: 1.4 다크 모드 구현하기](./04_dark_mode.md)
