# Requirements: Firechat

**Defined:** 2026-02-06
**Core Value:** 초보 개발자가 튜토리얼을 따라하면 동작하는 WebChat을 배포할 수 있어야 한다.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Tutorial

- [~] **TUT-01**: mdBook 구조로 단계별 챕터 구성 *(Phase 1 complete)*
- [~] **TUT-02**: 한국어로 초보자 친화적 개념 설명 *(Phase 1 complete)*
- [~] **TUT-03**: 아키텍처/데이터흐름/컴포넌트 다이어그램 포함 *(Phase 1 complete)*
- [~] **TUT-04**: 각 Phase마다 학습 목표와 완료 체크리스트 *(Phase 1 complete)*

### Authentication

- [x] **AUTH-01**: Google OAuth로 로그인 ✓
- [x] **AUTH-02**: 이메일/비밀번호로 회원가입 및 로그인 ✓
- [x] **AUTH-03**: 로그아웃 버튼 ✓
- [x] **AUTH-04**: 세션 유지 (새로고침 후에도 로그인 상태 유지) ✓

### Chat UI

- [x] **UI-01**: 메시지 목록 표시 (스크롤 가능) ✓
- [x] **UI-02**: 입력창 + 전송 버튼 ✓
- [x] **UI-03**: Enter 전송, Shift+Enter 줄바꿈 ✓
- [x] **UI-04**: 타이핑 인디케이터 (AI 응답 중 표시) ✓
- [x] **UI-05**: 모바일 반응형 레이아웃 ✓
- [x] **UI-06**: 다크/라이트 모드 전환 ✓
- [x] **UI-07**: 키보드 단축키 (Cmd+N 새 채팅 등) ✓

### AI Integration

- [x] **AI-01**: OpenAI API 연동 (Firebase Functions 경유) ✓
- [x] **AI-02**: 스트리밍 응답 (글자가 타이핑되듯 표시) ✓
- [x] **AI-03**: 마크다운 렌더링 (볼드, 이탤릭, 리스트, 코드블록) ✓
- [x] **AI-04**: 코드 문법 하이라이팅 ✓
- [x] **AI-05**: 코드 복사 버튼 ✓
- [x] **AI-06**: 에러 핸들링 (네트워크, API 오류 표시) ✓
- [x] **AI-07**: 스트리밍 취소 (응답 중간에 멈추기) ✓
- [x] **AI-08**: 토큰 사용량 표시 ✓

### Message History

- [x] **MSG-01**: Firestore에 메시지 저장 ✓
- [x] **MSG-02**: 채팅방 목록 표시 ✓
- [x] **MSG-03**: 새 채팅방 생성 ✓
- [x] **MSG-04**: 새로고침 후 히스토리 유지 ✓
- [x] **MSG-05**: 메시지 타임스탬프 표시 ✓
- [x] **MSG-06**: 채팅방 삭제 ✓
- [x] **MSG-07**: 대화 내보내기 (JSON/Markdown) ✓

### Deployment

- [ ] **DEP-01**: Firebase Hosting 배포
- [ ] **DEP-02**: HTTPS URL로 접속 가능
- [ ] **DEP-03**: 모바일 브라우저에서 동작 확인
- [x] **DEP-04**: Firestore Security Rules 설정 ✓

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### File Upload & RAG

- **FILE-01**: 이미지/PDF 파일 업로드
- **FILE-02**: Firebase Storage에 파일 저장
- **RAG-01**: 벡터 임베딩 생성
- **RAG-02**: 문서 기반 응답 생성 (RAG)

### Advanced Features

- **ADV-01**: 여러 AI 모델 선택 (GPT-4, Claude 등)
- **ADV-02**: 대화 검색
- **ADV-03**: 메시지 편집 및 재생성

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| 네이티브 모바일 앱 | 웹 우선, 모바일 앱은 미래 과제 |
| 다국어 튜토리얼 | 한국어만 집중 |
| 실시간 다자간 채팅 | 1:1 AI 채팅에 집중 |
| 음성 입출력 | 브라우저 호환성 이슈, 복잡도 높음 |
| 유료 결제/구독 | MVP 범위 밖 |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| TUT-01 | All Phases | Phase 1 ✓ |
| TUT-02 | All Phases | Phase 1 ✓ |
| TUT-03 | All Phases | Phase 1 ✓ |
| TUT-04 | All Phases | Phase 1 ✓ |
| AUTH-01 | Phase 2 | Complete ✓ |
| AUTH-02 | Phase 2 | Complete ✓ |
| AUTH-03 | Phase 2 | Complete ✓ |
| AUTH-04 | Phase 2 | Complete ✓ |
| UI-01 | Phase 1 | Complete ✓ |
| UI-02 | Phase 1 | Complete ✓ |
| UI-03 | Phase 1 | Complete ✓ |
| UI-04 | Phase 3 | Complete ✓ |
| UI-05 | Phase 1 | Complete ✓ |
| UI-06 | Phase 1 | Complete ✓ |
| UI-07 | Phase 2 | Complete ✓ |
| AI-01 | Phase 3 | Complete ✓ |
| AI-02 | Phase 3 | Complete ✓ |
| AI-03 | Phase 3 | Complete ✓ |
| AI-04 | Phase 3 | Complete ✓ |
| AI-05 | Phase 3 | Complete ✓ |
| AI-06 | Phase 3 | Complete ✓ |
| AI-07 | Phase 3 | Complete ✓ |
| AI-08 | Phase 3 | Complete ✓ |
| MSG-01 | Phase 2 | Complete ✓ |
| MSG-02 | Phase 2 | Complete ✓ |
| MSG-03 | Phase 2 | Complete ✓ |
| MSG-04 | Phase 2 | Complete ✓ |
| MSG-05 | Phase 2 | Complete ✓ |
| MSG-06 | Phase 2 | Complete ✓ |
| MSG-07 | Phase 2 | Complete ✓ |
| DEP-01 | Phase 4 | Pending |
| DEP-02 | Phase 4 | Pending |
| DEP-03 | Phase 4 | Pending |
| DEP-04 | Phase 2 | Complete ✓ |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-02-06*
*Last updated: 2026-02-06 after Phase 3 completion*
