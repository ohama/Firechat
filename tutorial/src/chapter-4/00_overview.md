# Chapter 4: 프로덕션 배포

이 챕터에서는 완성된 Firechat 애플리케이션을 Firebase Hosting에 배포하고,
모바일 브라우저에서 테스트하며, 프로덕션 준비 상태를 확인합니다.

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- Vite 프로덕션 빌드를 최적화
- Firebase Hosting에 SPA 배포
- 시크릿을 안전하게 관리
- 모바일 브라우저에서 앱 테스트
- 프로덕션 체크리스트 완료

## 왜 Firebase Hosting인가?

Firebase Hosting은 정적 웹앱을 위한 프로덕션급 호스팅을 제공합니다:
- **글로벌 CDN**: 전 세계 사용자에게 빠른 응답
- **자동 SSL**: HTTPS 인증서 자동 발급 및 갱신
- **원클릭 배포**: `firebase deploy` 한 줄로 배포
- **통합 환경**: Functions, Firestore와 동일 프로젝트

## 이 챕터의 구성

1. [빌드 설정](./01_build_config.md) - Vite 프로덕션 최적화
2. [Hosting 설정](./02_hosting_setup.md) - firebase.json 구성
3. [배포](./03_deployment.md) - 시크릿 설정 및 배포 실행
4. [모바일 테스팅](./04_mobile_testing.md) - 기기별 테스트
5. [체크리스트](./05_checklist.md) - 프로덕션 준비 확인

## 사전 준비

- Chapter 1-3 완료
- Firebase CLI 로그인 (`firebase login`)
- OpenAI API 키 준비
