# Architecture Patterns: WebChat + Firebase AI System

**Domain:** AI-powered chat application with Firebase backend
**Researched:** 2026-02-06
**Confidence:** HIGH

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                          │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           React + Vite Frontend (SPA)                    │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │   │
│  │  │ Auth UI      │  │ Chat UI      │  │ Upload UI    │  │   │
│  │  │ Components   │  │ Components   │  │ Components   │  │   │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │   │
│  │         │                  │                  │          │   │
│  │  ┌──────┴──────────────────┴──────────────────┴───────┐ │   │
│  │  │         State Management (Context/Zustand)         │ │   │
│  │  └──────┬──────────────────┬──────────────────┬───────┘ │   │
│  │         │                  │                  │          │   │
│  │  ┌──────┴───────┐   ┌──────┴───────┐   ┌─────┴──────┐  │   │
│  │  │ Firebase SDK │   │ Firebase SDK │   │ Firebase   │  │   │
│  │  │ Auth         │   │ Firestore    │   │ Storage    │  │   │
│  │  └──────┬───────┘   └──────┬───────┘   └─────┬──────┘  │   │
│  └─────────┼──────────────────┼──────────────────┼─────────┘   │
└────────────┼──────────────────┼──────────────────┼─────────────┘
             │                  │                  │
             │                  │                  │
┌────────────┼──────────────────┼──────────────────┼─────────────┐
│            │    FIREBASE BACKEND (Serverless)    │             │
├────────────┼──────────────────┼──────────────────┼─────────────┤
│            │                  │                  │             │
│     ┌──────▼───────┐   ┌──────▼───────┐   ┌─────▼──────┐     │
│     │  Firebase    │   │  Cloud       │   │  Firebase  │     │
│     │  Auth        │   │  Firestore   │   │  Storage   │     │
│     │              │   │              │   │            │     │
│     │ - Google OAuth│  │ - chats/     │   │ - files/   │     │
│     │ - User tokens │  │ - messages/  │   │ - images/  │     │
│     └──────┬───────┘   └──────┬───────┘   └────────────┘     │
│            │                  │                               │
│            │           ┌──────▼───────┐                       │
│            └──────────►│  Firebase    │                       │
│                        │  Functions   │                       │
│                        │  (Node.js)   │                       │
│                        │              │                       │
│                        │ - HTTP       │                       │
│                        │   endpoints  │                       │
│                        │ - Auth       │                       │
│                        │   validation │                       │
│                        └──────┬───────┘                       │
└───────────────────────────────┼───────────────────────────────┘
                                │
                                │ HTTPS
                                │
                    ┌───────────▼────────────┐
                    │   OpenAI API           │
                    │                        │
                    │ - GPT models           │
                    │ - Streaming responses  │
                    │ - Chat completions     │
                    └────────────────────────┘
```

## Component Boundaries

| Component | Responsibility | Communicates With | Direction |
|-----------|---------------|-------------------|-----------|
| **React Frontend** | UI rendering, user interaction, local state | Firebase Auth, Firestore, Storage via SDKs | ↔ Firebase Services |
| **Firebase Auth** | User authentication, OAuth flows, token management | Frontend SDK, Functions (token validation) | ← Frontend, → Functions |
| **Cloud Firestore** | Data persistence, real-time sync, chat/message storage | Frontend SDK (real-time listeners), Functions (writes) | ↔ Frontend, ↔ Functions |
| **Firebase Storage** | File/image storage, upload management | Frontend SDK (direct uploads) | ↔ Frontend |
| **Firebase Functions** | Business logic, OpenAI API calls, request validation | Firestore (read/write), OpenAI API, Auth (verify tokens) | ← Frontend (HTTP), → OpenAI |
| **OpenAI API** | LLM inference, chat completions, streaming | Functions only (never direct from client) | ← Functions |

### Critical Boundary Principles

1. **Security Boundary**: OpenAI API key NEVER exposed to frontend - all LLM calls go through Firebase Functions
2. **Data Boundary**: Frontend reads from Firestore via real-time listeners; writes AI responses via Functions
3. **Auth Boundary**: Firebase Auth tokens validated on both client (UI state) and server (Functions security)
4. **Storage Boundary**: Direct client uploads to Firebase Storage with security rules; metadata stored in Firestore

## Data Flow

### Flow 1: User Sends Message to AI

```
1. User types message in React UI
   ↓
2. Frontend calls Firebase Function (HTTP endpoint)
   POST /api/chat
   Headers: { Authorization: Bearer <firebase-token> }
   Body: { chatId, message, userId }
   ↓
3. Function validates Firebase Auth token
   ↓
4. Function writes user message to Firestore
   messages/{messageId} = { sender: 'user', text, timestamp }
   ↓
5. Function retrieves conversation history from Firestore
   Query: messages where chatId == chatId order by timestamp
   ↓
6. Function calls OpenAI API with conversation context
   POST https://api.openai.com/v1/chat/completions
   { model: 'gpt-4', messages: [...history], stream: true }
   ↓
7. Function streams response back to client (SSE or chunks)
   OR writes complete response to Firestore
   ↓
8. Frontend displays response via:
   - Real-time Firestore listener (recommended)
   - Direct streaming from Function (advanced)
   ↓
9. Frontend updates UI with AI message bubble
```

### Flow 2: User Uploads File Attachment

```
1. User selects file in React UI
   ↓
2. Frontend uploads directly to Firebase Storage
   storage.ref(`chats/${chatId}/files/${fileId}`).put(file)
   ↓
3. Frontend receives download URL from Storage
   ↓
4. Frontend writes message with attachment to Firestore
   messages/{messageId} = {
     sender: 'user',
     type: 'file',
     fileUrl: downloadUrl,
     fileName: name,
     timestamp
   }
   ↓
5. Real-time listener updates chat UI with file message
```

### Flow 3: Real-time Message Sync

```
1. Frontend subscribes to Firestore on mount
   onSnapshot(query(collection('messages'),
              where('chatId', '==', chatId),
              orderBy('timestamp')))
   ↓
2. Firestore pushes updates whenever:
   - User sends message (written by Function)
   - AI responds (written by Function)
   - Other user in chat sends message
   ↓
3. Frontend updates React state with new messages
   ↓
4. React re-renders chat UI with updated messages
```

### Flow 4: User Authentication

```
1. User clicks "Sign in with Google"
   ↓
2. Frontend calls signInWithPopup(auth, GoogleAuthProvider)
   ↓
3. Firebase Auth handles OAuth flow
   ↓
4. User redirected to Google consent screen
   ↓
5. Google returns authorization
   ↓
6. Firebase Auth creates user session + token
   ↓
7. Frontend receives user object + ID token
   ↓
8. Frontend stores user in state (Context/Zustand)
   ↓
9. All subsequent API calls include token in Authorization header
```

## Suggested Build Order (Dependency-Based)

### Phase 1: Foundation (No Dependencies)
**Components:**
- Firebase project setup (Console)
- Local development environment (Vite + React)
- Firebase SDK initialization in frontend
- Basic UI shell (layout, routing)

**Rationale:** Must exist before anything else can function. No external dependencies.

**Deliverable:** Empty React app that can connect to Firebase

---

### Phase 2: Authentication (Depends on Phase 1)
**Components:**
- Firebase Auth configuration
- Google OAuth provider setup
- Login/logout UI components
- Auth state management (Context)
- Protected route logic

**Rationale:** Auth required before building features that need user identity. Blocks all user-specific features.

**Deliverable:** Users can sign in/out with Google

---

### Phase 3: Database Structure (Depends on Phase 1, 2)
**Components:**
- Firestore collections design (chats, messages)
- Security rules (auth-based access)
- Initial CRUD operations
- Real-time listener setup

**Rationale:** Data layer must exist before UI can read/write. Auth needed for security rules.

**Deliverable:** Can create chats and messages in Firestore

---

### Phase 4: Basic Chat UI (Depends on Phase 2, 3)
**Components:**
- Chat list component
- Message list component
- Message input component
- Real-time message sync
- User-to-user messaging (optional, or just user-to-AI)

**Rationale:** UI requires auth (user identity) and database (message storage). No AI yet - just basic chat.

**Deliverable:** Users can send/receive text messages in real-time

---

### Phase 5: Firebase Functions + OpenAI (Depends on Phase 1, 2, 3)
**Components:**
- Functions project setup
- Environment variables (OpenAI API key)
- HTTP endpoint for chat completion
- Token validation middleware
- OpenAI API integration
- Error handling

**Rationale:** Backend logic requires auth (token validation) and database (read history, write responses). Can be built in parallel with Phase 4.

**Deliverable:** Backend endpoint that calls OpenAI and returns responses

---

### Phase 6: AI Integration (Depends on Phase 4, 5)
**Components:**
- Frontend calls to Functions endpoint
- Streaming response handling (optional)
- Loading states for AI responses
- Error handling UI
- Response writing to Firestore

**Rationale:** Connects chat UI (Phase 4) with AI backend (Phase 5). Requires both to exist.

**Deliverable:** Users can chat with AI and see responses

---

### Phase 7: File Upload (Depends on Phase 2, 3, 4)
**Components:**
- Firebase Storage setup
- Storage security rules
- File upload UI component
- Upload progress indicators
- File message rendering
- Storage path structure

**Rationale:** Requires auth (upload permissions), database (message metadata), and chat UI (display attachments). Independent of AI.

**Deliverable:** Users can upload and view file attachments in chat

---

### Phase 8: Polish & Deployment (Depends on All)
**Components:**
- Firebase Hosting configuration
- Build optimization (Vite)
- Environment-based config (dev/prod)
- Performance monitoring
- Error tracking

**Rationale:** Final phase integrates everything and makes it production-ready.

**Deliverable:** Live production app on Firebase Hosting

---

## Build Order Dependency Graph

```
Phase 1 (Foundation)
    ├──► Phase 2 (Auth) ──────┐
    │         │                │
    │         └──► Phase 3 (Database)
    │                   │
    │                   ├──► Phase 4 (Chat UI) ──┐
    │                   │                        │
    │                   └──► Phase 5 (Functions) ┘
    │                             │
    └───────────────────────────► Phase 6 (AI Integration)
                                  │
    Phase 7 (File Upload) ◄───────┤
         │                        │
         └───────► Phase 8 (Deployment)
```

### Parallelization Opportunities

- **Phase 4 and Phase 5** can be built simultaneously (different developers)
- **Phase 7** can start once Phase 2, 3, 4 are done (doesn't need Phase 5, 6)
- **Design/UI work** can happen during any phase

### Critical Path

Phase 1 → Phase 2 → Phase 3 → Phase 5 → Phase 6 (AI working)
- This path delivers the core value proposition (AI chat)
- Phase 4 can be minimal initially (simple input/output)
- Phase 7 (files) can be added later without blocking core functionality

## Patterns to Follow

### Pattern 1: Real-time Listeners Over Polling

**What:** Use Firestore's `onSnapshot()` for live data updates rather than HTTP polling or manual refreshes.

**When:** Any time you need to display chat messages, user presence, or other frequently-changing data.

**Why:**
- Native Firestore capability, optimized for real-time
- Automatic reconnection on network issues
- Reduces Functions costs (no repeated HTTP calls)
- Better UX (instant updates)

**Example:**
```typescript
// Good: Real-time listener
useEffect(() => {
  const q = query(
    collection(db, 'messages'),
    where('chatId', '==', chatId),
    orderBy('timestamp', 'asc')
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setMessages(messages);
  });

  return () => unsubscribe();
}, [chatId]);

// Bad: Polling
useEffect(() => {
  const interval = setInterval(async () => {
    const snapshot = await getDocs(query(...));
    // manually update state
  }, 1000);
  return () => clearInterval(interval);
}, []);
```

---

### Pattern 2: Client-Direct Storage Uploads

**What:** Upload files directly from frontend to Firebase Storage, not through Functions.

**When:** Any user file upload (images, documents, etc.)

**Why:**
- Avoids Functions payload limits (10MB HTTP, 32MB event)
- Reduces Functions execution time and cost
- Better upload performance (direct to Storage)
- Built-in resumable uploads

**Example:**
```typescript
// Good: Direct upload
const uploadFile = async (file: File, chatId: string) => {
  const storageRef = ref(storage, `chats/${chatId}/files/${file.name}`);
  const uploadTask = uploadBytesResumable(storageRef, file);

  uploadTask.on('state_changed',
    (snapshot) => {
      const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      setUploadProgress(progress);
    },
    (error) => handleError(error),
    async () => {
      const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
      await addDoc(collection(db, 'messages'), {
        chatId,
        type: 'file',
        fileUrl: downloadURL,
        fileName: file.name,
        sender: userId,
        timestamp: serverTimestamp()
      });
    }
  );
};

// Bad: Upload through Function (wastes bandwidth, hits limits)
const uploadFile = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  await fetch('/api/upload', { method: 'POST', body: formData });
};
```

---

### Pattern 3: Functions for AI, Not for CRUD

**What:** Use Firebase Functions only for business logic (AI calls, complex validation), not basic database operations.

**When:**
- ✅ Calling external APIs (OpenAI)
- ✅ Complex multi-step workflows
- ✅ Server-side validation requiring secrets
- ❌ Simple reads/writes to Firestore
- ❌ Basic data transformations

**Why:**
- Frontend SDK can write directly to Firestore (with security rules)
- Functions cost money per invocation
- Adds latency (network hop)
- Security rules handle access control

**Example:**
```typescript
// Good: Direct write for user messages
const sendMessage = async (text: string) => {
  await addDoc(collection(db, 'messages'), {
    chatId,
    text,
    sender: userId,
    timestamp: serverTimestamp()
  });
};

// Good: Function for AI response (needs OpenAI API key)
const getAIResponse = async (message: string) => {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ chatId, message })
  });
  return response.json();
};

// Bad: Function for simple message write
const sendMessage = async (text: string) => {
  await fetch('/api/sendMessage', {
    method: 'POST',
    body: JSON.stringify({ text })
  });
};
```

---

### Pattern 4: Subcollections for Scalability

**What:** Store messages as subcollections under chat documents, not as top-level collections with foreign keys.

**Structure:**
```
chats/{chatId}
  - participants: [userId1, userId2]
  - createdAt: timestamp
  - lastMessage: string
  - lastMessageTime: timestamp

  messages/{messageId}  ← subcollection
    - sender: userId
    - text: string
    - timestamp: timestamp
```

**When:** Chat applications, any parent-child relationships with 1000s of children.

**Why:**
- Easier to query messages for specific chat
- Automatic cleanup (delete chat → delete all messages)
- Better security rules (inherit parent permissions)
- Avoids need for compound indexes on chatId

**Example:**
```typescript
// Good: Subcollection
const messagesRef = collection(db, 'chats', chatId, 'messages');
const q = query(messagesRef, orderBy('timestamp'));

// Bad: Top-level with foreign key
const messagesRef = collection(db, 'messages');
const q = query(messagesRef,
  where('chatId', '==', chatId),  // Requires index
  orderBy('timestamp')
);
```

---

### Pattern 5: Optimistic UI Updates

**What:** Update UI immediately when user sends message, before Firestore confirms write.

**When:** User-initiated actions (send message, like, delete).

**Why:**
- Perceived performance improvement
- Better UX (no loading spinners)
- Real-time listener will overwrite if write fails

**Example:**
```typescript
const sendMessage = async (text: string) => {
  // Optimistic update
  const tempId = `temp-${Date.now()}`;
  setMessages(prev => [...prev, {
    id: tempId,
    text,
    sender: userId,
    timestamp: new Date(),
    pending: true
  }]);

  try {
    // Actual write
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      text,
      sender: userId,
      timestamp: serverTimestamp()
    });
    // Real-time listener will replace temp message with real one
  } catch (error) {
    // Remove optimistic message on failure
    setMessages(prev => prev.filter(m => m.id !== tempId));
    showError('Failed to send message');
  }
};
```

---

### Pattern 6: Environment-Based Firebase Config

**What:** Use different Firebase projects for development and production.

**When:** Always, in any production app.

**Why:**
- Prevents dev data from polluting production
- Safer testing (can't accidentally break prod)
- Different quotas/billing
- Easier debugging

**Example:**
```typescript
// .env.development
VITE_FIREBASE_API_KEY=dev-key-123
VITE_FIREBASE_PROJECT_ID=myapp-dev

// .env.production
VITE_FIREBASE_API_KEY=prod-key-456
VITE_FIREBASE_PROJECT_ID=myapp-prod

// firebase.ts
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  // ...
};
```

---

### Pattern 7: Secure API Keys in Functions

**What:** Store OpenAI API key in Firebase Functions environment config, never in frontend code.

**When:** Any third-party API that requires authentication.

**Why:**
- API keys in frontend code are visible to users (even in compiled bundles)
- Prevents unauthorized usage/billing
- Centralized key rotation

**Example:**
```bash
# Set secret in Firebase
firebase functions:secrets:set OPENAI_API_KEY

# Access in Function
import { defineString } from 'firebase-functions/params';
const openaiKey = defineString('OPENAI_API_KEY');

export const chat = onRequest(async (req, res) => {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    headers: { 'Authorization': `Bearer ${openaiKey.value()}` }
  });
  // ...
});
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Reading Entire Collection

**What:** Querying all documents in a collection without limits or filtering.

**Why Bad:**
- Expensive (billed per document read)
- Slow (network transfer)
- Doesn't scale (what if there are 1M messages?)
- Unnecessary (UI can't show 1M messages anyway)

**Instead:**
```typescript
// Bad
const snapshot = await getDocs(collection(db, 'messages'));
// Reads ALL messages in database

// Good: Limit and filter
const q = query(
  collection(db, 'chats', chatId, 'messages'),
  orderBy('timestamp', 'desc'),
  limit(50)  // Only show last 50 messages
);
const snapshot = await getDocs(q);
```

---

### Anti-Pattern 2: Chatbot Extensions (PaLM API)

**What:** Using Firebase's pre-built chatbot extensions with PaLM API.

**Why Bad (for 2026):**
- PaLM API is outdated (replaced by Gemini)
- Less control over prompts and behavior
- Vendor lock-in to Google's models
- Project specifically requires OpenAI integration

**Instead:**
Build custom Firebase Function that calls OpenAI API directly (as described in Pattern 3).

---

### Anti-Pattern 3: Storing Tokens in LocalStorage

**What:** Manually storing Firebase Auth tokens in localStorage.

**Why Bad:**
- Firebase SDK handles this automatically
- Easy to get wrong (expiration, refresh)
- Security risk (XSS attacks can steal tokens)
- Duplicate token management logic

**Instead:**
```typescript
// Bad
localStorage.setItem('token', await user.getIdToken());

// Good: Let Firebase SDK manage tokens
import { getAuth, onAuthStateChanged } from 'firebase/auth';

onAuthStateChanged(auth, (user) => {
  if (user) {
    // User is signed in, Firebase SDK handles token automatically
    // Just use user object
  } else {
    // User is signed out
  }
});

// When calling Functions, SDK auto-includes token
const token = await user.getIdToken();
fetch('/api/chat', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

---

### Anti-Pattern 4: N+1 Queries

**What:** Making separate database reads for each item in a list.

**Why Bad:**
- Expensive (N queries instead of 1)
- Slow (sequential network requests)
- Hits Firestore rate limits

**Instead:**
```typescript
// Bad: N+1 query for user names
const messages = await getDocs(messagesQuery);
const messagesWithUsers = await Promise.all(
  messages.docs.map(async (doc) => {
    const userData = await getDoc(doc(db, 'users', doc.data().senderId));
    return { ...doc.data(), userName: userData.data().name };
  })
);

// Good: Denormalize data
// Store sender name in message document
await addDoc(collection(db, 'messages'), {
  text: 'Hello',
  senderId: userId,
  senderName: user.displayName,  // Denormalized
  timestamp: serverTimestamp()
});
```

---

### Anti-Pattern 5: Ignoring Offline Persistence

**What:** Not handling offline scenarios in UI.

**Why Bad:**
- Poor UX when network fails
- Firestore has built-in offline support
- Users expect apps to work on flaky connections

**Instead:**
```typescript
// Enable offline persistence
import { enableIndexedDbPersistence } from 'firebase/firestore';

enableIndexedDbPersistence(db)
  .catch((err) => {
    if (err.code === 'failed-precondition') {
      // Multiple tabs open
    } else if (err.code === 'unimplemented') {
      // Browser doesn't support
    }
  });

// Firestore will automatically:
// - Cache reads for offline access
// - Queue writes when offline
// - Sync when back online
```

---

### Anti-Pattern 6: Not Using Server Timestamps

**What:** Using client-side `new Date()` for timestamps.

**Why Bad:**
- Client clocks can be wrong (timezone, user manipulation)
- Inconsistent ordering across clients
- Security risk (user can fake timestamps)

**Instead:**
```typescript
import { serverTimestamp } from 'firebase/firestore';

// Bad
await addDoc(collection(db, 'messages'), {
  text: 'Hello',
  timestamp: new Date()  // Client time, unreliable
});

// Good
await addDoc(collection(db, 'messages'), {
  text: 'Hello',
  timestamp: serverTimestamp()  // Server time, consistent
});
```

---

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|--------------|--------------|-------------|
| **Firestore Reads** | Direct real-time listeners fine | Consider pagination (limit 50 messages), load older messages on demand | Implement virtual scrolling, aggressive pagination, cache messages locally |
| **Firestore Writes** | No issues | Avoid monotonic document IDs, ramp up traffic gradually (500/50/5 rule) | Shard counters, use distributed document IDs, consider partitioning large chats |
| **Storage Costs** | Denormalization acceptable | Monitor denormalized data size, consider user avatars in Storage vs Firestore | Normalize where possible, use CDN for static assets, compress images |
| **Functions Costs** | All AI calls through Functions fine | Cache common AI responses in Firestore, implement rate limiting per user | Consider dedicated AI backend (Cloud Run, GCP), batch requests, use cheaper models for simple queries |
| **OpenAI Costs** | Full conversation history in prompts | Truncate history to last 10-20 messages, summarize older context | Implement conversation summarization, use cheaper models (GPT-3.5) for follow-ups, cache responses |
| **Concurrent Connections** | Firestore handles easily | No changes needed (Firestore scales automatically) | Monitor quotas, consider Cloud Firestore Native mode limits (1M concurrent) |
| **Auth** | Google OAuth only is fine | Consider email/password as backup auth method | Add multiple providers, implement rate limiting on signups |
| **Hosting** | Firebase Hosting default CDN fine | Enable compression, optimize bundle size (code splitting) | Consider multi-region hosting, implement service worker for caching |

### Key Scaling Triggers

**At 1K daily active users:**
- Start monitoring Firestore costs
- Implement basic message pagination
- Set up Firebase Performance Monitoring

**At 10K daily active users:**
- Optimize OpenAI prompt lengths
- Implement user-based rate limiting
- Consider message retention policies (auto-delete messages older than 90 days)

**At 100K+ daily active users:**
- Evaluate moving AI backend to Cloud Run (more control over costs)
- Implement aggressive caching (Redis for session data)
- Consider database sharding by user segments
- Set up cost alerts and budget caps

### Performance Optimization Checklist

- [ ] Enable Firestore offline persistence for web
- [ ] Implement lazy loading for message history
- [ ] Use Vite code splitting for route-based chunks
- [ ] Compress and resize images before Storage upload
- [ ] Set up Firebase Performance Monitoring
- [ ] Implement streaming for AI responses (perceived performance)
- [ ] Cache static assets aggressively (service worker)
- [ ] Optimize Firestore security rules (avoid `get()` calls in rules)

---

## Technology-Specific Notes

### Vite + React

**Build Configuration:**
- Output directory: `dist` (not `build`)
- Set `base` in vite.config.ts for proper routing in Firebase Hosting
- Use environment variables: `import.meta.env.VITE_*`

**Code Splitting:**
```typescript
// Lazy load routes
const Chat = lazy(() => import('./pages/Chat'));
const Settings = lazy(() => import('./pages/Settings'));

<Suspense fallback={<Loading />}>
  <Routes>
    <Route path="/chat" element={<Chat />} />
    <Route path="/settings" element={<Settings />} />
  </Routes>
</Suspense>
```

---

### Tailwind CSS

**Firebase-Specific Considerations:**
- No impact on architecture
- Ensure purge is configured to remove unused styles
- Consider component library (DaisyUI, shadcn/ui) for chat UI components

---

### Firebase Functions (Node.js)

**Runtime:** Use Node.js 18+ (current Firebase default as of 2026)

**Structure:**
```
functions/
  src/
    index.ts          // Export all functions
    chat/
      handler.ts      // Chat endpoint logic
      openai.ts       // OpenAI integration
    middleware/
      auth.ts         // Token validation
  package.json
  tsconfig.json
```

**Deployment:**
```bash
firebase deploy --only functions
```

---

### Security Rules Examples

**Firestore Rules:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper function
    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return request.auth.uid == userId;
    }

    // Chats collection
    match /chats/{chatId} {
      allow read: if isSignedIn() &&
                     request.auth.uid in resource.data.participants;
      allow create: if isSignedIn() &&
                       request.auth.uid in request.resource.data.participants;
      allow update: if isSignedIn() &&
                       request.auth.uid in resource.data.participants;

      // Messages subcollection
      match /messages/{messageId} {
        allow read: if isSignedIn();
        allow create: if isSignedIn() &&
                         request.resource.data.sender == request.auth.uid;
        allow update, delete: if isSignedIn() &&
                                 resource.data.sender == request.auth.uid;
      }
    }

    // Users collection
    match /users/{userId} {
      allow read: if isSignedIn();
      allow write: if isOwner(userId);
    }
  }
}
```

**Storage Rules:**
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /chats/{chatId}/files/{fileName} {
      // Only authenticated users can upload
      allow write: if request.auth != null &&
                      request.resource.size < 10 * 1024 * 1024;  // 10MB limit

      // Anyone in the chat can read
      allow read: if request.auth != null;
    }
  }
}
```

---

## Integration Points Summary

| Integration | How Connected | Data Format | Frequency |
|-------------|--------------|-------------|-----------|
| React ↔ Firebase Auth | SDK (`firebase/auth`) | User object, tokens | On login, token refresh |
| React ↔ Firestore | SDK (`firebase/firestore`) | JSON documents | Real-time (onSnapshot) |
| React ↔ Storage | SDK (`firebase/storage`) | Blob/File objects | On upload |
| React ↔ Functions | HTTP (fetch) | JSON (request/response) | Per AI message |
| Functions ↔ OpenAI | HTTPS (fetch) | JSON (OpenAI format) | Per AI request |
| Functions ↔ Firestore | Admin SDK | JSON documents | Per AI response write |
| Functions ↔ Auth | Admin SDK | Token validation | Per Function call |

---

## Sources

### Official Documentation
- [Firebase Firestore AI Chatbot Solution](https://firebase.google.com/docs/firestore/solutions/ai-chatbot)
- [Firebase Authentication - Google Sign-In](https://firebase.google.com/docs/auth/web/google-signin)
- [Firestore Data Structure Best Practices](https://firebase.google.com/docs/firestore/manage-data/structure-data)
- [Cloud Storage for Firebase](https://firebase.google.com/docs/storage)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

### Architecture & Patterns
- [React Stack Patterns 2026](https://www.patterns.dev/react/react-2026/)
- [AI UI Patterns](https://www.patterns.dev/react/ai-ui-patterns/)
- [Medium: Mastering Firebase Cloud Functions and OpenAI in React](https://medium.com/firebase-developers/mastering-firebase-cloud-functions-and-openai-in-a-react-app-a-step-by-step-guide-1dfa58176009)
- [Medium: Integrating OpenAI with Firebase Functions](https://medium.com/@qandil.tariq11/integrating-openai-with-firebase-functions-a-practical-guide-for-android-and-cross-platform-4d456dff9d84)

### Data Structure
- [Medium: Cloud Firestore DB Structure for Chat](https://medium.com/@henryifebunandu/cloud-firestore-db-structure-for-your-chat-application-64ec77a9f9c0)
- [Firestore Query Performance Best Practices](https://estuary.dev/blog/firestore-query-best-practices/)
- [C# Corner: Chat App Data Structure](https://www.c-sharpcorner.com/article/chat-app-data-structure-in-firebase-firestore/)

### Component Structure
- [GitHub: React Firebase Chat Examples](https://github.com/safak/react-firebase-chat)
- [Fireship: React Firebase Chat Tutorial](https://fireship.io/lessons/react-firebase-chat-app-tutorial/)
- [GeeksforGeeks: React Hooks Chat Application](https://www.geeksforgeeks.org/reactjs/chat-application-using-react-hooks-and-firebase/)

### UI Components
- [GitHub: LlamaIndex Chat UI](https://github.com/run-llama/chat-ui)
- [Stream Chat React SDK](https://getstream.io/chat/sdk/react/)
- [GitHub: React Chat Bubble](https://github.com/sabinbajracharya/react-chat-bubble)

### Deployment
- [Medium: Vite + Firebase Deployment](https://medium.com/@rajdeepmallick999/vite-firebase-how-to-deploy-react-app-5e5090730147)
- [Medium: Deploying React-Vite to Firebase](https://medium.com/@adeyemimuaz1/deploying-react-vite-apps-to-firebase-a-step-by-step-guide-93883fa2760b)
- [FreeCodeCamp: Deploy React with Firebase](https://www.freecodecamp.org/news/how-to-deploy-a-react-app-with-firebase/)

### Storage & File Uploads
- [LogRocket: Firebase Cloud Storage with React](https://blog.logrocket.com/firebase-cloud-storage-firebase-v9-react/)
- [Medium: Chat Attachments with Firebase Storage](https://medium.com/@adityadroid/60-days-of-flutter-building-a-messenger-day-36-38-chat-attachments-seamlessly-upload-and-8d334a4e52b5)
- [DEV: Firebase Storage Guide](https://dev.to/this-is-learning/firebase-storage-your-file-upload-superhero-81o)
