# Roadmap: Firechat

## Overview

Firechat follows a learn-by-building progression: start with a functional React UI (Phase 1), add Firebase authentication and database persistence (Phase 2), integrate OpenAI through secure Cloud Functions (Phase 3), and deploy to production (Phase 4). Each phase teaches core concepts through hands-on implementation, with accompanying mdBook tutorial chapters written alongside the code.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Frontend MVP** - React chat UI with local state ✓
- [x] **Phase 2: Firebase Backend** - Authentication and database persistence ✓
- [x] **Phase 3: AI Integration** - OpenAI API through Cloud Functions ✓
- [x] **Phase 4: Production Deployment** - Firebase Hosting and production readiness ✓

## Phase Details

### Phase 1: Frontend MVP
**Goal**: Learners can build a functional chat UI with React and understand component-based architecture
**Depends on**: Nothing (first phase)
**Requirements**: TUT-01, TUT-02, TUT-03, TUT-04, UI-01, UI-02, UI-03, UI-05, UI-06, UI-07
**Success Criteria** (what must be TRUE):
  1. User can see a chat interface with message list and input field
  2. User can type messages and send with Enter key (Shift+Enter for line breaks)
  3. Messages display in scrollable list with proper visual distinction
  4. Interface adapts to mobile screen sizes without layout breaks
  5. User can toggle between dark and light mode
  6. Tutorial chapter 1 exists with project setup, component breakdown, and Tailwind styling explained
**Plans**: 4 plans in 3 waves

Plans:
- [x] 01-01-PLAN.md — Project setup (Vite + React + Tailwind + TypeScript) ✓
- [x] 01-02-PLAN.md — Chat UI core components (MessageBubble, MessageList, ChatInput) ✓
- [x] 01-03-PLAN.md — Dark mode toggle and mobile responsive polish ✓
- [x] 01-04-PLAN.md — Tutorial Chapter 1 (mdBook setup and content) ✓

### Phase 2: Firebase Backend
**Goal**: Learners understand Firebase authentication and real-time database operations
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, MSG-01, MSG-02, MSG-03, MSG-04, MSG-05, MSG-06, MSG-07, DEP-04, UI-07
**Success Criteria** (what must be TRUE):
  1. User can sign up with email/password and log in with Google OAuth
  2. User can log out from any page and session persists after browser refresh
  3. Messages save to Firestore and display from database (not local state)
  4. User can create new chat threads and see list of past conversations
  5. Messages show timestamps and survive page refreshes
  6. User can delete individual chat threads
  7. User can export conversations in JSON or Markdown format
  8. Firestore security rules prevent unauthorized access (deny-all by default, auth-based reads/writes)
  9. Tutorial chapter 2 exists explaining Firebase setup, authentication flow, Firestore collections, and security rules
**Plans**: 6 plans in 5 waves

Plans:
- [x] 02-01-PLAN.md — Firebase SDK setup, Firestore types, security rules ✓
- [x] 02-02-PLAN.md — Authentication (email/password, Google OAuth, logout) ✓
- [x] 02-03-PLAN.md — Firestore CRUD operations and real-time hooks ✓
- [x] 02-04-PLAN.md — Chat UI integration with Firestore (conversations, messages) ✓
- [x] 02-05-PLAN.md — Keyboard shortcuts and export functionality ✓
- [x] 02-06-PLAN.md — Tutorial Chapter 2 ✓

### Phase 3: AI Integration
**Goal**: Learners understand serverless functions and secure API integration
**Depends on**: Phase 2
**Requirements**: UI-04, AI-01, AI-02, AI-03, AI-04, AI-05, AI-06, AI-07, AI-08
**Success Criteria** (what must be TRUE):
  1. User can send message and receive OpenAI assistant response in the chat
  2. AI responses stream character-by-character (not all at once)
  3. Typing indicator displays while AI is generating response
  4. AI responses render with markdown formatting (bold, italic, lists) and syntax-highlighted code blocks
  5. User can copy code snippets from AI responses with one click
  6. User can cancel AI response while it's streaming
  7. Error messages display clearly when API calls fail (network errors, rate limits)
  8. Token usage displays after each AI response
  9. OpenAI API key is never exposed to frontend (all calls through Firebase Functions)
  10. Tutorial chapter 3 exists explaining Cloud Functions setup, OpenAI SDK integration, streaming architecture, and error handling
**Plans**: 5 plans in 4 waves

Plans:
- [x] 03-01-PLAN.md — Firebase Functions setup + OpenAI streaming callable ✓
- [x] 03-02-PLAN.md — Markdown rendering components (MarkdownMessage, CodeBlock, TypingIndicator) ✓
- [x] 03-03-PLAN.md — Streaming hook + ChatContainer integration ✓
- [x] 03-04-PLAN.md — Error handling, cancellation, token display ✓
- [x] 03-05-PLAN.md — Tutorial Chapter 3 ✓

### Phase 4: Production Deployment
**Goal**: Learners can deploy a production-ready chat application
**Depends on**: Phase 3
**Requirements**: DEP-01, DEP-02, DEP-03
**Success Criteria** (what must be TRUE):
  1. Application is accessible via HTTPS URL on Firebase Hosting
  2. User can access application from mobile browser with full functionality
  3. Application performs well on mobile network conditions
  4. Production security rules are tested and enforced
  5. Tutorial chapter 4 exists explaining Firebase Hosting configuration, build optimization, and production checklist
**Plans**: 5 plans in 4 waves

Plans:
- [x] 04-01-PLAN.md — Vite production build optimization (code splitting, mobile meta tags) ✓
- [x] 04-02-PLAN.md — Firebase Hosting configuration (SPA rewrites, cache headers) ✓
- [x] 04-03-PLAN.md — Production secrets management and deployment scripts ✓
- [x] 04-04-PLAN.md — Production deployment and verification (mobile, security, performance) ✓
- [x] 04-05-PLAN.md — Tutorial Chapter 4 (deployment guide) ✓

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Frontend MVP | 4/4 | Complete | 2026-02-06 |
| 2. Firebase Backend | 6/6 | Complete | 2026-02-06 |
| 3. AI Integration | 5/5 | Complete | 2026-02-06 |
| 4. Production Deployment | 5/5 | Complete | 2026-02-06 |

---
*Roadmap created: 2026-02-06*
*Phase 1 completed: 2026-02-06*
*Phase 2 completed: 2026-02-06*
*Phase 3 completed: 2026-02-06*
*Phase 4 completed: 2026-02-06*
*Project complete: All 20 plans executed*
*Live: https://firechat-f7b9e.web.app*
