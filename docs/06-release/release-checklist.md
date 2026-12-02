# 릴리즈 체크리스트 — SpoolLog

- [x] `init:app`으로 slug(`spoollog`)·앱 이름(`SpoolLog`)·패키지명(`com.seorilabs.spoollog`) 치환 완료
- [x] 제품 전용 아이콘(`icon.png`, `adaptive-icon.png`)과 스플래시(`splash-icon.png`) 교체 완료
- [x] 스타터 `App.tsx`를 SpoolLog 고유 UI·도메인 로직(스풀 재고, 저울 공스풀 보정, 원가 계산기, 출력 이력, 견적서)으로 완전 교체
- [x] 15개 언어 UI 번역 키(147개) 및 스토어 ASO 문구(제목 ≤ 30자·짧은 설명 ≤ 80자·전체 설명 ≤ 4,000자) 검수 완료
- [x] `pnpm run check` 및 `pnpm run check:release` 통과
- [ ] 실기기 승인 후 Android 개발 빌드에서 실제 AdMob 테스트 광고(배너·전면·보상형·App Open) 및 UMP 동의·SQLite 백업·전체 삭제 동작 확인
- [ ] GitHub `google-play` Environment Secret(업로드 키스토어) 및 Repository Variables(WIF·실운영 AdMob ID) 등록
- [ ] Play Console에서 대상 계정(`5547060480954653351`) 신원 인증 및 앱 생성 상태 readback 확인
- [ ] `Initialize Release Version Ledger` → `Release Tag` → `Deploy Google Play` 순으로 AAB 업로드 및 내부 테스트 확인
