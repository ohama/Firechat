# 빌드 설정

Vite는 기본적으로 프로덕션에 최적화된 빌드를 생성하지만,
코드 스플리팅 설정으로 초기 로딩 시간을 더 줄일 수 있습니다.

## 코드 스플리팅이란?

하나의 큰 번들 대신 여러 작은 청크로 나누는 것입니다:

```
// 스플리팅 전
main.js (500KB) - 모든 코드 포함

// 스플리팅 후
main.js (50KB) - 앱 코드만
react-vendor.js (150KB) - React
firebase-vendor.js (200KB) - Firebase
markdown-vendor.js (100KB) - 마크다운
```

**이점:**
- 각 청크 개별 캐싱 (React 업데이트해도 앱 코드 재다운로드 불필요)
- 필요한 코드만 먼저 로딩
- 해시된 파일명으로 자동 캐시 무효화

## vite.config.ts 설정

`frontend/vite.config.ts`:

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

    // Disable source maps in production
    sourcemap: false,

    // Chunk splitting strategy
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime - rarely changes, long cache
          'react-vendor': ['react', 'react-dom'],
          // Firebase SDK - changes with upgrades
          'firebase-vendor': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          // Markdown rendering - relatively large
          'markdown-vendor': ['react-markdown', 'react-syntax-highlighter', 'remark-gfm'],
        },
      },
    },

    // Increase warning threshold
    chunkSizeWarningLimit: 500,
  },
});
```

### 설정 설명

| 옵션 | 값 | 설명 |
|------|-----|------|
| `target` | `es2020` | 최신 브라우저 대상 (더 작은 번들) |
| `minify` | `esbuild` | 빠른 압축 (terser보다 빠름) |
| `sourcemap` | `false` | 프로덕션에서 소스맵 비활성화 |
| `manualChunks` | 객체 | 수동 청크 분리 설정 |

### 청크 분리 전략

- **react-vendor**: React 핵심 - 거의 변경 안 됨
- **firebase-vendor**: Firebase SDK - 업그레이드 시에만 변경
- **markdown-vendor**: 마크다운 렌더링 - 크기가 커서 분리

## 빌드 실행

```bash
cd frontend
npm run build
```

빌드 후 `dist/assets/` 확인:

```
dist/assets/
├── index-a1b2c3d4.js      # 메인 앱
├── react-vendor-e5f6g7.js  # React
├── firebase-vendor-h8i9.js # Firebase
└── markdown-vendor-j0k1.js # 마크다운
```

> 파일명의 해시(a1b2c3d4)는 내용이 변경될 때마다 바뀝니다.
> 이를 통해 브라우저 캐시가 자동으로 무효화됩니다.

## 확인

- [ ] `npm run build` 성공
- [ ] `dist/assets/`에 vendor 청크 파일 존재
- [ ] 빌드 경고 없음 (또는 500KB 미만)
