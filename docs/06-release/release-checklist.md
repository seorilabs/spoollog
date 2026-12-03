# 릴리즈 체크리스트 — SpoolLog

- [x] `init:app`으로 slug(`spoollog`)·앱 이름(`SpoolLog`)·패키지명(`com.seorilabs.spoollog`) 치환 완료
- [x] 제품 전용 아이콘(`icon.png`, `adaptive-icon.png`)과 스플래시(`splash-icon.png`) 교체 완료
- [x] 스타터 `App.tsx`를 SpoolLog 고유 UI·도메인 로직(스풀 재고, 저울 공스풀 보정, 원가 계산기, 출력 이력, 견적서)으로 완전 교체
- [x] 15개 언어 UI 번역 키(164개) 및 스토어 ASO 문구(제목 ≤ 30자·짧은 설명 ≤ 80자·전체 설명 ≤ 4,000자) 검수 완료
- [x] `pnpm run check` 및 `pnpm run check:release` 통과
- [x] Play Console 대상 계정에서 `com.seorilabs.spoollog` 앱 생성 및 Android Publisher API 접근 readback 확인
- [x] AdMob Android 앱 및 4개 광고 단위(배너·전면·보상형·앱 오프닝) 생성 및 GDPR UMP 메시지 게시 완료
- [x] 전용 업로드 키스토어 생성·카탈로그 등록·암호화 백업·복원 검증 완료 및 GitHub `google-play` 환경·시크릿·변수 동기화 완료
- [x] Play Console 스토어 등록정보(4개 언어·아이콘·그래픽 이미지·스크린샷) 및 정책 선언(11/11 앱 콘텐츠·데이터 안전·IARC·타깃 연령·광고·앱 액세스·판매자 상태) 완료
- [x] `Release Tag` (`v1.0.4`, `versionCode: 5`) → `Deploy Google Play` (run `47113012183`)로 AAB 빌드 및 내부 테스트 업로드 완료
- [x] 승인된 범위의 Android 실기기(`SM-N960N`, Android 10)에서 Play 설치본 `v1.0.4 (5)`의 네이티브 스플래시·AdMob 4개 운영 단위/UMP/보상형→견적서 연속 광고 차단·SQLite JSON 백업 공유 시트 복귀·전체 삭제·하단 SafeArea 검증 완료
- [x] `Promote Google Play` (run `47117236920`)로 `v1.0.4 (5)` 프로덕션 178개 국가/지역 전체 출시 심사 제출 완료 (제출 ID `2`, 상태 `검토 중`, 관리형 게시 사용 중지)
- [ ] Google Play 심사 승인, 공개 스토어 등록 확인, AdMob 스토어 연결 및 공개 라이브 스모크 확인
