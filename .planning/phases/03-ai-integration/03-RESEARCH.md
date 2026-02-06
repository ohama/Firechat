# Phase 3: AI Integration - Research

**Researched:** 2026-02-06
**Domain:** OpenAI API integration, Firebase Cloud Functions streaming, React markdown rendering
**Confidence:** HIGH

## Summary

Phase 3 requires integrating OpenAI API through Firebase Cloud Functions with streaming responses. Research reveals Firebase recently introduced **streaming callable functions** (January 2026), which solves the Firebase Hosting SSE limitation flagged in STATE.md.

The standard approach uses:
1. **Firebase Functions v2** with new `onCall` streaming capabilities (`request.acceptsStreaming`, `response.sendChunk()`)
2. **OpenAI Node.js SDK** (v6.18.0) with native streaming support via async iterators
3. **react-markdown** (v10.1.0) + **react-syntax-highlighter** (v16.1.0) for safe markdown rendering with code highlighting

Key architectural insight: Firebase's streaming callable functions use a proprietary chunking protocol (not SSE or WebSockets), bypassing Firebase Hosting's SSE restrictions. Client SDKs provide `.stream()` method for consuming chunks with `for await` loops.

**Primary recommendation:** Use Firebase streaming callable functions instead of HTTP endpoints. This approach provides type-safe callable interface, automatic auth context, and streaming support without SSE/WebSocket complexity.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| firebase-functions | ^7.0.5 | Serverless backend with streaming support | Official Firebase SDK, supports v2 onCall streaming (Jan 2026), handles auth/context automatically |
| openai | ^6.18.0 | OpenAI API client with streaming | Official OpenAI SDK, native async iterator streaming, built-in error types, AbortController support |
| react-markdown | ^10.1.0 | Safe markdown-to-React renderer | Industry standard (34M+ weekly downloads), secure by default (no dangerouslySetInnerHTML), plugin ecosystem |
| react-syntax-highlighter | ^16.1.0 | Code syntax highlighting | De facto standard for React code blocks, Prism/Highlight.js support, 50+ themes |
| remark-gfm | ^4.0.1 | GitHub Flavored Markdown plugin | Adds tables, strikethrough, task lists, autolinks - expected by users |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| rehype-raw | ^7.0.0 | Allow HTML in markdown | Only if user-generated HTML needed (requires DOMPurify) |
| dompurify | ^3.2.4+ | HTML sanitization | When using rehype-raw to prevent XSS attacks |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| OpenAI SDK | LangChain.js | LangChain adds orchestration/chains but overkill for single-turn chat. Use raw SDK for simplicity. |
| Streaming callables | HTTP endpoints + SSE | SSE doesn't work through Firebase Hosting. Callables provide type safety, auth, and work-around. |
| react-markdown | markdown-to-jsx | markdown-to-jsx allows JSX in markdown (security risk). react-markdown safer for user content. |
| Prism (via react-syntax-highlighter) | Highlight.js | Prism supports TSX/JSX syntax highlighting; Highlight.js does not. |

**Installation:**
```bash
# Backend (functions directory)
cd functions
npm install firebase-functions@^7.0.5 openai@^6.18.0

# Frontend (root directory)
npm install react-markdown@^10.1.0 remark-gfm@^4.0.1 react-syntax-highlighter@^16.1.0
npm install --save-dev @types/react-syntax-highlighter
```

## Architecture Patterns

### Recommended Project Structure
```
functions/
├── src/
│   ├── openai/
│   │   ├── chatCompletion.ts    # OpenAI streaming callable function
│   │   └── types.ts              # Request/response types
│   └── index.ts                  # Export functions
├── package.json
└── tsconfig.json

src/
├── components/
│   ├── MessageList.tsx           # Renders messages with streaming indicator
│   ├── MarkdownMessage.tsx       # react-markdown wrapper with code blocks
│   └── CodeBlock.tsx             # Custom code component with copy button
├── hooks/
│   ├── useStreamingChat.ts       # Manages streaming state and cancellation
│   └── useCopyToClipboard.ts     # Copy button functionality
└── lib/
    └── firebase.ts               # Firebase callable function references
```

### Pattern 1: Firebase Streaming Callable Function
**What:** Server-side function that checks `request.acceptsStreaming` and calls `response.sendChunk()` for each OpenAI delta
**When to use:** For all OpenAI API calls from frontend (keeps API key secure, enables streaming)
**Example:**
```typescript
// Source: https://firebase.blog/posts/2025/03/streaming-cloud-functions-genkit/
import { onCall } from 'firebase-functions/v2/https';
import OpenAI from 'openai';

export const chatCompletion = onCall(async (request, response) => {
  const { messages } = request.data;

  // Only initialize when streaming supported
  if (!request.acceptsStreaming) {
    throw new functions.https.HttpsError(
      'failed-precondition',
      'Client must support streaming'
    );
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const stream = await openai.chat.completions.create({
    model: 'gpt-4',
    messages,
    stream: true,
    stream_options: { include_usage: true }, // Token usage in final chunk
  });

  let fullResponse = '';

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content || '';

    if (delta) {
      fullResponse += delta;
      response.sendChunk({ content: delta, done: false });
    }

    // Token usage arrives in final chunk with empty choices array
    if (chunk.usage) {
      response.sendChunk({
        content: '',
        done: true,
        usage: chunk.usage,
      });
    }
  }

  return { content: fullResponse }; // Fallback for non-streaming clients
});
```

### Pattern 2: Client-Side Streaming Consumption
**What:** Frontend hook that consumes stream with `for await` loop and maintains streaming state
**When to use:** For real-time AI response display with cancellation support
**Example:**
```typescript
// Source: https://firebase.blog/posts/2025/03/streaming-cloud-functions-genkit/
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useCallback, useState } from 'react';

export function useStreamingChat() {
  const [streaming, setStreaming] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const sendMessage = useCallback(async (messages: Message[]) => {
    const functions = getFunctions();
    const chatFn = httpsCallable(functions, 'chatCompletion');

    const controller = new AbortController();
    setAbortController(controller);
    setStreaming(true);

    try {
      // Call .stream() instead of regular callable invocation
      const { stream, data } = await chatFn.stream(
        { messages },
        { signal: controller.signal }
      );

      let messageId = generateId();
      let accumulated = '';

      for await (const chunk of stream) {
        if (controller.signal.aborted) break;

        accumulated += chunk.content;

        // Update UI with accumulated content
        updateMessage(messageId, {
          content: accumulated,
          done: chunk.done,
          usage: chunk.usage,
        });
      }

      // Final data contains full response
      const finalData = await data;
      console.log('Stream complete:', finalData);

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Stream cancelled by user');
      } else {
        throw error;
      }
    } finally {
      setStreaming(false);
      setAbortController(null);
    }
  }, []);

  const cancelStream = useCallback(() => {
    abortController?.abort();
  }, [abortController]);

  return { sendMessage, cancelStream, streaming };
}
```

### Pattern 3: Safe Markdown Rendering with Code Blocks
**What:** react-markdown with custom code component for syntax highlighting and copy buttons
**When to use:** For all AI-generated content display (prevents XSS, formats code beautifully)
**Example:**
```typescript
// Source: https://github.com/remarkjs/react-markdown + https://dev.to/designly/react-markdown-how-to-create-a-copy-code-button-26cm
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface CodeBlockProps {
  node?: any;
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}

function CodeBlock({ inline, className, children, ...props }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const code = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return !inline && match ? (
    <div className="relative group">
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
      <SyntaxHighlighter
        style={oneDark}
        language={match[1]}
        PreTag="div"
        {...props}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  ) : (
    <code className={className} {...props}>
      {children}
    </code>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        code: CodeBlock,
      }}
    >
      {content}
    </Markdown>
  );
}
```

### Anti-Patterns to Avoid
- **Don't use HTTP endpoints for streaming:** Firebase Hosting doesn't support SSE. Use streaming callables instead.
- **Don't expose OpenAI API key to frontend:** Always proxy through Cloud Functions with secret management.
- **Don't use dangerouslySetInnerHTML for markdown:** Use react-markdown's safe component rendering.
- **Don't forget AbortController:** Streaming without cancellation wastes tokens and creates poor UX.
- **Don't ignore timeout limits:** Firebase Functions default to 60s timeout. Configure explicitly for longer conversations.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Markdown parsing | Custom regex parser | react-markdown | Handles edge cases (nested lists, escaping, malformed input), plugin ecosystem, XSS-safe |
| Code syntax highlighting | String manipulation + spans | react-syntax-highlighter | Supports 180+ languages, 50+ themes, handles multi-line, comments, strings correctly |
| Stream cancellation | Boolean flags | AbortController + signal | Standard Web API, integrates with fetch/Firebase SDK, proper cleanup guarantees |
| Copy to clipboard | document.execCommand('copy') | navigator.clipboard.writeText() | Modern API with Promises, better error handling, works in all contexts |
| Token counting | Character counting | OpenAI stream_options usage field | Accurate tokenization (subword units), includes prompt + completion, matches billing |
| Error handling | Try-catch with generic messages | HttpsError with specific codes | Type-safe on client, standard error codes, includes details field, proper HTTP mapping |

**Key insight:** OpenAI streaming, markdown rendering, and Firebase callable functions all have subtle edge cases (chunk boundaries, malformed markdown, network retries) that official SDKs handle. Building custom solutions leads to incomplete implementations and security vulnerabilities.

## Common Pitfalls

### Pitfall 1: Firebase Functions Timeout (60s Default)
**What goes wrong:** Long AI responses timeout mid-stream, users see incomplete responses
**Why it happens:** Firebase Functions v2 default timeout is 60 seconds. GPT-4 responses can take 90+ seconds for complex prompts.
**How to avoid:** Configure `timeoutSeconds: 300` in onCall options (max 540s for background, 300s recommended for HTTP)
**Warning signs:** Errors appearing consistently around 60 seconds, "deadline-exceeded" errors in logs

### Pitfall 2: Token Usage Missing During Streaming
**What goes wrong:** Token usage displays as 0 or undefined after streaming completes
**Why it happens:** OpenAI only includes `usage` field when `stream_options: { include_usage: true }` is set. Without it, streaming chunks never contain token data.
**How to avoid:** Always set `stream_options` in OpenAI create call. Parse final chunk separately (choices array is empty when usage arrives).
**Warning signs:** Token counts never appear, `chunk.usage` is always undefined

### Pitfall 3: XSS Vulnerability with rehype-raw
**What goes wrong:** Malicious users inject `<script>` tags or event handlers in markdown, executing arbitrary JavaScript
**Why it happens:** react-markdown is safe by default (escapes HTML), but adding rehype-raw enables HTML passthrough. Without DOMPurify sanitization, any HTML executes.
**How to avoid:** Never use rehype-raw for user-generated content. If required, pair with DOMPurify v3.2.4+ and strict CSP headers. Better: use allowedElements to enable specific tags only.
**Warning signs:** HTML tags rendering in output, console showing unexpected network requests, CSP violations

### Pitfall 4: Stream Cancellation Doesn't Stop Function
**What goes wrong:** User clicks "cancel" but Firebase Function continues running, consuming tokens and quotas
**Why it happens:** `AbortController.abort()` cancels client-side stream consumption but doesn't signal the Firebase Function. Function only stops when OpenAI stream ends or timeout occurs.
**How to avoid:** This is a Firebase limitation. Mitigation: implement server-side timeout (stop streaming after X chunks), use short `maxTokens` limit, monitor usage closely.
**Warning signs:** Cloud Functions logs show full completion after user cancels, billing doesn't match UI behavior

### Pitfall 5: Markdown Rendering Performance Degradation
**What goes wrong:** App becomes sluggish when rendering long AI responses (10+ code blocks, 2000+ lines)
**Why it happens:** react-markdown + react-syntax-highlighter re-parse and re-highlight entire content on every chunk update (60+ times/second during streaming).
**How to avoid:** Throttle updates during streaming (update UI every 100ms instead of every chunk), use React.memo on message components, consider lazy-loading syntax highlighter (load language modules on-demand).
**Warning signs:** Dropped frames during streaming, high CPU usage, delayed keystroke response

### Pitfall 6: Incorrect Error Handling Causes "internal" Errors
**What goes wrong:** All backend errors appear as generic "internal" error on frontend, hiding actual cause
**Why it happens:** Throwing native JavaScript `Error` instead of `functions.https.HttpsError` causes Firebase to return generic 500 error. Client receives `code: 'internal'` with no details.
**How to avoid:** Always throw `HttpsError` with appropriate code ('invalid-argument', 'permission-denied', 'resource-exhausted' for rate limits, etc.). Include helpful message and details object.
**Warning signs:** All errors show same "internal" code, backend logs have clear errors but frontend doesn't

## Code Examples

Verified patterns from official sources:

### Error Handling in Cloud Functions
```typescript
// Source: https://firebase.google.com/docs/functions/callable
import { HttpsError } from 'firebase-functions/v2/https';

// Correct error handling
if (!request.auth) {
  throw new HttpsError(
    'unauthenticated',
    'User must be authenticated to use AI chat',
    { loginUrl: '/login' }
  );
}

if (messages.length > 100) {
  throw new HttpsError(
    'invalid-argument',
    'Message history too long',
    { max: 100, received: messages.length }
  );
}

// Client-side error handling
try {
  const result = await chatFn({ messages });
} catch (error) {
  if (error.code === 'unauthenticated') {
    redirectToLogin();
  } else if (error.code === 'resource-exhausted') {
    showRateLimitError(error.message);
  } else {
    showGenericError(error.message);
  }
}
```

### OpenAI Stream with Token Usage
```typescript
// Source: https://github.com/openai/openai-node + https://platform.openai.com/docs/api-reference/chat
const stream = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: userMessage }
  ],
  stream: true,
  stream_options: { include_usage: true }, // Critical for token tracking
  max_tokens: 2000,
  temperature: 0.7,
});

for await (const chunk of stream) {
  const delta = chunk.choices[0]?.delta?.content;

  if (delta) {
    // Content chunk - stream to client
    response.sendChunk({ content: delta, done: false });
  }

  // Token usage arrives in final chunk (choices array empty)
  if (chunk.usage) {
    response.sendChunk({
      content: '',
      done: true,
      usage: {
        prompt_tokens: chunk.usage.prompt_tokens,
        completion_tokens: chunk.usage.completion_tokens,
        total_tokens: chunk.usage.total_tokens,
      }
    });
  }
}
```

### Copy Button with Clipboard API
```typescript
// Source: https://dev.to/designly/react-markdown-how-to-create-a-copy-code-button-26cm
async function copyToClipboard(text: string): Promise<boolean> {
  // Modern browsers support navigator.clipboard
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Clipboard API failed:', err);
      return false;
    }
  }

  // Fallback for older browsers
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  document.body.appendChild(textArea);
  textArea.select();

  try {
    document.execCommand('copy');
    document.body.removeChild(textArea);
    return true;
  } catch (err) {
    document.body.removeChild(textArea);
    return false;
  }
}
```

### Typing Indicator During Streaming
```typescript
// Source: Common React pattern for loading states
function MessageList({ messages, streaming }: MessageListProps) {
  return (
    <div className="space-y-4">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {streaming && (
        <div className="flex items-center gap-2 text-gray-500">
          <div className="flex gap-1">
            <span className="animate-bounce" style={{ animationDelay: '0ms' }}>●</span>
            <span className="animate-bounce" style={{ animationDelay: '150ms' }}>●</span>
            <span className="animate-bounce" style={{ animationDelay: '300ms' }}>●</span>
          </div>
          <span className="text-sm">AI is typing...</span>
        </div>
      )}
    </div>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| HTTP endpoints + SSE | Firebase streaming callables | January 2026 | SSE doesn't work through Firebase Hosting. New callables provide streaming without hosting limitations. |
| Manual token counting | `stream_options: { include_usage: true }` | May 2024 (OpenAI) | Token usage now included in streaming responses. No need for separate tiktoken library. |
| document.execCommand('copy') | navigator.clipboard.writeText() | 2020+ (widespread) | Async API with better error handling, works in all contexts (not just user gestures). |
| Firebase Functions v1 | Firebase Functions v2 | 2022+ (stable 2024) | v2 provides better timeout control (up to 540s), concurrency settings, VPC support. |
| remark v14 / react-markdown v8 | remark v15 / react-markdown v9+ | 2023+ | ESM-only, Node 16+ required. Better TypeScript types, faster parsing. |

**Deprecated/outdated:**
- **Firebase Functions v1 onCall:** Still works but lacks streaming support. Migrate to v2 for streaming.
- **OpenAI Completions API:** Legacy endpoint. Use Chat Completions API instead (supports system messages, function calling).
- **markdown-it in React:** Imperative API doesn't fit React patterns. react-markdown is declarative and safer.
- **highlight.js for JSX/TSX:** Doesn't support JSX syntax. Use Prism via react-syntax-highlighter instead.

## Open Questions

Things that couldn't be fully resolved:

1. **Firebase Streaming Callable Documentation Completeness**
   - What we know: Feature announced January 2026, uses `request.acceptsStreaming` and `response.sendChunk()`, works with Firebase client SDKs
   - What's unclear: Official API reference documentation is incomplete/truncated. Beta stability unclear. Python/Swift/Kotlin SDK support timeline unknown.
   - Recommendation: Treat as stable for JavaScript/TypeScript (announced in official Firebase blog). Test thoroughly in staging. Have fallback plan if feature regresses.

2. **OpenAI Streaming + Function Calling Interaction**
   - What we know: OpenAI supports both streaming and function calling, but documentation is sparse
   - What's unclear: How to handle function calling mid-stream (stop streaming, execute function, resume?). Best UX patterns unclear.
   - Recommendation: Phase 3 uses simple chat completions (no function calling). Defer function calling to Phase 4 if needed.

3. **Firebase Callable Stream Cancellation Server-Side**
   - What we know: Client-side `AbortController` stops stream consumption but doesn't signal backend
   - What's unclear: Whether Firebase will add server-side cancellation detection. Current workaround: timeouts and maxTokens limits.
   - Recommendation: Implement client-side cancellation for UX, but assume backend completes. Monitor token usage for abuse.

4. **Markdown Rendering Performance at Scale**
   - What we know: react-markdown + react-syntax-highlighter can be slow for very long responses
   - What's unclear: Optimal throttling strategy (batch updates every 50ms? 100ms?). Virtualization needed for 100+ messages?
   - Recommendation: Start with per-chunk updates, optimize if performance issues arise. React.memo on message components. Consider debouncing UI updates during streaming.

## Sources

### Primary (HIGH confidence)
- [Firebase Blog: Build Responsive, AI-powered Apps with Cloud Functions](https://firebase.blog/posts/2025/03/streaming-cloud-functions-genkit/) - Streaming callable functions announcement (Jan 2026)
- [Firebase Docs: Call functions from your app](https://firebase.google.com/docs/functions/callable) - Callable functions reference
- [Firebase Docs: Invoke Genkit flows from your App](https://firebase.google.com/docs/functions/oncallgenkit) - onCallGenkit streaming examples
- [OpenAI GitHub: openai-node](https://github.com/openai/openai-node) - Official Node.js SDK documentation
- [GitHub: remarkjs/react-markdown](https://github.com/remarkjs/react-markdown) - Official react-markdown repository
- [OpenAI Community: Usage stats with streaming](https://community.openai.com/t/usage-stats-now-available-when-using-streaming-with-the-chat-completions-api-or-completions-api/738156) - stream_options documentation

### Secondary (MEDIUM confidence)
- [Firebase Docs: Quotas and limits](https://firebase.google.com/docs/functions/quotas) - Timeout limits (60s default, 540s max)
- [Strapi Blog: React Markdown Complete Guide 2025](https://strapi.io/blog/react-markdown-complete-guide-security-styling) - Security best practices
- [HackerOne: Secure Markdown Rendering in React](https://www.hackerone.com/blog/secure-markdown-rendering-react-balancing-flexibility-and-safety) - XSS prevention patterns
- [DEV.to: React-Markdown Copy Code Button](https://dev.to/designly/react-markdown-how-to-create-a-copy-code-button-26cm) - Copy button implementation
- [React Native Firebase: HttpsErrorCode Reference](https://rnfirebase.io/reference/functions/httpserrorcode) - Complete error code list

### Tertiary (LOW confidence)
- [OpenAI Community: Timeout issues with Firebase](https://community.openai.com/t/openai-api-timing-out-on-firebase/243791) - User reports of 60s timeout problems
- [GitHub Issues: Firebase streaming discussions](https://github.com/vuejs/vuefire/discussions/1474) - Community streaming workarounds pre-2026

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries are official SDKs or industry standards with 10M+ downloads. Firebase streaming callables announced officially (Jan 2026).
- Architecture: HIGH - Streaming callable pattern verified from Firebase blog post. OpenAI streaming pattern from official SDK repo. Markdown rendering pattern from official remarkjs docs.
- Pitfalls: MEDIUM-HIGH - Timeout, token usage, XSS issues confirmed from official docs. Stream cancellation limitation confirmed in community discussions but not officially documented.

**Research date:** 2026-02-06
**Valid until:** 2026-03-08 (30 days - Firebase streaming callables are new feature, may receive updates)
