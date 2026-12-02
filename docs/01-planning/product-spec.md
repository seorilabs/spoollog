# 제품 기획서 (Product Spec) — SpoolLog

- 앱 식별자(slug): `spoollog`
- 패키지명 / 번들 ID: `com.seorilabs.spoollog`
- 영문 앱 이름 (기본): `SpoolLog` (Play Store 제목: `SpoolLog: 3D Filament & Cost`)
- 한글 앱 이름: `스풀로그` (Play Store 제목: `스풀로그: 3D 필라멘트 재고·원가`)
- 핵심 해결 과제(Core Job): 3D 프린터 사용자와 소규모 출력 제작자가 계정·구독·서버 없이 100% 오프라인으로 필라멘트 스풀 잔량(주방 저울 공스풀 보정 포함)을 추적하고, 출력 원가·권장 판매가·고객 견적서를 계산해 스풀에서 자동 차감한다.
- 타깃 ASO 영어 키워드 3개: `3d print cost calculator`, `filament inventory`, `spool tracker`
- 운영 지속성(OPS): 오프라인 우선, 외부 API 의존 없음, 월 수작업 데이터 갱신 0건 (재질 밀도 9종·브랜드 공스풀 무게 9종·통화 10종 내장)
- 대체 수단 대비 우위: 계정 가입·클라우드 구독·자체 서버 호스팅(Spoolman 등) 없이 주방 저울 공스풀 보정, 실시간 원가 분해 스택 차트, 원탭 출력 기록·자동 차감, 인쇄용 고객 견적서 내보내기를 한 앱에서 바로 끝낸다.
- 독립성 확인(기존 사내 앱과 겹치지 않는 도메인·UI·데이터 구조): `category_tag: 3D프린팅도구`, `core_job: 관리하고 계산하다`, `feature_signature: filament-spool-inventory, tare-scale-calibration, print-cost-calculator, customer-quote-export`. 사내 기존 앱(`babycare`, `cycle-pair`, `saju-reader`, `daoewo`, `trait-test-hub`, `dpti-app`, `periodic-table-app`, `vocab-swipe`)과 도메인·IA·시각 테마(Workshop Precision)·아이콘 중복 없음(Jaccard 0.0).
