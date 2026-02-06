# 모바일 테스팅

프로덕션 앱은 다양한 기기에서 테스트해야 합니다.

## Chrome DevTools 기기 에뮬레이션

가장 빠른 모바일 테스트 방법:

1. Chrome에서 앱 열기
2. F12 (DevTools 열기)
3. Ctrl+Shift+M (기기 모드 토글)
4. 상단에서 기기 선택 (iPhone 14, Galaxy S21 등)

### 테스트할 항목

- [ ] 레이아웃이 화면에 맞는지 (가로 스크롤 없음)
- [ ] 터치 타겟이 충분히 큰지 (최소 44x44px)
- [ ] 키보드가 입력창을 가리지 않는지
- [ ] 다크모드가 정상 작동하는지

## 네트워크 쓰로틀링

느린 네트워크에서의 성능 확인:

1. DevTools > Network 탭
2. "No throttling" 드롭다운 클릭
3. "Slow 3G" 선택
4. 페이지 새로고침

### 성능 목표

| 지표 | 목표 | 설명 |
|------|------|------|
| LCP | < 2.5s | 가장 큰 콘텐츠 표시 시간 |
| FCP | < 1.8s | 첫 콘텐츠 표시 시간 |
| INP | < 200ms | 인터랙션 응답 시간 |

## Lighthouse 감사

자동화된 성능/접근성 테스트:

### DevTools에서 실행

1. DevTools > Lighthouse 탭
2. Categories: Performance, Accessibility, Best Practices
3. Device: Mobile
4. "Analyze page load" 클릭

### CLI에서 실행

```bash
npx lighthouse https://your-app.web.app --view
```

### 점수 해석

| 점수 | 상태 | 조치 |
|------|------|------|
| 90-100 | 우수 | 유지 |
| 50-89 | 보통 | 개선 권장 |
| 0-49 | 나쁨 | 즉시 개선 필요 |

**최소 목표:** Performance 70+

## 실제 기기 테스트

에뮬레이션으로는 발견 못하는 문제도 있습니다:

- **iOS Safari**: WebKit 특유 버그
- **Samsung Internet**: 삼성 기기 기본 브라우저
- **저사양 기기**: 실제 성능 체감

### 테스트 시나리오

1. **인증 흐름**
   - [ ] 이메일 로그인 (모바일 키보드)
   - [ ] Google 로그인 (팝업/리다이렉트)

2. **채팅 기능**
   - [ ] 메시지 입력 (키보드 표시)
   - [ ] 스트리밍 응답 표시
   - [ ] 스크롤 동작

3. **오프라인 동작**
   - [ ] 비행기 모드에서 적절한 에러 메시지

## 확인

- [ ] Chrome DevTools에서 모바일 레이아웃 확인
- [ ] Slow 3G에서 LCP < 2.5s
- [ ] Lighthouse Performance 70+
- [ ] (선택) 실제 기기 테스트 완료
