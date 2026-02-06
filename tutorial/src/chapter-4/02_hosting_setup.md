# Firebase Hosting 설정

Vite SPA를 Firebase Hosting에 배포하려면 `firebase.json`에 hosting 설정이 필요합니다.

## firebase.json 구성

프로젝트 루트의 `firebase.json`:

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
        "source": "/index.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache, no-store, must-revalidate"
          }
        ]
      }
    ]
  }
}
```

## 핵심 설정 설명

### public 디렉토리

```json
"public": "frontend/dist"
```

- Vite는 `dist/`에 빌드 출력 (Create React App은 `build/`)
- 경로는 프로젝트 루트 기준

> **주의:** `"public": "build"`로 설정하면 빈 사이트가 배포됩니다!

### SPA Rewrites

```json
"rewrites": [{ "source": "**", "destination": "/index.html" }]
```

- 모든 경로를 `index.html`로 리디렉트
- React Router가 클라이언트에서 라우팅 처리
- 없으면: `/chat/abc123` 직접 접근 시 404

### 캐시 헤더

**JS/CSS 파일:**
```json
"value": "public, max-age=31536000, immutable"
```
- 1년 캐시 (31536000초)
- `immutable`: 파일이 절대 변경되지 않음을 명시
- 해시된 파일명 덕분에 안전 (새 버전 = 새 파일명)

**index.html:**
```json
"value": "no-cache, no-store, must-revalidate"
```
- 캐시 금지
- 항상 서버에서 최신 버전 확인
- 새 배포 시 즉시 반영

> **Tip:** 이 전략이 중요한 이유 - 사용자가 새로고침 없이도 최신 버전을 받습니다.

## 확인

- [ ] `firebase.json`에 hosting 섹션 존재
- [ ] `public`이 `frontend/dist`로 설정
- [ ] rewrites 규칙 설정됨
