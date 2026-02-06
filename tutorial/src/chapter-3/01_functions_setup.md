# 3.1 Firebase Functions 프로젝트 설정

이 섹션에서는 Firebase Cloud Functions 프로젝트를 초기화하고 TypeScript 환경을 설정합니다.

## 목표

- Firebase Functions 초기화
- 필요한 의존성 설치
- TypeScript 설정
- 로컬 개발 환경 구성

## 1단계: Firebase CLI 설치 확인

Firebase CLI가 설치되어 있는지 확인합니다.

```bash
firebase --version
```

버전이 표시되지 않으면 설치합니다:

```bash
npm install -g firebase-tools
firebase login
```

## 2단계: Functions 초기화

프로젝트 루트 디렉토리에서 Functions를 초기화합니다.

```bash
firebase init functions
```

**설정 선택:**
- "Use an existing project" 선택 후 자신의 Firebase 프로젝트 선택
- Language: **TypeScript** 선택
- ESLint: Yes (코드 품질 관리)
- 의존성 설치: Yes

초기화가 완료되면 `functions/` 디렉토리가 생성됩니다.

## 3단계: 프로젝트 구조 이해

```
functions/
├── src/
│   ├── index.ts          # Functions 진입점
│   └── openai/
│       ├── chatCompletion.ts  # OpenAI 호출 함수
│       └── types.ts           # 타입 정의
├── package.json          # Node.js 의존성
├── tsconfig.json         # TypeScript 설정
└── .env                  # 환경 변수 (로컬 개발용)
```

**주요 파일:**
- `src/index.ts`: 모든 Functions를 export하는 진입점
- `src/openai/chatCompletion.ts`: 실제 OpenAI API 호출 로직
- `.env`: OpenAI API 키 등 민감한 정보 저장 (로컬 개발용)

## 4단계: 의존성 설치

Functions 디렉토리로 이동하여 필요한 패키지를 설치합니다.

```bash
cd functions
npm install firebase-admin firebase-functions openai
npm install -D @types/node
```

**패키지 설명:**
- `firebase-admin`: Firebase Admin SDK (서버에서 Firebase 제어)
- `firebase-functions`: Cloud Functions 프레임워크
- `openai`: OpenAI 공식 SDK
- `@types/node`: Node.js 타입 정의 (TypeScript용)

설치 후 `package.json`을 확인하면:

```json
{
  "name": "functions",
  "engines": {
    "node": "18"
  },
  "dependencies": {
    "firebase-admin": "^13.6.1",
    "firebase-functions": "^7.0.5",
    "openai": "^6.18.0"
  },
  "devDependencies": {
    "@types/node": "^25.2.1",
    "typescript": "^5.9.3"
  }
}
```

## 5단계: TypeScript 설정

`tsconfig.json` 파일을 다음과 같이 설정합니다:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "outDir": "lib",
    "sourceMap": true,
    "strict": true,
    "target": "ES2022",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "compileOnSave": true,
  "include": ["src"]
}
```

**주요 옵션:**
- `module: "ESNext"`: 최신 ES 모듈 사용
- `strict: true`: 엄격한 타입 체크
- `outDir: "lib"`: 컴파일된 JS 파일 출력 위치
- `sourceMap: true`: 디버깅을 위한 소스맵 생성

## 6단계: firebase.json 설정

프로젝트 루트의 `firebase.json` 파일에 Functions 설정이 있는지 확인합니다:

```json
{
  "functions": [
    {
      "source": "functions",
      "codebase": "default",
      "runtime": "nodejs18"
    }
  ],
  "hosting": {
    "public": "frontend/dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

**Functions 설정:**
- `source`: Functions 코드 디렉토리
- `runtime`: Node.js 버전 (18 이상 권장)
- `codebase`: 여러 codebase 사용 시 구분자

## 7단계: 로컬 환경 변수 설정

`functions/.env` 파일을 생성하고 OpenAI API 키를 추가합니다:

```bash
OPENAI_API_KEY=sk-your-api-key-here
```

**중요:**
- `.env` 파일은 절대 Git에 커밋하지 마세요!
- `.gitignore`에 추가되어 있는지 확인하세요

`functions/.gitignore`에 다음이 포함되어 있는지 확인:

```
.env
.env.local
*.log
lib/
```

## 8단계: 기본 Function 생성

`functions/src/index.ts` 파일을 다음과 같이 작성합니다:

```typescript
// Firebase Functions entry point
export { chatCompletion } from './openai/chatCompletion.js';
```

**주의사항:**
- TypeScript로 작성하지만 import 시 `.js` 확장자 사용 (컴파일 후 경로)
- 모든 Functions는 index.ts에서 export해야 배포됨

## 9단계: 로컬 개발 서버 실행

Functions를 로컬에서 테스트하려면 Firebase Emulator를 사용합니다.

```bash
# 프로젝트 루트에서 실행
firebase emulators:start
```

**Emulator 실행 시:**
- Functions: http://localhost:5001
- Firestore: http://localhost:8080
- UI: http://localhost:4000

Emulator는 프로덕션 환경을 로컬에서 시뮬레이션하여 안전하게 테스트할 수 있게 해줍니다.

## 10단계: Functions v2 이해하기

이 프로젝트는 **Firebase Functions v2**를 사용합니다.

**v1 vs v2 주요 차이:**

| 기능               | v1                     | v2                        |
|--------------------|------------------------|---------------------------|
| Import 방식        | `functions.https`      | `firebase-functions/v2/https` |
| 함수 선언          | `functions.https.onCall()` | `onRequest()` / `onCall()` |
| 타임아웃 기본값    | 60초                   | 60초 (최대 3600초)        |
| 동시 실행 제어     | 제한적                 | 세밀한 제어 가능          |

**이 프로젝트가 onRequest를 사용하는 이유:**
- `onCall()`: 간단한 요청/응답, 스트리밍 불가
- `onRequest()`: HTTP 엔드포인트, Server-Sent Events (SSE) 스트리밍 가능

스트리밍을 구현하려면 `onRequest()`와 SSE를 사용해야 합니다.

## 완료 체크리스트

- [ ] Firebase Functions 초기화 완료
- [ ] 필요한 npm 패키지 설치 완료
- [ ] TypeScript 설정 완료
- [ ] `.env` 파일 생성 및 API 키 추가
- [ ] `index.ts` 파일 생성
- [ ] Firebase Emulator 실행 확인

다음 섹션에서는 OpenAI API를 호출하는 Cloud Function을 구현합니다.

[이전: 개요](./00_overview.md) | [다음: OpenAI 연동](./02_openai_integration.md)
