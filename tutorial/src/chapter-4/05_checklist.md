# 프로덕션 체크리스트

배포 전 확인해야 할 항목들입니다.

## 보안 체크리스트

### API 키 및 시크릿

- [ ] OpenAI API 키가 코드에 없음
- [ ] API 키가 Firebase Secret Manager에 저장됨
- [ ] `.env` 파일이 `.gitignore`에 포함됨
- [ ] 프론트엔드 코드에 민감한 정보 없음

### Firestore 보안 규칙

- [ ] 기본 거부 규칙 (`allow read, write: if false;`)
- [ ] 인증된 사용자만 자신의 데이터 접근
- [ ] 다른 사용자 데이터 접근 불가 테스트 완료

```javascript
// firestore.rules 확인
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null
                        && request.auth.uid == userId;
    }
  }
}
```

### Firebase Functions

- [ ] 인증 토큰 검증 (`request.auth` 또는 `verifyIdToken`)
- [ ] CORS 설정 확인
- [ ] 에러 시 민감한 정보 노출 안 함

## 성능 체크리스트

### 빌드 최적화

- [ ] 프로덕션 빌드 사용 (`npm run build`)
- [ ] 코드 스플리팅 설정됨
- [ ] 소스맵 비활성화 (`sourcemap: false`)

### 캐싱 전략

- [ ] 정적 자산에 장기 캐시 헤더
- [ ] `index.html`에 no-cache 헤더
- [ ] 해시된 파일명 사용 확인

### Core Web Vitals

- [ ] LCP < 2.5s (3G에서)
- [ ] FCP < 1.8s
- [ ] INP < 200ms
- [ ] CLS < 0.1

## 기능 체크리스트

### 인증

- [ ] 이메일/비밀번호 로그인
- [ ] Google 로그인 (모바일에서도)
- [ ] 로그아웃
- [ ] 세션 유지 (새로고침 후)

### 채팅

- [ ] 새 대화 생성
- [ ] 메시지 전송
- [ ] AI 스트리밍 응답
- [ ] 마크다운 렌더링
- [ ] 코드 블록 복사

### UI/UX

- [ ] 다크모드 토글
- [ ] 모바일 레이아웃
- [ ] 로딩 상태 표시
- [ ] 에러 메시지 표시

## 배포 후 체크리스트

### 접근성

- [ ] HTTPS로만 접근 가능
- [ ] 모바일 브라우저에서 정상 작동
- [ ] 다양한 화면 크기에서 테스트

### 모니터링

- [ ] Firebase Console에서 Functions 로그 확인
- [ ] 에러 발생 시 알림 설정 (선택)
- [ ] 사용량 알림 설정 (선택)

## 최종 확인

모든 항목을 체크했다면, 프로덕션 배포 준비 완료입니다!

```bash
# 최종 배포
npm run deploy:all
```

배포 후 URL을 팀원이나 친구에게 공유하여 실제 사용 테스트를 진행하세요.

---

## 축하합니다!

Firechat 튜토리얼을 모두 완료했습니다.

이 튜토리얼에서 배운 것:
- React로 채팅 UI 구축
- Firebase Authentication으로 사용자 인증
- Firestore로 실시간 데이터 관리
- Cloud Functions로 OpenAI API 연동
- Firebase Hosting으로 프로덕션 배포

이제 여러분만의 AI 채팅 앱을 만들어보세요!
