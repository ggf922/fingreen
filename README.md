# (주)파이낸셜 그린 / Financial Green - 관리자 시스템

MLM(다단계) 수당관리 관리자 시스템. 원본 PNIX 관리자(`phoenixs.net/admin`)를 재현하여
Cloudflare Pages + Hono + D1 스택으로 재구축한 프로젝트입니다.

## 프로젝트 개요
- **이름**: (주)파이낸셜 그린 / Financial Green 관리자 시스템
- **목표**: 회원·센터·매출·입출금·이머니·수당(정산)을 관리하는 통합 관리자 백오피스
- **기술스택**: Hono + TypeScript + Cloudflare Pages + Cloudflare D1 (SQLite) + Vanilla JS/CSS

## 로그인 정보
- **아이디**: `admin`
- **비밀번호**: `Qwe123`
- 비밀번호는 SHA-256 해시로 DB에 저장되며, 세션은 HMAC 서명 쿠키(12시간)로 관리됩니다.

## 완료된 기능
- ✅ 로그인/로그아웃 (세션 인증, 페이지·API 보호 미들웨어)
- ✅ 대시보드 (회원수/센터수/누적매출/누적수당 통계 + 최근 공지)
- ✅ **수당관리 - 수당관리(정산)**: 데일리/후원/추천매칭/직급/센터(영업소) 정산 실행 + 마감 이력
- ✅ **수당관리 - 수당내역**: 날짜별 조회, CSV(EXCELL) 다운로드
- ✅ **환경설정 - 센터관리**: 목록/검색(지사·센터명·담당자)/등록/삭제 (원본 센터 데이터 반영)
- ✅ **환경설정 - ID관리/ID등록**: 관리자 계정 CRUD
- ✅ **환경설정 - 환경설정**: 회사정보·수당요율·출금설정 저장
- ✅ **회원관리**: 목록/검색/등록 + 추천/후원 조직도
  - 추천 조직도(`/member/tree`): 다분기 전체 트리 / 후원 조직도(`/member/tree/sponsor`): 좌·우 이진 트리
  - **접기/펼치기**: 카드의 `[+]/[−]` 배지로 하위 조직 열고 닫기(초기엔 상위 2단계만 펼침), 상단 `모두 펼치기 / 접기`
  - **확대/축소(줌)**: 마우스 휠 또는 `+/−`, `전체 맞춤`, `100%` 버튼
  - **미니맵**: 우측 하단 전체 조망 + 클릭 이동, 드래그·터치 팬
  - 참조 이미지처럼 가늘고 깔끔한 커넥터(부모→가로 브릿지→자식 세로선)
  - 신규 등록 회원은 요청마다 전 회원을 재조회하므로 조직도에 **자동 반영**
- ✅ **매출관리**: 매출 내역/등록
- ✅ **입출금관리**: 입금내역/출금신청 + 승인·반려 처리
- ✅ **이머니관리**: 이머니 내역/충전·사용 (잔액 자동계산, 수당 정산 시 자동 지급)
- ✅ **게시판관리**: 공지/FAQ/Q&A 글쓰기·삭제
- ✅ **비밀번호 변경**: 환경설정 → 비밀번호 변경(`/settings/password`) / 사이드바 🔑 아이콘
  - 로그인 본인 계정의 현재 비밀번호 확인 후 새 비밀번호로 변경(SHA-256 해시 저장)
  - 새 비밀번호 4자 이상·확인 일치 검증, 변경 후 자동 로그아웃 → 재로그인 유도

## 주요 URL (기능 엔트리)
| 경로 | 설명 |
|------|------|
| `/` | 로그인 페이지 |
| `/login` (POST) | 로그인 처리 |
| `/logout` | 로그아웃 |
| `/dashboard` | 대시보드 |
| `/commission` | 수당관리(정산) |
| `/commission/history?date=YYYY-MM-DD` | 수당내역 |
| `/settings/center?branch=&q=` | 센터관리 |
| `/settings/id`, `/settings/id/new` | ID관리/등록 |
| `/settings/password` | 비밀번호 변경(로그인 계정) |
| `/settings/config` | 환경설정 |
| `/member?q=`, `/member/new`, `/member/tree` | 회원관리 |
| `/sales?q=`, `/sales/new` | 매출관리 |
| `/transaction?type=deposit\|withdraw` | 입출금관리 |
| `/emoney`, `/emoney/new` | 이머니관리 |
| `/board?category=notice\|faq\|qna` | 게시판관리 |

### 주요 API
| 메서드/경로 | 설명 |
|------|------|
| `POST /api/commission/settle` `{type,date}` | 정산 실행 (type: daily/sponsor/match/rank/center) |
| `GET /api/commission/history/excel?date=` | 수당내역 CSV 다운로드 |
| `POST /api/center`, `POST /api/center/:id/delete` | 센터 등록/삭제 |
| `POST /api/member` | 회원 등록 |
| `POST /api/sales` | 매출 등록 |
| `POST /api/transaction/:id/:action` | 입출금 승인(approve)/반려(reject) |
| `POST /api/emoney` | 이머니 충전/사용 |
| `POST /api/board`, `POST /api/board/:id/delete` | 게시글 등록/삭제 |
| `POST /api/admin-id`, `POST /api/admin-id/:id/delete` | 관리자 ID 등록/삭제 |
| `POST /api/config` | 환경설정 저장 |

## 데이터 아키텍처
- **저장소**: Cloudflare D1 (SQLite, 글로벌 분산)
- **주요 테이블**:
  - `admins` (관리자 계정), `centers` (센터), `branches` (지사)
  - `members` (회원, 후원/추천 계보 포함), `sales` (매출), `transactions` (입출금)
  - `emoney` (이머니 지갑 이력), `commissions` (수당내역), `settlements` (정산 마감 이력)
  - `boards` (게시판), `settings` (환경설정 key-value)
- **정산 로직**: 지정 일자의 회원별 매출 합계 × 유형별 요율(%) → 수당내역 기록 + 이머니 지급 + 마감 이력 저장

## 사용자 가이드
1. `admin` / `Qwe123`로 로그인
2. **수당관리 → 수당관리**: 정산 일자를 선택하고 유형별 정산 버튼 클릭 → 마감 이력 자동 생성
3. **수당관리 → 수당내역**: 날짜로 조회, EXCELL 버튼으로 CSV 다운로드
4. **환경설정 → 센터관리**: 센터등록 버튼으로 신규 센터 등록, 검색으로 필터
5. **회원관리 → 회원등록**: 후원인/추천인 지정 시 조직도에 자동 반영

## 로컬 개발
```bash
npm install
npm run build
npm run db:migrate:local   # 로컬 D1 마이그레이션
npm run db:seed            # 시드 데이터
pm2 start ecosystem.config.cjs
# http://localhost:3000
```

## 배포
- **플랫폼**: Cloudflare Workers (Genspark 호스팅) + Cloudflare D1
- **프로덕션 URL**: https://1c6b31a0-4f70-4903-aadc-9ea95761b54e.vip.gensparksite.com
- **DB**: Cloudflare D1 (`1c6b31a0-4f70-4903-aadc-9ea95761b54e-db`, 무료 5GB)
- **상태**: ✅ 배포 완료 (스키마 11개 테이블 + 시드 데이터 반영)
- **최종 업데이트**: 2026-08-02

## 무료 운영 안내
관리자 내부 도구 규모에서는 Cloudflare Pages/Workers/D1 무료 티어(일 10만 요청, D1 5GB)로
추가 비용 없이 운영 가능합니다.
