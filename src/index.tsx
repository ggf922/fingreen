import { Hono } from 'hono'
import type { Bindings, Variables } from './types'
import {
  sha256, createSession, getSession, destroySession,
  requireAuthPage, requireAuthApi,
} from './auth'
import { loginPage } from './views/login'
import { adminLayout } from './views/layout'
import * as P from './views/pages'

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ---------- helpers ----------
function today(): string {
  const kst = new Date(Date.now() + 9 * 3600 * 1000)
  return kst.toISOString().slice(0, 10)
}
function nowStr(): string {
  const kst = new Date(Date.now() + 9 * 3600 * 1000)
  return kst.toISOString().slice(0, 19).replace('T', ' ')
}
// 페이지 렌더 헬퍼
function page(c: any, activeKey: string, title: string, body: string) {
  const user = c.get('user')
  return c.html(adminLayout({ user, activeKey, title, body }))
}

// favicon.ico → SVG로 리다이렉트 (404 방지)
app.get('/favicon.ico', (c) => c.redirect('/favicon.svg', 301))

// ============================================================
// 로그인 / 로그아웃
// ============================================================
app.get('/', async (c) => {
  const user = await getSession(c)
  if (user) return c.redirect('/dashboard')
  return c.html(loginPage())
})

app.post('/login', async (c) => {
  const form = await c.req.parseBody()
  const username = String(form.username || '').trim()
  const password = String(form.password || '')
  if (!username || !password) return c.html(loginPage('아이디와 비밀번호를 입력하세요.'))

  const hash = await sha256(password)
  const row = await c.env.DB.prepare(
    'SELECT username, name, role, status FROM admins WHERE username = ? AND password = ?'
  ).bind(username, hash).first<any>()

  if (!row) return c.html(loginPage('아이디 또는 비밀번호가 올바르지 않습니다.'))
  if (row.status !== 'active') return c.html(loginPage('비활성화된 계정입니다.'))

  await createSession(c, { username: row.username, name: row.name || row.username, role: row.role })
  return c.redirect('/dashboard')
})

app.get('/logout', (c) => {
  destroySession(c)
  return c.redirect('/')
})

// ============================================================
// 보호된 페이지 라우트
// ============================================================
app.use('/dashboard', requireAuthPage)
app.use('/board', requireAuthPage)
app.use('/member', requireAuthPage)
app.use('/member/*', requireAuthPage)
app.use('/sales', requireAuthPage)
app.use('/sales/*', requireAuthPage)
app.use('/transaction', requireAuthPage)
app.use('/emoney', requireAuthPage)
app.use('/emoney/*', requireAuthPage)
app.use('/settings/*', requireAuthPage)
app.use('/commission', requireAuthPage)
app.use('/commission/*', requireAuthPage)
app.use('/api/*', requireAuthApi)

// ---------- 대시보드 ----------
app.get('/dashboard', async (c) => {
  const db = c.env.DB
  const [members, centers, salesTotal, commTotal, notices] = await Promise.all([
    db.prepare('SELECT COUNT(*) n FROM members').first<any>(),
    db.prepare('SELECT COUNT(*) n FROM centers').first<any>(),
    db.prepare('SELECT COALESCE(SUM(amount),0) n FROM sales').first<any>(),
    db.prepare('SELECT COALESCE(SUM(total),0) n FROM commissions').first<any>(),
    db.prepare("SELECT * FROM boards WHERE category='notice' ORDER BY id DESC LIMIT 5").all(),
  ])
  return page(c, 'board', '대시보드 - 홈', P.dashboardBody({
    members: members?.n, centers: centers?.n, salesTotal: salesTotal?.n,
    commissionTotal: commTotal?.n, notices: notices.results,
  }))
})

// ---------- 게시판 ----------
app.get('/board', async (c) => {
  const category = c.req.query('category') || 'notice'
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM boards WHERE category=? ORDER BY id DESC'
  ).bind(category).all()
  return page(c, 'board', '게시판관리 - 게시판', P.boardListBody(results, category))
})

// ---------- 회원관리 ----------
function memberQuery(q: string, field: string) {
  let sql = `SELECT m.*, COALESCE(m.center_name, c.center_name) AS center_name FROM members m LEFT JOIN centers c ON m.center_id=c.id`
  const binds: any[] = []
  if (q) {
    const like = `%${q}%`
    if (field === 'name') { sql += ' WHERE m.name LIKE ?'; binds.push(like) }
    else if (field === 'member_id') { sql += ' WHERE m.member_id LIKE ?'; binds.push(like) }
    else if (field === 'member_code') { sql += ' WHERE m.member_code LIKE ?'; binds.push(like) }
    else if (field === 'center') { sql += ' WHERE m.center_name LIKE ?'; binds.push(like) }
    else { sql += ' WHERE m.member_id LIKE ? OR m.name LIKE ? OR m.member_code LIKE ? OR m.center_name LIKE ?'; binds.push(like, like, like, like) }
  }
  sql += ' ORDER BY m.id DESC'
  return { sql, binds }
}

app.get('/member', async (c) => {
  const q = c.req.query('q') || ''
  const field = c.req.query('field') || 'all'
  const { sql, binds } = memberQuery(q, field)
  const { results } = await c.env.DB.prepare(sql).bind(...binds).all()
  return page(c, 'member', '회원관리 - 회원목록', P.memberListBody(results, q, field))
})

// 회원목록 엑셀(CSV) 다운로드
app.get('/api/member/excel', async (c) => {
  const q = c.req.query('q') || ''
  const field = c.req.query('field') || 'all'
  const { sql, binds } = memberQuery(q, field)
  const { results } = await c.env.DB.prepare(sql).bind(...binds).all<any>()
  const headers = ['No.', '날짜', '센터', '회원이름', '회원코드', '회원아이디', '매출', '건수', '인정', '발생수당', 'C-Point', '좌실적', '우실적', '추천인ID', '후원인ID']
  const escCsv = (v: any) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const total = results.length
  const lines = [headers.join(',')]
  results.forEach((r: any, i: number) => {
    lines.push([
      total - i, r.sales_date || r.join_date || '', r.center_name || '', r.name || '',
      r.member_code || '', r.member_id || '', r.sales_amount || 0, r.sales_count || 0,
      Number(r.recognized) ? 'V' : '', r.commission || 0, r.c_point || 0,
      r.left_perf || 0, r.right_perf || 0, r.recommender_id || '', r.sponsor_id || '',
    ].map(escCsv).join(','))
  })
  const csv = '\uFEFF' + lines.join('\r\n')
  const fname = `fingreen_members_${today()}.csv`
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fname}"`,
    },
  })
})

app.get('/member/new', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, center_name FROM centers ORDER BY center_name').all()
  return page(c, 'member', '회원관리 - 회원등록', P.memberFormBody(results))
})

// 후원 조직도 (sponsor_id 기준, 좌/우 비교형 이진트리 카드) — 기본 3단계, drill-down
app.get('/member/tree/sponsor', async (c) => {
  const rootQ = (c.req.query('root') || '').trim()
  const { results } = await c.env.DB.prepare(
    'SELECT member_id, name, member_code, sponsor_id, recommender_id, rank, sales_count, c_point FROM members'
  ).all<any>()
  const tree = buildBinaryCardTree(results, 'sponsor_id', rootQ, true)
  return page(c, 'member', '회원관리 - 후원 조직도(이진트리)', P.memberSponsorTreeBody(tree, rootQ))
})

// 추천 조직도 (recommender_id 기준, 좌/우 비교형 이진트리 카드) — 전체 한 화면, 스크롤 탐색
app.get('/member/tree', async (c) => {
  const rootQ = (c.req.query('root') || '').trim()
  const { results } = await c.env.DB.prepare(
    'SELECT member_id, name, member_code, sponsor_id, recommender_id, rank, sales_count, c_point FROM members'
  ).all<any>()
  const tree = buildBinaryCardTree(results, 'recommender_id', rootQ, false)
  return page(c, 'member', '회원관리 - 추천 조직도', P.memberRecommendTreeBody(tree, rootQ))
})

// ---------- 매출관리 ----------
app.get('/sales', async (c) => {
  const q = c.req.query('q') || ''
  let sql = 'SELECT * FROM sales'
  const binds: any[] = []
  if (q) { sql += ' WHERE member_id LIKE ? OR member_name LIKE ?'; binds.push(`%${q}%`, `%${q}%`) }
  sql += ' ORDER BY id DESC'
  const { results } = await c.env.DB.prepare(sql).bind(...binds).all()
  return page(c, 'sales', '매출관리 - 매출내역', P.salesListBody(results, q))
})
app.get('/sales/new', (c) => page(c, 'sales', '매출관리 - 매출등록', P.salesFormBody()))

// ---------- 입출금관리 ----------
app.get('/transaction', async (c) => {
  const type = c.req.query('type') || 'deposit'
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM transactions WHERE type=? ORDER BY id DESC'
  ).bind(type).all()
  return page(c, 'transaction', `입출금관리 - ${type === 'deposit' ? '입금내역' : '출금신청'}`, P.transactionListBody(results, type))
})

// ---------- 이머니관리 ----------
app.get('/emoney', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM emoney ORDER BY id DESC').all()
  return page(c, 'emoney', '이머니관리 - 이머니내역', P.emoneyListBody(results))
})
app.get('/emoney/new', (c) => page(c, 'emoney', '이머니관리 - 이머니충전', P.emoneyFormBody()))

// ---------- 환경설정 ----------
app.get('/settings/id', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM admins ORDER BY id').all()
  return page(c, 'settings', '환경설정 - ID관리', P.adminIdListBody(results))
})
app.get('/settings/id/new', (c) => page(c, 'settings', '환경설정 - ID등록', P.adminIdFormBody()))

// 비밀번호 변경 (로그인한 본인 계정)
app.get('/settings/password', (c) => {
  const user = c.get('user')
  return page(c, 'settings', '환경설정 - 비밀번호 변경', P.passwordBody(user?.username || ''))
})

app.get('/settings/config', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT key, value FROM settings').all<any>()
  const settings: Record<string, string> = {}
  results.forEach((r: any) => (settings[r.key] = r.value))
  return page(c, 'settings', '환경설정 - 환경설정', P.configBody(settings))
})

app.get('/settings/center', async (c) => {
  const q = c.req.query('q') || ''
  const branch = c.req.query('branch') || ''
  let sql = 'SELECT * FROM centers'
  const cond: string[] = []
  const binds: any[] = []
  if (branch) { cond.push('branch_name=?'); binds.push(branch) }
  if (q) { cond.push('(center_name LIKE ? OR manager LIKE ?)'); binds.push(`%${q}%`, `%${q}%`) }
  if (cond.length) sql += ' WHERE ' + cond.join(' AND ')
  sql += ' ORDER BY id DESC'
  const { results } = await c.env.DB.prepare(sql).bind(...binds).all()
  const branchRows = await c.env.DB.prepare('SELECT DISTINCT branch_name FROM centers WHERE branch_name != "" ORDER BY branch_name').all<any>()
  const branches = branchRows.results.map((r: any) => r.branch_name)
  return page(c, 'settings', '환경설정 - 센터관리', P.centerListBody(results, branches, q, branch))
})

// ---------- 수당관리 ----------
app.get('/commission', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM settlements ORDER BY id DESC LIMIT 50').all()
  return page(c, 'commission', '수당관리 - 수당관리', P.commissionSettleBody(results))
})

app.get('/commission/history', async (c) => {
  const date = c.req.query('date') || today()
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM commissions WHERE pay_date=? ORDER BY id DESC'
  ).bind(date).all()
  return page(c, 'commission', '수당관리 - 수당내역', P.commissionHistoryBody(results, date))
})

// ============================================================
// API 라우트
// ============================================================

// 센터 등록/삭제
app.post('/api/center', async (c) => {
  const b = await c.req.json<any>()
  if (!b.center_name) return c.json({ error: '센터명은 필수입니다.' }, 400)
  await c.env.DB.prepare(
    `INSERT INTO centers (branch_name, center_name, manager, phone, center_login_id, referral_id, reg_date)
     VALUES (?,?,?,?,?,?,?)`
  ).bind(b.branch_name || '', b.center_name, b.manager || '', b.phone || '', b.center_login_id || '', b.referral_id || '', today()).run()
  return c.json({ ok: true })
})
app.post('/api/center/:id/delete', async (c) => {
  await c.env.DB.prepare('DELETE FROM centers WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// 회원 등록
app.post('/api/member', async (c) => {
  const b = await c.req.json<any>()
  if (!b.member_id || !b.name) return c.json({ error: '회원ID와 이름은 필수입니다.' }, 400)
  const dup = await c.env.DB.prepare('SELECT id FROM members WHERE member_id=?').bind(b.member_id).first()
  if (dup) return c.json({ error: '이미 존재하는 회원ID입니다.' }, 400)
  await c.env.DB.prepare(
    `INSERT INTO members (member_id,name,phone,email,rank,sponsor_id,recommender_id,center_id,bank_name,bank_account,bank_holder,join_date)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(b.member_id, b.name, b.phone || '', b.email || '', b.rank || '일반',
    b.sponsor_id || null, b.recommender_id || null, b.center_id ? Number(b.center_id) : null,
    b.bank_name || '', b.bank_account || '', b.bank_holder || '', today()).run()
  return c.json({ ok: true })
})

// 매출 등록
app.post('/api/sales', async (c) => {
  const b = await c.req.json<any>()
  if (!b.member_id || !b.amount) return c.json({ error: '회원ID와 매출금액은 필수입니다.' }, 400)
  let name = b.member_name
  if (!name) {
    const m = await c.env.DB.prepare('SELECT name FROM members WHERE member_id=?').bind(b.member_id).first<any>()
    name = m?.name || ''
  }
  await c.env.DB.prepare(
    'INSERT INTO sales (member_id, member_name, product, amount, sale_date) VALUES (?,?,?,?,?)'
  ).bind(b.member_id, name, b.product || '', Number(b.amount), b.sale_date || today()).run()
  return c.json({ ok: true })
})

// 입출금 처리
app.post('/api/transaction/:id/:action', async (c) => {
  const action = c.req.param('action')
  const status = action === 'approve' ? 'approved' : 'rejected'
  await c.env.DB.prepare('UPDATE transactions SET status=? WHERE id=?').bind(status, c.req.param('id')).run()
  return c.json({ ok: true })
})

// 이머니 처리
app.post('/api/emoney', async (c) => {
  const b = await c.req.json<any>()
  if (!b.member_id || !b.amount) return c.json({ error: '회원ID와 금액은 필수입니다.' }, 400)
  const last = await c.env.DB.prepare('SELECT balance FROM emoney WHERE member_id=? ORDER BY id DESC LIMIT 1').bind(b.member_id).first<any>()
  const prev = last?.balance || 0
  const amt = Number(b.amount)
  const balance = b.type === 'use' ? prev - amt : prev + amt
  let name = b.member_name
  if (!name) {
    const m = await c.env.DB.prepare('SELECT name FROM members WHERE member_id=?').bind(b.member_id).first<any>()
    name = m?.name || ''
  }
  await c.env.DB.prepare(
    'INSERT INTO emoney (member_id, member_name, type, amount, balance, memo, em_date) VALUES (?,?,?,?,?,?,?)'
  ).bind(b.member_id, name, b.type || 'charge', amt, balance, b.memo || '', today()).run()
  return c.json({ ok: true })
})

// 게시판 등록/삭제
app.post('/api/board', async (c) => {
  const b = await c.req.json<any>()
  if (!b.title) return c.json({ error: '제목은 필수입니다.' }, 400)
  const user = c.get('user')
  await c.env.DB.prepare(
    'INSERT INTO boards (category, title, content, writer) VALUES (?,?,?,?)'
  ).bind(b.category || 'notice', b.title, b.content || '', user?.name || 'admin').run()
  return c.json({ ok: true })
})
app.post('/api/board/:id/delete', async (c) => {
  await c.env.DB.prepare('DELETE FROM boards WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// 관리자 ID 등록/삭제
app.post('/api/admin-id', async (c) => {
  const b = await c.req.json<any>()
  if (!b.username || !b.password) return c.json({ error: '아이디와 비밀번호는 필수입니다.' }, 400)
  const dup = await c.env.DB.prepare('SELECT id FROM admins WHERE username=?').bind(b.username).first()
  if (dup) return c.json({ error: '이미 존재하는 아이디입니다.' }, 400)
  const hash = await sha256(b.password)
  await c.env.DB.prepare(
    'INSERT INTO admins (username, password, name, role) VALUES (?,?,?,?)'
  ).bind(b.username, hash, b.name || '', b.role || 'admin').run()
  return c.json({ ok: true })
})
// 비밀번호 변경 — 로그인한 본인 계정의 현재 비밀번호 확인 후 변경
app.post('/api/password', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: '로그인이 필요합니다.' }, 401)
  const b = await c.req.json<any>()
  const current = String(b.current || '')
  const next = String(b.next || '')
  if (!current || !next) return c.json({ error: '현재 비밀번호와 새 비밀번호를 입력하세요.' }, 400)
  if (next.length < 4) return c.json({ error: '새 비밀번호는 4자 이상이어야 합니다.' }, 400)
  if (next === current) return c.json({ error: '현재 비밀번호와 다른 비밀번호를 입력하세요.' }, 400)
  const row = await c.env.DB.prepare('SELECT id, password FROM admins WHERE username=?')
    .bind(user.username).first<any>()
  if (!row) return c.json({ error: '계정을 찾을 수 없습니다.' }, 404)
  const curHash = await sha256(current)
  if (curHash !== row.password) return c.json({ error: '현재 비밀번호가 올바르지 않습니다.' }, 400)
  const nextHash = await sha256(next)
  await c.env.DB.prepare('UPDATE admins SET password=? WHERE id=?').bind(nextHash, row.id).run()
  return c.json({ ok: true })
})

app.post('/api/admin-id/:id/delete', async (c) => {
  const row = await c.env.DB.prepare('SELECT username FROM admins WHERE id=?').bind(c.req.param('id')).first<any>()
  if (row?.username === 'admin') return c.json({ error: '최고관리자는 삭제할 수 없습니다.' }, 400)
  await c.env.DB.prepare('DELETE FROM admins WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// 환경설정 저장
app.post('/api/config', async (c) => {
  const b = await c.req.json<any>()
  const stmts = Object.entries(b).map(([k, v]) =>
    c.env.DB.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at')
      .bind(k, String(v), nowStr())
  )
  await c.env.DB.batch(stmts)
  return c.json({ ok: true })
})

// ---------- 정산 실행 (핵심 비즈니스 로직) ----------
app.post('/api/commission/settle', async (c) => {
  const { type, date } = await c.req.json<any>()
  if (!type || !date) return c.json({ error: '정산 유형과 일자가 필요합니다.' }, 400)

  // 설정 요율 로드
  const cfg = await loadRates(c.env.DB)
  const typeInfo: any = {
    daily: { label: '데일리', col: 'daily', rate: cfg.daily_rate },
    sponsor: { label: '후원', col: 'sponsor', rate: cfg.sponsor_rate },
    match: { label: '추천매칭', col: 'match', rate: cfg.match_rate },
    rank: { label: '직급', col: 'rank_bonus', rate: cfg.rank_rate },
    center: { label: '센터(영업소)', col: 'center', rate: cfg.center_rate },
  }
  const info = typeInfo[type]
  if (!info) return c.json({ error: '알 수 없는 정산 유형입니다.' }, 400)

  // 해당 일자 매출 조회 → 회원별 집계
  const { results: sales } = await c.env.DB.prepare(
    'SELECT member_id, member_name, SUM(amount) amt FROM sales WHERE sale_date=? GROUP BY member_id, member_name'
  ).bind(date).all<any>()

  let totalAmount = 0
  let count = 0
  const stmts: any[] = []

  for (const s of sales) {
    const bonus = Math.floor((s.amt * info.rate) / 100)
    if (bonus <= 0) continue
    totalAmount += bonus
    count++
    // 수당내역에 기록 (해당 유형 컬럼에 반영)
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO commissions (pay_date, member_id, member_name, sales_amount, ${info.col}, total, settle_type)
         VALUES (?,?,?,?,?,?,?)`
      ).bind(date, s.member_id, s.member_name || '', s.amt, bonus, bonus, type)
    )
    // 이머니 지급
    stmts.push(
      c.env.DB.prepare(
        'INSERT INTO emoney (member_id, member_name, type, amount, balance, memo, em_date) VALUES (?,?,?,?,?,?,?)'
      ).bind(s.member_id, s.member_name || '', 'payout', bonus, bonus, `${info.label} 수당 정산`, date)
    )
  }

  // 마감 이력 기록
  const content = `${date} ${info.label} 정산 마감 (대상 ${count}명 / ${totalAmount.toLocaleString('ko-KR')}원)`
  stmts.push(
    c.env.DB.prepare(
      'INSERT INTO settlements (settle_type, settle_date, content, total_amount, target_count, closed_at) VALUES (?,?,?,?,?,?)'
    ).bind(type, date, content, totalAmount, count, nowStr())
  )

  if (stmts.length) await c.env.DB.batch(stmts)
  return c.json({ ok: true, message: `${info.label} 정산 완료\n대상: ${count}명\n총액: ${totalAmount.toLocaleString('ko-KR')}원` })
})

// ---------- 엑셀 다운로드 (CSV) ----------
app.get('/api/commission/history/excel', async (c) => {
  const date = c.req.query('date') || today()
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM commissions WHERE pay_date=? ORDER BY id DESC'
  ).bind(date).all<any>()
  const header = 'No,지급일,회원ID,회원이름,매출금액,데일리,추천,후원,추천매칭,직급,센터,합계'
  const lines = results.map((r: any, i: number) =>
    [i + 1, r.pay_date, r.member_id, r.member_name, r.sales_amount, r.daily, r.recommend, r.sponsor, r.match, r.rank_bonus, r.center, r.total].join(','))
  const csv = '\uFEFF' + [header, ...lines].join('\n')
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="commission_${date}.csv"`,
    },
  })
})

// ============================================================
// 헬퍼 함수
// ============================================================
async function loadRates(db: D1Database) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all<any>()
  const m: Record<string, number> = {}
  results.forEach((r: any) => (m[r.key] = Number(r.value) || 0))
  return {
    daily_rate: m.daily_rate ?? 5,
    recommend_rate: m.recommend_rate ?? 3,
    sponsor_rate: m.sponsor_rate ?? 2,
    match_rate: m.match_rate ?? 10,
    rank_rate: m.rank_rate ?? 2,
    center_rate: m.center_rate ?? 3,
  }
}

const treeEsc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

// 부모 필드(parentField)로 자식 인덱스 + 루트 결정 공통 로직
interface TreeResult {
  html: string
  shown: number
  total: number
  rootName: string
  rootId: string
  maxDepth: number
}

function indexTree(members: any[], parentField: string, rootId: string) {
  const byId: Record<string, any> = {}
  const children: Record<string, any[]> = {}
  members.forEach((m) => {
    byId[m.member_id] = m
    const p = m[parentField] || ''
    if (p && p !== m.member_id) (children[p] = children[p] || []).push(m)
  })
  // 자식을 회원코드(가입순) 오름차순 정렬 → 회원목록/조직도 순서 일관성
  const codeNum = (m: any) => parseInt(String(m.member_code || '0').replace(/\D/g, ''), 10) || 0
  Object.keys(children).forEach((k) => children[k].sort((a, b) => codeNum(a) - codeNum(b)))
  let root: any = null
  if (rootId && byId[rootId]) root = byId[rootId]
  if (!root) {
    const tops = members.filter((m) => !m[parentField] || !byId[m[parentField]] || m[parentField] === m.member_id)
    tops.sort((a, b) => (children[b.member_id]?.length || 0) - (children[a.member_id]?.length || 0))
    root = tops[0] || members[0]
  }
  return { byId, children, root }
}

// 회원 카드 — @본인 회원아이디 · 회원코드 (회원목록과 일치)
function treeCard(m: any, parentField: string): string {
  if (!m) return `<div class="tree-card tree-empty"><div class="tc-name">빈 자리</div></div>`
  const rank = m.rank || '일반회원'
  return `<div class="tree-card">
    <div class="tc-head"><span class="tc-name">${treeEsc(m.name)}</span><span class="tc-rank">${treeEsc(rank)}</span></div>
    <div class="tc-id">@${treeEsc(m.member_id)} · ${treeEsc(m.member_code || '-')}</div>
    <div class="tc-meta">매출${Number(m.sales_count) || 0}건 · C-Point ${Number(m.c_point) || 0}P</div>
  </div>`
}

// 2진트리 카드 (좌/우 최대 2명) — 좌/우 라벨 배지가 붙은 컴팩트 카드
function binCard(m: any, side: string): string {
  const sideBadge = side ? `<span class="bt-side bt-side-${side === '좌' ? 'L' : 'R'}">${side}</span>` : ''
  if (!m) {
    return `<div class="bt-card bt-empty">${sideBadge}<span class="bt-name">빈 자리</span></div>`
  }
  const rank = m.rank || '일반'
  return `<div class="bt-card">
    ${sideBadge}
    <span class="bt-name">${treeEsc(m.name)}</span>
    <span class="bt-id">@${treeEsc(m.member_id)} · ${treeEsc(m.member_code || '-')}</span>
    <span class="bt-rank">${treeEsc(rank)}</span>
    <span class="bt-meta">매출${Number(m.sales_count) || 0}건 · ${Number(m.c_point) || 0}P</span>
  </div>`
}

// ===== 좌/우 비교형 이진트리 카드 (부모 위 · 좌/우 자식 아래 나란히 · 정통 조직도 커넥터) =====
// 등급에 따라 VIP/일반 스타일. kidCount>0 이면 접기/펼치기 토글 버튼을 붙인다.
function bigCard(m: any, side: string, isRoot: boolean, kidCount: number, collapsed: boolean): string {
  if (!m) {
    return `<div class="bc-card bc-empty">
      ${side ? `<span class="bc-pos bc-pos-${side === '좌' ? 'L' : 'R'}">${side}</span>` : ''}
      <div class="bc-name-row"><span class="bc-name">빈 자리</span></div>
    </div>`
  }
  const rankRaw = String(m.rank || '일반회원')
  const isVip = /vip|골드|다이아|플래티넘|특별/i.test(rankRaw)
  const cls = isVip ? 'bc-vip' : 'bc-normal'
  const dot = isVip ? '<span class="bc-dot"></span>' : ''
  // 배지 라벨: '일반'만 있으면 원본 이미지처럼 '일반회원'으로 표기
  const rankLabel = rankRaw === '일반' ? '일반회원' : rankRaw
  const posBadge = side ? `<span class="bc-pos bc-pos-${side === '좌' ? 'L' : 'R'}">${side}</span>` : ''
  // 접기/펼치기 토글: 자식이 있는 노드만. data-toggle 로 JS가 처리.
  const toggle = kidCount > 0
    ? `<button type="button" class="bc-toggle${collapsed ? ' is-collapsed' : ''}" data-toggle aria-label="펼치기/접기"><span class="bc-toggle-ic">${collapsed ? '+' : '\u2212'}</span><span class="bc-toggle-cnt">${kidCount}</span></button>`
    : ''
  return `<div class="bc-card ${cls}${isRoot ? ' bc-root' : ''}">
    ${posBadge}
    <div class="bc-name-row">${dot}<span class="bc-name">${treeEsc(m.name)}</span><span class="bc-rank ${isVip ? 'bc-rank-vip' : ''}">${treeEsc(rankLabel)}</span></div>
    <div class="bc-id">@${treeEsc(m.member_id)} · ${treeEsc(m.member_code || '-')}</div>
    <div class="bc-meta">매출 ${Number(m.sales_count) || 0}건 · ${Number(m.c_point) || 0}P</div>
    ${toggle}
  </div>`
}

// 조직도 카드 트리 — 전체(전 회원)를 한 캔버스에 렌더. 스크롤/터치/줌으로 전체 탐색.
// binary=true 이면 좌/우 최대 2명(후원 조직도), false 이면 자식 전원 나란히(추천 조직도).
// 커넥터: 부모 아래 세로선 → (자식 2명 이상이면) 가로 브릿지 → 각 자식 위 세로선.
// 옵션 B(접기/펼치기): 서버는 전 회원(동적 등록 포함)을 모두 렌더하되,
// depth >= INITIAL_OPEN 인 노드는 collapsed 로 표시해 초기엔 상위 몇 단계만 펼친다.
// 클라이언트 JS가 토글로 하위를 열고 닫으므로 새로 등록된 회원도 항상 포함된다.
const INITIAL_OPEN_DEPTH = 2 // 처음에 펼쳐 보여줄 깊이(0=루트만). 이 깊이의 자식들은 접힌 상태.
function buildBinaryCardTree(members: any[], parentField: string, rootId: string, binary: boolean = true): TreeResult {
  const { children, root } = indexTree(members, parentField, rootId)
  if (!root) return { html: '', shown: 0, total: members.length, rootName: '', rootId: '', maxDepth: 0 }
  let shown = 0
  let deepest = 0
  // side: '좌'/'우'/'' — 이진(후원)에서만 배지. isRoot 인 루트는 배지 없음.
  function node(m: any, depth: number, side: string): string {
    shown++
    if (depth > deepest) deepest = depth
    const all = children[m.member_id] || []
    const kids = binary ? all.slice(0, 2) : all
    // 이 노드의 자식 묶음을 초기 접을지 여부: depth >= INITIAL_OPEN_DEPTH 이고 자식이 있으면 접음
    const collapsed = kids.length > 0 && depth >= INITIAL_OPEN_DEPTH
    const card = bigCard(m, side, depth === 0, kids.length, collapsed)
    let childrenHtml = ''
    if (kids.length > 0) {
      // 자식 1명이면 single(가로 브릿지 없음), 2명 이상이면 double(가로 브릿지)
      const branchCls = kids.length >= 2 ? 'bc-children double' : 'bc-children single'
      childrenHtml = `<div class="${branchCls}">
          ${kids.map((k, i) => {
            const cs = binary ? (i === 0 ? '좌' : '우') : ''
            return `<div class="bc-child">${node(k, depth + 1, cs)}</div>`
          }).join('')}
        </div>`
    }
    // 자식이 있고 접힌 상태면 bc-node 에 is-collapsed 클래스 → CSS 로 자식 숨김
    const nodeCls = 'bc-node' + (collapsed ? ' is-collapsed' : '') + (kids.length > 0 ? ' has-kids' : '')
    return `<div class="${nodeCls}">
      <div class="bc-card-wrap">${card}</div>
      ${childrenHtml}
    </div>`
  }
  const html = `<div class="bc-tree">${node(root, 0, '')}</div>`
  return { html, shown, total: members.length, rootName: root.name, rootId: root.member_id, maxDepth: deepest }
}

// 2진트리 (좌/우 최대 2명) — 후원(sponsor) 조직도. 세로 계보도(들여쓰기형)로 렌더링.
function buildBinaryTree(members: any[], parentField: string, rootId: string, maxDepth: number): TreeResult {
  const { children, root } = indexTree(members, parentField, rootId)
  if (!root) return { html: '', shown: 0, total: members.length, rootName: '', rootId: '', maxDepth: 0 }
  let shown = 0
  let deepest = 0
  function node(m: any, depth: number, side: string): string {
    shown++
    if (depth > deepest) deepest = depth
    const kids = (children[m.member_id] || []).slice(0, 2)
    const showKids = kids.length > 0 && depth < maxDepth
    let childrenHtml = ''
    if (showKids) {
      const left = kids[0]
      const right = kids[1]
      childrenHtml = `<div class="bt-children">
        ${node(left, depth + 1, '좌')}
        ${right ? node(right, depth + 1, '우') : ''}
      </div>`
    }
    return `<div class="bt-node">
      <div class="bt-row">${binCard(m, side)}</div>
      ${childrenHtml}
    </div>`
  }
  const html = `<div class="bt-tree">${node(root, 0, '')}</div>`
  return { html, shown, total: members.length, rootName: root.name, rootId: root.member_id, maxDepth: deepest }
}

// 일반 트리 (자식 수 제한 없음) — 추천(recommender) 조직도
function buildGeneralTree(members: any[], parentField: string, rootId: string, maxDepth: number): TreeResult {
  const { children, root } = indexTree(members, parentField, rootId)
  if (!root) return { html: '', shown: 0, total: members.length, rootName: '', rootId: '', maxDepth: 0 }
  let shown = 0
  let deepest = 0
  function node(m: any, depth: number): string {
    shown++
    if (depth > deepest) deepest = depth
    const kids = children[m.member_id] || []
    const showKids = kids.length > 0 && depth < maxDepth
    const badge = kids.length ? `<span class="gt-count">${kids.length}</span>` : ''
    let childrenHtml = ''
    if (showKids) {
      childrenHtml = `<div class="gt-children">
        ${kids.map((k) => node(k, depth + 1)).join('')}
      </div>`
    }
    return `<div class="gt-node">
      <div class="gt-row">
        <span class="gt-line"></span>
        <i class="fas ${showKids ? 'fa-folder-open' : (kids.length ? 'fa-folder' : 'fa-user')} gt-ic"></i>
        <span class="gt-name">${treeEsc(m.name)}</span>
        <span class="gt-id">${treeEsc(m.member_id)}</span>
        <span class="gt-rank">${treeEsc(m.rank || '일반')}</span>
        ${badge}
      </div>
      ${childrenHtml}
    </div>`
  }
  const html = `<div class="gt-root">${node(root, 0)}</div>`
  return { html, shown, total: members.length, rootName: root.name, rootId: root.member_id, maxDepth: deepest }
}

export default app
