# Phase 1: Frontend MVP - Research

**Researched:** 2026-02-06
**Domain:** React Chat UI with Educational Tutorial
**Confidence:** HIGH

## Summary

Phase 1 establishes the frontend foundation for Firechat: a functional chat interface built with React 19, Vite 7, TypeScript 5.7, and Tailwind CSS v4. This phase focuses on creating a working UI with local state (no backend yet) while simultaneously teaching beginners component-based architecture through mdBook tutorials.

The standard approach is to build a static UI first with proper component hierarchy, then add interactivity through local state management. This "think in React" methodology teaches beginners the fundamental concept of unidirectional data flow before introducing backend complexity in Phase 2.

Key challenges for beginners include understanding component hierarchy, proper state lifting, and the mental shift from imperative to declarative programming. The tutorial must use simple, educational code patterns rather than production optimizations.

**Primary recommendation:** Start with minimal components (ChatContainer, MessageList, MessageInput) using local state only. Teach component composition and props before introducing Zustand or Context. Use Tailwind utility classes directly in JSX to avoid CSS abstraction layers that confuse beginners.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.2.4 | UI Library | Latest stable with improved hooks, server components foundation. Official recommendation for new projects. **HIGH CONFIDENCE** |
| Vite | 7.3.1 | Build Tool | 5x faster builds than webpack, official React team recommendation over CRA. Native ESM, instant HMR. **HIGH CONFIDENCE** |
| TypeScript | 5.7.3 | Type Safety | Enhanced error detection, IDE autocomplete. TS 5.8 exists but too new. **HIGH CONFIDENCE** |
| Tailwind CSS | 4.1 | Styling | Latest version (Jan 2025), 5x faster builds, zero-config with Vite plugin. Utility-first ideal for tutorials. **HIGH CONFIDENCE** |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| clsx | 2.x | Class Management | Conditional classes (tiny 239B utility). Use with tailwind-merge for `cn()` helper. **HIGH CONFIDENCE** |
| tailwind-merge | Latest | Class Conflict Resolution | Prevents Tailwind class conflicts. Essential when combining class strings. **HIGH CONFIDENCE** |
| Lucide React | Latest | Icons | 1,450+ tree-shakable icons. Modern, pixel-perfect. Better than React Icons or Font Awesome. **HIGH CONFIDENCE** |
| next-themes | Latest | Dark Mode | Handles theme switching, persistence, no flash. React 19 compatible. **HIGH CONFIDENCE** |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Tailwind CSS | CSS Modules | Tailwind better for rapid prototyping and tutorial consistency. CSS Modules more verbose. |
| Lucide | Heroicons | Heroicons has fewer icons (316 vs 1450). Both excellent for Tailwind projects. |
| next-themes | Manual localStorage | next-themes handles SSR, flash prevention, media queries automatically. Manual approach error-prone for beginners. |
| Local state | Zustand (Phase 1) | Too early for state management library. Teach useState/props first. Add Zustand in Phase 2 when backend introduces complexity. |

**Installation:**
```bash
# Core setup
npm create vite@latest firechat -- --template react-ts
cd firechat

# Dependencies
npm install react@19.2.4 react-dom@19.2.4
npm install tailwindcss@4 @tailwindcss/vite
npm install clsx tailwind-merge
npm install lucide-react
npm install next-themes

# Dev dependencies
npm install -D typescript@5.7.3
npm install -D @vitejs/plugin-react@5.1.2
npm install -D prettier@3 prettier-plugin-tailwindcss
```

## Architecture Patterns

### Recommended Project Structure
```
firechat/
├── frontend/                    # Vite + React app
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── ui/              # Generic UI (Button, Input)
│   │   │   └── chat/            # Chat-specific (MessageBubble, ChatInput)
│   │   ├── lib/                 # Utilities
│   │   │   └── utils.ts         # cn() helper
│   │   ├── types/               # TypeScript types
│   │   │   └── chat.ts          # Message, Chat types
│   │   ├── App.tsx              # Main app component
│   │   ├── main.tsx             # Entry point
│   │   └── index.css            # Global styles + Tailwind imports
│   ├── public/                  # Static assets
│   ├── vite.config.ts           # Vite configuration
│   ├── tsconfig.json            # TypeScript config
│   └── package.json
├── tutorial/                    # mdBook tutorial
│   ├── src/
│   │   ├── SUMMARY.md           # Table of contents
│   │   ├── chapter_01/          # Phase 1 tutorial
│   │   │   ├── 01_setup.md
│   │   │   ├── 02_components.md
│   │   │   └── 03_styling.md
│   │   └── assets/              # Diagrams, screenshots
│   └── book.toml                # mdBook config
└── README.md
```

### Pattern 1: Component Composition (Building Blocks)
**What:** Build UI from small, single-purpose components that compose into larger features.

**When to use:** Always in React. Essential teaching pattern for beginners.

**Example:**
```typescript
// Good: Composable components
function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  return (
    <div className={cn(
      "max-w-xs rounded-lg px-4 py-2",
      isOwn ? "ml-auto bg-blue-500 text-white" : "bg-gray-200 text-gray-900"
    )}>
      <p className="text-sm">{message.text}</p>
      <span className="text-xs opacity-70">{message.timestamp}</span>
    </div>
  );
}

function MessageList({ messages }: MessageListProps) {
  return (
    <div className="flex flex-col gap-2 overflow-y-auto">
      {messages.map(msg => (
        <MessageBubble key={msg.id} message={msg} isOwn={msg.sender === 'user'} />
      ))}
    </div>
  );
}

// Bad: Monolithic component
function ChatUI() {
  return (
    <div>
      {/* Everything in one component - hard to teach, hard to maintain */}
    </div>
  );
}
```

### Pattern 2: Lift State Up (Data Flow)
**What:** Move state to the lowest common ancestor that needs to share it.

**When to use:** When multiple components need to read or update the same state.

**Example:**
```typescript
// App.tsx - State lives here
function App() {
  const [messages, setMessages] = useState<Message[]>([]);

  const handleSendMessage = (text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, newMessage]);
  };

  return (
    <div className="flex h-screen flex-col">
      <MessageList messages={messages} />
      <ChatInput onSend={handleSendMessage} />
    </div>
  );
}

// ChatInput.tsx - Receives handler as prop
function ChatInput({ onSend }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSend(input);
      setInput('');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input value={input} onChange={e => setInput(e.target.value)} />
    </form>
  );
}
```

### Pattern 3: Tailwind Dark Mode with CSS Variables (v4 Approach)
**What:** Use Tailwind v4's custom variant system for dark mode with next-themes for toggle logic.

**When to use:** Required for Phase 1 (UI-06: dark/light mode toggle).

**Example:**
```css
/* index.css */
@import "tailwindcss";

/* Enable dark mode via custom variant */
@custom-variant dark (&:where(.dark, .dark *));

/* Optional: Define theme colors with CSS variables */
@layer theme {
  :root {
    --color-background: 255 255 255;
    --color-foreground: 0 0 0;
  }

  .dark {
    --color-background: 0 0 0;
    --color-foreground: 255 255 255;
  }
}
```

```typescript
// App.tsx - Wrap with ThemeProvider
import { ThemeProvider } from 'next-themes';

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ChatUI />
    </ThemeProvider>
  );
}

// ThemeToggle.tsx - Toggle button component
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="rounded-lg p-2 hover:bg-gray-200 dark:hover:bg-gray-800"
    >
      {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
```

### Pattern 4: Keyboard Shortcuts (Enter vs Shift+Enter)
**What:** Enter submits message, Shift+Enter adds newline in textarea.

**When to use:** Required for Phase 1 (UI-03: Enter send, Shift+Enter newline).

**Example:**
```typescript
function ChatInput({ onSend }: ChatInputProps) {
  const [input, setInput] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter without Shift = send message
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Prevent newline
      if (input.trim()) {
        onSend(input);
        setInput('');
      }
    }
    // Shift+Enter = allow default newline behavior
  };

  return (
    <textarea
      value={input}
      onChange={e => setInput(e.target.value)}
      onKeyDown={handleKeyDown}
      placeholder="Type a message... (Shift+Enter for new line)"
      className="resize-none rounded-lg border p-3"
      rows={3}
    />
  );
}
```

### Pattern 5: Mobile-First Responsive Design
**What:** Design for mobile screens first, then add larger breakpoints with Tailwind's responsive utilities.

**When to use:** Required for Phase 1 (UI-05: mobile responsive layout).

**Example:**
```typescript
function ChatContainer() {
  return (
    <div className="flex h-screen flex-col">
      {/* Header - Fixed on mobile, shows title */}
      <header className="flex items-center justify-between border-b bg-white p-4 dark:bg-gray-900">
        <h1 className="text-lg font-bold md:text-xl">Firechat</h1>
        <ThemeToggle />
      </header>

      {/* Message list - Flex grow to fill available space */}
      <main className="flex-1 overflow-y-auto p-4">
        <MessageList messages={messages} />
      </main>

      {/* Input - Fixed at bottom, full width on mobile */}
      <footer className="border-t bg-white p-4 dark:bg-gray-900">
        <ChatInput onSend={handleSend} />
      </footer>
    </div>
  );
}
```

### Pattern 6: Educational Code Organization (Tutorial-Friendly)
**What:** Write verbose, explicit code that teaches concepts. Avoid advanced patterns or abstractions.

**When to use:** Phase 1 is educational. Optimize for learning, not performance.

**Example:**
```typescript
// GOOD for beginners: Explicit, self-documenting
interface Message {
  id: string;          // Unique identifier
  text: string;        // Message content
  sender: 'user' | 'ai'; // Who sent it
  timestamp: string;   // When it was sent
}

function App() {
  // State: List of all messages in the chat
  const [messages, setMessages] = useState<Message[]>([]);

  // Handler: Called when user sends a message
  const handleSendMessage = (text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: new Date().toISOString(),
    };
    // Add new message to end of list
    setMessages(prevMessages => [...prevMessages, newMessage]);
  };

  return (
    <div className="flex h-screen flex-col">
      <MessageList messages={messages} />
      <ChatInput onSend={handleSendMessage} />
    </div>
  );
}

// BAD for beginners: Clever but opaque
const useMessages = () => {
  const [msgs, setMsgs] = useState<Message[]>([]);
  return [msgs, useCallback((t: string) => setMsgs(m =>
    [...m, { id: `${Date.now()}`, text: t, sender: 'user' as const, timestamp: new Date().toISOString() }]
  ), [])] as const;
};
```

### Anti-Patterns to Avoid

- **Premature optimization:** Don't use React.memo, useMemo, or useCallback in Phase 1. Teach these in later phases when performance becomes relevant.
- **Complex state management:** No Zustand, Redux, or Context in Phase 1. Local useState is sufficient for MVP.
- **Over-abstraction:** Don't create generic `<Button />` components with 20 variants. Keep it simple and explicit.
- **CSS-in-JS:** Avoid styled-components or Emotion. Tailwind's utility classes are easier for beginners to understand and modify.
- **Feature flags:** Don't add environment-based feature toggles yet. Keep all code visible and understandable.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Dark mode toggle | Custom theme context with localStorage | next-themes | Handles SSR flash, system preference, persistence automatically. Beginners miss edge cases. |
| Class name merging | Manual string concatenation | clsx + tailwind-merge | Tailwind classes can conflict. tailwind-merge resolves specificity properly. |
| Keyboard shortcuts | addEventListener('keydown') | react-hotkeys-hook (Phase 2+) | Phase 1: Manual is fine for learning. Phase 2+: Use library for complex shortcuts (Cmd+N, etc). |
| Auto-scroll to bottom | Manual scrollIntoView | useEffect with ref | This one IS simple - teach manual approach. Good useEffect learning opportunity. |
| Textarea auto-resize | Manual height calculation | react-textarea-autosize (optional) | Manual approach teaches DOM manipulation. Library is fine if focus is chat logic, not DOM. |

**Key insight:** For Phase 1, prefer educational manual implementations over libraries. The goal is teaching React fundamentals. Use libraries strategically in later phases when focus shifts to backend/AI integration.

## Common Pitfalls

### Pitfall 1: Not Understanding Component Re-renders
**What goes wrong:** Beginners pass new object/array/function references on every render, causing child components to re-render unnecessarily.

**Why it happens:** JavaScript object equality is by reference, not value. `{}` !== `{}` even if contents match.

**How to avoid:**
- Define constant objects/arrays outside component (if never changes)
- Use state for dynamic data (React handles reference stability)
- Don't worry about optimization in Phase 1 - teach correct state patterns first

**Warning signs:**
```typescript
// BAD: New object on every render
function App() {
  return <MessageList config={{ theme: 'light' }} />; // New object every time!
}

// GOOD for Phase 1: Just use props directly
function App() {
  return <MessageList theme="light" />;
}
```

### Pitfall 2: Mutation Instead of Immutable Updates
**What goes wrong:** Directly modifying state arrays/objects doesn't trigger re-renders.

**Why it happens:** React compares state by reference. If reference doesn't change, no re-render.

**How to avoid:**
```typescript
// BAD: Mutation
const handleSend = (text: string) => {
  messages.push(newMessage); // Mutates array
  setMessages(messages); // React sees same reference, no re-render!
};

// GOOD: Immutable update
const handleSend = (text: string) => {
  setMessages([...messages, newMessage]); // New array reference
};
```

**Warning signs:** UI doesn't update after state changes.

### Pitfall 3: Missing Key Prop in Lists
**What goes wrong:** React can't efficiently update lists, causing unnecessary re-renders or lost component state.

**Why it happens:** Beginners forget `key` prop or use array index as key.

**How to avoid:**
```typescript
// BAD: Index as key (breaks when list reorders)
{messages.map((msg, index) => (
  <MessageBubble key={index} message={msg} />
))}

// GOOD: Stable unique identifier
{messages.map(msg => (
  <MessageBubble key={msg.id} message={msg} />
))}
```

**Warning signs:** Component state resets unexpectedly, list updates flicker.

### Pitfall 4: Tailwind Dark Mode Not Working
**What goes wrong:** Dark mode classes don't apply despite using `dark:` prefix.

**Why it happens:** Tailwind v4 requires explicit custom variant configuration. `darkMode: 'class'` from v3 config doesn't exist in v4.

**How to avoid:**
```css
/* index.css - REQUIRED for dark mode */
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));
```

**Warning signs:** `dark:bg-gray-900` classes have no effect, DevTools shows no `.dark` selector.

### Pitfall 5: Textarea Not Auto-Scrolling to New Messages
**What goes wrong:** When new messages arrive, user must manually scroll down to see them.

**Why it happens:** Forgetting to implement auto-scroll, or using wrong scroll direction.

**How to avoid:**
```typescript
function MessageList({ messages }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col gap-2 overflow-y-auto">
      {messages.map(msg => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {/* Invisible div at bottom to scroll to */}
      <div ref={messagesEndRef} />
    </div>
  );
}
```

**Warning signs:** Chat fills up but doesn't auto-scroll to latest message.

### Pitfall 6: TypeScript Errors with Event Handlers
**What goes wrong:** `Type '(e: any) => void' is not assignable to type 'FormEventHandler<HTMLFormElement>'`

**Why it happens:** Incorrect event types or missing generics.

**How to avoid:**
```typescript
// GOOD: Correct event types
const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  // ...
};

const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key === 'Enter') {
    // ...
  }
};

const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setInput(e.target.value);
};
```

**Warning signs:** TypeScript errors on event handlers, autocomplete not working.

### Pitfall 7: mdBook Tutorial Not Building
**What goes wrong:** `mdbook build` fails with unclear errors.

**Why it happens:** Missing SUMMARY.md, incorrect relative paths, or malformed markdown.

**How to avoid:**
- Always run `mdbook init` to scaffold correct structure
- Keep SUMMARY.md in sync with actual file structure
- Test links with `mdbook serve` before committing
- Use relative paths: `[Link](./chapter_01/setup.md)` not absolute

**Warning signs:** Build errors mentioning SUMMARY.md or "file not found".

## Code Examples

Verified patterns from official sources:

### Creating a Vite + React + TypeScript Project
```bash
# Official Vite template
npm create vite@latest firechat -- --template react-ts

# Navigate and install
cd firechat
npm install

# Development server
npm run dev
```

### Tailwind CSS v4 Setup with Vite
```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

```css
/* src/index.css */
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));
```

### cn() Utility Helper
```typescript
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### Basic Chat Types
```typescript
// src/types/chat.ts
export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
}
```

### mdBook Initialization
```bash
# Install mdBook
cargo install mdbook

# Create tutorial structure
mkdir tutorial
cd tutorial
mdbook init

# Serve locally
mdbook serve --open
```

```markdown
<!-- tutorial/src/SUMMARY.md -->
# Summary

[소개](./intro.md)

# Phase 1: Frontend MVP

- [프로젝트 셋업](./chapter_01/01_setup.md)
- [컴포넌트 구조](./chapter_01/02_components.md)
- [Tailwind 스타일링](./chapter_01/03_styling.md)
- [다크 모드 구현](./chapter_01/04_dark_mode.md)
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Create React App | Vite | 2022-2023 | 100x faster dev server, React team officially recommends Vite |
| Tailwind v3 config file | Tailwind v4 CSS-only config | Jan 2025 | Zero-config setup, 5x faster builds, no tailwind.config.js needed |
| darkMode: 'class' in config | @custom-variant in CSS | Jan 2025 (v4) | More flexible, supports data attributes, no JS config |
| Class components | Functional components + hooks | 2019 | Simpler mental model, less boilerplate |
| PropTypes | TypeScript | 2020+ | Compile-time type checking, better IDE support |
| useState + useReducer | Zustand/Jotai | 2021+ | Simpler API than Redux, better for beginners (use in Phase 2+) |

**Deprecated/outdated:**
- **Create React App:** No longer maintained, React team recommends Vite or Next.js
- **Tailwind v3 config files:** v4 moves all config to CSS for better performance
- **Class components:** Functional components are the standard (teach hooks, not lifecycle methods)

## Tutorial Structure (mdBook Best Practices)

### Chapter Progression (Phase 1 Focus)

**Chapter 1.1: 프로젝트 셋업 (Project Setup)**
- Learning goals: Understand modern build tools, project structure
- Topics: Install Node.js, create Vite project, understand folder structure
- Hands-on: Run `npm create vite`, explore generated files
- Completion checklist: Dev server running, can see default Vite page

**Chapter 1.2: 첫 번째 컴포넌트 (First Component)**
- Learning goals: Component concept, JSX syntax, props
- Topics: What is a component, function vs class components, props flow
- Hands-on: Create `MessageBubble.tsx`, render with props
- Completion checklist: Display hardcoded message with different styles

**Chapter 1.3: 상태와 이벤트 (State and Events)**
- Learning goals: useState hook, event handlers, controlled inputs
- Topics: Local state, form submission, event handling
- Hands-on: Build `ChatInput`, add message to state array
- Completion checklist: Can type and send messages to list

**Chapter 1.4: 스타일링 (Tailwind Styling)**
- Learning goals: Utility-first CSS, responsive design, Tailwind classes
- Topics: Tailwind basics, flexbox layout, responsive utilities
- Hands-on: Style message bubbles, make mobile-responsive
- Completion checklist: Chat looks good on mobile and desktop

**Chapter 1.5: 다크 모드 (Dark Mode)**
- Learning goals: Theme switching, CSS variables, persistence
- Topics: Tailwind dark mode, next-themes, localStorage
- Hands-on: Add theme toggle button, persist preference
- Completion checklist: Can toggle dark/light mode, persists after refresh

**Chapter 1.6: 키보드 단축키 (Keyboard Shortcuts)**
- Learning goals: Keyboard events, modifier keys, UX improvements
- Topics: onKeyDown, event.key, preventDefault()
- Hands-on: Enter to send, Shift+Enter for newline
- Completion checklist: Enter sends, Shift+Enter adds line break

### mdBook-Specific Features for Code Examples

**Syntax highlighting:**
```markdown
\`\`\`typescript
function MessageBubble({ message }: MessageBubbleProps) {
  return <div>{message.text}</div>;
}
\`\`\`
```

**Hiding boilerplate code:**
```markdown
\`\`\`typescript
# import React from 'react';
# import { Message } from '../types/chat';

function MessageList({ messages }: MessageListProps) {
  return (
    <div>
      {messages.map(msg => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
    </div>
  );
}
\`\`\`
```
Lines starting with `#` are hidden by default, reader can click to expand.

**Including code from files:**
```markdown
{{#include ../../frontend/src/components/MessageBubble.tsx}}
```

**Including specific lines:**
```markdown
{{#include ../../frontend/src/App.tsx:10:25}}
```

This keeps tutorial code in sync with actual working code.

### Korean Tutorial Writing Tips

**Use beginner-friendly Korean terms:**
- 컴포넌트 (component) - not 구성요소
- 상태 (state) - not 상황
- 속성 (props) - not 프롭스 (use Korean, explain English term once)
- 훅 (hook) - acceptable loanword

**Explain concepts progressively:**
- Start with "what" (무엇인가?)
- Then "why" (왜 필요한가?)
- Finally "how" (어떻게 사용하는가?)
- Use analogies: 컴포넌트는 레고 블록처럼 조립해서 큰 UI를 만듭니다

**Include completion checklists:**
```markdown
## 완료 체크리스트

이 장을 완료하면 다음을 할 수 있어야 합니다:

- [ ] Vite 프로젝트를 생성할 수 있다
- [ ] 개발 서버를 실행할 수 있다
- [ ] 브라우저에서 앱을 확인할 수 있다
```

**Add troubleshooting sections:**
```markdown
## 문제 해결

### npm create vite 명령어가 안 돼요
Node.js 버전을 확인하세요: `node --version`
18.0.0 이상이 필요합니다.
```

## Open Questions

Things that couldn't be fully resolved:

1. **mdBook Korean Font Support**
   - What we know: mdBook uses default browser fonts, can override with CSS
   - What's unclear: Best Korean web font for code tutorials (readability + code blocks)
   - Recommendation: Test Noto Sans KR vs Spoqa Han Sans vs browser default. Add custom CSS if needed.

2. **Phase 1 Scope: Keyboard Shortcuts Beyond Enter**
   - What we know: UI-07 requires "Cmd+N for new chat" but Phase 1 has no chat management
   - What's unclear: Should we implement Cmd+N in Phase 1 (does nothing) or defer to Phase 2?
   - Recommendation: Defer Cmd+N to Phase 2 (when chat list exists). Implement only Enter/Shift+Enter in Phase 1.

3. **TypeScript Strictness for Beginners**
   - What we know: `strict: true` catches errors but increases cognitive load
   - What's unclear: Should Phase 1 use relaxed TypeScript or teach strict mode from start?
   - Recommendation: Use `strict: true` but teach gradually. Start with basic types (string, number), introduce advanced types (generics, utility types) in later chapters.

## Sources

### Primary (HIGH confidence)
- [React Official Docs - Quick Start](https://react.dev/learn) - Component hierarchy, state lifting
- [React Official Docs - Thinking in React](https://react.dev/learn/thinking-in-react) - UI breakdown methodology
- [Vite Official Docs - Getting Started](https://vite.dev/guide/) - Project creation, configuration
- [Tailwind CSS v4 - Dark Mode](https://tailwindcss.com/docs/dark-mode) - Custom variant setup
- [mdBook Official Documentation](https://rust-lang.github.io/mdBook/) - Tutorial structure, features

### Secondary (MEDIUM confidence)
- [React 19 Best Practices - DEV Community](https://dev.to/jay_sarvaiya_reactjs/react-19-best-practices-write-clean-modern-and-efficient-react-code-1beb) - Modern patterns
- [React Stack Patterns 2026](https://www.patterns.dev/react/react-2026/) - Architecture guidance
- [Tailwind CSS v4 Dark Mode Implementation](https://medium.com/@kevstrosky/theme-colors-with-tailwind-css-v4-0-and-next-themes-dark-light-custom-mode-36dca1e20419) - Theme switching
- [React Folder Structure with Vite & TypeScript](https://medium.com/@prajwalabraham.21/react-folder-structure-with-vite-typescript-beginner-to-advanced-9cd12d1d18a6) - Project organization

### Tertiary (LOW confidence)
- [Keyboard Shortcuts with React Hooks](https://www.fullstack.com/labs/resources/blog/keyboard-shortcuts-with-react-hooks) - Event handling patterns
- [Chat UI Components - Flowbite](https://flowbite.com/docs/components/chat-bubble/) - UI inspiration
- [mdBook Awesome List](https://github.com/softprops/awesome-mdbook) - Plugin discovery

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All versions verified from official docs, widely adopted
- Architecture patterns: HIGH - React official methodology (Thinking in React), industry standard
- Tutorial structure: MEDIUM - mdBook well-documented but Korean tutorial best practices are experiential
- Pitfalls: HIGH - Common beginner mistakes well-documented in React community
- Dark mode implementation: HIGH - Tailwind v4 official docs clear, next-themes battle-tested

**Research date:** 2026-02-06
**Valid until:** 90 days (stable technologies, React 19 mature, Tailwind v4 stable)

**Phase-specific notes:**
- Phase 1 focuses on local state only - no Firebase, no backend
- Tutorial writing happens in parallel with code development
- All components should be simple, verbose, and educational
- Avoid abstractions, premature optimization, or advanced patterns
- Success = beginner can build and understand every line of code
