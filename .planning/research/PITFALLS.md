# Domain Pitfalls

**Domain:** WebChat Application with Firebase & OpenAI
**Researched:** 2026-02-06
**Target Audience:** Beginners learning React/Firebase

## Critical Pitfalls

Mistakes that cause rewrites, security breaches, or major production issues.

### Pitfall 1: Test Mode Security Rules in Production

**What goes wrong:** Firebase's "test mode" makes all data publicly accessible for 30 days to facilitate rapid development. Deploying with test mode rules or overly permissive security rules exposes all user data—messages, credentials, files—to anyone who guesses your project ID.

**Why it happens:** Beginners start with test mode for convenience and forget to implement proper security rules before deployment. The 30-day window creates false confidence.

**Consequences:**
- January 2026: Chat & Ask AI app exposed hundreds of millions of private messages due to Firebase misconfiguration
- Complete data breach—all messages, user info, and uploaded files become public
- Regulatory violations (GDPR, privacy laws)
- Reputation damage and loss of user trust

**Prevention:**
- **Phase 1 (Setup):** Initialize Firebase Security Rules to deny all access by default
- **Phase 1 (Setup):** Set up separate Firebase projects for dev, staging, and production
- **Phase 2 (Auth):** Write authentication-based rules immediately after implementing auth
- **Phase 3 (Chat):** Implement message ownership rules (users can only read/write their own conversations)
- **Phase 4 (Files):** Add file upload rules with size/type validation
- Never merge to production without testing rules in staging first

**Detection:**
- Firebase Console shows warning banners for insecure rules
- Unit test your security rules with Firebase Local Emulator Suite
- Add security rule tests to CI pipeline before any deployment
- Run `firebase.google.com/docs/rules/insecure-rules` audit regularly

**Phase mapping:**
- Phase 1: Basic deny-all rules
- Phase 2: Authentication-based rules
- Phase 3: Message ownership and read/write permissions
- Phase 4: File upload validation rules

### Pitfall 2: Firestore Real-time Listener Memory Leaks

**What goes wrong:** Every `onSnapshot()` listener creates a persistent connection to Firestore. Without proper cleanup, listeners continue running even after component unmount, causing memory leaks, browser tab crashes, and unnecessary Firebase billing.

**Why it happens:** Beginners don't understand React's `useEffect` cleanup pattern or forget to call the `unsubscribe()` function returned by `onSnapshot()`.

**Consequences:**
- Browser tabs crash with 10-15+ active listeners
- Exponentially growing memory usage
- Unnecessary Firestore read charges (billing continues even when user navigates away)
- App performance degradation and freezing

**Prevention:**
```javascript
// CORRECT: Always unsubscribe in useEffect cleanup
useEffect(() => {
  const unsubscribe = onSnapshot(
    collection(db, "messages"),
    (snapshot) => {
      // Handle updates
    }
  );

  // Critical: return cleanup function
  return () => {
    unsubscribe();
  };
}, []);

// WRONG: No cleanup
useEffect(() => {
  onSnapshot(collection(db, "messages"), (snapshot) => {
    // This listener never stops!
  });
}, []); // Memory leak!
```

**Detection:**
- Monitor browser DevTools Memory tab—look for growing heap size
- Check Firebase Console for unexpectedly high read counts
- Test: Navigate away from component, check if listener still fires
- Add listener tracking in development (console.log on subscribe/unsubscribe)

**Phase mapping:**
- Phase 2: Implement proper listener cleanup from the start
- Phase 5: Audit all listeners during performance optimization

### Pitfall 3: Firebase Functions Cold Start + OpenAI API Timeouts

**What goes wrong:** Firebase Functions (1st gen) timeout after 60 seconds by default. OpenAI API calls can take longer, especially with streaming responses. Cold starts add 900-4000ms latency. Combining both causes >90% failure rates for chat features.

**Why it happens:** Beginners don't account for cold start latency or understand Firebase Functions timeout limits. They deploy 1st gen functions without realizing 2nd gen exists.

**Consequences:**
- Chat messages fail to send
- User frustration and app appears "broken"
- Wasted Firebase Functions invocations (you pay for failed attempts)
- High failure rates (>90% reported from Firebase Functions to OpenAI)

**Prevention:**
- **Use Firebase Functions v2** (Google Cloud Run-based, better performance, configurable timeouts)
- Set minimum instances for latency-sensitive functions (reduces cold starts)
- Implement streaming with proper timeout configuration:
```javascript
// functions/index.js (v2)
const { onRequest } = require("firebase-functions/v2/https");

exports.chat = onRequest({
  timeoutSeconds: 300, // 5 minutes for streaming responses
  minInstances: 1,     // Keep warm instance
}, async (req, res) => {
  // OpenAI streaming implementation
});
```
- Add retry logic with exponential backoff for transient failures
- Consider hosting alternative: Firebase Hosting doesn't support SSE/streaming; use Cloud Run directly if needed

**Detection:**
- Firebase Console shows timeout errors in function logs
- Monitor function execution duration graphs
- Alert on >10% error rate
- Test with real OpenAI API calls in staging

**Phase mapping:**
- Phase 1: Choose Functions v2 from the start
- Phase 3: Configure streaming endpoints with proper timeouts
- Phase 4: Set minimum instances before production launch

### Pitfall 4: Client-Side Timestamps Causing Message Ordering Issues

**What goes wrong:** Using `new Date()` or `Date.now()` on the client creates timestamps based on user device time. Users with incorrect device clocks cause messages to appear out of order or in the future/past.

**Why it happens:** Beginners don't realize device clocks are unreliable and use client-side timestamps for simplicity.

**Consequences:**
- Chat messages appear in wrong order (destroys conversation flow)
- Messages from different users interleave incorrectly
- Pagination breaks (cursors based on wrong timestamps)
- User confusion ("Why did my message appear above the previous one?")

**Prevention:**
```javascript
// CORRECT: Use server timestamp
import { serverTimestamp } from "firebase/firestore";

await addDoc(collection(db, "messages"), {
  text: message,
  userId: currentUser.uid,
  createdAt: serverTimestamp(), // Firestore server sets this
});

// WRONG: Client timestamp
await addDoc(collection(db, "messages"), {
  text: message,
  userId: currentUser.uid,
  createdAt: new Date(), // User's device clock (unreliable!)
});
```
- Always use `serverTimestamp()` for authoritative ordering
- Only use client timestamps for optimistic UI updates (override with server timestamp when confirmed)

**Detection:**
- User reports of "messages out of order"
- Check Firestore documents—look for timestamps in the future or distant past
- Test with device in different timezones and incorrect clock settings

**Phase mapping:**
- Phase 2: Use serverTimestamp() from first message implementation
- Phase 3: Add optimistic UI with client timestamp + server confirmation pattern

### Pitfall 5: Storing Chat History in Single Document (1MB Limit)

**What goes wrong:** Beginners store entire chat history as an array in a single Firestore document. Firestore documents have a 1MB limit and ~20,000 field limit. Long conversations exceed these limits and writes fail silently.

**Why it happens:** SQL mindset ("store related data together") or misunderstanding Firestore's document model.

**Consequences:**
- Chat breaks after ~1000-2000 messages (depending on message size)
- Silent failures—app appears to work but messages don't save
- Cannot load message history (too large to fetch)
- Impossible to paginate or implement infinite scroll

**Prevention:**
- **Use subcollections** for messages:
```
/conversations/{conversationId}           (metadata only)
/conversations/{conversationId}/messages/{messageId}  (individual messages)
```
- Keep parent document small (metadata: participants, last message, unread count)
- Never use arrays for unbounded data (messages, logs, history)
- Design with pagination from the start

**Detection:**
- Monitor document size in Firebase Console
- Add validation: reject messages when conversation document >500KB
- Log errors when writes fail
- Test with >10,000 messages in development

**Phase mapping:**
- Phase 1: Design correct data structure (subcollections) from the start
- Phase 3: Implement pagination/infinite scroll to handle large message lists

## Moderate Pitfalls

Mistakes that cause delays, technical debt, or cost overruns.

### Pitfall 6: Overusing Real-time Listeners (Cost Explosion)

**What goes wrong:** Attaching `onSnapshot()` listeners to every component and collection causes excessive Firestore reads. Each listener fires on every change, and you pay for every document read. Chat apps with high activity can rack up thousands of dollars in unexpected charges.

**Why it happens:** Beginners think "real-time is better" and use listeners everywhere instead of `.get()` for static data. They don't understand Firestore pricing (operations-based, not query-based).

**Consequences:**
- 90% cost reduction possible by optimizing listeners (real case study)
- $1000s/month bills for small apps
- Non-linear cost scaling (40% savings by moving high-frequency updates to Realtime Database)

**Prevention:**
- Use `.get()` for one-time reads (user profile, settings, static content)
- Reserve `onSnapshot()` for truly real-time data (active conversation messages)
- Implement pagination limits (don't listen to entire message history, only recent 50)
- Use Realtime Database for presence/typing indicators (cheaper for high-frequency updates)
- Set up billing alerts at 50%, 75%, 100% of expected monthly spend
```javascript
// GOOD: Listen to recent messages only
const messagesQuery = query(
  collection(db, "messages"),
  orderBy("createdAt", "desc"),
  limit(50) // Only 50 recent messages
);
const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
  // Updates only for recent messages
});

// BAD: Listen to entire collection
const unsubscribe = onSnapshot(
  collection(db, "messages"), // ALL messages, no limit!
  (snapshot) => {
    // Expensive! Fires on every message in database
  }
);
```

**Detection:**
- Firebase Console shows spike in document reads
- Billing alerts trigger
- Monitor reads-per-session metric
- Instrument listener counts in analytics

**Phase mapping:**
- Phase 2: Implement query limits on all listeners
- Phase 4: Add analytics for reads-per-session
- Phase 5: Audit and optimize listener usage before launch

### Pitfall 7: Not Validating File Upload Size and Type

**What goes wrong:** Without validation, users can upload gigabytes of data, executable files, or malicious content. Storage costs explode, security vulnerabilities emerge, and your app becomes a malware distribution platform.

**Why it happens:** Beginners implement basic file upload without considering security or cost implications.

**Consequences:**
- Storage cost explosion (GBs of uploaded files)
- Security vulnerabilities (users upload .exe, .php, malicious files)
- Quota exhaustion on Spark plan
- Legal liability for hosting malware or illegal content

**Prevention:**
- Validate file size and type in **both** client and server:
```javascript
// Client-side validation (UX)
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

if (file.size > MAX_FILE_SIZE) {
  alert("File too large");
  return;
}
if (!ALLOWED_TYPES.includes(file.type)) {
  alert("File type not allowed");
  return;
}

// Server-side validation (Security Rules)
// storage.rules
match /uploads/{userId}/{fileName} {
  allow write: if request.auth != null
    && request.auth.uid == userId
    && request.resource.size < 10 * 1024 * 1024
    && request.resource.contentType.matches('image/.*');
}
```
- Denylist dangerous extensions: .exe, .dll, .bat, .apk, .ipa, .php, .sh
- Firebase automatically blocks executables on Spark plan, but not on Blaze
- Implement virus scanning for user uploads (Cloud Functions + VirusTotal API)

**Detection:**
- Monitor storage bucket size in Firebase Console
- Alert on files >50MB
- Log rejected uploads for suspicious activity
- Review uploaded file types weekly

**Phase mapping:**
- Phase 4: Implement file upload with validation from the start
- Phase 5: Add virus scanning before production launch

### Pitfall 8: Missing Firebase App Check (Bot/Abuse Protection)

**What goes wrong:** Without App Check, anyone can call your Firebase backend (Firestore, Functions, Storage) from any client—not just your app. Bots can spam your database, exhaust quotas, or run up your bill.

**Why it happens:** Beginners don't know App Check exists or think security rules are sufficient.

**Consequences:**
- Bots spam your chat (fake messages, abuse)
- API quota exhaustion
- Billing abuse (automated calls to expensive Functions)
- Cannot distinguish legitimate traffic from attacks

**Prevention:**
- Enable Firebase App Check for **every service** (Firestore, Functions, Storage)
- Use reCAPTCHA Enterprise for web (free tier: 10K assessments/month)
- Use DeviceCheck (iOS) and Play Integrity (Android) for mobile
```javascript
// Initialize App Check
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider('your-recaptcha-site-key'),
  isTokenAutoRefreshEnabled: true
});
```
- Enforce App Check in security rules:
```
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.app.token != null; // Require App Check
    }
  }
}
```

**Detection:**
- Monitor Firebase Console for unauthorized access patterns
- Track API calls by app token vs. non-App Check calls
- Alert on traffic spikes from unknown sources

**Phase mapping:**
- Phase 2: Enable App Check after authentication implementation
- Phase 5: Audit and enforce App Check on all services before launch

### Pitfall 9: Hardcoded Firebase Config and API Keys in Frontend

**What goes wrong:** Beginners commit `firebaseConfig` and OpenAI API keys to Git repos, exposing them publicly. Attackers scrape GitHub for API keys and abuse them.

**Why it happens:** Misunderstanding that Firebase config is "public" (safe to expose) vs. API keys (secret).

**Consequences:**
- OpenAI API key theft → $1000s in fraudulent charges
- Firebase project abuse
- Need to rotate all keys and redeploy
- Potential data breach if attacker gains access

**Prevention:**
- **Firebase config is public** (safe in frontend): apiKey, authDomain, projectId, etc.
- **OpenAI API key is SECRET** (NEVER in frontend):
```javascript
// WRONG: OpenAI key in frontend
const openai = new OpenAI({
  apiKey: "sk-..." // Exposed to all users!
});

// CORRECT: OpenAI key in Cloud Functions
// functions/index.js
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY // Server-side only
});
```
- Use Google Cloud Secret Manager for sensitive keys
- Never commit `.env` files to Git (add to `.gitignore`)
- Use separate API keys for dev/staging/production
- Rotate keys if accidentally exposed (GitHub secret scanning alerts)

**Detection:**
- GitHub secret scanning alerts
- Unexpected OpenAI API usage
- Monitor Firebase projects for unauthorized access
- Use git-secrets or truffleHog to scan repos

**Phase mapping:**
- Phase 1: Set up Secret Manager and environment variables correctly
- Phase 3: Store OpenAI key in Functions, never frontend
- Phase 5: Audit for exposed secrets before launch

### Pitfall 10: React Context Performance Issues with Auth State

**What goes wrong:** Wrapping the entire app in an AuthContext that updates on every auth state change causes the entire component tree to re-render. Adding fetched chat data to Context compounds the problem.

**Why it happens:** Beginners treat Context as a "global store" without understanding React's re-render behavior. Every context value change triggers re-render of all consumers.

**Consequences:**
- Entire app re-renders on auth state change
- Laggy UI, poor performance
- Chat list re-renders when only active conversation changes
- Wasted renders for components that don't need auth state

**Prevention:**
- Split Context by concern (AuthContext, ChatContext separate)
- Only put minimal data in Context (user ID, not entire user object)
- Use Context for "dependency injection" patterns, not data storage
- Fetch data locally in components that need it:
```javascript
// GOOD: Minimal AuthContext
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Only render children after auth state loaded (prevents flicker)
  if (loading) return <LoadingSpinner />;

  return (
    <AuthContext.Provider value={{ user }}>
      {children}
    </AuthContext.Provider>
  );
}

// BAD: Fetched data in Context
const ChatContext = createContext();

export function ChatProvider({ children }) {
  const [messages, setMessages] = useState([]); // DON'T DO THIS
  // Causes massive re-renders when messages update
}
```

**Detection:**
- Use React DevTools Profiler to identify re-render cascades
- Monitor component render counts
- User reports of laggy UI

**Phase mapping:**
- Phase 2: Implement minimal AuthContext (user ID only)
- Phase 3: Fetch chat data locally in conversation components, not Context
- Phase 5: Performance audit before launch

### Pitfall 11: Pagination Cursor Mistakes

**What goes wrong:** Incorrect `startAfter()` usage, mismatched `orderBy()` fields, or using field values instead of document snapshots causes duplicate messages, missing messages, or broken infinite scroll.

**Why it happens:** Firestore cursor pagination is subtle. Beginners don't read the docs carefully or test edge cases.

**Consequences:**
- Duplicate messages in chat history
- Missing messages (gaps in conversation)
- Pagination breaks when field values aren't unique
- Infinite scroll loads wrong data

**Prevention:**
- Use document snapshots as cursors (not field values):
```javascript
// CORRECT: Document snapshot cursor
const firstQuery = query(
  collection(db, "messages"),
  orderBy("createdAt", "desc"),
  limit(20)
);
const firstSnapshot = await getDocs(firstQuery);
const lastVisible = firstSnapshot.docs[firstSnapshot.docs.length - 1];

// Next page
const nextQuery = query(
  collection(db, "messages"),
  orderBy("createdAt", "desc"),
  startAfter(lastVisible), // Use document snapshot
  limit(20)
);

// WRONG: Field value cursor (risks duplicates/gaps)
const nextQuery = query(
  collection(db, "messages"),
  orderBy("createdAt", "desc"),
  startAfter(lastTimestamp), // Just the timestamp value
  limit(20)
);
```
- Match `orderBy()` and `startAfter()` fields exactly
- Ensure ordered field is unique (use composite index if needed)
- Store cursor as ref (not state) to prevent re-renders

**Detection:**
- Test with >100 messages, paginate through all
- Look for duplicate messages or gaps
- Check console for Firestore errors
- Test with non-unique timestamp values

**Phase mapping:**
- Phase 3: Implement pagination with document snapshot cursors from the start
- Phase 5: Load test with 10,000+ messages

### Pitfall 12: Secrets Management with functions.config() (Deprecated)

**What goes wrong:** Using `functions.config()` for secrets is deprecated and will be removed. Functions fail silently when secrets are deleted, and beginners forget to redeploy after updating secrets.

**Why it happens:** Outdated tutorials still recommend `functions.config()`. Beginners don't read deprecation warnings.

**Consequences:**
- Functions break when `functions.config()` is removed
- Silent failures when secrets are deleted
- Secrets not updated because deploy was forgotten
- Cost issues (cold starts read secrets, can exceed free tier)

**Prevention:**
- Use Google Cloud Secret Manager (current best practice):
```javascript
// functions/index.js
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

const openaiKey = defineSecret("OPENAI_API_KEY");

exports.chat = onRequest(
  { secrets: [openaiKey] }, // Array of secret names
  async (req, res) => {
    const apiKey = openaiKey.value(); // Call .value() at runtime
    // Use apiKey
  }
);
```
- Deploy secrets: `firebase functions:secrets:set OPENAI_API_KEY`
- **Redeploy functions after updating secrets** (critical!)
- Never duplicate secrets in `.env` and Secret Manager
- Call `.value()` at runtime, not during deployment

**Detection:**
- Check for deprecation warnings in function logs
- Test secret rotation (update secret, verify function uses new value)
- Monitor Secret Manager API usage (watch for free tier limit)

**Phase mapping:**
- Phase 1: Set up Secret Manager from the start
- Phase 3: Store OpenAI key as secret
- Phase 5: Audit all secrets before launch

## Minor Pitfalls

Mistakes that cause annoyance but are fixable.

### Pitfall 13: Missing Loading States (UI Flicker)

**What goes wrong:** App shows "not logged in" screen for a moment while Firebase checks auth state, then flickers to "logged in" screen. Users see empty chat list before messages load.

**Why it happens:** React renders before Firebase auth/data loads. Beginners don't handle loading states.

**Consequences:**
- Poor UX (flashing screens)
- Users confused about auth state
- Content layout shift (CLS, bad for SEO)

**Prevention:**
```javascript
// Show loading spinner until auth state is determined
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false); // Auth state now known
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return <LoadingSpinner />; // Don't render app until ready
  }

  return (
    <AuthContext.Provider value={{ user }}>
      {children}
    </AuthContext.Provider>
  );
}
```

**Detection:**
- Visual inspection during development
- Test with slow network throttling
- Monitor Cumulative Layout Shift (CLS) metric

**Phase mapping:**
- Phase 2: Add loading states for auth
- Phase 3: Add loading states for message fetching

### Pitfall 14: Not Using Firebase Emulator Suite

**What goes wrong:** Testing directly against production Firestore/Functions costs money, risks production data corruption, and slows development (no offline work).

**Why it happens:** Beginners don't know emulators exist or think setup is too hard.

**Consequences:**
- Accidental production data changes during development
- Development blocked without internet
- Firebase costs during testing
- Slower test cycles (network latency)

**Prevention:**
- Install Firebase Emulator Suite: `firebase init emulators`
- Run emulators during development: `firebase emulators:start`
- Configure app to use emulators in dev:
```javascript
// firebaseConfig.js
import { connectAuthEmulator } from "firebase/auth";
import { connectFirestoreEmulator } from "firebase/firestore";
import { connectFunctionsEmulator } from "firebase/functions";
import { connectStorageEmulator } from "firebase/storage";

if (process.env.NODE_ENV === 'development') {
  connectAuthEmulator(auth, "http://localhost:9099");
  connectFirestoreEmulator(db, "localhost", 8080);
  connectFunctionsEmulator(functions, "localhost", 5001);
  connectStorageEmulator(storage, "localhost", 9199);
}
```
- Write security rule tests that run in emulator
- Add to CI pipeline

**Detection:**
- Check Firebase Console for unexpected dev traffic
- Monitor unexpected Firebase costs

**Phase mapping:**
- Phase 1: Set up emulators during initial Firebase setup

### Pitfall 15: Combining Snapshot Listeners with Pagination (Real-time Pagination Issues)

**What goes wrong:** Setting up real-time listeners (`onSnapshot()`) with pagination cursors (`startAfter`/`endAt`) is tricky. New messages can appear on wrong pages or cause page boundary shifts.

**Why it happens:** Firestore doesn't have built-in "real-time pagination." Developers try to combine features without understanding the complexity.

**Consequences:**
- New messages appear on wrong page
- Page boundaries shift unexpectedly
- Infinite scroll breaks when new message arrives
- Duplicate messages across pages

**Prevention:**
- Use **two separate queries** for real-time pagination:
  1. Bounded query for current page (with cursors)
  2. Separate listener for new messages beyond current page
- Alternatively, use `.get()` for pagination and `onSnapshot()` only for the active/latest page
- Consider implementing "Load new messages" button instead of automatic real-time updates for paginated views

**Detection:**
- Test: Send message while viewing page 2+, verify it doesn't appear on wrong page
- Monitor for duplicate message reports

**Phase mapping:**
- Phase 3: Design pagination strategy carefully
- Phase 5: Test real-time pagination edge cases

### Pitfall 16: Not Implementing Retry Logic for Functions

**What goes wrong:** Transient network errors or OpenAI API rate limits cause chat messages to fail. Without retry logic, users see "Message failed" and must manually retry.

**Why it happens:** Beginners assume APIs always succeed on first try.

**Consequences:**
- Poor UX (users must manually retry)
- Higher perceived failure rate
- Lost messages

**Prevention:**
- Implement exponential backoff retry:
```javascript
// functions/index.js
async function callOpenAIWithRetry(prompt, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [{ role: "user", content: prompt }],
      });
      return response;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```
- Handle rate limits specifically (429 errors)
- Show retry indicator in UI

**Detection:**
- Monitor function error rates
- User reports of failed messages

**Phase mapping:**
- Phase 3: Add retry logic to Functions from the start

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation | Complexity |
|-------------|---------------|------------|------------|
| **Phase 1: Setup** | Test mode security rules deployed | Initialize with deny-all rules, set up dev/staging/prod projects | Critical |
| **Phase 1: Setup** | Using functions.config() | Use Secret Manager from the start | Moderate |
| **Phase 1: Setup** | Skipping emulator setup | Initialize emulators before writing code | Minor |
| **Phase 2: Authentication** | Missing App Check | Enable App Check immediately after auth | Moderate |
| **Phase 2: Authentication** | Auth context causes re-render cascades | Minimal context, loading states, split by concern | Moderate |
| **Phase 2: Authentication** | UI flicker during auth check | Don't render app until auth state loaded | Minor |
| **Phase 3: Chat/Firestore** | Listener memory leaks | Implement cleanup from first listener | Critical |
| **Phase 3: Chat/Firestore** | Client-side timestamps | Use serverTimestamp() exclusively | Critical |
| **Phase 3: Chat/Firestore** | Single document for messages | Design with subcollections from the start | Critical |
| **Phase 3: Chat/Firestore** | Overusing listeners | Use .get() for static data, limit() on listeners | Moderate |
| **Phase 3: Chat/Firestore** | Pagination cursor errors | Use document snapshots, match orderBy/startAfter | Moderate |
| **Phase 3: Chat/Firestore** | Real-time pagination issues | Two queries or load button instead of auto-update | Minor |
| **Phase 3: OpenAI Integration** | Functions timeout | Use v2, set timeoutSeconds, minInstances | Critical |
| **Phase 3: OpenAI Integration** | API key in frontend | Store in Functions + Secret Manager only | Critical |
| **Phase 3: OpenAI Integration** | No retry logic | Exponential backoff for transient errors | Minor |
| **Phase 4: File Upload** | No size/type validation | Client + server validation, denylist executables | Moderate |
| **Phase 4: Streaming** | Firebase Hosting SSE limitation | Use Cloud Run directly or WebSockets | Moderate |
| **Phase 5: RAG/Vector Search** | Wrong distance measure | Test COSINE vs EUCLIDEAN, prefer COSINE | Minor |
| **Phase 5: RAG/Vector Search** | Embedding dimension >2048 | Use dimensionality reduction | Minor |
| **Phase 5: Pre-Launch** | No billing alerts | Set 50%/75%/100% alerts before launch | Moderate |
| **Phase 5: Pre-Launch** | Security rules not tested | Unit test rules, add to CI pipeline | Critical |
| **Phase 5: Pre-Launch** | Exposed secrets in git | Scan with git-secrets, rotate if found | Critical |

## Research Depth Flags

These topics require **phase-specific deeper research** during implementation planning:

### Need Deep Research (High Complexity)
- **Streaming Architecture:** Firebase Hosting doesn't support SSE. Need research on Cloud Run direct deployment, WebSockets alternative, or Firebase Functions workarounds
- **RAG Implementation:** Firestore vector search is new (2024-2025). Need research on embedder selection, chunking strategies, and performance at scale
- **Cost Optimization:** Realtime Database vs Firestore tradeoffs for high-frequency updates. Need research on hybrid approach for presence/typing indicators

### Standard Patterns (Low Risk)
- **Authentication:** Well-documented, official patterns exist
- **Basic CRUD:** Standard Firestore patterns
- **File Upload:** Established Firebase Storage patterns

## Domain Wisdom (2026)

### Recent Developments
- **Firebase Functions v2** is now the recommended approach (Cloud Run-based, better performance)
- **App Check** is critical (recent high-profile data breaches from lack of App Check)
- **Secret Manager** is the new standard (functions.config() deprecated)
- **Firestore Vector Search** is production-ready (2025 launch, 2026 stable)
- **Blaze plan now required** for Cloud Storage (as of Feb 2, 2026)

### Beginner Mental Model Shifts Needed
1. **"Firebase is simple"** → "Firebase makes BASICS simple, but production-ready requires understanding security, costs, and lifecycle management"
2. **"Real-time everywhere"** → "Real-time is expensive; use strategically"
3. **"Firebase handles security"** → "YOU must write security rules; Firebase just enforces them"
4. **"API keys in .env are safe"** → "Frontend .env is public; only Functions can hold secrets"
5. **"Firestore is like SQL"** → "NoSQL requires different data modeling (flat, denormalized, subcollections)"

## Sources

### Security & Configuration
- [Firebase Chat: Pros & Cons](https://www.cometchat.com/blog/firebase-chat-pros-cons)
- [Firebase chat limitations](https://www.cometchat.com/blog/firebase-limitations)
- [Top 10 Mistakes Developers Still Make with Firebase in 2025](https://dev.to/mridudixit15/top-10-mistakes-developers-still-make-with-firebase-in-2025-53ah)
- [Firebase in 2026: Advanced Features, Patterns, and Best Practices](https://medium.com/@alisha00/firebase-in-2026-advanced-features-patterns-and-best-practices-for-scalable-apps-c0cbf084e6a4)
- [Avoid insecure rules | Firebase Security Rules](https://firebase.google.com/docs/rules/insecure-rules)
- [Firebase security checklist](https://firebase.google.com/support/guides/security-checklist)
- [Firebase Misconfigurations — From Discovery to Exploitation](https://medium.com/@mustafamohammed789mm/firebase-misconfigurations-from-discovery-to-exploitation-0a282b81ad4f)
- [Is Firebase Safe? Security Analysis for Developers](https://vibeappscanner.com/is-firebase-safe)
- [Popular AI app exposes millions of users' chat messages](https://thecyberwire.com/newsletters/daily-briefing/15/19)

### Memory Leaks & Performance
- [How to Fix Memory Leaks in React Applications](https://www.freecodecamp.org/news/fix-memory-leaks-in-react-apps/)
- [Understanding Real-Time Data with Firebase Firestore in JavaScript](https://dev.to/itselftools/understanding-real-time-data-with-firebase-firestore-in-javascript-5gc8)
- [Huge Memory Leak Issue · Issue #4416 · firebase/firebase-js-sdk](https://github.com/firebase/firebase-js-sdk/issues/4416)
- [How To Boost Your Firebase App's Efficiency with Real-Time Listeners in React.js](https://dev.to/imkrunalkanojiya/how-to-boost-your-firebase-apps-efficiency-with-real-time-listeners-in-reactjs-1p02)

### Cloud Functions & OpenAI Integration
- [OpenAI API timing out on Firebase](https://community.openai.com/t/openai-api-timing-out-on-firebase/243791)
- [Issues with google cloud functions](https://community.openai.com/t/issues-with-google-cloud-functions/520580)
- [Tips & tricks | Cloud Functions for Firebase](https://firebase.google.com/docs/functions/tips)
- [Cold-Start Workaround in Firebase Cloud Functions](https://siriwatknp.medium.com/cold-start-workaround-in-firebase-cloud-functions-8e9db1426bd3)
- [How to reduce and boost your Firebase cold start times](https://makerkit.dev/blog/tutorials/improve-firebase-cold-starts)

### File Upload Security
- [Upload files with Cloud Storage on Web](https://firebase.google.com/docs/storage/web/upload-files)
- [Understand Firebase Security Rules for Cloud Storage](https://firebase.google.com/docs/storage/security)
- [5 Common File Upload Cybersecurity Mistakes](https://www.menlosecurity.com/blog/the-5-file-upload-vulnerability-mistakes-youre-making-right-now)

### Streaming & Real-time
- [How to Implement Server-Sent Events (SSE) in React](https://oneuptime.com/blog/post/2026-01-15-server-sent-events-sse-react/view)
- [Using Server-Sent Events (SSE) to stream LLM responses in Next.js](https://upstash.com/blog/sse-streaming-llm-responses)

### RAG & Vector Search
- [Search with vector embeddings | Firestore](https://firebase.google.com/docs/firestore/vector-search)
- [Building a RAG application with vector search in Firestore](https://medium.com/google-cloud/building-a-rag-application-with-vector-search-in-firestore-71da2e6e7e77)
- [Get started with Firestore vector similarity search](https://cloud.google.com/blog/products/databases/get-started-with-firestore-vector-similarity-search)
- [Firestore Vector Search](https://blog.nidhin.dev/firestore-vector-search)

### Authentication State Management
- [React + Firebase: A Simple Context-based Authentication Provider](https://dev.to/dchowitz/react-firebase-a-simple-context-based-authentication-provider-1ool)
- [Authentication State Persistence | Firebase](https://firebase.google.com/docs/auth/web/auth-state-persistence)
- [React Firebase Auth Persistence with Local Storage](https://www.robinwieruch.de/react-firebase-auth-persistence/)
- [State Management in React (2026): Hooks, Context API, and Redux in Practice](https://thelinuxcode.com/state-management-in-react-2026-hooks-context-api-and-redux-in-practice/)

### Billing & Cost Optimization
- [Firebase Pricing Traps Guide 2026](https://www.sashido.io/en/blog/firebase-guide-and-pricing-traps-2026)
- [Cost Optimization Strategies for Large Firebase Projects](https://dev.to/sherry_walker_bba406fb339/cost-optimization-strategies-for-large-firebase-projects-ljp)
- [Avoid surprise bills | Firebase Documentation](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills)
- [The Hidden Costs of Firebase - Essential Tips for Developers](https://moldstud.com/articles/p-the-hidden-costs-of-firebase-essential-tips-for-developers-to-avoid-surprises)
- [Cost Optimization: How I Reduced Firebase Billing by 90%](https://medium.com/@chubiguit/cost-optimization-how-i-reduced-firebase-billing-by-90-and-enhanced-app-efficiency-9c976a0a2a5c)

### Pagination
- [Infinite scroll in Firebase (firestore) and React.js](https://dev.to/hadi/infinite-scroll-in-firebase-firestore-and-react-js-55g3)
- [Firestore Pagination / Infinite Scrolling + Snapshot Listeners](https://dev.to/optimista/firestore-pagination-infinite-scrolling-snapshot-listeners-in-react-useeffect-3hgm)
- [Conquering Firebase Pagination: Your Guide to Smooth Infinite Scrolling](https://medium.com/@abbasmithaiwala/conquering-firebase-pagination-your-guide-to-smooth-infinite-scrolling-bb50591edf5c)
- [Paginate data with query cursors | Firestore](https://firebase.google.com/docs/firestore/query-data/query-cursors)

### Secrets Management
- [Configure your environment | Cloud Functions for Firebase](https://firebase.google.com/docs/functions/config-env)
- [Tutorial: Google Secret Manager with Firebase](https://fireship.io/lessons/secret-manager-with-firebase/)
- [How to Securely Manage Secrets in Firebase Cloud Functions (6.3.2+)](https://www.buildwithmatija.com/blog/how-to-securely-manage-secrets-in-firebase-cloud-functions-6-3-2)
- [functions.config is deprecated](https://www.hirose-paper-mfg.co.jp/blog_en/function-config-has-been-deprecated/)

### Data Structure & Best Practices
- [Model your Cloud Firestore Database The Right Way: A Chat Application Case Study](https://medium.com/@henryifebunandu/cloud-firestore-db-structure-for-your-chat-application-64ec77a9f9c0)
- [Ultimate guide on chatting with Firebase | Uptech](https://www.uptech.team/blog/build-chat-firebase)
- [Structure Your Database | Firebase Realtime Database](https://firebase.google.com/docs/database/rest/structure-data)
