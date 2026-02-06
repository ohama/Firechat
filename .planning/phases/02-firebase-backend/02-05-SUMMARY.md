---
phase: 02-firebase-backend
plan: 05
subsystem: ui
tags: [react-hotkeys-hook, keyboard-shortcuts, export, data-portability, json, markdown]

# Dependency graph
requires:
  - phase: 02-04
    provides: Chat UI with conversation list and real-time messages
provides:
  - Keyboard shortcuts (Cmd+N / Ctrl+N for new chat)
  - Export functionality (JSON and Markdown formats)
  - Cross-platform OS detection for shortcut hints
affects: [03-ai-integration, 04-production-deployment]

# Tech tracking
tech-stack:
  added: [react-hotkeys-hook@5.2.4]
  patterns: [useHotkeys hook pattern, Blob download pattern, filename sanitization, click-outside handler, relative positioning for dropdowns]

key-files:
  created:
    - frontend/src/lib/export.ts
    - frontend/src/components/chat/ExportDialog.tsx
  modified:
    - frontend/src/components/chat/ChatContainer.tsx
    - frontend/src/components/chat/ConversationList.tsx
    - frontend/src/components/chat/index.ts

key-decisions:
  - "react-hotkeys-hook for cross-platform keyboard shortcuts (mod key = Cmd on Mac, Ctrl on Windows/Linux)"
  - "Native Blob API for file downloads (no external libraries needed)"
  - "Filename sanitization removing special characters and limiting to 50 characters"
  - "Click-outside handler with useRef and useEffect for dropdown behavior"
  - "Export button only visible when conversation is selected"

patterns-established:
  - "OS detection pattern: navigator.platform.includes('mac') for cross-platform UI hints"
  - "Dropdown positioning: absolute positioning relative to trigger button"
  - "File download pattern: Blob → URL.createObjectURL → <a> click → revokeObjectURL"

# Metrics
duration: 2min
completed: 2026-02-06
---

# Phase 02 Plan 05: Keyboard Shortcuts & Export Summary

**Cmd+N keyboard shortcut for new chat, JSON/Markdown conversation export with sanitized filenames**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-06T05:46:32Z
- **Completed:** 2026-02-06T05:48:39Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- Keyboard shortcuts with cross-platform mod key support (Cmd/Ctrl+N)
- Export conversations as JSON with structured data
- Export conversations as Markdown with Korean formatting
- Visual shortcut hints in sidebar button
- Export dropdown appears in header when conversation selected

## Task Commits

Each task was committed atomically:

1. **Task 1: Install react-hotkeys-hook and add keyboard shortcuts** - `bf53cc6` (feat)
2. **Task 2: Create export functions and dialog** - `6e1f558` (feat)
3. **Task 3: Integrate export into ChatContainer** - `c7848d8` (feat)

## Files Created/Modified

**Created:**
- `frontend/src/lib/export.ts` - Export functions for JSON and Markdown with filename sanitization
- `frontend/src/components/chat/ExportDialog.tsx` - Dropdown component with export options

**Modified:**
- `frontend/src/components/chat/ChatContainer.tsx` - Added useHotkeys hook, export button with dropdown, click-outside handler
- `frontend/src/components/chat/ConversationList.tsx` - Added OS-specific keyboard shortcut hint to "새 채팅" button
- `frontend/src/components/chat/index.ts` - Exported ExportDialog component
- `frontend/package.json` - Added react-hotkeys-hook dependency

## Decisions Made

1. **react-hotkeys-hook library** - Mature solution for cross-platform keyboard shortcuts with 'mod' key abstraction
2. **Native Blob API for downloads** - No need for external libraries like FileSaver.js for simple file downloads
3. **Filename sanitization pattern** - Strip special characters, replace spaces with hyphens, limit to 50 chars for cross-platform compatibility
4. **Click-outside handler with useRef** - Standard React pattern for dropdown behavior without adding global state library
5. **Export button conditional rendering** - Only show when conversation exists (prevents empty exports)
6. **Korean localization in exports** - "생성일", "사용자", "AI" labels for consistency with chat UI

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - all tasks completed smoothly with TypeScript compilation passing.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Power user features complete and ready for AI integration phase:
- Keyboard shortcuts provide productivity boost for testing AI interactions
- Export functionality enables data portability (users can backup conversations before Phase 3 changes)
- No blockers for Phase 3 AI integration

---
*Phase: 02-firebase-backend*
*Completed: 2026-02-06*
