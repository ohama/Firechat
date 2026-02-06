# 사용자 인증 구현

이 섹션에서는 Firebase Authentication을 사용하여 사용자 회원가입, 로그인, 로그아웃 기능을 구현합니다.

## 목표

- Firebase Authentication 설정하기
- 이메일/비밀번호 회원가입 및 로그인 구현
- Google OAuth 소셜 로그인 구현
- 로그인 상태 관리 및 세션 유지
- 로그아웃 기능 구현

## 1단계: Firebase Console에서 인증 활성화

### Authentication 서비스 활성화

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 프로젝트 선택
2. 왼쪽 메뉴에서 **"Authentication"** 클릭
3. "시작하기" 버튼 클릭

### 로그인 제공업체 설정

**이메일/비밀번호 활성화:**
1. "Sign-in method" 탭 클릭
2. "이메일/비밀번호" 클릭
3. "사용 설정" 토글 활성화
4. "저장" 클릭

**Google 로그인 활성화:**
1. "Google" 클릭
2. "사용 설정" 토글 활성화
3. "프로젝트 지원 이메일" 선택 (본인 Gmail)
4. "저장" 클릭

## 2단계: 인증 함수 구현

### auth.ts 파일 생성

`frontend/src/lib/auth.ts` 파일을 생성합니다:

```typescript
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { auth } from './firebase';

/**
 * Sign up a new user with email and password
 */
export async function signUpWithEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

/**
 * Sign in an existing user with email and password
 */
export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

/**
 * Sign in with Google OAuth
 */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

/**
 * Sign out the current user
 */
export async function logout() {
  return signOut(auth);
}
```

### 코드 설명

**1. 이메일/비밀번호 회원가입**
```typescript
export async function signUpWithEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}
```

- `createUserWithEmailAndPassword`: Firebase에 새 사용자 계정 생성
- 성공 시 자동으로 로그인 상태가 됩니다
- 비밀번호는 Firebase가 안전하게 암호화하여 저장합니다

**2. 이메일/비밀번호 로그인**
```typescript
export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}
```

- 기존 사용자의 이메일과 비밀번호로 로그인
- 인증 실패 시 에러가 발생합니다 (catch로 처리 필요)

**3. Google 소셜 로그인**
```typescript
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}
```

- `GoogleAuthProvider`: Google OAuth 제공자
- `signInWithPopup`: 팝업 창으로 Google 로그인 진행
- 사용자가 Google 계정 선택 후 자동으로 Firebase에 등록/로그인

**4. 로그아웃**
```typescript
export async function logout() {
  return signOut(auth);
}
```

- 현재 로그인된 사용자를 로그아웃 처리
- 로컬 스토리지의 세션 정보도 자동으로 삭제됩니다

## 3단계: 로그인 상태 관리 Hook 만들기

### useAuth.ts Hook 생성

`frontend/src/hooks/useAuth.ts` 파일을 생성합니다:

```typescript
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../lib/firebase';

export function useAuth() {
  const [user, loading, error] = useAuthState(auth);

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user,
  };
}
```

### 코드 설명

**`useAuthState` Hook:**
```typescript
const [user, loading, error] = useAuthState(auth);
```

- `react-firebase-hooks` 라이브러리에서 제공하는 Hook
- Firebase의 `onAuthStateChanged`를 React Hook으로 래핑
- 로그인 상태가 변경될 때마다 자동으로 컴포넌트 리렌더링

**반환 값:**
- `user`: 현재 로그인된 사용자 객체 (로그아웃 상태면 `null`)
- `loading`: 인증 상태 확인 중인지 여부 (`true`/`false`)
- `error`: 인증 중 발생한 에러
- `isAuthenticated`: 로그인 여부를 boolean으로 표현 (`!!user`)

### 왜 useAuthState를 사용하는가?

**문제: auth.currentUser는 초기에 null입니다**

Firebase SDK의 `auth.currentUser`는 초기 로드 시 항상 `null`입니다. Firebase가 백그라운드에서 세션을 복원하는 동안 컴포넌트가 먼저 렌더링되기 때문입니다.

```typescript
// ❌ 잘못된 방법 - 항상 null로 시작
import { auth } from './lib/firebase';

function MyComponent() {
  const user = auth.currentUser; // 초기에 항상 null!
  // ...
}
```

**해결: onAuthStateChanged 리스너 사용**

`onAuthStateChanged`는 인증 상태가 확정되면 콜백을 호출합니다:

```typescript
// ✅ 올바른 방법 - 리스너 사용
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      // 로그인 상태
    } else {
      // 로그아웃 상태
    }
  });

  return () => unsubscribe();
}, []);
```

**더 쉬운 방법: useAuthState Hook**

`useAuthState`는 위 로직을 Hook으로 간단하게 만들어줍니다:

```typescript
// ✅ 가장 쉬운 방법
const [user, loading] = useAuthState(auth);

if (loading) {
  return <div>로딩 중...</div>;
}

if (user) {
  return <div>안녕하세요, {user.email}님!</div>;
}

return <div>로그인이 필요합니다</div>;
```

## 4단계: 세션 유지 (Persistence)

Firebase는 기본적으로 로그인 상태를 **로컬 스토리지**에 저장하여 브라우저를 닫아도 세션이 유지됩니다.

### Persistence 옵션

Firebase는 세 가지 persistence 모드를 제공합니다:

```typescript
import { setPersistence, browserLocalPersistence } from 'firebase/auth';

// LOCAL: 브라우저를 닫아도 유지 (기본값)
setPersistence(auth, browserLocalPersistence);

// SESSION: 브라우저 탭을 닫으면 로그아웃
// setPersistence(auth, browserSessionPersistence);

// NONE: 새로고침 시에도 로그아웃
// setPersistence(auth, inMemoryPersistence);
```

**Firechat에서는 기본값(LOCAL)을 사용합니다:**
- 사용자가 브라우저를 닫아도 로그인 상태 유지
- 별도 설정 없이 자동으로 적용됨
- 로그아웃 버튼을 클릭하기 전까지 계속 로그인 상태

## 5단계: 컴포넌트에서 사용하기

### 사용 예시

```typescript
import { useAuth } from './hooks/useAuth';
import { signInWithEmail, signInWithGoogle, logout } from './lib/auth';

function MyComponent() {
  const { user, loading, isAuthenticated } = useAuth();

  // 로딩 중 표시
  if (loading) {
    return <div>로딩 중...</div>;
  }

  // 로그인 상태
  if (isAuthenticated) {
    return (
      <div>
        <p>환영합니다, {user?.email}님!</p>
        <button onClick={() => logout()}>로그아웃</button>
      </div>
    );
  }

  // 로그아웃 상태
  return (
    <div>
      <button onClick={() => signInWithGoogle()}>
        Google로 로그인
      </button>
    </div>
  );
}
```

## 인증 에러 처리

인증 함수는 에러가 발생할 수 있으므로 try-catch로 처리합니다:

```typescript
async function handleSignIn(email: string, password: string) {
  try {
    await signInWithEmail(email, password);
    // 로그인 성공
  } catch (error: any) {
    // Firebase 에러 메시지 처리
    if (error.code === 'auth/user-not-found') {
      alert('존재하지 않는 계정입니다');
    } else if (error.code === 'auth/wrong-password') {
      alert('비밀번호가 틀렸습니다');
    } else {
      alert('로그인 실패: ' + error.message);
    }
  }
}
```

**주요 Firebase 인증 에러 코드:**
- `auth/email-already-in-use`: 이미 사용 중인 이메일
- `auth/invalid-email`: 잘못된 이메일 형식
- `auth/weak-password`: 비밀번호가 너무 약함 (6자 미만)
- `auth/user-not-found`: 계정이 존재하지 않음
- `auth/wrong-password`: 비밀번호 불일치
- `auth/popup-closed-by-user`: 사용자가 Google 로그인 팝업 닫음

## 핵심 개념 정리

### onAuthStateChanged의 중요성

Firebase 인증의 가장 중요한 개념은 **인증 상태 리스너**입니다:

1. **auth.currentUser는 초기에 null**: 페이지 로드 시 항상 null로 시작
2. **Firebase가 백그라운드에서 세션 복원**: 로컬 스토리지에서 토큰 확인
3. **복원 완료 시 onAuthStateChanged 콜백 호출**: 실제 로그인 상태 전달
4. **리스너를 사용해야 정확한 상태 확인 가능**: `useAuthState` Hook 사용 권장

### 인증 흐름

```
1. 페이지 로드
   ↓
2. auth.currentUser = null (초기 상태)
   ↓
3. Firebase가 로컬 스토리지 확인
   ↓
4. 세션 토큰 발견
   ↓
5. 서버에 토큰 검증 요청
   ↓
6. onAuthStateChanged 콜백 호출
   ↓
7. user 객체 전달 (로그인 상태 확정)
```

이 과정은 보통 **100-300ms** 정도 걸립니다. 그래서 `loading` 상태를 표시하는 것이 중요합니다.

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] Firebase Console에서 이메일/비밀번호 및 Google 로그인 활성화
- [ ] `src/lib/auth.ts` 파일에 인증 함수 구현
- [ ] `src/hooks/useAuth.ts` Hook 생성
- [ ] `onAuthStateChanged`와 `useAuthState`의 차이 이해
- [ ] `auth.currentUser`의 초기 null 문제 이해
- [ ] 세션 유지 개념(persistence) 이해
- [ ] 인증 에러 처리 방법 이해

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: Firestore 데이터베이스](./firestore.md)
