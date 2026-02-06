# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-06)

**Core value:** 초보 개발자가 튜토리얼을 따라하면 동작하는 WebChat을 배포할 수 있어야 한다.
**Current focus:** Phase 4 - Production Deployment (COMPLETE)

## Current Position

Phase: 4 of 4 (Production Deployment)
Plan: 5 of 5 in phase (COMPLETE)
Status: PROJECT COMPLETE
Last activity: 2026-02-06 — Completed 04-05-PLAN.md

Progress: [████████████████████] 100% (20/20 plans complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 20
- Average duration: 4.0 min
- Total execution time: ~1.3 hours

**By Phase:**

| Phase             | Plans | Total | Avg/Plan |
|-------------------|-------|-------|----------|
| 01-frontend-mvp   | 4/4   | 12min | 3.0min   |
| 02-firebase-backend | 6/6 | 30min | 5.0min   |
| 03-ai-integration | 5/5   | 19min | 3.8min   |
| 04-production-deployment | 5/5 | ~20min | ~4.0min |

**Recent Trend:**
- Last plan: 4 minutes (04-05)
- Trend: Consistent efficiency throughout project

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

**Phase 02-04 decisions:**
- Sidebar always visible on desktop (w-64) for conversation navigation
- First message creates conversation automatically (no pre-creation step)
- Delete button appears on hover using group-hover pattern to reduce visual clutter
- Relative timestamps in sidebar (방금 전, X분 전) vs absolute in messages (오전/오후 HH:MM)
- Empty states differentiate between 'no conversations' vs 'no selection' to guide user action

**Phase 02-05 decisions:**
- react-hotkeys-hook for cross-platform keyboard shortcuts (mod key = Cmd on Mac, Ctrl on Windows/Linux)
- Native Blob API for file downloads (no external libraries needed)
- Filename sanitization removing special characters and limiting to 50 characters
- Click-outside handler with useRef and useEffect for dropdown behavior
- Export button only visible when conversation is selected

**Phase 02-06 decisions:**
- Korean-only tutorial content matching Chapter 1 style for beginner developers
- Security-first approach with prominent test mode warnings throughout
- Real-time listener cleanup emphasized as critical pattern in Firestore section
- Code examples extracted directly from implementation (not simplified)
- Tutorial chapters mirror implementation phases for learning continuity

**Phase 03-01 decisions:**
- onRequest with Server-Sent Events over onCall (Firebase Functions v2 HTTP streaming pattern)
- Manual auth verification with Firebase Admin verifyIdToken (onRequest doesn't have built-in auth)
- gpt-4o-mini model for cost efficiency with good quality
- stream_options: { include_usage: true } for token tracking on final chunk

**Phase 03-02 decisions:**
- react-markdown without rehype-raw for XSS prevention (no raw HTML allowed)
- react-syntax-highlighter with Prism + oneDark theme (dark mode compatible)
- navigator.clipboard.writeText() over deprecated execCommand for copy functionality
- @tailwindcss/typography with @plugin directive (Tailwind v4 syntax)
- @ path alias configuration added to vite.config.ts and tsconfig.app.json
- Prose-sm sizing for chat-friendly markdown rendering

**Phase 03-03 decisions:**
- fetch API with ReadableStream over EventSource for SSE (more control over parsing and error handling)
- Message history from Firestore for AI context (not just latest user message)
- Optimistic UI pattern: show streaming message, save to Firestore after completion
- Disabled input during streaming to prevent concurrent requests (Plan 04 adds cancel button)
- Conditional markdown rendering: MarkdownMessage for assistant role, plain text for user

**Phase 03-04 decisions:**
- Backend error categorization by status code (401/429/500+/network) for targeted user guidance
- Error messages in Korean with error code mapping (beginner-friendly, actionable)
- Cancel button replaces send button during streaming (clear state change, same position)
- Token usage displays only after completion (usage data in final chunk, avoid UI flicker)

**Phase 03-05 decisions:**
- Tutorial Chapter 3 documents actual implementation (onRequest/SSE pattern, NOT onCall/sendChunk)
- Korean-only documentation matching Chapter 1 and 2 style for beginner developers
- Security-first approach emphasizing API key safety and Cloud Functions benefits
- Code examples extracted directly from actual implementation (Plans 03-01 through 03-04)

**Phase 04-01 decisions:**
- Three vendor chunks: react-vendor, firebase-vendor, markdown-vendor for optimal caching
- theme-color meta tags with media queries for light/dark mode support
- Preconnect to Firebase and Google APIs for faster initial load

**Phase 04-03 decisions:**
- defineSecret over process.env for production secret access
- OpenAI client initialization inside handler (secret available at runtime only)
- Deploy order: rules -> functions -> hosting (security-first)

**Phase 04-05 decisions:**
- Korean-only documentation matching Chapters 1-3 style
- Code examples extracted directly from actual implementation
- Comprehensive checklist covering security, performance, and features

### Pending Todos

None - project complete.

### Blockers/Concerns

All resolved - project complete.

**Phase 4 (Production Deployment):**
- ✓ RESOLVED: Build optimization configured (04-01) - Vite code splitting with vendor chunks
- ✓ RESOLVED: PWA enhancements added (04-02) - Meta tags and service worker considerations
- ✓ RESOLVED: Deployment scripts ready (04-03) - defineSecret and deploy:all script
- ✓ RESOLVED: App deployed (04-04) - Live at https://firechat-f7b9e.web.app
- ✓ RESOLVED: Tutorial Chapter 4 complete (04-05) - Production deployment documentation

**Phase 3 (AI Integration):**
- ✓ RESOLVED: Streaming architecture validated (03-01)
- ✓ RESOLVED: Markdown rendering components implemented (03-02)
- ✓ RESOLVED: Frontend streaming integration complete (03-03)
- ✓ RESOLVED: Error handling and UX improvements complete (03-04)
- ✓ RESOLVED: Tutorial Chapter 3 documentation complete (03-05)

**Phase 2 (Firebase Backend):**
- ✓ RESOLVED: Security rules with authentication-based access
- ✓ RESOLVED: Real-time listener cleanup implemented (02-03)

## Session Continuity

Last session: 2026-02-06T08:36:33Z
Stopped at: PROJECT COMPLETE - All 20 plans executed
Resume file: None
Next action: None - project complete

## Project Deliverables

**Live Application:** https://firechat-f7b9e.web.app

**Tutorial:** tutorial/src/ (4 chapters)
- Chapter 1: Frontend MVP (React, Tailwind, Dark Mode)
- Chapter 2: Firebase Backend (Auth, Firestore, Security Rules)
- Chapter 3: AI Integration (Cloud Functions, OpenAI, SSE Streaming)
- Chapter 4: Production Deployment (Build, Hosting, Mobile Testing)
