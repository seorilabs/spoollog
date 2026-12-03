# Google Play 출시 원장 — SpoolLog

- 소유 개발자 계정 역할: `legacy-personal` (2026-12-02 사용자 명시 승인으로 확정된 무료·AdMob 광고형 포트폴리오 기본 계정 예외 적용, Play Billing 미사용; 계정 ID·이메일은 로컬 자격증명 카탈로그에만 기록)
- 패키지명: `com.seorilabs.spoollog`
- 수익화: 무료 배포, Play Billing 없음, AdMob 광고 있음(`ads: true`, 배너·보상형·빈도 제한 전면·App Open)
- 개인정보처리방침 URL: `https://www.seorilabs.com/privacy/`
- 연락처 이메일: `cs@seorilabs.com`
- 데이터 안전(Data Safety): 계정·개인 기록 서버 수집 없음(모든 스풀·출력 이력·설정은 기기 내 SQLite 로컬 저장 + JSON 백업 및 전체 삭제 경로 제공). Google Mobile Ads SDK가 광고 제공·성과 측정·사기 방지를 위해 기기 또는 기타 ID(광고 ID), 대략적 위치, 앱 상호작용 및 진단 정보를 수집·공유할 수 있음을 신고한다.
- 콘텐츠 등급(IARC): 전체 이용가(Everyone / 3+) — 3D 프린팅 도구·계산기, 사용자 간 통신·폭력·도박 요소 없음.
- 자동 업로드: `.github/workflows/deploy-google-play.yml` (`ubuntu-latest` + WIF keyless + `scripts/prepare-native.mjs`)
- 트랙 승격: `.github/workflows/promote-google-play.yml` (`internal` → `production`)
