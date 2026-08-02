-- 누락 센터 추가
INSERT INTO centers (center_name, manager) SELECT '본사', '' WHERE NOT EXISTS (SELECT 1 FROM centers WHERE center_name='본사');
INSERT INTO centers (center_name, manager) SELECT '킹센터', '' WHERE NOT EXISTS (SELECT 1 FROM centers WHERE center_name='킹센터');
INSERT INTO centers (center_name, manager) SELECT '부천중동센터', '' WHERE NOT EXISTS (SELECT 1 FROM centers WHERE center_name='부천중동센터');
INSERT INTO centers (center_name, manager) SELECT '파주센터', '' WHERE NOT EXISTS (SELECT 1 FROM centers WHERE center_name='파주센터');

-- 별칭 센터명 표준화
UPDATE members SET center_name='강서센터' WHERE center_name='강서';
UPDATE members SET center_name='주안센터' WHERE center_name='주안';
UPDATE members SET center_name='에이스센터' WHERE center_name='에이스';

-- center_id 재매핑
UPDATE members SET center_id=(SELECT id FROM centers WHERE centers.center_name=members.center_name LIMIT 1);
