-- ============================================================
-- 파이낸셜 그린 (Financial Green) 관리자 시스템 - 초기 스키마
-- ============================================================

-- 관리자 계정 (ID관리)
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,          -- SHA-256 hex
  name TEXT,
  role TEXT DEFAULT 'admin',       -- admin, center, member
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 지사 (센터 상위 조직)
CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 센터 (환경설정 - 센터관리)
CREATE TABLE IF NOT EXISTS centers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  branch_name TEXT,                -- 지사명
  center_name TEXT NOT NULL,       -- 센터명
  manager TEXT,                    -- 담당자
  phone TEXT,                      -- 연락처
  center_login_id TEXT,            -- 센터장아이디
  referral_id TEXT,                -- 소개장아이디
  reg_date TEXT DEFAULT (date('now', 'localtime')),
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 회원 (회원관리)
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT UNIQUE NOT NULL,  -- 회원 로그인/식별 ID
  name TEXT NOT NULL,              -- 회원 이름
  phone TEXT,
  email TEXT,
  bank_name TEXT,                  -- 은행명
  bank_account TEXT,               -- 계좌번호
  bank_holder TEXT,                -- 예금주
  rank TEXT DEFAULT '일반',        -- 직급
  sponsor_id TEXT,                 -- 후원인(sponsor) 회원ID
  recommender_id TEXT,             -- 추천인 회원ID
  center_id INTEGER,               -- 소속 센터
  status TEXT DEFAULT 'active',    -- active, dormant, withdrawn
  join_date TEXT DEFAULT (date('now', 'localtime')),
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (center_id) REFERENCES centers(id)
);

-- 매출 (매출관리)
CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,         -- 회원 ID
  member_name TEXT,                -- 회원 이름 (스냅샷)
  product TEXT,                    -- 상품명
  amount INTEGER NOT NULL DEFAULT 0,  -- 매출금액(PV/원)
  sale_date TEXT DEFAULT (date('now', 'localtime')),
  center_id INTEGER,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 입출금 (입출금관리)
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  member_name TEXT,
  type TEXT NOT NULL,              -- deposit(입금), withdraw(출금)
  amount INTEGER NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'pending',   -- pending, approved, rejected
  memo TEXT,
  tx_date TEXT DEFAULT (date('now', 'localtime')),
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 이머니 (이머니관리) - 회원 전자지갑 잔액 이력
CREATE TABLE IF NOT EXISTS emoney (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  member_name TEXT,
  type TEXT NOT NULL,              -- charge(충전), use(사용), payout(수당지급)
  amount INTEGER NOT NULL DEFAULT 0,
  balance INTEGER DEFAULT 0,       -- 처리 후 잔액
  memo TEXT,
  em_date TEXT DEFAULT (date('now', 'localtime')),
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 수당내역 (수당관리 - 수당내역)
CREATE TABLE IF NOT EXISTS commissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pay_date TEXT NOT NULL,          -- 지급일
  member_id TEXT NOT NULL,         -- 회원 ID
  member_name TEXT,                -- 회원 이름
  sales_amount INTEGER DEFAULT 0,  -- 매출금액
  daily INTEGER DEFAULT 0,         -- 데일리
  recommend INTEGER DEFAULT 0,     -- 추천
  sponsor INTEGER DEFAULT 0,       -- 후원
  match INTEGER DEFAULT 0,         -- 추천매칭
  rank_bonus INTEGER DEFAULT 0,    -- 직급
  center INTEGER DEFAULT 0,        -- 센터
  total INTEGER DEFAULT 0,         -- 합계
  settle_type TEXT,                -- daily/sponsor/match/rank/center
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 정산 마감 이력 (수당관리 - 수당관리 하단 테이블: No / 마감내용 / 마감시간)
CREATE TABLE IF NOT EXISTS settlements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  settle_type TEXT NOT NULL,       -- daily, sponsor, match, rank, center
  settle_date TEXT NOT NULL,       -- 정산 대상 일자
  content TEXT NOT NULL,           -- 마감 내용
  total_amount INTEGER DEFAULT 0,  -- 정산 총액
  target_count INTEGER DEFAULT 0,  -- 대상 인원
  closed_at TEXT DEFAULT (datetime('now', 'localtime'))  -- 마감시간
);

-- 게시판 (게시판관리)
CREATE TABLE IF NOT EXISTS boards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT DEFAULT 'notice',  -- notice(공지), faq, qna
  title TEXT NOT NULL,
  content TEXT,
  writer TEXT DEFAULT 'admin',
  views INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 환경설정 (사이트 설정 key-value)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_members_center ON members(center_id);
CREATE INDEX IF NOT EXISTS idx_members_sponsor ON members(sponsor_id);
CREATE INDEX IF NOT EXISTS idx_sales_member ON sales(member_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_tx_member ON transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_commissions_date ON commissions(pay_date);
CREATE INDEX IF NOT EXISTS idx_commissions_member ON commissions(member_id);
CREATE INDEX IF NOT EXISTS idx_emoney_member ON emoney(member_id);
