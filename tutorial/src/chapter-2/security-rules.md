# 보안 규칙

이 섹션에서는 Firestore 보안 규칙을 설정하여 사용자 데이터를 보호하는 방법을 배웁니다.

## 목표

- 보안 규칙의 중요성 이해하기
- 기본 거부(deny-all) 패턴 적용하기
- 인증 기반 권한 설정하기
- 서버 타임스탬프 검증하기
- 테스트 모드 규칙의 위험성 이해하기

## 1단계: 보안 규칙이란?

### 왜 보안 규칙이 중요한가?

Firestore는 **클라이언트에서 직접 데이터베이스에 접근**합니다. 즉, 사용자의 브라우저에서 Firebase SDK를 통해 직접 읽기/쓰기가 가능합니다.

**문제: 악의적인 사용자가 다른 사람의 데이터를 볼 수 있다면?**

```javascript
// 악의적인 사용자가 브라우저 콘솔에서 실행
const othersData = await getDocs(collection(db, 'conversations'));
// 모든 사용자의 대화 내용이 노출됨!
```

**해결: 보안 규칙으로 데이터 접근 제어**

Firestore 보안 규칙은 **서버 측에서 실행**되는 접근 제어 규칙입니다:
- 클라이언트 코드와 **완전히 독립적**
- 사용자가 브라우저 콘솔에서 임의의 코드를 실행해도 **보안 규칙을 우회할 수 없음**
- Firebase 서버가 모든 요청을 **규칙에 따라 검증**

### 전통적인 백엔드 vs Firebase 보안 규칙

**전통적인 Node.js/Express 백엔드:**
```javascript
// 서버 측 코드 (사용자가 접근 불가)
app.get('/conversations', (req, res) => {
  // 인증 확인
  if (!req.user) return res.status(401).send('Unauthorized');

  // 자신의 데이터만 조회
  const conversations = await db.conversations.find({
    userId: req.user.id
  });

  res.json(conversations);
});
```

**Firebase + Firestore 보안 규칙:**
```javascript
// 클라이언트 코드 (사용자의 브라우저)
const conversations = await getDocs(
  query(collection(db, 'conversations'), where('userId', '==', user.uid))
);

// 서버 측 보안 규칙 (Firebase가 자동 검증)
match /conversations/{conversationId} {
  allow read: if request.auth != null &&
                 request.auth.uid == resource.data.userId;
}
```

**Firebase의 장점:**
- 별도의 백엔드 서버 불필요
- 보안 규칙은 Firebase 서버에서 실행되므로 안전
- 클라이언트에서 직접 데이터베이스 접근 가능 (빠름)

## 2단계: 기본 거부 패턴 (Deny-All by Default)

### 가장 안전한 시작점

보안 규칙의 **황금 원칙**은 **"기본적으로 모든 접근을 거부"**하는 것입니다.

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // 기본 규칙: 모든 접근 거부
    match /{document=**} {
      allow read, write: if false;
    }

    // 이제 명시적으로 허용할 경로만 추가
  }
}
```

**`/{document=**}` 의미:**
- `**`는 모든 하위 경로를 의미 (재귀적)
- 이 규칙은 모든 컬렉션과 문서에 적용됩니다
- `if false`는 항상 거부를 의미합니다

**보안 원칙:**
1. **시작은 deny-all**: 모든 접근을 먼저 막습니다
2. **필요한 권한만 허용**: 명시적으로 필요한 경로만 허용 규칙 추가
3. **최소 권한 원칙**: 사용자에게 필요한 최소한의 권한만 부여

### 테스트 모드의 위험성

> ⚠️ **경고: 테스트 모드 규칙은 절대 프로덕션에 사용하지 마세요!**

Firebase Console에서 Firestore를 생성할 때 "테스트 모드"를 선택하면 다음 규칙이 생성됩니다:

```javascript
// ❌ 매우 위험한 테스트 모드 규칙
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2026, 2, 6);
    }
  }
}
```

**문제점:**
- 날짜 이전에는 **누구나 모든 데이터를 읽고 쓸 수 있습니다**
- 인증하지 않은 사용자도 데이터 접근 가능
- 다른 사용자의 개인 정보 열람 가능
- 악의적인 사용자가 데이터 삭제 가능

**2025년 1월 실제 사례:**

많은 개발자들이 테스트 모드로 Firestore를 시작하고 **프로덕션 배포 시 규칙을 업데이트하지 않았습니다**. 결과:
- 수백 개의 앱에서 사용자 데이터 유출
- 개인 정보, 채팅 내용, 인증 토큰 등 노출
- Firebase 팀이 긴급 공지 발표

**교훈:**
- 처음부터 **프로덕션 모드(deny-all)**로 시작하세요
- 테스트용으로도 **인증 기반 규칙**을 사용하세요
- 만료일에 의존하지 마세요 (깜빡하고 지나칠 수 있습니다)

## 3단계: Firechat 보안 규칙 구현

### firestore.rules 파일 생성

프로젝트 루트에 `firestore.rules` 파일을 생성합니다:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Deny all access by default (secure-by-default)
    match /{document=**} {
      allow read, write: if false;
    }

    // Conversations collection: users can only access their own conversations
    match /conversations/{conversationId} {
      // Allow read/write only if authenticated and userId matches
      allow read, write: if request.auth != null &&
                            request.auth.uid == resource.data.userId;

      // Allow create only if authenticated and userId matches auth UID
      allow create: if request.auth != null &&
                       request.auth.uid == request.resource.data.userId &&
                       request.resource.data.keys().hasAll(['userId', 'title', 'createdAt', 'updatedAt']) &&
                       request.resource.data.createdAt == request.time &&
                       request.resource.data.updatedAt == request.time;

      // Allow update only if authenticated and userId matches
      allow update: if request.auth != null &&
                       request.auth.uid == resource.data.userId &&
                       request.resource.data.updatedAt == request.time;

      // Messages subcollection: only conversation owner can read/create
      match /messages/{messageId} {
        // Get parent conversation to check ownership
        function isConversationOwner() {
          return request.auth != null &&
                 request.auth.uid == get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId;
        }

        // Allow read if conversation owner
        allow read: if isConversationOwner();

        // Allow create if conversation owner and timestamp is server time
        allow create: if isConversationOwner() &&
                         request.resource.data.keys().hasAll(['text', 'role', 'timestamp']) &&
                         request.resource.data.role in ['user', 'assistant'] &&
                         request.resource.data.timestamp == request.time;
      }
    }
  }
}
```

### 규칙 설명 (한 줄씩)

**1. 기본 거부**
```javascript
match /{document=**} {
  allow read, write: if false;
}
```
- 모든 경로에 대해 기본적으로 읽기/쓰기 거부
- 명시적으로 허용하지 않는 한 접근 불가

**2. 대화(conversations) 읽기/쓰기**
```javascript
allow read, write: if request.auth != null &&
                      request.auth.uid == resource.data.userId;
```

- `request.auth != null`: 로그인한 사용자만
- `request.auth.uid`: 로그인한 사용자의 ID
- `resource.data.userId`: **기존 문서**의 userId 필드
- 조건: 로그인했고, 문서의 userId가 본인 ID와 일치해야 읽기/쓰기 가능

**3. 대화(conversations) 생성**
```javascript
allow create: if request.auth != null &&
                 request.auth.uid == request.resource.data.userId &&
                 request.resource.data.keys().hasAll(['userId', 'title', 'createdAt', 'updatedAt']) &&
                 request.resource.data.createdAt == request.time &&
                 request.resource.data.updatedAt == request.time;
```

- `request.resource.data`: **생성하려는 새 문서**의 데이터
- `keys().hasAll([...])`: 필수 필드가 모두 있는지 확인
- `request.time`: Firestore 서버의 현재 시간
- `createdAt == request.time`: 타임스탬프가 서버 시간과 일치하는지 검증

**왜 서버 타임스탬프를 검증하는가?**

악의적인 사용자가 미래나 과거의 시간을 설정하는 것을 방지합니다:

```javascript
// ❌ 악의적인 시도 (규칙에 의해 차단됨)
await addDoc(collection(db, 'conversations'), {
  userId: user.uid,
  title: "Test",
  createdAt: new Date('2020-01-01'), // 과거 날짜
  updatedAt: serverTimestamp()
});
// 에러: createdAt이 request.time과 일치하지 않음
```

```javascript
// ✅ 올바른 방법 (규칙 통과)
await addDoc(collection(db, 'conversations'), {
  userId: user.uid,
  title: "Test",
  createdAt: serverTimestamp(), // 서버 시간
  updatedAt: serverTimestamp()
});
// 성공: 모든 검증 통과
```

**4. 대화(conversations) 업데이트**
```javascript
allow update: if request.auth != null &&
                 request.auth.uid == resource.data.userId &&
                 request.resource.data.updatedAt == request.time;
```

- 업데이트 시에도 `updatedAt`이 서버 시간이어야 함
- 타임스탬프 조작 방지

**5. 메시지(messages) 서브컬렉션 - 소유권 확인 함수**
```javascript
function isConversationOwner() {
  return request.auth != null &&
         request.auth.uid == get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId;
}
```

- `get(...)`: 부모 문서(conversation)를 읽어옵니다
- `/databases/$(database)/documents/conversations/$(conversationId)`: 부모 문서 경로
- 부모 대화의 userId가 현재 사용자와 일치하는지 확인

**왜 부모 문서를 읽어야 하는가?**

서브컬렉션은 부모 문서와 별도로 존재합니다. 메시지 문서 자체에는 `userId` 필드가 없으므로, 부모 대화의 소유권을 확인해야 합니다.

**6. 메시지(messages) 읽기**
```javascript
allow read: if isConversationOwner();
```

- 대화 소유자만 메시지 읽기 가능

**7. 메시지(messages) 생성**
```javascript
allow create: if isConversationOwner() &&
                 request.resource.data.keys().hasAll(['text', 'role', 'timestamp']) &&
                 request.resource.data.role in ['user', 'assistant'] &&
                 request.resource.data.timestamp == request.time;
```

- 대화 소유자만 메시지 생성 가능
- 필수 필드: `text`, `role`, `timestamp`
- `role`은 `'user'` 또는 `'assistant'`만 허용
- `timestamp`는 서버 시간이어야 함

## 4단계: 보안 규칙 배포

### Firebase CLI로 배포

```bash
# Firebase CLI 설치 (아직 안 했다면)
npm install -g firebase-tools

# Firebase 로그인
firebase login

# 프로젝트 초기화 (이미 했다면 생략)
firebase init firestore

# 보안 규칙 배포
firebase deploy --only firestore:rules
```

**배포 확인:**
```
=== Deploying to 'firechat-xxxxx'...

✔  Deploy complete!

Firestore Rules:
  firechat-xxxxx (your-project-id)
```

### Firebase Console에서 확인

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 프로젝트 선택
2. **Firestore Database** > **규칙** 탭 클릭
3. 배포한 규칙이 표시되는지 확인
4. "게시" 버튼을 클릭하면 수동으로도 편집 가능

## 5단계: 보안 규칙 테스트

### 1. 정상적인 접근 (허용되어야 함)

```typescript
// 로그인 후 자신의 대화 생성
const user = auth.currentUser;
await addDoc(collection(db, 'conversations'), {
  userId: user.uid, // 본인 ID
  title: "Test",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
});
// ✅ 성공
```

### 2. 다른 사용자의 데이터 접근 시도 (거부되어야 함)

```typescript
// 다른 사용자의 대화 생성 시도
await addDoc(collection(db, 'conversations'), {
  userId: 'other-user-id', // 다른 사람 ID
  title: "Hack",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
});
// ❌ 에러: request.auth.uid != request.resource.data.userId
```

### 3. 로그아웃 상태에서 접근 시도 (거부되어야 함)

```typescript
// 로그아웃
await signOut(auth);

// 데이터 읽기 시도
const snapshot = await getDocs(collection(db, 'conversations'));
// ❌ 에러: request.auth == null
```

### 4. 타임스탬프 조작 시도 (거부되어야 함)

```typescript
await addDoc(collection(db, 'conversations'), {
  userId: user.uid,
  title: "Test",
  createdAt: new Date('2020-01-01'), // 클라이언트 시간
  updatedAt: serverTimestamp()
});
// ❌ 에러: createdAt != request.time
```

## 보안 규칙 디버깅

### 에러 메시지 확인

보안 규칙 위반 시 브라우저 콘솔에 에러가 표시됩니다:

```
FirebaseError: Missing or insufficient permissions.
```

**자세한 에러 확인:**
```typescript
try {
  await addDoc(collection(db, 'conversations'), {...});
} catch (error: any) {
  console.error('Error code:', error.code);
  console.error('Error message:', error.message);
  // code: 'permission-denied'
}
```

### Rules Playground 사용

Firebase Console > Firestore Database > **규칙** 탭 > **Rules Playground**:
- 규칙을 시뮬레이션하여 허용/거부 여부 테스트
- 인증 상태, 데이터 내용을 가상으로 설정 가능
- 배포 전에 규칙을 검증할 수 있습니다

## 보안 모범 사례

### 1. 기본 거부(deny-all) 패턴 사용

```javascript
// ✅ 좋은 예
match /{document=**} {
  allow read, write: if false;
}
match /conversations/{id} {
  allow read: if request.auth != null;
}

// ❌ 나쁜 예 - 기본 허용
match /{document=**} {
  allow read, write: if true; // 모든 접근 허용
}
```

### 2. 항상 인증 확인

```javascript
// ✅ 좋은 예
allow read: if request.auth != null;

// ❌ 나쁜 예 - 인증 없이 허용
allow read: if true;
```

### 3. 소유권 확인

```javascript
// ✅ 좋은 예
allow read, write: if request.auth.uid == resource.data.userId;

// ❌ 나쁜 예 - 로그인만 확인
allow read, write: if request.auth != null; // 다른 사람 데이터도 접근 가능
```

### 4. 서버 타임스탬프 검증

```javascript
// ✅ 좋은 예
allow create: if request.resource.data.createdAt == request.time;

// ❌ 나쁜 예 - 타임스탬프 검증 안 함
allow create: if request.auth != null; // 과거/미래 날짜 설정 가능
```

### 5. 필수 필드 검증

```javascript
// ✅ 좋은 예
allow create: if request.resource.data.keys().hasAll(['userId', 'title']);

// ❌ 나쁜 예 - 필드 검증 안 함
allow create: if request.auth != null; // 임의의 필드로 생성 가능
```

## 보안 규칙 vs 클라이언트 검증

**중요: 보안 규칙은 클라이언트 검증을 대체하지 않습니다!**

| 클라이언트 검증 (필수)             | 보안 규칙 (필수)                 |
| ---------------------------------- | -------------------------------- |
| 사용자 경험 개선 (즉시 피드백)     | 실제 보안 (서버 측 강제)         |
| 폼 유효성 검사, 에러 메시지        | 데이터 무결성, 권한 제어         |
| 사용자가 우회 가능                 | 사용자가 우회 불가능             |
| 예: "이메일 형식이 올바르지 않습니다" | 예: "다른 사용자의 데이터 접근 거부" |

**둘 다 필요합니다:**
```typescript
// 클라이언트 검증 (UX)
if (!email.includes('@')) {
  alert('이메일 형식이 올바르지 않습니다');
  return;
}

// 서버 측 보안 규칙 (보안)
// allow create: if request.resource.data.email.matches('.*@.*');
```

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] 보안 규칙의 중요성 이해 (클라이언트 직접 접근의 위험성)
- [ ] 기본 거부(deny-all) 패턴 이해 및 적용
- [ ] 테스트 모드 규칙의 위험성 이해 (2025년 1월 사례)
- [ ] `firestore.rules` 파일 생성 및 규칙 작성
- [ ] 인증 기반 권한 설정 (`request.auth.uid` 확인)
- [ ] 서버 타임스탬프 검증 (`request.time` 사용)
- [ ] 필수 필드 검증 (`keys().hasAll()` 사용)
- [ ] Firebase CLI로 보안 규칙 배포
- [ ] 보안 규칙 테스트 (정상 접근, 거부되어야 할 접근)
- [ ] 보안 모범 사례 이해

**최종 확인:**
- [ ] 프로덕션 환경에서 테스트 모드 규칙 사용 안 함
- [ ] 모든 데이터 접근이 인증 및 소유권 확인을 거침
- [ ] 타임스탬프가 서버 시간으로만 생성됨

모두 완료했다면 챕터 2가 끝났습니다! 🎉

축하합니다! Firebase 백엔드 연동을 완료했습니다.

[다음: 챕터 3로 계속](../chapter-3/README.md)
