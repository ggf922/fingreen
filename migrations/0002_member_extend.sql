-- ============================================================
-- 회원(members) 테이블 확장 - 실제 엑셀 회원자료 컬럼 반영
-- ============================================================
-- 회원코드, 매출/매출건수, 인정, 발생수당, C-Point, 좌/우 실적, 센터명(스냅샷), 매출등록일
ALTER TABLE members ADD COLUMN member_code TEXT;        -- 회원코드 (예: 1000500)
ALTER TABLE members ADD COLUMN center_name TEXT;        -- 센터명 (스냅샷)
ALTER TABLE members ADD COLUMN sales_amount INTEGER DEFAULT 0;   -- 매출 금액
ALTER TABLE members ADD COLUMN sales_count INTEGER DEFAULT 0;    -- 매출 건수
ALTER TABLE members ADD COLUMN recognized INTEGER DEFAULT 0;     -- 인정 여부 (0/1)
ALTER TABLE members ADD COLUMN commission INTEGER DEFAULT 0;     -- 발생수당
ALTER TABLE members ADD COLUMN c_point INTEGER DEFAULT 0;        -- C-Point
ALTER TABLE members ADD COLUMN left_perf INTEGER DEFAULT 0;      -- 좌 실적
ALTER TABLE members ADD COLUMN right_perf INTEGER DEFAULT 0;     -- 우 실적
ALTER TABLE members ADD COLUMN sales_date TEXT;                  -- 매출등록/날짜

CREATE INDEX IF NOT EXISTS idx_members_code ON members(member_code);
CREATE INDEX IF NOT EXISTS idx_members_sponsor ON members(sponsor_id);
CREATE INDEX IF NOT EXISTS idx_members_recommender ON members(recommender_id);
