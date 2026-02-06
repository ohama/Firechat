# 배포

프로덕션 배포는 세 단계로 진행합니다:
1. 시크릿 설정 (OPENAI_API_KEY)
2. 빌드
3. Firebase 배포

## 1. 시크릿 설정

OpenAI API 키를 Firebase Secret Manager에 저장합니다:

```bash
firebase functions:secrets:set OPENAI_API_KEY
```

프롬프트가 나타나면 API 키를 붙여넣습니다:

```
? Enter a value for OPENAI_API_KEY [hidden]
```

> **주의:** API 키는 절대 코드에 직접 작성하지 마세요!

### 시크릿 확인

```bash
firebase functions:secrets:access OPENAI_API_KEY
```

## 2. 코드에서 시크릿 사용

`functions/src/openai/chatCompletion.ts`:

```typescript
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import OpenAI from 'openai';

// 시크릿 정의
const openaiApiKey = defineSecret('OPENAI_API_KEY');

export const chatCompletion = onRequest(
  {
    timeoutSeconds,
    cors: true,
    secrets: [openaiApiKey], // 함수에 바인딩 (필수!)
  },
  async (request, response) => {
    // Initialize OpenAI with secret value (inside handler)
    const openai = new OpenAI({
      apiKey: openaiApiKey.value(), // 런타임에 값 읽기
    });
    // ...
  }
);
```

**중요 포인트:**
- `defineSecret()`: 시크릿 참조 정의
- `secrets: [openaiApiKey]`: 함수에 시크릿 바인딩 (빠뜨리면 작동 안 함!)
- `.value()`: 핸들러 내부에서만 호출

## 3. 배포 스크립트

프로젝트 루트의 `package.json`:

```json
{
  "scripts": {
    "build": "cd frontend && npm run build",
    "deploy:rules": "firebase deploy --only firestore:rules",
    "deploy:functions": "firebase deploy --only functions",
    "deploy:hosting": "firebase deploy --only hosting",
    "deploy:all": "npm run build && firebase deploy --only firestore:rules,functions,hosting"
  }
}
```

## 4. 전체 배포 실행

```bash
npm run deploy:all
```

### 배포 순서가 중요한 이유

1. **rules 먼저**: 새 코드가 접근하는 경로의 규칙 선적용
2. **functions 다음**: API 엔드포인트 준비
3. **hosting 마지막**: 프론트엔드가 호출할 백엔드 준비 완료

## 5. 배포 확인

배포 완료 후 URL 확인:

```
✔ Deploy complete!

Hosting URL: https://your-project.web.app
```

이 URL로 접속하여 앱이 정상 작동하는지 확인합니다.

## 확인

- [ ] 시크릿 설정 완료
- [ ] 배포 성공
- [ ] HTTPS URL로 앱 접속 가능
- [ ] 로그인 및 채팅 정상 작동
