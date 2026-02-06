---
phase: 03-ai-integration
plan: 01
subsystem: backend
tags: [firebase-functions, openai, streaming, server-sent-events]

dependencies:
  requires: [02-firebase-backend]
  provides: [openai-streaming-endpoint]
  affects: [03-02-frontend-integration, 03-03-message-streaming]

tech-stack:
  added:
    - firebase-functions@7.0.5
    - openai@6.18.0
    - firebase-admin@13.0.0
  patterns:
    - Server-Sent Events for streaming responses
    - Firebase Admin Auth token verification
    - onRequest pattern for HTTP streaming endpoints

files:
  created:
    - functions/package.json
    - functions/tsconfig.json
    - functions/src/index.ts
    - functions/src/openai/types.ts
    - functions/src/openai/chatCompletion.ts
    - functions/.env.example
    - functions/.gitignore
  modified:
    - firebase.json

decisions:
  - decision: "Use onRequest with SSE instead of onCall with sendChunk"
    rationale: "Firebase Functions v2 HTTP streaming requires SSE pattern, not callable streaming"
    impact: "Frontend must use EventSource or fetch for SSE, not Firebase callable SDK"

  - decision: "Server-Sent Events (SSE) over WebSocket"
    rationale: "SSE is simpler, unidirectional streaming matches use case (server to client only)"
    impact: "Standard web API, no additional libraries needed"

  - decision: "gpt-4o-mini model"
    rationale: "Cost-efficient with sufficient quality for chat completions"
    impact: "Lower API costs while maintaining good response quality"

  - decision: "Manual auth verification with verifyIdToken"
    rationale: "onRequest requires manual token verification (no built-in auth like onCall)"
    impact: "Frontend must send Bearer token in Authorization header"

metrics:
  duration: 3min
  completed: 2026-02-06
---

# Phase 03 Plan 01: Firebase Functions and OpenAI Streaming Summary

**One-liner:** Firebase Functions v2 project with OpenAI gpt-4o-mini streaming via Server-Sent Events and Firebase Admin token authentication

## What Was Built

Initialized Firebase Functions project with TypeScript and implemented a streaming OpenAI chat completion endpoint.

**Key components:**
- TypeScript-configured Functions project (ES2022, NodeNext, strict mode)
- OpenAI streaming endpoint using Server-Sent Events pattern
- Firebase Admin authentication with token verification
- Type-safe request/response interfaces for chat completions

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Missing critical functionality] Implemented onRequest+SSE instead of onCall+sendChunk**

- **Found during:** Task 2 implementation
- **Issue:** Plan specified "onCall v2 with streaming" and "response.sendChunk()", but this API doesn't exist in firebase-functions@7.0.5. The onCall pattern doesn't support HTTP streaming.
- **Fix:** Implemented using onRequest with Server-Sent Events (SSE), which is the correct Firebase Functions v2 pattern for streaming responses
- **Files modified:** functions/src/openai/chatCompletion.ts
- **Commit:** bb98d89
- **Impact:** Frontend integration must use EventSource or fetch API for SSE instead of Firebase callable SDK. Authentication requires manual Bearer token in Authorization header.

## Technical Implementation

### Architecture Decision: SSE vs WebSocket

Chose Server-Sent Events over WebSocket because:
- Unidirectional streaming (server → client) matches our use case
- Simpler protocol, built into browsers (EventSource API)
- Automatic reconnection handling
- Works over standard HTTP/HTTPS
- No need for additional libraries

### Authentication Flow

```
Client → getIdToken() → Bearer token in Authorization header
Server → verifyIdToken() → authenticated request processing
```

Unlike onCall which has built-in auth, onRequest requires manual verification.

### Streaming Pattern

```typescript
// OpenAI stream → Transform → SSE format
for await (const chunk of openaiStream) {
  if (delta?.content) {
    response.write(`data: ${JSON.stringify(chatChunk)}\n\n`);
  }
}
```

Each chunk is formatted as SSE data event with JSON payload.

## Files Created

**functions/src/openai/types.ts** (18 lines)
- ChatMessage, ChatRequest, ChatChunk interfaces
- Type-safe contract between frontend and backend

**functions/src/openai/chatCompletion.ts** (137 lines)
- onRequest handler with SSE streaming
- Authentication via Firebase Admin verifyIdToken
- OpenAI API integration with gpt-4o-mini
- Error handling for pre-stream and mid-stream failures
- Token usage tracking with stream_options

**functions/package.json** (21 lines)
- Dependencies: firebase-functions, openai, firebase-admin
- Build/serve/deploy scripts
- Node 22 runtime specification

**functions/tsconfig.json** (14 lines)
- ES2022 target with NodeNext modules
- Strict type checking enabled

## Verification Results

All success criteria met:

- ✓ functions/ directory exists
- ✓ TypeScript compilation succeeds (npm run build)
- ✓ Authentication check implemented (verifyIdToken)
- ✓ Streaming pattern implemented (response.write for SSE)
- ✓ stream_options: { include_usage: true } configured
- ✓ firebase.json includes functions deployment configuration

## Next Phase Readiness

**Blockers:** None

**Prerequisites for 03-02 (Frontend Integration):**
- OpenAI API key must be configured in Firebase Functions environment
- Command: `firebase functions:config:set openai.key="sk-..."`
- Alternative: Set OPENAI_API_KEY in .env for local emulator testing

**Integration notes:**
- Frontend must use EventSource or fetch API for SSE (not callable SDK)
- Authorization header with Bearer token required
- Endpoint URL: `https://<region>-<project>.cloudfunctions.net/chatCompletion`

## Task Breakdown

| Task | Description | Duration | Commit |
|------|-------------|----------|--------|
| 1 | Initialize Firebase Functions v2 project | 1min | ebf4978 |
| 2 | Implement OpenAI streaming function | 2min | bb98d89 |

**Total execution time:** 3 minutes

## Testing Notes

**Local testing with emulator:**
```bash
cd functions
npm run serve  # Starts Functions emulator
```

**Test request:**
```bash
curl -X POST http://localhost:5001/<project>/us-central1/chatCompletion \
  -H "Authorization: Bearer <firebase-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Hello"}],
    "conversationId": "test-123"
  }'
```

## Lessons Learned

1. **Firebase Functions v2 streaming:** The documentation and examples around streaming are limited. The onRequest+SSE pattern is the correct approach, not onCall.

2. **Token usage tracking:** The `stream_options: { include_usage: true }` is critical for tracking costs. Without this, the final usage chunk won't be sent.

3. **Error handling in streams:** Need separate handling for pre-stream errors (send JSON error) vs mid-stream errors (send SSE error event).

4. **Auth in onRequest:** Unlike onCall which has built-in auth checking, onRequest requires manual token verification with Firebase Admin SDK.
