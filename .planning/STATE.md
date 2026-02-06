# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-06)

**Core value:** 초보 개발자가 튜토리얼을 따라하면 동작하는 WebChat을 배포할 수 있어야 한다.
**Current focus:** Phase 2 - Firebase Backend (planning required)

## Current Position

Phase: 2 of 4 (Firebase Backend)
Plan: 3 of 6 in phase
Status: In progress
Last activity: 2026-02-06 — Completed 02-03-PLAN.md

Progress: [███████░░░] 70% (7/10 plans complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 7
- Average duration: 4.3 min
- Total execution time: 0.52 hours

**By Phase:**

| Phase             | Plans | Total | Avg/Plan |
|-------------------|-------|-------|----------|
| 01-frontend-mvp   | 4/4   | 12min | 3.0min   |
| 02-firebase-backend | 3/6 | 21min | 7.0min   |

**Recent Trend:**
- Last plan: 2 minutes (02-03)
- Trend: Firestore integration very fast (15min → 4min → 2min)

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- mdBook for tutorial (웹 배포 가능, 깔끔한 문서 구조)
- OpenAI API over Claude (사용자 선택)
- Korean only (초보 개발자 대상, 한국어 집중)

**Phase 01-01 decisions:**
- Tailwind CSS v4 with CSS-only configuration (no tailwind.config.js)
- React 19 for latest features
- TypeScript 5.7 for strict type checking
- Custom dark mode variant using @custom-variant
- cn() helper pattern established for conditional class merging

**Phase 01-02 decisions:**
- Component composition: ChatContainer owns state, passes down props to MessageList and ChatInput
- Auto-scroll implementation: useRef + useEffect watching messages array changes
- Keyboard handling: Enter sends, Shift+Enter newlines via preventDefault
- Simulated AI response with 500ms setTimeout for MVP testing

**Phase 01-03 decisions:**
- next-themes with system preference detection (defaultTheme='system', enableSystem)
- Hydration-safe mounting pattern with useEffect for SSR/CSR consistency
- Mobile-first responsive design: 85% bubble width mobile, 70% desktop
- env(safe-area-inset-bottom) for notched phone support

**Phase 01-04 decisions:**
- mdBook with Korean language setting for web-deployable tutorial
- Chapter 1 covers complete Phase 1 implementation (setup → dark mode)
- Each section includes completion checklist for self-verification
- Code examples match actual project implementation

**Phase 02-01 decisions:**
- Modular Firebase SDK (v9+ syntax) with tree-shaking for smaller bundle
- Separate Firestore types from UI types to handle Timestamp vs string conversion
- Vite env vars (import.meta.env.VITE_*) instead of process.env
- Deny-all default security rules with explicit auth-based permissions
- Empty indexes.json to start - Firebase will auto-suggest composites as needed

**Phase 02-02 decisions:**
- useAuthState from react-firebase-hooks instead of manual onAuthStateChanged implementation
- AuthProvider shows loading spinner while Firebase Auth initializes
- Login/signup toggle managed with useState in AuthenticatedApp component
- Logout button in ChatContainer header next to ThemeToggle
- Session persistence is LOCAL by default (no explicit setPersistence call)

**Phase 02-03 decisions:**
- onSnapshot with error callbacks and cleanup function in useEffect return
- Guard clauses reset state and return early for undefined userId/conversationId
- deleteConversation deletes subcollection first, then parent document
- serverTimestamp() enforced for all Firestore write operations (security rule compliance)

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 3 (AI Integration):**
- Research flag: Streaming architecture needs investigation. Firebase Hosting doesn't support Server-Sent Events (SSE). Need to validate streaming approach during Phase 3 planning (Cloud Run, WebSocket, or Functions v2 workarounds).

**Phase 2 (Firebase Backend):**
- Security-critical: Must implement authentication-based Firestore security rules from start, not deploy with test mode rules (January 2026 breach precedent).
- ✓ RESOLVED: Real-time listener cleanup implemented (02-03) - Both hooks return () => unsubscribe() in useEffect cleanup.

## Session Continuity

Last session: 2026-02-06T05:39:43Z
Stopped at: Completed 02-03-PLAN.md (Firestore Integration)
Resume file: None
Next action: Continue to 02-04-PLAN.md (Chat UI Integration)
