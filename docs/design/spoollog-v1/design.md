# SpoolLog v1 — 설계 정본

- 버전: `v1.0` (`2026-12-02`)
- 상태: 승인됨
  - 1차 승인 (`2026-12-02`): 기획서 작성, 저장소 초기화, 구현, 로컬 검증 및 3회차 독립 UI/UX 검수, PR #1 병합(`0031d05`)
  - 2차 승인 (`2026-12-02`): Google Play 공개 출시(`release.markets: ["google-play"]`, `release.until: "public"`), 전용 업로드 키 생성·백업, 개발 환경에서 대체 불가능한 네이티브 항목(실제 AdMob 테스트 광고·UMP 동의·SQLite JSON 백업 공유 및 전체 삭제·네이티브 스플래시 및 Play 내부 설치 실행)에 한정한 Android 실기기 검증 승인
- 상위 제품 명세: `docs/01-planning/product-spec.md`

## 1. 목적·범위·근거
계정·구독·서버 없이 100% 오프라인(`OPS = 0`)으로 3D 프린터 필라멘트 스풀 재고 추적(주방 저울 공스풀 보정 포함)과 출력 원가 계산·자동 차감·고객 견적서 생성을 제공하는 글로벌 무료 광고형 앱을 구축한다.

## 2. 사용자 흐름과 상태
1. **초기 빈 상태 (`Spools`)**: 첫 스풀 직접 등록 또는 예시 스풀 3종 불러오기(`DEMO` 배지 명시).
2. **스풀 관리 (`Spools`)**: 재질 필터·검색·보관함 전환, 카드별 잔량 게이지·남은 m·단가 확인, 원탭 저울 보정(`Gross - Tare = Remaining`), 원가 계산기 연결, 편집/보관/삭제.
3. **원가 계산 (`Cost Calc`)**: 스풀 선택 즉시 잔량 충분/부족 신호등 표시 → 무게·시간·수량 입력 → 실시간 원가·권장가·순이익·스택 막대 그래프 확인 → 접이식 세부 파라미터 → 원탭 출력 기록 및 스풀 자동 차감 / 보상형 광고 해금 후 고객 견적서 생성.
4. **출력 이력 (`Print Log`)**: 누적 건수·성공률·사용량·원가 요약 + 이력 목록 + 삭제 시 스풀 무게 복원 옵션.
5. **설정 (`Settings`)**: 10개 통화 및 기본 요율 저장, 로컬 JSON 백업 내보내기·복원, UMP 광고 개인정보, 로컬 전체 삭제.

## 3. 구조·책임·의존성
- `packages/product-core`: `@seorilabs/app-core`만 의존하는 순수 TypeScript 계산·상태·직렬화 엔진.
- `apps/mobile/src/platform/runtime.tsx` (네이티브): `@seorilabs/app-mobile-kit` (`useAppBootstrap`, `AnchoredBanner`) + `expo-file-system` + `expo-sharing`.
- `apps/mobile/src/platform/runtime.web.tsx` (개발·검수 웹): `localStorage` + `@seorilabs/product-core`의 `AdFrequencyGuard`를 사용해 실제 RN UI를 브라우저에서 실행·검수한다.

## 4. 데이터·인터페이스·실패 처리
- 저장 키 `spoollog.state.v1`에 `schemaVersion: 1` JSON 저장.
- 손상된 JSON이나 잘못된 백업 파일은 기본 상태 복구 또는 명시적 오류 안내로 방어(`parseSpoolLogBackupJson`에서 `appSlug === "spoollog"` 검증).
- 모든 수치 입력은 `NaN`/음수 클램핑 처리, 스풀 입력 오류는 필드 인라인 메시지 표시.
- 고객 견적서 HTML 출력은 모든 사용자 입력 문자열을 HTML 이스케이프 처리.

## 5. 품질·접근성·보안
- 모든 버튼 44~52dp 터치 영역, 색상에만 의존하지 않는 텍스트 상태 라벨, 차트 접근성 요약(`accessibilityLabel`).
- Public 저장소 위생 검사(`pnpm run check:public`)로 키스토어·자격증명·ARC 러너 노출 차단.
- Zero-Firebase 기본(`NoopAnalyticsPort`).

## 6. 인수조건 및 테스트·검수 계획
`docs/design/spoollog-v1/test-plan.json` 참조 (`L3`, `redesign: true`, 개발 환경 정적 게이트 + Android CNG prebuild + RN Web Playwright E2E + 독립 리뷰 에이전트 3회차 UI/UX 검수).

## 7. 적용·운영·복구
- 2차 승인에 따라 `docs/06-release/release-checklist.md`와 GitHub Actions(`init-release-version-ledger.yml` → `release-tag.yml` → `deploy-google-play.yml` → `promote-google-play.yml`)로 Google Play 공개 출시까지 진행한다.
- 롤백이 필요하면 이전 정상 버전으로 새 패치 태그를 발급해 재배포하며, 첫 출시 후 90일간 Firebase SDK 없이 Google Play Console과 AdMob Console로만 지표를 추적한다.
