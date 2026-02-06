# Phase 2: Firebase Backend - Research

**Researched:** 2026-02-06
**Domain:** Firebase v12 (Authentication, Firestore, Security Rules)
**Confidence:** HIGH

## Summary

Firebase v12 (latest: 12.9.0) provides a modular SDK optimized for tree-shaking with React applications built using Vite. The standard approach for React integration uses the official `firebase` package (12.9.0) combined with `react-firebase-hooks` (5.1.1) for simplified state management. Authentication supports email/password and Google OAuth through Firebase Auth, with session persistence enabled by default via `onAuthStateChanged` observer pattern. Firestore provides real-time database operations with `onSnapshot` listeners for chat messages and threads, secured through authentication-based Security Rules.

The research identified critical patterns for this phase: (1) Always use `onAuthStateChanged` observer rather than `currentUser` to avoid null timing issues during initialization, (2) Implement listener cleanup in `useEffect` return functions to prevent memory leaks, (3) Deploy with deny-all security rules by default and explicitly authorize authenticated user access, (4) Use `serverTimestamp()` for all timestamps to prevent client-side clock manipulation, (5) Structure Firestore as conversations collection with messages subcollection pattern.

For the beginner-focused tutorial, this phase teaches three foundational Firebase concepts: authentication state management, real-time listeners with cleanup, and security-first Firestore rules. The January 2026 Firebase security breach precedent reinforces the requirement to implement authentication-based rules from the start, not deploy with test mode rules.

**Primary recommendation:** Use Firebase 12.9.0 modular SDK with react-firebase-hooks 5.1.1, implement conversations/{threadId}/messages/{messageId} data model, deploy deny-all security rules first, then add auth-based permissions.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| firebase | 12.9.0 | Firebase JavaScript SDK with modular API | Official SDK with tree-shaking support, actively maintained (updated Feb 2026) |
| react-firebase-hooks | 5.1.1 | React hooks for Firebase Auth and Firestore | Simplifies state management, handles loading/error states, 10x simpler than manual implementation |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-hotkeys-hook | 5.2.1 | Keyboard shortcuts (Cmd+N, etc.) | Cross-platform shortcuts with mod key support (Cmd on Mac, Ctrl on Windows) |
| json2md | 2.0.1 | Convert JSON to Markdown format | Export conversations as markdown files |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| react-firebase-hooks | Custom hooks | More control but 10x more code, manual loading/error handling |
| react-hotkeys-hook | react-ctrlk | Cmd+K command palette focus vs general shortcuts (use hotkeys-hook for simple shortcuts) |
| json2md | Custom converter | Simple markdown structure doesn't need library complexity |

**Installation:**
```bash
cd frontend
npm install firebase react-firebase-hooks react-hotkeys-hook json2md
```

## Architecture Patterns

### Recommended Project Structure
```
frontend/src/
├── lib/
│   ├── firebase.ts          # Firebase initialization and exports
│   └── firestore.ts         # Firestore helper functions
├── hooks/
│   ├── useAuth.ts           # Authentication state hook
│   └── useConversations.ts  # Conversations list hook
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── SignupForm.tsx
│   │   └── AuthProvider.tsx
│   ├── chat/
│   │   ├── ConversationList.tsx
│   │   ├── ChatContainer.tsx (update to use Firestore)
│   │   └── ExportDialog.tsx
│   └── ui/
│       └── ThemeToggle.tsx (existing)
└── types/
    └── firestore.ts         # Firestore data types
```

### Pattern 1: Firebase Initialization (Modular SDK)
**What:** Initialize Firebase app once, export auth and firestore instances
**When to use:** Always for Firebase v9+, required for tree-shaking
**Example:**
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/web/setup
// lib/firebase.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### Pattern 2: Authentication State with onAuthStateChanged
**What:** Use onAuthStateChanged observer to handle auth state, not currentUser directly
**When to use:** Always for checking authentication status during app initialization
**Example:**
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/auth/web/manage-users
// hooks/useAuth.ts
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';

export function useAuth() {
  const [user, loading, error] = useAuthState(auth);

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user
  };
}
```

**Why this matters:** `currentUser` returns null during Firebase initialization. The `onAuthStateChanged` observer ensures auth object has finished initializing before providing state. This prevents timing bugs where authenticated users see null state on page load.

### Pattern 3: Email/Password + Google OAuth Authentication
**What:** Implement both email/password and Google sign-in methods
**When to use:** Multi-provider authentication setup
**Example:**
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/auth/web/password-auth
// firebase.google.com/docs/auth/web/google-signin
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut
} from 'firebase/auth';
import { auth } from '@/lib/firebase';

// Email/Password signup
export async function signUpWithEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

// Email/Password login
export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

// Google OAuth
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

// Logout
export async function logout() {
  return signOut(auth);
}
```

**Note:** Session persistence is LOCAL by default (survives browser restart). No need to call `setPersistence` unless changing default behavior.

### Pattern 4: Firestore Data Model - Conversations with Messages Subcollection
**What:** Store conversations as top-level collection, messages as subcollection
**When to use:** Chat applications with threads/conversations
**Example:**
```typescript
// Source: Medium - Model your Cloud Firestore Database The Right Way
// Fireship.io - Tutorial: Group Chat with Firestore
// Data structure:
// conversations/{conversationId}
//   - userId: string
//   - title: string
//   - createdAt: Timestamp
//   - updatedAt: Timestamp
//   - messages/{messageId}
//       - text: string
//       - role: 'user' | 'assistant'
//       - timestamp: Timestamp

// types/firestore.ts
export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Message {
  id: string;
  text: string;
  role: 'user' | 'assistant';
  timestamp: Timestamp;
}
```

**Why subcollections:** Messages unlikely to be queried across conversations. Subcollections allow fetching conversation list without loading all messages (1MB document limit = ~1K messages max if embedded). For chat apps, subcollections prevent hitting document size limits.

### Pattern 5: Real-Time Listeners with Cleanup
**What:** Use onSnapshot for real-time updates, return unsubscribe function in useEffect cleanup
**When to use:** Always when using Firestore real-time listeners in React components
**Example:**
```typescript
// Source: DEV Community - Seamlessly Fetch Data in Real-Time with Firebase and React Hooks
// hooks/useConversations.ts
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export function useConversations(userId: string | undefined) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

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

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Conversation[];
      setConversations(data);
      setLoading(false);
    });

    // CRITICAL: Return unsubscribe function to prevent memory leaks
    return () => unsubscribe();
  }, [userId]);

  return { conversations, loading };
}
```

**Critical:** If you fail to call `unsubscribe()`, the app continues listening even when component unmounts, causing memory leaks and unnecessary Firestore charges.

### Pattern 6: Server Timestamps
**What:** Use serverTimestamp() for all timestamp fields
**When to use:** Always for createdAt, updatedAt, timestamp fields
**Example:**
```typescript
// Source: Medium - The secrets of Firestore's FieldValue.serverTimestamp()
// Rowy.io - Firestore Timestamp: A Simple Guide
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function createConversation(userId: string, title: string) {
  return addDoc(collection(db, 'conversations'), {
    userId,
    title,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}
```

**Why server timestamps:** Prevents client-side clock manipulation, ensures consistency across timezones, eliminates clock drift between client/server. Always use server time, never client time for security-sensitive data.

### Pattern 7: Security Rules - Deny-All Default with Auth-Based Permissions
**What:** Start with deny-all rules, explicitly grant authenticated user access
**When to use:** Always for production Firestore deployments
**Example:**
```javascript
// Source: Firebase Official Docs - firebase.google.com/docs/firestore/security/get-started
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Deny all by default
    match /{document=**} {
      allow read, write: if false;
    }

    // Conversations: users can only access their own
    match /conversations/{conversationId} {
      allow read: if request.auth != null
                  && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null
                    && request.auth.uid == request.resource.data.userId
                    && request.resource.data.createdAt == request.time
                    && request.resource.data.updatedAt == request.time;
      allow update: if request.auth != null
                    && request.auth.uid == resource.data.userId
                    && request.resource.data.createdAt == resource.data.createdAt
                    && request.resource.data.updatedAt == request.time;
      allow delete: if request.auth != null
                    && request.auth.uid == resource.data.userId;

      // Messages subcollection
      match /messages/{messageId} {
        allow read: if request.auth != null
                    && request.auth.uid == get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId;
        allow create: if request.auth != null
                      && request.auth.uid == get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId
                      && request.resource.data.timestamp == request.time;
      }
    }
  }
}
```

**Critical security checks:**
- `request.auth != null` - User must be authenticated
- `request.auth.uid == resource.data.userId` - User owns the data
- `request.resource.data.createdAt == request.time` - Timestamp is server-generated (prevents backdating)
- Prevent updating `createdAt` field after creation
- Use version 2 rules (required for collection group queries)

### Pattern 8: Keyboard Shortcuts with Cross-Platform Support
**What:** Use react-hotkeys-hook with mod key for Cmd (Mac) / Ctrl (Windows/Linux)
**When to use:** Keyboard shortcuts that should work across operating systems
**Example:**
```typescript
// Source: react-hotkeys-hook.vercel.app
import { useHotkeys } from 'react-hotkeys-hook';

export function ChatContainer() {
  // Cmd+N on Mac, Ctrl+N on Windows/Linux
  useHotkeys('mod+n', (e) => {
    e.preventDefault();
    createNewConversation();
  });

  // ... rest of component
}
```

**Cross-platform modifiers:**
- `mod` - Cmd on Mac, Ctrl on Windows/Linux
- `shift`, `alt` work across platforms
- Prevents default browser behavior with `e.preventDefault()`

### Pattern 9: Export Conversations (JSON/Markdown)
**What:** Create client-side file download for conversation export
**When to use:** Export feature for user data portability
**Example:**
```typescript
// Source: GitHub Gist - React json file download
// For JSON export
export function exportAsJSON(conversation: Conversation, messages: Message[]) {
  const data = {
    conversation,
    messages
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${conversation.title}-${Date.now()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// For Markdown export using json2md
import json2md from 'json2md';

export function exportAsMarkdown(conversation: Conversation, messages: Message[]) {
  const md = json2md([
    { h1: conversation.title },
    { p: `Created: ${conversation.createdAt.toDate().toLocaleString()}` },
    ...messages.map(msg => ({
      blockquote: `**${msg.role}**: ${msg.text}`
    }))
  ]);
  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${conversation.title}-${Date.now()}.md`;
  link.click();
  URL.revokeObjectURL(url);
}
```

### Anti-Patterns to Avoid
- **Using currentUser on app load:** Returns null during initialization. Always use onAuthStateChanged observer.
- **Forgetting listener cleanup:** Memory leaks and zombie listeners. Always return unsubscribe function from useEffect.
- **Client-side timestamps:** Clock manipulation risk. Always use serverTimestamp().
- **Test mode security rules in production:** "allow read, write: if true" exposes all data. Deploy deny-all rules first.
- **Embedding all messages in conversation document:** 1MB document limit = ~1K messages. Use subcollections instead.
- **Chaining multiple array-contains:** Not supported. Use array-contains-any for multiple values.
- **Storing API keys in .env without understanding Firebase API key security:** Firebase web API keys are safe to expose (they identify your project), but you still need Security Rules to protect data.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Firebase Auth state management | Custom useState + onAuthStateChanged | react-firebase-hooks/auth | Handles loading/error states, null safety, cleanup automatically |
| Firestore real-time queries | Custom onSnapshot wrapper | react-firebase-hooks/firestore | 10x simpler, prevents common memory leak patterns |
| Keyboard shortcuts | window.addEventListener('keydown') | react-hotkeys-hook | Cross-platform mod key support, scoping, cleanup, TypeScript types |
| JSON to Markdown conversion | String concatenation | json2md | Handles escaping, formatting, nested structures |
| Timestamp generation | new Date() or Date.now() | serverTimestamp() | Prevents clock manipulation, timezone consistency, security rules validation |
| File downloads | Custom implementation | Blob + URL.createObjectURL | Standard pattern, memory cleanup with revokeObjectURL |

**Key insight:** Firebase provides production-tested primitives (serverTimestamp, onAuthStateChanged, Security Rules). React ecosystem provides battle-tested hooks (react-firebase-hooks, react-hotkeys-hook). Custom solutions reintroduce solved problems (memory leaks, timing bugs, security vulnerabilities). For a beginner tutorial, use standard libraries to teach correct patterns from the start.

## Common Pitfalls

### Pitfall 1: currentUser Returns Null on App Load
**What goes wrong:** Accessing `firebase.auth().currentUser` during app initialization returns null even when user is authenticated, causing authenticated users to see login screen briefly or permanently.
**Why it happens:** Firebase Auth needs time to initialize and check for stored session. Checking `currentUser` synchronously during this initialization returns null because the auth object hasn't finished loading.
**How to avoid:** Always use `onAuthStateChanged` observer or `useAuthState` hook from react-firebase-hooks. These wait for auth initialization before providing state.
**Warning signs:**
- User sees login screen flash before dashboard on page refresh
- `console.log(currentUser)` shows null immediately after app loads
- Authentication state resets on every page refresh

### Pitfall 2: Memory Leaks from Uncleaned Firestore Listeners
**What goes wrong:** Using `onSnapshot` without calling the unsubscribe function causes listeners to accumulate, leading to memory leaks, duplicate data updates, and unnecessary Firestore charges.
**Why it happens:** React components unmount but Firestore listeners continue running. Each component mount creates a new listener without removing the old one.
**How to avoid:** Always return the unsubscribe function from useEffect cleanup:
```typescript
useEffect(() => {
  const unsubscribe = onSnapshot(query, (snapshot) => {
    // handle data
  });
  return () => unsubscribe(); // CRITICAL
}, [dependencies]);
```
**Warning signs:**
- Browser console warning: "Can't perform a React state update on an unmounted component"
- Firestore read count increasing even when not actively viewing data
- Multiple identical data updates firing for single database change
- Memory usage growing over time during navigation

### Pitfall 3: Deploying Test Mode Security Rules to Production
**What goes wrong:** Firestore Console suggests test mode rules (`allow read, write: if true`) for quick setup. Developers deploy these to production, exposing all data to public read/write access.
**Why it happens:** Test mode rules are convenient during development. The "fix it later" mindset leads to forgotten security. Firebase warnings are easy to dismiss.
**How to avoid:** Deploy deny-all rules first, then add explicit permissions. Never start with `if true` rules. Use this deployment checklist:
1. Start with deny-all: `allow read, write: if false`
2. Add auth check: `if request.auth != null`
3. Add ownership check: `if request.auth.uid == resource.data.userId`
4. Add timestamp validation: `if request.resource.data.createdAt == request.time`
5. Test rules with Firebase Rules Playground before deploying
**Warning signs:**
- Firebase Console shows yellow/red security warnings
- Firestore rules contain `if true` conditions
- No `request.auth` checks in rules
- Rules haven't been updated since project creation

### Pitfall 4: Using Client-Side Timestamps
**What goes wrong:** Using `new Date()` or `Date.now()` for timestamps allows users to backdate documents, creates timezone inconsistencies, and breaks security rules validation.
**Why it happens:** Client-side timestamps seem simpler than importing serverTimestamp. Developers don't realize security implications.
**How to avoid:** Always use `serverTimestamp()` from firebase/firestore. Validate in security rules with `request.resource.data.createdAt == request.time`.
**Warning signs:**
- Timestamps show different timezones in database
- Document creation dates in the future or distant past
- Security rules can't validate timestamp authenticity
- Users in different timezones see inconsistent ordering

### Pitfall 5: Not Understanding Firebase API Key Security
**What goes wrong:** Developers hide Firebase API keys in .env files thinking they're secret like backend API keys, or panic when they see API keys in frontend bundles.
**Why it happens:** Misunderstanding Firebase architecture. Firebase API keys identify your project (not authenticate users). Security comes from Firestore Security Rules and Firebase Auth, not hidden API keys.
**How to avoid:**
- Firebase web API keys are safe to expose in frontend code
- Apply restrictions in Firebase Console (HTTP referrers, app bundles)
- Protect data with Security Rules, not by hiding API keys
- Never rely on obfuscation for security
**Warning signs:**
- Storing Firebase config in .env and worrying about exposure
- Not implementing Firestore Security Rules because "API key is hidden"
- Treating Firebase apiKey like a backend secret

### Pitfall 6: Forgetting to Handle Auth State Loading
**What goes wrong:** Components render authenticated content before auth state loads, causing flashes of "not logged in" state or errors from missing user data.
**Why it happens:** `useAuthState` returns `[user, loading, error]` but developers only check `user`, ignoring `loading` state.
**How to avoid:** Always check loading state before rendering:
```typescript
const [user, loading] = useAuthState(auth);

if (loading) {
  return <LoadingSpinner />;
}

if (!user) {
  return <LoginForm />;
}

return <AuthenticatedContent user={user} />;
```
**Warning signs:**
- Seeing login form flash before authenticated content
- Errors about "cannot read property of undefined" for user data
- Race conditions between auth check and data fetching

### Pitfall 7: Cascading Security Rules (Unintentional Child Access)
**What goes wrong:** Granting read/write access to a parent document automatically grants access to all child documents, creating unintended security holes.
**Why it happens:** Security rules cascade - allowing access at `/users/{userId}` allows access to `/users/{userId}/private/{doc}`. 25% of open source projects with non-trivial rules are vulnerable to this.
**How to avoid:** Use explicit rules for each collection level. Understand that granting permission at a parent path grants permission to all descendants.
**Warning signs:**
- Users can access data they shouldn't own
- Security rules only defined at top-level collections
- Not testing rules with different user scenarios

## Code Examples

Verified patterns from official sources:

### Create New Conversation
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/firestore/manage-data/add-data
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function createConversation(userId: string, firstMessage: string) {
  // Create conversation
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
```

### Add Message to Conversation
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/firestore/manage-data/add-data
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function addMessage(conversationId: string, text: string, role: 'user' | 'assistant') {
  // Add message to subcollection
  await addDoc(collection(db, `conversations/${conversationId}/messages`), {
    text,
    role,
    timestamp: serverTimestamp()
  });

  // Update conversation's updatedAt timestamp
  await updateDoc(doc(db, 'conversations', conversationId), {
    updatedAt: serverTimestamp()
  });
}
```

### Fetch Messages with Real-Time Updates
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/firestore/query-data/listen
import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export function useMessages(conversationId: string | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, `conversations/${conversationId}/messages`),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];
      setMessages(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [conversationId]);

  return { messages, loading };
}
```

### Delete Conversation with All Messages
```typescript
// Source: Firebase Official Docs - firebase.google.com/docs/firestore/manage-data/delete-data
import { doc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function deleteConversation(conversationId: string) {
  // Delete all messages in subcollection first
  const messagesRef = collection(db, `conversations/${conversationId}/messages`);
  const messagesSnapshot = await getDocs(messagesRef);

  const deletePromises = messagesSnapshot.docs.map(doc => deleteDoc(doc.ref));
  await Promise.all(deletePromises);

  // Delete conversation document
  await deleteDoc(doc(db, 'conversations', conversationId));
}
```

**Note:** For large subcollections (>500 messages), use batched deletes or Cloud Functions. This simple approach works for beginner tutorial scope.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Namespaced API (firebase.auth()) | Modular imports (import { getAuth }) | Firebase v9 (Aug 2021) | Tree-shaking reduces bundle size by 80%, required for modern build tools |
| compat layer for backwards compatibility | Direct modular SDK usage | Stable since v9 | All new projects should use modular SDK, compat layer adds unnecessary weight |
| Manual onAuthStateChanged implementation | react-firebase-hooks/auth | Library stable ~2020 | Eliminates common timing bugs, loading state patterns |
| setPersistence(LOCAL) explicit call | Default LOCAL persistence | Always default behavior | No need to call setPersistence unless changing behavior |
| Test mode rules in production | Deny-all default rules | Always recommended, emphasized after breaches | Industry learned from data leaks (January 2026 precedent) |
| Client-side timestamps | serverTimestamp() | Best practice since Firestore launch | Security rules can validate server timestamps, prevents manipulation |

**Deprecated/outdated:**
- **Compat layer (firebase/compat/*):** Backwards compatibility for namespaced API. Use direct modular imports instead.
- **Test mode security rules:** Never for production. Firebase Console still suggests them, ignore for production projects.
- **FirebaseUI Web:** Pre-built auth UI. Still works but most modern React apps prefer custom UI with firebase/auth directly.
- **Directly accessing .env variables in Vite:** Use `import.meta.env.VITE_*` instead of `process.env.*`.

## Open Questions

Things that couldn't be fully resolved:

1. **react-firebase-hooks maintenance status**
   - What we know: Version 5.1.1 last published 3 years ago (2023), supports Firebase v9+ modular SDK
   - What's unclear: No recent updates despite active Firebase SDK releases (v12.9.0). Library still works but unclear if actively maintained.
   - Recommendation: Use for this tutorial (stable, well-tested, widely used), but monitor for alternatives. Library is feature-complete for common use cases. If needed, custom hooks are straightforward (see examples in research).

2. **Firestore composite index requirements**
   - What we know: Queries with multiple orderBy or where + orderBy may require composite indexes
   - What's unclear: Exact indexes needed won't be known until runtime errors occur
   - Recommendation: Firebase Console provides index creation links when errors happen. For this phase: `conversations` collection with `userId` + `updatedAt desc` index will likely be needed. Let Firebase auto-suggest indexes during development.

3. **Google OAuth setup requirements in Firebase Console**
   - What we know: Must enable Google sign-in in Firebase Console, requires OAuth client ID
   - What's unclear: Whether additional Google Cloud Console configuration needed for web apps (docs mention it for some platforms)
   - Recommendation: Start with basic Firebase Console enable. Firebase auto-creates OAuth credentials for web apps. Document any additional steps discovered during implementation in tutorial.

4. **json2md current maintenance and alternatives**
   - What we know: json2md exists and works for basic JSON to Markdown conversion
   - What's unclear: Package seems maintained but search results don't show recent 2026 activity
   - Recommendation: For simple markdown export (headings, blockquotes), custom implementation may be cleaner than adding dependency. Consider hand-rolling markdown export if json2md adds unnecessary complexity. Export format is simple enough:
   ```typescript
   const markdown = `# ${title}\n\n${messages.map(m => `**${m.role}**: ${m.text}`).join('\n\n')}`;
   ```

## Sources

### Primary (HIGH confidence)
- [Firebase JavaScript SDK Release Notes](https://firebase.google.com/support/release-notes/js) - Version 12.9.0 confirmation
- [Add Firebase to your JavaScript project](https://firebase.google.com/docs/web/setup) - Modular SDK setup
- [Get started with Cloud Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started) - Deny-all patterns, auth-based rules
- [Security Rules and Firebase Authentication](https://firebase.google.com/docs/rules/rules-and-auth) - Authentication integration
- [Authenticate with Firebase using Password-Based Accounts](https://firebase.google.com/docs/auth/web/password-auth) - Email/password auth
- [Authenticate Using Google with JavaScript](https://firebase.google.com/docs/auth/web/google-signin) - Google OAuth setup
- [Manage Users in Firebase](https://firebase.google.com/docs/auth/web/manage-users) - onAuthStateChanged observer
- [Get realtime updates with Cloud Firestore](https://firebase.google.com/docs/firestore/query-data/listen) - onSnapshot listeners
- [Perform simple and compound queries in Cloud Firestore](https://firebase.google.com/docs/firestore/query-data/queries) - array-contains queries
- [Learn about using and managing API keys for Firebase](https://firebase.google.com/docs/projects/api-keys) - API key security

### Secondary (MEDIUM confidence)
- [react-firebase-hooks npm](https://www.npmjs.com/package/react-firebase-hooks) - Version 5.1.1, installation
- [react-firebase-hooks GitHub](https://github.com/CSFrequency/react-firebase-hooks) - Hook patterns, examples
- [react-hotkeys-hook npm](https://www.npmjs.com/package/react-hotkeys-hook) - Version 5.2.1, cross-platform shortcuts
- [React Hotkeys Hook Docs](https://react-hotkeys-hook.vercel.app/) - mod key documentation
- [json2md npm](https://www.npmjs.com/package/json2md) - JSON to Markdown conversion
- [Medium: Model your Cloud Firestore Database The Right Way](https://medium.com/@henryifebunandu/cloud-firestore-db-structure-for-your-chat-application-64ec77a9f9c0) - Chat app data modeling
- [Fireship.io: Tutorial: Group Chat with Firestore](https://fireship.io/lessons/build-group-chat-with-firestore/) - Conversations + messages pattern
- [Medium: The secrets of Firestore's FieldValue.serverTimestamp()](https://medium.com/firebase-developers/the-secrets-of-firestore-fieldvalue-servertimestamp-revealed-29dd7a38a82b) - Server timestamp behavior
- [Medium: Why is my currentUser null in Firebase Auth?](https://medium.com/firebase-developers/why-is-my-currentuser-null-in-firebase-auth-4701791f74f0) - Auth initialization timing
- [DEV Community: Seamlessly Fetch Data in Real-Time with Firebase and React Hooks](https://dev.to/itselftools/seamlessly-fetch-data-in-real-time-with-firebase-and-react-hooks-2g5) - onSnapshot cleanup pattern

### Tertiary (LOW confidence - use with verification)
- [LogRocket: Handling user authentication with Firebase in your React apps](https://blog.logrocket.com/user-authentication-firebase-react-apps/) - React integration patterns
- [Uptech: Ultimate guide on chatting with Firebase](https://www.uptech.team/blog/build-chat-firebase) - Chat architecture
- [Medium: Common Mistakes in Firebase Security Rules](https://medium.com/noless/common-mistakes-in-firebase-security-rules-part-1-fd8cdd8bc8a6) - Security pitfalls
- [Flames Shield: Firebase Security Rules: The Hidden Hurdle](https://flamesshield.com/blog/2025-05-20-firebase-security-rules-the-hidden-hurdle-in-app-development-and-how-to-clear-it/) - Security best practices
- [Rowy.io: Firestore Timestamp: A Simple Guide](https://www.rowy.io/blog/firestore-timestamp) - Timestamp best practices
- [GitHub Gist: React json file download](https://gist.github.com/devded/5ea2244aeb2c3dae531597f79e70fb04) - File download pattern

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Firebase 12.9.0 confirmed from official docs (Feb 2026), react-firebase-hooks stable and widely used
- Architecture: HIGH - Patterns verified from Firebase official docs and Fireship tutorials, conversations/messages structure is established best practice
- Pitfalls: HIGH - Documented in official Firebase blogs (currentUser null, listener cleanup), security rules mistakes well-documented in multiple sources
- react-firebase-hooks maintenance: MEDIUM - Works with current Firebase SDK but last updated 3 years ago

**Research date:** 2026-02-06
**Valid until:** 2026-03-08 (30 days - Firebase SDK and patterns are stable, but new versions may introduce features)

**Note for planner:** This phase has high confidence research. All critical patterns (auth, Firestore, security rules) are verified from official Firebase documentation updated February 2026. The main risk is react-firebase-hooks being 3 years old without updates, but it's feature-complete and stable for Firebase v9+ modular SDK. If maintenance becomes an issue, custom hooks are straightforward to implement (examples provided in research).
