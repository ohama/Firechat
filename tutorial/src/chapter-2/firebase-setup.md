# Firebase 프로젝트 설정

이 섹션에서는 Firebase 프로젝트를 생성하고 웹 애플리케이션에 연동하는 방법을 배웁니다.

## 목표

- Firebase 콘솔에서 프로젝트 만들기
- 웹 앱 등록하기
- 환경 변수로 Firebase 설정 관리하기
- Firebase SDK 초기화하기

## 1단계: Firebase 프로젝트 생성

### Firebase 콘솔 접속

1. [Firebase 콘솔](https://console.firebase.google.com/)에 접속합니다
2. Google 계정으로 로그인합니다
3. "프로젝트 추가" 버튼을 클릭합니다

### 프로젝트 설정

1. **프로젝트 이름**: `firechat` 입력
2. **Google 애널리틱스**: 원하는 경우 활성화 (선택 사항)
3. "프로젝트 만들기" 클릭

프로젝트 생성이 완료되면 프로젝트 대시보드로 이동합니다.

## 2단계: 웹 앱 등록

### 앱 추가하기

1. 프로젝트 대시보드에서 **웹 아이콘 (</>)** 클릭
2. 앱 닉네임: `Firechat Web` 입력
3. "Firebase 호스팅 설정" 체크박스는 나중을 위해 선택 (선택 사항)
4. "앱 등록" 클릭

### Firebase 설정 정보 복사

등록 후 표시되는 `firebaseConfig` 객체를 메모장에 복사합니다:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyC...",
  authDomain: "firechat-xxxxx.firebaseapp.com",
  projectId: "firechat-xxxxx",
  storageBucket: "firechat-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

**중요:** 이 값들은 나중에 환경 변수로 설정합니다.

## 3단계: 환경 변수 설정

### .env 파일 생성

프로젝트 루트(frontend 폴더)에 `.env` 파일을 생성합니다:

```bash
cd frontend
touch .env
```

### 환경 변수 추가

`.env` 파일에 Firebase 설정을 추가합니다. **위에서 복사한 값으로 교체**하세요:

```bash
VITE_FIREBASE_API_KEY=AIzaSyC...
VITE_FIREBASE_AUTH_DOMAIN=firechat-xxxxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=firechat-xxxxx
VITE_FIREBASE_STORAGE_BUCKET=firechat-xxxxx.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

**Vite 환경 변수 규칙:**
- Vite에서는 환경 변수가 `VITE_` 접두사로 시작해야 클라이언트에서 접근 가능합니다
- `import.meta.env.VITE_FIREBASE_API_KEY` 형태로 사용합니다

**보안 참고사항:**
- API 키는 클라이언트에 노출되어도 안전합니다
- Firebase는 도메인 및 보안 규칙으로 실제 보안을 관리합니다
- `.env` 파일은 `.gitignore`에 추가되어 Git에 커밋되지 않습니다

## 4단계: Firebase SDK 설치

Firebase 관련 패키지를 설치합니다:

```bash
npm install firebase
npm install react-firebase-hooks
```

**패키지 설명:**
- `firebase`: Firebase SDK 공식 라이브러리
- `react-firebase-hooks`: Firebase를 React Hook으로 쉽게 사용할 수 있게 해주는 유틸리티

## 5단계: Firebase 초기화

### firebase.ts 파일 생성

`frontend/src/lib/firebase.ts` 파일을 생성하고 다음 코드를 작성합니다:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### 코드 설명

**1. Firebase 모듈 임포트**
```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
```

- Firebase v9+는 **모듈형(modular) SDK**를 사용합니다
- 필요한 기능만 임포트하여 번들 크기를 최적화합니다
- 이전 버전의 `firebase.auth()` 형태(네임스페이스 방식)는 더 이상 권장되지 않습니다

**2. 환경 변수로 설정 읽기**
```typescript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  // ...
};
```

- `import.meta.env`는 Vite의 환경 변수 접근 방법입니다
- `.env` 파일의 값을 안전하게 가져옵니다

**3. Firebase 앱 초기화**
```typescript
const app = initializeApp(firebaseConfig);
```

- Firebase 서비스를 사용하기 위한 앱 인스턴스를 생성합니다
- 애플리케이션 전체에서 한 번만 초기화합니다

**4. 서비스 내보내기**
```typescript
export const auth = getAuth(app);
export const db = getFirestore(app);
```

- `auth`: 인증 서비스 (회원가입, 로그인, 로그아웃)
- `db`: Firestore 데이터베이스 (데이터 저장 및 읽기)
- 다른 파일에서 `import { auth, db } from './lib/firebase'`로 사용합니다

## Modular SDK vs Namespaced API

**이전 방식 (v8 이하 - 비권장):**
```javascript
import firebase from 'firebase/app';
import 'firebase/auth';
import 'firebase/firestore';

firebase.initializeApp(config);
const auth = firebase.auth();
const db = firebase.firestore();
```

**현재 방식 (v9+ - 권장):**
```javascript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
```

**모듈형 SDK의 장점:**
- **번들 크기 감소**: 사용하는 기능만 임포트
- **트리 쉐이킹**: 빌드 시 사용하지 않는 코드 자동 제거
- **타입 안정성**: TypeScript와 더 잘 통합됩니다

## 개발 서버 재시작

환경 변수를 추가했으므로 개발 서버를 재시작합니다:

```bash
# 기존 서버 중지 (Ctrl+C)
npm run dev
```

브라우저 콘솔에 Firebase 관련 에러가 없으면 설정이 완료된 것입니다.

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] Firebase 콘솔에서 프로젝트 생성 완료
- [ ] 웹 앱 등록 및 Firebase 설정 정보 복사
- [ ] `.env` 파일에 환경 변수 설정 (VITE_ 접두사 포함)
- [ ] Firebase SDK 패키지 설치 (`firebase`, `react-firebase-hooks`)
- [ ] `src/lib/firebase.ts` 파일 생성 및 초기화 코드 작성
- [ ] 개발 서버 재시작 후 에러 없음 확인

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: 사용자 인증 구현](./authentication.md)
