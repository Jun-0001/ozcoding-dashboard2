# PRD: HCP 페이먼트-처방 상관관계 대시보드

| 항목 | 내용 |
|---|---|
| 작성일 | 2026-07-08 |
| 버전 | v0.1 (Draft) |
| 작성자 | 헬스케어 데이터 분석가 |
| 대상 사용자 | 영업 관리자 / 리더십 |

## 1. 배경

Open Payments(제조사 → HCP 지급 내역)와 CMS Part D Prescriber(HCP별 처방 실적) 두 데이터셋을 보유하고 있다. 두 데이터는 NPI(National Provider Identifier)로 연결 가능하며, 이를 결합하면 "지급한 페이먼트가 실제 처방으로 이어지는가"를 HCP 단위로 확인할 수 있다. 현재 영업팀은 이 상관관계를 참고할 도구가 없어, 어떤 HCP와의 접점 활동이 실질적 효과를 내는지 판단하기 어렵다.

## 2. 목적

영업 관리자/리더십이 **HCP별 페이먼트와 처방 실적의 상관관계**를 한눈에 파악하여, 영업 활동의 효과를 검토하고 리소스 배분 판단에 참고할 수 있는 웹 기반 커스텀 대시보드를 제공한다.

## 3. 성공 기준

- 영업 관리자가 HCP를 검색/필터링하여 해당 HCP의 페이먼트 내역과 처방 실적을 동시에 확인할 수 있다.
- 페이먼트 금액과 처방량(또는 처방 비용) 간의 관계를 시각적으로(산점도, 순위표 등) 파악할 수 있다.
- 제품(브랜드)별, 지역(state)별, 전문과(specialty)별로 데이터를 분해해서 볼 수 있다.

## 4. 대상 사용자

- **주 사용자**: 영업 관리자 / 리더십 — 담당 지역·팀의 페이먼트 대비 처방 성과를 검토
- (참고) 필드 영업 담당자, 컴플라이언스팀도 열람 가능하도록 설계하되, 이번 범위의 우선 사용자는 아님

## 5. 데이터 소스

### 5.1 open_payments.csv (약 36,565행)

제조사가 HCP에게 지급한 페이먼트(Open Payments / Sunshine Act) 내역.

주요 컬럼: `covered_recipient_npi`, `recipient_first_name/last_name`, `recipient_city/state`, `recipient_specialty`, `payment_manufacturer`, `payment_amount_usd`, `date_of_payment`, `payment_count`, `payment_nature`(예: Food and Beverage), `product_1~5`(관련 제품명, 최대 5개), `program_year`

### 5.2 part_d_prescriber.csv (약 4,097행)

HCP(NPI)별 Medicare Part D 처방 실적.

주요 컬럼: `Prscrbr_NPI`, `Prscrbr_Last_Org_Name/First_Name`, `Prscrbr_City/State_Abrvtn`, `Prscrbr_Type`(전문과), `Brnd_Name`, `Gnrc_Name`, `Tot_Clms`(총 청구건수), `Tot_Drug_Cst`(총 약제비), `Tot_Benes`(수혜자 수)

### 5.3 결합(Join) 방식

- Key: `covered_recipient_npi` (open_payments) = `Prscrbr_NPI` (part_d_prescriber)
- 제품 매칭: `product_1~5`(payment) ↔ `Brnd_Name`(prescriber) — 대소문자/표기 정규화 필요 (예: `ENTRESTO` vs `Entresto`)

### 5.4 데이터 제약사항 (참고)

- Part D는 Medicare Part D 청구만 포함하므로 전체 처방을 대표하지 않음
- 수혜자 수 11명 미만인 경우 개인정보 보호를 위해 값이 억제(suppressed, `#`/`*` 표기)됨 — 소규모 HCP는 처방량 확인 불가할 수 있음
- 상관관계이지 인과관계가 아님 (대시보드 내 명시 필요)
- 데이터 범위는 업로드된 두 파일 그대로 사용 (추가 필터링 없음)

## 6. 핵심 기능 (In Scope)

1. **HCP 검색/필터**: NPI, 이름, 지역(state), 전문과, 제품명으로 검색·필터
2. **HCP 상세 뷰**: 선택한 HCP의 페이먼트 내역(금액, 횟수, 성격, 시점)과 Part D 처방 실적(청구건수, 약제비)을 함께 표시
3. **상관관계 뷰**: 페이먼트 총액 vs 처방 청구건수/약제비 산점도 (제품별/전문과별 필터 가능)
4. **랭킹 뷰**: 페이먼트 대비 처방 효과가 높은/낮은 HCP 순위표 (영업 우선순위 참고용)
5. **분해(Breakdown) 뷰**: 제품별, 주(state)별, 전문과별 집계

## 7. 범위 제외 (Out of Scope)

- Novartis 외 제조사·전 세계 데이터 확장
- 실시간 데이터 연동 (현재는 정적 CSV 기반)
- 컴플라이언스 규정 위반 자동 탐지/알림 기능
- 사용자 권한 관리(로그인/역할별 접근 제어)

## 8. 구현 방식

- **형태**: 웹 기반 커스텀 대시보드
- **방식**: 두 CSV를 NPI 기준으로 전처리·결합한 뒤, 웹 프레임워크(예: Python 기반 Streamlit/Dash 또는 Flask+프론트엔드)로 서빙
- 배포/호스팅 방식은 후속 논의 필요 (사내 서버 vs 로컬 실행)

## 9. 오픈 이슈

- 구체적인 웹 프레임워크(Streamlit/Dash/Flask 등) 미확정 — 개발 착수 전 결정 필요
- 데이터 갱신 주기(수동 업로드 vs 정기 배치) 미정
- 접근 권한 범위(영업 관리자만 vs 전사 공개) 미정
