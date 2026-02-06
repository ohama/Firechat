# Firestore 데이터베이스

이 섹션에서는 Cloud Firestore를 사용하여 대화 데이터를 저장하고 실시간으로 동기화하는 방법을 배웁니다.

## 목표

- Firestore NoSQL 데이터베이스 이해하기
- 컬렉션과 서브컬렉션 구조 설계하기
- 문서 생성, 읽기, 삭제 구현하기
- 실시간 리스너로 자동 UI 업데이트 구현하기
- 메모리 누수 방지를 위한 리스너 정리하기

## 1단계: Firestore 활성화

### Firebase Console에서 Firestore 생성

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 프로젝트 선택
2. 왼쪽 메뉴에서 **"Firestore Database"** 클릭
3. "데이터베이스 만들기" 클릭
4. **보안 규칙 모드 선택:**
   - ⚠️ "프로덕션 모드"에서 시작 (권장)
   - "테스트 모드"는 절대 사용하지 마세요 (다음 섹션에서 설명)
5. **위치 선택:** `asia-northeast3` (서울) 권장
6. "사용 설정" 클릭

데이터베이스가 생성되면 비어있는 컬렉션 목록이 표시됩니다.

## 2단계: Firestore란?

### NoSQL 데이터베이스

Firestore는 **NoSQL 문서 데이터베이스**입니다.

**전통적인 SQL vs Firestore NoSQL:**

| SQL (관계형 DB)         | NoSQL (Firestore)        |
| ----------------------- | ------------------------ |
| 테이블(Table)           | 컬렉션(Collection)       |
| 행(Row)                 | 문서(Document)           |
| 열(Column)              | 필드(Field)              |
| 고정된 스키마           | 유연한 스키마            |
| JOIN 쿼리               | 서브컬렉션 또는 중복저장 |
| 복잡한 관계 표현에 유리 | 빠른 읽기/쓰기에 유리    |

### 실시간 업데이트

Firestore의 가장 강력한 기능은 **실시간 리스너**입니다:

- 데이터가 변경되면 **자동으로 모든 클라이언트에 전달**
- 별도의 새로고침 버튼 없이 **UI가 자동 업데이트**
- WebSocket 연결을 Firebase가 자동 관리

## 3단계: 데이터 모델 설계

### Firechat의 데이터 구조

Firechat은 대화(conversation)와 메시지(message)를 다음 구조로 저장합니다:

```
firestore
└── conversations/                    (컬렉션)
    ├── {conversationId}/             (문서)
    │   ├── userId: "abc123"          (필드)
    │   ├── title: "안녕하세요"        (필드)
    │   ├── createdAt: Timestamp      (필드)
    │   ├── updatedAt: Timestamp      (필드)
    │   └── messages/                 (서브컬렉션)
    │       ├── {messageId}/          (문서)
    │       │   ├── text: "안녕..."   (필드)
    │       │   ├── role: "user"      (필드)
    │       │   └── timestamp: ...    (필드)
    │       └── {messageId}/
    │           ├── text: "반갑습니다" (필드)
    │           ├── role: "assistant" (필드)
    │           └── timestamp: ...    (필드)
    └── {conversationId}/
        └── ...
```

### 왜 서브컬렉션을 사용하는가?

**서브컬렉션의 장점:**
- 대화별로 메시지를 **계층적으로 구조화**
- 대화 목록을 가져올 때 **모든 메시지를 함께 가져오지 않음** (효율적)
- 각 대화의 메시지를 **독립적으로 쿼리 가능**

**대안: 평평한 구조 (Flat structure)**
```
messages/
  ├── {messageId}
  │   ├── conversationId: "conv1"
  │   ├── text: "..."
  └── ...
```

이 방식도 가능하지만, 대화 삭제 시 모든 메시지를 찾아야 하는 불편함이 있습니다.

## 4단계: Firestore 함수 구현

### firestore.ts 파일 생성

`frontend/src/lib/firestore.ts` 파일을 생성합니다:

```typescript
import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  getDocs,
  updateDoc,
  query,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';

// Create new conversation with first message
export async function createConversation(userId: string, firstMessage: string) {
  // Create conversation document
  const conversationRef = await addDoc(collection(db, 'conversations'), {
    userId,
    title: firstMessage.slice(0, 50), // First 50 chars as title
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // Add first message to subcollection
  await addDoc(collection(db, `conversations/${conversationRef.id}/messages`), {
    text: firstMessage,
    role: 'user',
    timestamp: serverTimestamp()
  });

  return conversationRef.id;
}

// Add message to existing conversation
export async function addMessage(
  conversationId: string,
  text: string,
  role: 'user' | 'assistant'
) {
  // Add message
  await addDoc(collection(db, `conversations/${conversationId}/messages`), {
    text,
    role,
    timestamp: serverTimestamp()
  });

  // Update conversation's updatedAt
  await updateDoc(doc(db, 'conversations', conversationId), {
    updatedAt: serverTimestamp()
  });
}

// Delete conversation and all messages
export async function deleteConversation(conversationId: string) {
  // Delete all messages first
  const messagesRef = collection(db, `conversations/${conversationId}/messages`);
  const messagesSnapshot = await getDocs(messagesRef);

  await Promise.all(
    messagesSnapshot.docs.map(msgDoc => deleteDoc(msgDoc.ref))
  );

  // Delete conversation
  await deleteDoc(doc(db, 'conversations', conversationId));
}

// Get all messages for a conversation (one-time fetch for export)
export async function getConversationMessages(conversationId: string) {
  const q = query(
    collection(db, `conversations/${conversationId}/messages`),
    orderBy('timestamp', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(msgDoc => ({
    id: msgDoc.id,
    ...msgDoc.data()
  }));
}
```

### 코드 설명

**1. 대화 생성 (createConversation)**

```typescript
const conversationRef = await addDoc(collection(db, 'conversations'), {
  userId,
  title: firstMessage.slice(0, 50),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
});
```

- `collection(db, 'conversations')`: conversations 컬렉션 참조
- `addDoc()`: 새 문서 추가 (자동으로 고유 ID 생성)
- `serverTimestamp()`: **서버의 현재 시간** (매우 중요!)

**왜 serverTimestamp를 사용하는가?**

```typescript
// ❌ 잘못된 방법 - 클라이언트 시간 사용
createdAt: new Date()

// ✅ 올바른 방법 - 서버 시간 사용
createdAt: serverTimestamp()
```

**문제:**
- 클라이언트의 시간은 **정확하지 않을 수 있습니다** (시간대 설정 오류, 사용자가 시간 조작)
- 여러 사용자가 동시에 데이터를 생성하면 **시간 순서가 뒤섞일 수 있습니다**

**해결:**
- `serverTimestamp()`는 Firestore 서버의 시간을 사용
- 모든 클라이언트가 **동일한 기준 시간**을 사용하게 됩니다
- 보안 규칙에서 시간 검증 가능 (다음 섹션에서 설명)

**2. 메시지 추가 (addMessage)**

```typescript
await addDoc(collection(db, `conversations/${conversationId}/messages`), {
  text,
  role,
  timestamp: serverTimestamp()
});

await updateDoc(doc(db, 'conversations', conversationId), {
  updatedAt: serverTimestamp()
});
```

- 서브컬렉션에 메시지 추가: `conversations/{id}/messages`
- 대화의 `updatedAt` 필드 업데이트 (최신 순 정렬용)
- `updateDoc()`: 기존 문서의 특정 필드만 업데이트

**3. 대화 삭제 (deleteConversation)**

```typescript
// Delete all messages first
const messagesRef = collection(db, `conversations/${conversationId}/messages`);
const messagesSnapshot = await getDocs(messagesRef);

await Promise.all(
  messagesSnapshot.docs.map(msgDoc => deleteDoc(msgDoc.ref))
);

// Delete conversation
await deleteDoc(doc(db, 'conversations', conversationId));
```

**중요: 서브컬렉션은 자동으로 삭제되지 않습니다!**

Firestore의 특징:
- 부모 문서를 삭제해도 **서브컬렉션은 남아있습니다**
- 서브컬렉션의 문서를 **명시적으로 삭제**해야 합니다
- 순서: **항상 서브컬렉션 먼저, 부모 문서는 나중에**

**4. 메시지 가져오기 (getConversationMessages)**

```typescript
const q = query(
  collection(db, `conversations/${conversationId}/messages`),
  orderBy('timestamp', 'asc')
);
const snapshot = await getDocs(q);
```

- `query()`: 조건과 정렬을 포함한 쿼리 생성
- `orderBy('timestamp', 'asc')`: 시간 오름차순 정렬
- `getDocs()`: **일회성 데이터 가져오기** (실시간 리스너 아님)

## 5단계: 실시간 리스너 구현

### useConversations Hook 생성

`frontend/src/hooks/useConversations.ts` 파일을 생성합니다:

```typescript
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Conversation } from '@/types/firestore';

export function useConversations(userId: string | undefined) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'conversations'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Conversation[];
        setConversations(data);
        setLoading(false);
      },
      (err) => {
        console.error('Conversations listener error:', err);
        setError(err);
        setLoading(false);
      }
    );

    // CRITICAL: Return unsubscribe to prevent memory leaks
    return () => unsubscribe();
  }, [userId]);

  return { conversations, loading, error };
}
```

### 코드 설명

**1. 쿼리 생성**

```typescript
const q = query(
  collection(db, 'conversations'),
  where('userId', '==', userId),
  orderBy('updatedAt', 'desc')
);
```

- `where('userId', '==', userId)`: 현재 사용자의 대화만 필터링
- `orderBy('updatedAt', 'desc')`: 최신 대화가 위로 (내림차순)

**2. 실시간 리스너 등록**

```typescript
const unsubscribe = onSnapshot(
  q,
  (snapshot) => {
    // 데이터 변경 시 자동 호출
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Conversation[];
    setConversations(data);
  },
  (err) => {
    // 에러 처리
    setError(err);
  }
);
```

**onSnapshot의 동작:**
- Firestore에 데이터가 **추가/수정/삭제**될 때마다 콜백 호출
- 네트워크 연결이 끊어졌다가 복구되면 **자동으로 동기화**
- 여러 기기에서 동시에 사용해도 **모두 실시간 업데이트**

**3. 리스너 정리 (CRITICAL)**

```typescript
return () => unsubscribe();
```

**매우 중요: 리스너를 정리하지 않으면 메모리 누수 발생!**

**메모리 누수란?**
- 컴포넌트가 unmount되어도 **리스너는 계속 실행**됩니다
- 페이지를 여러 번 이동하면 **리스너가 중복으로 등록**됩니다
- 메모리 사용량이 계속 증가하고 **브라우저가 느려집니다**

**useEffect의 cleanup 함수:**
```typescript
useEffect(() => {
  // 컴포넌트 mount 시 실행
  const unsubscribe = onSnapshot(...);

  // 컴포넌트 unmount 시 실행
  return () => unsubscribe();
}, [userId]);
```

**cleanup 함수를 꼭 작성하세요!**

### getDocs vs onSnapshot

| getDocs (일회성 가져오기)        | onSnapshot (실시간 리스너)         |
| -------------------------------- | ---------------------------------- |
| 데이터를 **한 번만** 가져옵니다  | 데이터 변경 시 **자동으로** 호출   |
| 새로운 데이터를 보려면 재호출    | 항상 최신 데이터 유지              |
| 읽기 비용 저렴 (1회)             | 읽기 비용 더 높음 (변경마다)       |
| export 등 일회성 작업에 적합     | 실시간 UI 업데이트에 적합          |
| cleanup 불필요                   | **cleanup 필수** (메모리 누수 방지) |

## 6단계: 컴포넌트에서 사용하기

### 실시간 대화 목록 표시

```typescript
import { useConversations } from './hooks/useConversations';
import { useAuth } from './hooks/useAuth';

function ChatList() {
  const { user } = useAuth();
  const { conversations, loading } = useConversations(user?.uid);

  if (loading) {
    return <div>로딩 중...</div>;
  }

  return (
    <div>
      {conversations.map(conv => (
        <div key={conv.id}>
          <h3>{conv.title}</h3>
        </div>
      ))}
    </div>
  );
}
```

- 사용자가 로그인하면 자동으로 대화 목록 로드
- 다른 탭에서 대화를 추가하면 **자동으로 이 탭에도 표시**
- 리스너 정리는 Hook 내부에서 자동 처리

## 핵심 개념 정리

### serverTimestamp의 중요성

**클라이언트 시간의 문제:**
```typescript
// ❌ 나쁜 예
createdAt: new Date() // 사용자의 시간대, 조작 가능

// ✅ 좋은 예
createdAt: serverTimestamp() // 서버의 신뢰할 수 있는 시간
```

**이유:**
1. **시간 조작 방지**: 사용자가 클라이언트 시간을 바꿔도 서버 시간은 변하지 않음
2. **시간대 통일**: 전 세계 모든 사용자가 동일한 UTC 기준 시간 사용
3. **보안 규칙 검증**: 서버가 "지금 생성된 데이터인지" 검증 가능

### 리스너 정리의 중요성

**정리하지 않으면:**
```typescript
// ❌ 메모리 누수 발생
useEffect(() => {
  onSnapshot(q, (snapshot) => {
    setData(snapshot.docs);
  });
  // unsubscribe를 반환하지 않음!
}, []);
```

**올바른 방법:**
```typescript
// ✅ 리스너 정리
useEffect(() => {
  const unsubscribe = onSnapshot(q, (snapshot) => {
    setData(snapshot.docs);
  });
  return () => unsubscribe(); // cleanup!
}, []);
```

**확인 방법:**
1. React DevTools로 컴포넌트 mount/unmount 확인
2. Firestore 콘솔에서 "활성 리스너" 수 확인
3. 브라우저 개발자도구 > Network 탭에서 WebSocket 연결 확인

### 서브컬렉션 삭제 주의

Firestore는 **부모 문서 삭제 시 서브컬렉션을 자동으로 삭제하지 않습니다**.

**잘못된 방법:**
```typescript
// ❌ 서브컬렉션이 남아있음 (고아 데이터)
await deleteDoc(doc(db, 'conversations', conversationId));
```

**올바른 방법:**
```typescript
// ✅ 서브컬렉션 먼저 삭제
const messagesSnapshot = await getDocs(
  collection(db, `conversations/${conversationId}/messages`)
);
await Promise.all(
  messagesSnapshot.docs.map(msgDoc => deleteDoc(msgDoc.ref))
);

// ✅ 그 다음 부모 문서 삭제
await deleteDoc(doc(db, 'conversations', conversationId));
```

## 완료 체크리스트

다음을 모두 확인했나요?

- [ ] Firebase Console에서 Firestore 데이터베이스 생성 완료
- [ ] 컬렉션과 서브컬렉션 데이터 구조 이해
- [ ] `src/lib/firestore.ts` 파일에 CRUD 함수 구현
- [ ] `serverTimestamp()`의 중요성 이해 (클라이언트 시간 vs 서버 시간)
- [ ] 서브컬렉션은 부모 삭제 시 자동으로 삭제되지 않음 이해
- [ ] `useConversations` Hook에 실시간 리스너 구현
- [ ] `onSnapshot` 리스너 정리(`unsubscribe`) 반드시 작성
- [ ] 메모리 누수 방지 원리 이해
- [ ] `getDocs`(일회성)와 `onSnapshot`(실시간)의 차이 이해

모두 완료했다면 다음 섹션으로 넘어갑시다!

[다음: 보안 규칙](./security-rules.md)
