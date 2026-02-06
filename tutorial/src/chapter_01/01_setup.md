# 1.1 프로젝트 셋업

이 섹션에서는 Firechat 프로젝트를 처음부터 설정하는 방법을 배웁니다.

## 목표

- Vite를 사용하여 React + TypeScript 프로젝트 생성
- 프로젝트 폴더 구조 이해
- 개발 서버 실행

## 1단계: Node.js 설치 확인

먼저 Node.js가 설치되어 있는지 확인합니다.

```bash
node --version
npm --version
```

버전이 표시되면 설치되어 있는 것입니다. 설치되지 않았다면 [nodejs.org](https://nodejs.org)에서 LTS 버전을 다운로드하세요.

## 2단계: Vite로 프로젝트 생성

```bash
npm create vite@latest firechat -- --template react-ts
cd firechat
npm install
```

**명령어 설명:**
- `npm create vite@latest`: Vite를 사용하여 새 프로젝트 생성
- `firechat`: 프로젝트 이름
- `--template react-ts`: React + TypeScript 템플릿 사용

## 3단계: Tailwind CSS 설치

Tailwind CSS v4를 설치합니다.

```bash
npm install tailwindcss@next @tailwindcss/vite@next
```

### Vite 설정 업데이트

`vite.config.ts` 파일을 열고 다음과 같이 수정합니다:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

### CSS 설정

`src/index.css` 파일을 열고 모든 내용을 다음으로 교체합니다:

```css
@import "tailwindcss";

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

@custom-variant dark (&:where(.dark, .dark *));
```

**설명:**
- `@import "tailwindcss"`: Tailwind CSS v4의 새로운 import 방식
- `@theme`: 프로젝트에서 사용할 색상과 폰트 정의
- `@custom-variant dark`: 다크 모드를 위한 커스텀 변형 정의

## 4단계: 프로젝트 폴더 구조

프로젝트 구조를 다음과 같이 설정합니다:

```
firechat/
├── src/
│   ├── components/
│   │   ├── chat/           # 채팅 관련 컴포넌트
│   │   └── ui/             # 재사용 가능한 UI 컴포넌트
│   ├── types/              # TypeScript 타입 정의
│   ├── utils/              # 유틸리티 함수
│   ├── App.tsx             # 메인 App 컴포넌트
│   ├── main.tsx            # 진입점
│   └── index.css           # 글로벌 스타일
├── package.json
├── vite.config.ts
└── tsconfig.json
```

폴더를 생성합니다:

```bash
mkdir -p src/components/chat src/components/ui src/types src/utils
```

## 5단계: 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173`을 열어 기본 Vite 페이지를 확인합니다.

## 프로젝트 구조 이해하기

### 주요 파일 설명

**`package.json`**
- 프로젝트 메타데이터와 의존성(dependencies) 정의
- npm 스크립트 명령어 포함 (`dev`, `build`, `preview`)

**`vite.config.ts`**
- Vite 빌드 도구 설정
- 플러그인 설정 (React, Tailwind)

**`tsconfig.json`**
- TypeScript 컴파일러 옵션 설정
- 타입 체크 규칙 정의

**`src/main.tsx`**
- 애플리케이션의 진입점
- React 앱을 DOM에 마운트

**`src/App.tsx`**
- 메인 컴포넌트
- 다른 모든 컴포넌트를 포함

## TypeScript란?

TypeScript는 JavaScript에 **타입(type)**을 추가한 언어입니다.

**JavaScript:**
```javascript
function greet(name) {
  return "Hello " + name;
}
greet(123); // 오류가 발생하지 않음
```

**TypeScript:**
```typescript
function greet(name: string) {
  return "Hello " + name;
}
greet(123); // 컴파일 오류! number는 string이 아닙니다
```

타입을 명시하면 코드 작성 중 오류를 미리 발견할 수 있습니다.

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] Node.js가 설치되어 있고 버전 확인 완료
- [ ] Vite로 프로젝트 생성 완료
- [ ] Tailwind CSS 설치 및 설정 완료
- [ ] 프로젝트 폴더 구조 생성 완료
- [ ] `npm run dev` 실행 시 브라우저에서 페이지 확인 가능
- [ ] 프로젝트 구조와 주요 파일 역할 이해

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: 1.2 React 컴포넌트 만들기](./02_components.md)
