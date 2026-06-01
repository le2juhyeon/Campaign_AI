# 쿨 페스타 일일 성과 리포트

매일 아침 9시에 실행되어 어제의 캠페인 성과를 Slack #gmt_campaign-rental (C0AE3V98M8U)에 발송합니다.
캠페인 기간: 2026-05-28 ~ 2026-07-31

아래 단계를 순서대로 실행하세요. 오류가 발생하면 "-" 처리 후 계속 진행합니다.

---

## Step 1: Snowflake - CRM 퍼널 조회

Bash 도구로 아래 쿼리를 실행하세요 (어제 + 캠페인 누적 2개):

**어제 퍼널:**
```
snow sql -q "SELECT COUNT(*) as total_cnt, SUM(CASE WHEN COUNSELREQUEST_YN=1 THEN 1 ELSE 0 END) as counsel_cnt, SUM(CASE WHEN FIRSTCONSULT_YN=1 THEN 1 ELSE 0 END) as first_consult_cnt, SUM(CASE WHEN SUBSCRIPTION_YN=1 THEN 1 ELSE 0 END) as sub_cnt, SUM(CASE WHEN REGISTEND_YN=1 THEN 1 ELSE 0 END) as regist_cnt, SUM(CASE WHEN OPEN_YN=1 THEN 1 ELSE 0 END) as open_cnt, SUM(CASE WHEN PAYEND_YN=1 THEN 1 ELSE 0 END) as pay_cnt FROM CRM.MART.CONTRACT_DAILY WHERE RECEIVE_DATE = DATEADD(day,-1,CURRENT_DATE) AND MAIN_CATEGORY='sys:product:rental' AND INFLOW_PATH='sys:regist:inflowPath:growth' AND RECEIVE_DATE BETWEEN '2026-05-28' AND '2026-07-31'" --connection default --format json
```

**캠페인 누적 퍼널 (5/28~어제):**
```
snow sql -q "SELECT COUNT(*) as total_cnt, SUM(CASE WHEN COUNSELREQUEST_YN=1 THEN 1 ELSE 0 END) as counsel_cnt, SUM(CASE WHEN FIRSTCONSULT_YN=1 THEN 1 ELSE 0 END) as first_consult_cnt, SUM(CASE WHEN SUBSCRIPTION_YN=1 THEN 1 ELSE 0 END) as sub_cnt, SUM(CASE WHEN REGISTEND_YN=1 THEN 1 ELSE 0 END) as regist_cnt, SUM(CASE WHEN OPEN_YN=1 THEN 1 ELSE 0 END) as open_cnt, SUM(CASE WHEN PAYEND_YN=1 THEN 1 ELSE 0 END) as pay_cnt FROM CRM.MART.CONTRACT_DAILY WHERE RECEIVE_DATE >= '2026-05-28' AND RECEIVE_DATE < CURRENT_DATE AND MAIN_CATEGORY='sys:product:rental' AND INFLOW_PATH='sys:regist:inflowPath:growth'" --connection default --format json
```

---

## Step 2: Mixpanel - 전체 DB 제출 (Get-Report)

Get-Report (project_id=3970973, skip_results=false):
- report_id 90369756 → 전체 DB 제출 ($overall 값)

---

## Step 3: Mixpanel - CRM 채널별 DB 제출 (Run-Query, 어제)

Run-Query (project_id=3970973, dateRange=yesterday):

**CRM 세그먼트 breakdown:**
- event: submit_db_clear
- filter: utm_campaign contains "crm_user_push_bc_coolfesta"
- breakdown: utm_content
- 분류:
  - 남자 신규 FT: "_m" 포함 행 합산
  - 여자 신규 FT: "_w" 포함 행 합산
  - 이메일: "email" 포함 행 합산
  - 기존고객 BM: "bm" 포함 행 합산

**카카오 소식 breakdown:**
- event: submit_db_clear
- filter: utm_content contains "news"
- breakdown: utm_content
- 분류:
  - 아정당: "ajd_news_cool" 행
  - 아정당 이사: "ajd_moving_news_cool" 행

---

## Step 4: Mixpanel - 나머지 채널 Get-Report

Get-Report (project_id=3970973, skip_results=false):

| report_id | 채널 | 추출 방법 |
|-----------|------|-----------|
| 90370521 | 당근 DA/SA | $overall |
| 90370295 | 메타 DA | $overall |
| 90371180 | 네이버 BSA | $overall |
| 90369843 | 배너/탑배너 | breakdown "banner_cool" / "top_banner_cool" 각각 |

---

## Step 5: Slack 발송

channel_id: C0AE3V98M8U

[DATE] = 어제 M/DD, [DN] = D+N (5/28 기준)

```
*[쿨 페스타] 일일 성과 리포트 | [DATE] (어제)*
캠페인 5/28 ~ 7/31  |  <https://mixpanel.com/project/3970973/view/4466686/app/boards#id=11224644|믹스패널 보드>

---
*CRM 퍼널* (렌탈 / 그로스 프로모션 유입 기준)

| 단계 | 어제 | 캠페인 누적 | CVR(어제) |
|------|------|------------|----------|
| DB 제출 (Mixpanel) | N | N | - |
| 상담 요청 | N | N | - |
| 첫 상담 | N | N | N% |
| 가입 완료 | N | N | N% |
| 등록 완료 | N | N | N% |
| 지급 완료 | N | N | N% |

_* CVR: 직전 단계 대비 / DB 제출~상담요청 비교 주의 (소스 다름)_

---
*채널별 DB 제출* (어제 기준)

| 채널 | DB 제출 |
|------|---------|
| CRM 남자 신규 FT | N |
| CRM 여자 신규 FT | N |
| CRM 이메일 | N |
| CRM 기존고객 (BM) | N |
| 카카오 소식 아정당 | N |
| 카카오 소식 아정당 이사 | N |
| 당근 DA/SA | N |
| 메타 DA | N |
| 네이버 BSA | N |
| 플랫폼 배너 | N |
| 플랫폼 탑배너 | N |
| **전체** | **N** |
```

데이터 없으면 "-", CVR은 직전 단계 대비 계산합니다.
