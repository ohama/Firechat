# Phase 4: Production Deployment - Research

**Researched:** 2026-02-06
**Domain:** Firebase Hosting, Vite Production Build, Mobile Deployment
**Confidence:** HIGH

## Summary

This research covers the complete production deployment workflow for the Firechat application, including Firebase Hosting configuration for Vite React SPAs, build optimization strategies, secure secrets management for Firebase Functions, and mobile browser testing considerations.

The established approach for deploying Vite React apps to Firebase Hosting involves:
1. Building the frontend with optimized Vite production settings
2. Configuring Firebase Hosting with SPA rewrites and cache headers
3. Deploying Firebase Functions with proper secrets management
4. Deploying Firestore security rules to production
5. Verifying mobile browser compatibility and performance

**Primary recommendation:** Use `firebase deploy` with explicit service targeting to deploy hosting, functions, and rules separately for controlled production releases.

## Standard Stack

### Core Deployment Tools

| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| Firebase CLI | 13.x+ | Deploy all Firebase services | Official Google tooling, handles hosting/functions/rules |
| Vite | 7.x | Production builds | Tree shaking, code splitting, fast builds |
| firebase-tools | 13.x+ | CI/CD integration | GitHub Actions, service account auth |

### Supporting Tools

| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| Lighthouse | Chrome DevTools | Performance auditing | Pre-launch mobile performance checks |
| Chrome DevTools | Latest | Device emulation | Mobile viewport and network testing |
| Firebase Emulator Suite | Latest | Pre-deploy testing | Security rules validation |

### No Additional Libraries Needed

The current stack (Vite 7.x, Firebase 12.x, React 19) already includes everything needed for production deployment. No new dependencies required.

## Architecture Patterns

### Firebase Hosting Configuration for Vite SPA

The `firebase.json` must be updated to include hosting configuration:

```json
{
  "hosting": {
    "public": "frontend/dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**/*.@(js|css)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "**/*.@(jpg|jpeg|gif|png|svg|webp|woff2)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "/index.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache, no-store, must-revalidate"
          }
        ]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "functions": [
    {
      "source": "functions",
      "codebase": "default",
      "ignore": ["node_modules", ".git", "firebase-debug.log", "firebase-debug.*.log"],
      "predeploy": ["npm --prefix \"$RESOURCE_DIR\" run build"]
    }
  ]
}
```

**Key Points:**
- `public: "frontend/dist"` - Vite outputs to `dist`, not `build`
- `rewrites` - Essential for SPA client-side routing
- `headers` - Long cache for hashed assets, no-cache for index.html

### Vite Production Build Optimization

Update `frontend/vite.config.ts` for production optimization:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Target modern browsers for smaller bundles
    target: 'es2020',

    // Enable minification (default is true)
    minify: 'esbuild',

    // Generate source maps for debugging (optional)
    sourcemap: false,

    // Chunk splitting strategy
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime
          'react-vendor': ['react', 'react-dom'],
          // Firebase SDK
          'firebase-vendor': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          // Markdown rendering
          'markdown-vendor': ['react-markdown', 'react-syntax-highlighter', 'remark-gfm'],
        },
      },
    },

    // Increase warning threshold if needed
    chunkSizeWarningLimit: 500,
  },
});
```

**Chunk Splitting Benefits:**
- `react-vendor`: Core React (rarely changes, long cache)
- `firebase-vendor`: Firebase SDK (changes with upgrades)
- `markdown-vendor`: Markdown components (lazy load potential)

### Firebase Functions Secrets Management

Update `functions/src/openai/chatCompletion.ts` to use defineSecret:

```typescript
import { onRequest } from 'firebase-functions/v2/https';
import { defineInt, defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';

// Define secret for OpenAI API key
const openaiApiKey = defineSecret('OPENAI_API_KEY');

// Runtime parameters
const timeoutSeconds = defineInt('CHAT_TIMEOUT_SECONDS', { default: 300 });

export const chatCompletion = onRequest(
  {
    timeoutSeconds,
    cors: true,
    secrets: [openaiApiKey], // Bind secret to function
  },
  async (request, response) => {
    // Initialize OpenAI with secret value
    const openai = new OpenAI({
      apiKey: openaiApiKey.value(),
    });

    // ... rest of function
  }
);
```

**Setting Secrets:**
```bash
# Set the secret (prompted for value)
firebase functions:secrets:set OPENAI_API_KEY

# Verify secret exists
firebase functions:secrets:access OPENAI_API_KEY

# List all secrets
firebase functions:secrets:get
```

### Deployment Order

```bash
# 1. Build frontend
cd frontend && npm run build

# 2. Deploy Firestore rules first (security)
firebase deploy --only firestore:rules

# 3. Deploy functions (with secrets)
firebase deploy --only functions

# 4. Deploy hosting last
firebase deploy --only hosting

# Or deploy all at once
firebase deploy --only firestore:rules,functions,hosting
```

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Cache invalidation | Manual versioning | Vite hash-based filenames | Automatic cache busting |
| SPA routing on server | Custom redirects | Firebase `rewrites` | Built-in, tested |
| Secrets management | `.env` files in production | Firebase Secret Manager | Encrypted, auditable |
| Security rules testing | Manual browser tests | Firebase Emulator Suite | Automated, reproducible |
| Mobile testing | Physical devices only | Chrome DevTools + real devices | Coverage + convenience |
| Performance metrics | Custom analytics | Lighthouse + PageSpeed Insights | Industry standard |

**Key insight:** Firebase provides integrated tooling for deployment that handles edge cases (CDN invalidation, SSL certificates, global distribution) automatically.

## Common Pitfalls

### Pitfall 1: Using `build` instead of `dist` for Vite

**What goes wrong:** Firebase Hosting cannot find the built files.
**Why it happens:** Create React App uses `build/`, but Vite uses `dist/`.
**How to avoid:** Set `"public": "frontend/dist"` in firebase.json.
**Warning signs:** Deploy succeeds but site shows 404 or Firebase placeholder page.

### Pitfall 2: Missing SPA Rewrites

**What goes wrong:** Direct URL navigation or page refresh returns 404.
**Why it happens:** Firebase tries to serve files that don't exist (e.g., `/chat/123`).
**How to avoid:** Add `rewrites` rule to send all requests to `index.html`.
**Warning signs:** App works when clicking links but fails on refresh or direct URL.

### Pitfall 3: OPENAI_API_KEY Not Bound to Function

**What goes wrong:** Function deploys but returns 500 errors.
**Why it happens:** `defineSecret` declares the secret but doesn't bind it to the function.
**How to avoid:** Include `secrets: [openaiApiKey]` in function options.
**Warning signs:** `process.env.OPENAI_API_KEY` returns undefined in production.

### Pitfall 4: Deploying Rules After Code

**What goes wrong:** Brief window of security vulnerability.
**Why it happens:** New code may access paths not covered by old rules.
**How to avoid:** Deploy rules BEFORE deploying code that uses new paths.
**Warning signs:** Console errors about permission denied, then they stop.

### Pitfall 5: Caching index.html

**What goes wrong:** Users see old version of app after deployment.
**Why it happens:** Browser caches index.html with old asset references.
**How to avoid:** Set `no-cache` header for index.html, long cache for hashed assets.
**Warning signs:** Users report "not seeing new features" until hard refresh.

### Pitfall 6: Functions Memory/Timeout Defaults

**What goes wrong:** Streaming responses cut off mid-response.
**Why it happens:** Default timeout is 60s, may be insufficient for long AI responses.
**How to avoid:** Set `timeoutSeconds` appropriately (300s for streaming).
**Warning signs:** Responses consistently cut off around 60 seconds.

### Pitfall 7: Security Rules Propagation Delay

**What goes wrong:** Rules changes don't take effect immediately.
**Why it happens:** Firebase caches rules; updates take up to 10 minutes to propagate.
**How to avoid:** Wait after deploying rules before testing in production.
**Warning signs:** Permission denied errors that resolve after waiting.

## Code Examples

### Complete firebase.json for Production

```json
{
  "hosting": {
    "public": "frontend/dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**/*.@(js|css)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "**/*.@(jpg|jpeg|gif|png|svg|webp|ico)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "**/*.@(woff|woff2|ttf|eot)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          },
          {
            "key": "Access-Control-Allow-Origin",
            "value": "*"
          }
        ]
      },
      {
        "source": "/index.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache, no-store, must-revalidate"
          }
        ]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "functions": [
    {
      "source": "functions",
      "codebase": "default",
      "ignore": [
        "node_modules",
        ".git",
        "firebase-debug.log",
        "firebase-debug.*.log"
      ],
      "predeploy": [
        "npm --prefix \"$RESOURCE_DIR\" run build"
      ]
    }
  ]
}
```

### Deployment Script (package.json root)

```json
{
  "scripts": {
    "build": "cd frontend && npm run build",
    "deploy:rules": "firebase deploy --only firestore:rules",
    "deploy:functions": "firebase deploy --only functions",
    "deploy:hosting": "firebase deploy --only hosting",
    "deploy:all": "npm run build && firebase deploy --only firestore:rules,functions,hosting",
    "deploy:prod": "npm run build && firebase deploy"
  }
}
```

### Mobile Viewport Meta Tag

Ensure `frontend/index.html` has proper mobile viewport:

```html
<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#000000" />
    <meta name="description" content="Firechat - AI Chat Application" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <title>Firechat</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## Mobile Testing Checklist

### Device/Browser Combinations

| Platform | Browsers | Priority |
|----------|----------|----------|
| iOS | Safari, Chrome | HIGH |
| Android | Chrome, Samsung Internet | HIGH |
| Desktop | Chrome, Firefox, Safari, Edge | MEDIUM |

### Test Scenarios

1. **Authentication Flow**
   - [ ] Email/password login on mobile
   - [ ] Google OAuth popup on mobile
   - [ ] Session persistence after app backgrounding

2. **Chat Functionality**
   - [ ] Message input with mobile keyboard
   - [ ] Streaming response display
   - [ ] Scroll behavior during streaming

3. **UI/UX**
   - [ ] Touch targets minimum 44x44px
   - [ ] Virtual keyboard doesn't obscure input
   - [ ] Dark mode works correctly
   - [ ] No horizontal scrolling

4. **Performance**
   - [ ] LCP under 2.5 seconds on 3G
   - [ ] TTI under 5 seconds on 3G
   - [ ] No jank during scrolling

5. **Offline Behavior**
   - [ ] Appropriate error message when offline
   - [ ] App doesn't crash when network lost mid-stream

### Testing Tools

```bash
# Lighthouse performance audit
npx lighthouse https://your-app.web.app --view

# Chrome DevTools network throttling
# - Open DevTools > Network tab > Throttle: Slow 3G
# - Test all critical flows

# Firebase Hosting preview channels
firebase hosting:channel:deploy preview --expires 7d
```

## Performance Optimization

### Core Web Vitals Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | < 2.5s | Time to largest content element |
| FCP (First Contentful Paint) | < 1.8s | Time to first content |
| INP (Interaction to Next Paint) | < 200ms | Responsiveness to interactions |
| CLS (Cumulative Layout Shift) | < 0.1 | Visual stability |

### Optimization Strategies

1. **Code Splitting** - Already configured with manualChunks
2. **Asset Optimization** - Vite handles minification
3. **Lazy Loading** - Consider for markdown renderer
4. **Preconnect** - Add hints for Firebase/OpenAI domains

```html
<!-- Add to index.html head -->
<link rel="preconnect" href="https://firebaseapp.com" />
<link rel="preconnect" href="https://apis.google.com" />
```

## Production Security Checklist

### Before Deployment

- [ ] Firestore rules deny all by default, allow only authenticated users
- [ ] Functions verify Firebase Auth tokens
- [ ] OPENAI_API_KEY stored in Secret Manager, not environment variables
- [ ] Firebase App Check considered (optional but recommended)
- [ ] No sensitive data in client-side code

### After Deployment

- [ ] Test all security rules in production
- [ ] Verify unauthenticated access is blocked
- [ ] Check Functions logs for errors
- [ ] Set up budget alerts in Firebase Console

## Tutorial Chapter 4 Structure

Based on existing tutorial patterns, Chapter 4 should follow this structure:

```
tutorial/src/chapter-4/
├── 00_overview.md          # Chapter intro, learning objectives
├── 01_build_config.md      # Vite production build setup
├── 02_hosting_setup.md     # Firebase Hosting configuration
├── 03_deployment.md        # Deploy process and scripts
├── 04_mobile_testing.md    # Mobile browser verification
└── 05_checklist.md         # Production readiness checklist
```

### Chapter Content Outline

**00_overview.md**
- Learning objectives (deploy to production, verify mobile, security review)
- What learners will accomplish
- Prerequisites (Chapters 1-3 complete)

**01_build_config.md**
- Vite production build configuration
- Code splitting with manualChunks
- Build output analysis

**02_hosting_setup.md**
- firebase.json hosting configuration
- SPA rewrites explanation
- Cache headers for assets

**03_deployment.md**
- Setting OPENAI_API_KEY secret
- Deploy commands and order
- Verifying deployment

**04_mobile_testing.md**
- Chrome DevTools device emulation
- Real device testing
- Performance audit with Lighthouse

**05_checklist.md**
- Pre-launch checklist
- Security verification
- Ongoing monitoring

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `functions.config()` | `defineSecret()` | Firebase Functions v2 | Config deprecated March 2027 |
| CRA build/ | Vite dist/ | Vite adoption | Different output directory |
| FID metric | INP metric | March 2024 | New responsiveness measurement |
| Manual CDN setup | Firebase Hosting CDN | Always | Automatic global distribution |

**Deprecated/Outdated:**
- `firebase-tools --token` auth: Use service account credentials instead
- `functions.config()`: Use `defineSecret()` for secrets, environment variables for config
- `splitVendorChunkPlugin`: Use `manualChunks` directly (deprecated in Vite 5+)

## Open Questions

1. **Firebase App Check**
   - What we know: Protects backend resources from abuse
   - What's unclear: Effort vs benefit for tutorial scope
   - Recommendation: Document as "optional enhancement" in tutorial

2. **Preview Channels for Staging**
   - What we know: Firebase supports preview channels with expiration
   - What's unclear: Whether to include in tutorial
   - Recommendation: Mention as advanced topic, not core content

## Sources

### Primary (HIGH confidence)
- Firebase Hosting Documentation - https://firebase.google.com/docs/hosting/full-config
- Vite Build Guide - https://vite.dev/guide/build
- Firebase Functions Secrets - https://firebase.google.com/docs/functions/config-env
- Firebase Security Checklist - https://firebase.google.com/support/guides/security-checklist
- Firebase Launch Checklist - https://firebase.google.com/support/guides/launch-checklist

### Secondary (MEDIUM confidence)
- Core Web Vitals 2026 - https://web.dev/articles/lcp
- Firebase Hosting Cache Management - https://firebase.google.com/docs/hosting/manage-cache
- Vite manualChunks patterns - https://sambitsahoo.com/blog/vite-code-splitting-that-works.html

### Tertiary (LOW confidence)
- PWA Testing Best Practices - https://www.browserstack.com/guide/how-to-test-pwa
- Mobile performance statistics - https://www.hostinger.com/tutorials/website-load-time-statistics

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official Firebase/Vite documentation
- Architecture: HIGH - Well-established patterns for SPA hosting
- Pitfalls: HIGH - Common issues documented in Firebase community
- Mobile testing: MEDIUM - Best practices vary by project needs
- Performance targets: MEDIUM - Targets are general guidelines

**Research date:** 2026-02-06
**Valid until:** 2026-03-06 (30 days - stable domain)
