// 각 페이지의 콘텐츠 본문(body) HTML을 생성하는 함수 모음
// 데이터는 서버에서 조회하여 인자로 전달받음

const num = (n: any) => Number(n || 0).toLocaleString('ko-KR')
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

// ============ 대시보드 ============
export function dashboardBody(stats: any): string {
  return `
  <div class="stat-grid">
    <div class="stat-card"><div class="ic" style="background:#4a90d0"><i class="fas fa-users"></i></div>
      <div class="info"><div class="num">${num(stats.members)}</div><div class="lbl">전체 회원수</div></div></div>
    <div class="stat-card"><div class="ic" style="background:#5cb85c"><i class="fas fa-building"></i></div>
      <div class="info"><div class="num">${num(stats.centers)}</div><div class="lbl">센터수</div></div></div>
    <div class="stat-card"><div class="ic" style="background:#f0ad4e"><i class="fas fa-won-sign"></i></div>
      <div class="info"><div class="num">${num(stats.salesTotal)}</div><div class="lbl">누적 매출(원)</div></div></div>
    <div class="stat-card"><div class="ic" style="background:#d9534f"><i class="fas fa-hand-holding-dollar"></i></div>
      <div class="info"><div class="num">${num(stats.commissionTotal)}</div><div class="lbl">누적 수당(원)</div></div></div>
  </div>
  <h3 style="margin:10px 0;color:#444;font-size:14px;"><i class="fas fa-bullhorn"></i> 최근 공지사항</h3>
  <table class="data">
    <thead><tr><th class="center" style="width:60px">No.</th><th>제목</th><th style="width:120px">작성일</th><th class="center" style="width:80px">조회</th></tr></thead>
    <tbody>
      ${(stats.notices || []).length ? stats.notices.map((b: any, i: number) => `
        <tr><td class="center">${i + 1}</td><td>${esc(b.title)}</td><td>${esc(b.created_at?.slice(0, 10))}</td><td class="center">${b.views}</td></tr>
      `).join('') : `<tr class="empty-row"><td colspan="4">등록된 공지가 없습니다.</td></tr>`}
    </tbody>
  </table>`
}

// ============ 수당관리 - 수당관리(정산) ============
export function commissionSettleBody(settlements: any[]): string {
  const items = [
    { type: 'daily', label: '데일리정산', btn: '데일리 정산' },
    { type: 'sponsor', label: '후원정산', btn: '후원 정산' },
    { type: 'match', label: '추천매칭정산', btn: '추천매칭 정산' },
    { type: 'rank', label: '직급정산', btn: '직급 정산' },
    { type: 'center', label: '센터정산', btn: '영업소 정산' },
  ]
  const rows = settlements.length
    ? settlements.map((s, i) => `
      <tr><td class="center">${i + 1}</td><td>${esc(s.content)}</td><td class="center">${esc(s.closed_at)}</td></tr>`).join('')
    : `<tr class="empty-row"><td colspan="3">정산 마감 내역이 없습니다.</td></tr>`

  return `
  <div style="max-width:600px">
    ${items.map((it) => `
      <div class="settle-item">
        <div class="lbl">${it.label}</div>
        <input type="date" id="date-${it.type}" value="${today()}">
        <button class="btn btn-blue" onclick="runSettle('${it.type}','${it.label}')">${it.btn}</button>
      </div>`).join('')}
  </div>
  <table class="data mt10">
    <thead><tr><th class="center" style="width:60px">No.</th><th>마감 내용</th><th style="width:180px">마감시간</th></tr></thead>
    <tbody id="settle-tbody">${rows}</tbody>
  </table>
  <script>
    function runSettle(type,label){
      var date=document.getElementById('date-'+type).value;
      if(!date){alert('정산 일자를 선택하세요.');return;}
      if(!confirm(date+' '+label+'을(를) 마감하시겠습니까?'))return;
      axios.post('/api/commission/settle',{type:type,date:date})
        .then(function(r){alert(r.data.message);location.reload();})
        .catch(function(e){alert('정산 실패: '+(e.response&&e.response.data&&e.response.data.error||e.message));});
    }
  </script>`
}

// ============ 수당관리 - 수당내역 ============
export function commissionHistoryBody(rows: any[], date: string): string {
  const body = rows.length
    ? rows.map((r, i) => `
      <tr>
        <td class="center">${i + 1}</td>
        <td class="center">${esc(r.pay_date)}</td>
        <td class="center">${esc(r.member_id)}</td>
        <td class="center">${esc(r.member_name)}</td>
        <td class="right">${num(r.sales_amount)}</td>
        <td class="right">${num(r.daily)}</td>
        <td class="right">${num(r.recommend)}</td>
        <td class="right">${num(r.sponsor)}</td>
        <td class="right">${num(r.match)}</td>
        <td class="right">${num(r.rank_bonus)}</td>
        <td class="right">${num(r.center)}</td>
      </tr>`).join('')
    : `<tr class="empty-row"><td colspan="11">조회된 수당 내역이 없습니다.</td></tr>`

  return `
  <form class="searchbar" method="GET" action="/commission/history">
    <select name="mode"><option>Date</option></select>
    <input type="date" name="date" value="${esc(date)}">
    <button type="submit" class="btn btn-gray btn-sm">search</button>
    <a href="/api/commission/history/excel?date=${esc(date)}" class="btn btn-green btn-sm"><i class="fas fa-file-excel"></i> EXCELL</a>
  </form>
  <table class="data">
    <thead><tr>
      <th class="center">No.</th><th class="center">지급일</th><th class="center">회원 ID</th><th class="center">회원 이름</th>
      <th class="right">매출금액</th><th class="right">데일리</th><th class="right">추천</th><th class="right">후원</th>
      <th class="right">추천매칭</th><th class="right">직급</th><th class="right">센터</th>
    </tr></thead>
    <tbody>${body}</tbody>
  </table>`
}

// ============ 환경설정 - 센터관리 ============
export function centerListBody(rows: any[], branches: string[], q: string, branch: string): string {
  const body = rows.length
    ? rows.map((r) => `
      <tr>
        <td class="center">${r.id}</td>
        <td class="center">${esc(r.reg_date)}</td>
        <td>${esc(r.center_name)}</td>
        <td>${esc(r.manager)}</td>
        <td>${esc(r.phone)}</td>
        <td>${esc(r.center_login_id)}</td>
        <td>${esc(r.referral_id)}</td>
        <td class="center">
          <button class="btn btn-red btn-sm" onclick="confirmDelete('/api/center/${r.id}/delete','${esc(r.center_name)} 센터를 삭제하시겠습니까?')">삭제</button>
        </td>
      </tr>`).join('')
    : `<tr class="empty-row"><td colspan="8">등록된 센터가 없습니다.</td></tr>`

  return `
  <form class="searchbar" method="GET" action="/settings/center">
    <select name="branch">
      <option value="">지사명 ▼</option>
      ${branches.map((b) => `<option value="${esc(b)}" ${b === branch ? 'selected' : ''}>${esc(b)}</option>`).join('')}
    </select>
    <input type="text" name="q" value="${esc(q)}" placeholder="센터명/담당자">
    <button type="submit" class="btn btn-gray btn-sm">검색</button>
    <button type="button" class="btn btn-gray btn-sm" onclick="document.getElementById('center-form').style.display='block'">센터등록</button>
  </form>

  <div id="center-form" style="display:none;background:#f7f9fb;border:1px solid #e2e6ea;padding:16px;margin-bottom:14px;border-radius:4px;">
    <h4 style="margin-bottom:12px;color:#444">센터 등록</h4>
    <form onsubmit="return submitCenter(event)">
      <div class="form-row"><label>지사명</label><div class="field"><input type="text" name="branch_name" placeholder="예: 서울지사"></div></div>
      <div class="form-row"><label>센터명 *</label><div class="field"><input type="text" name="center_name" required></div></div>
      <div class="form-row"><label>담당자</label><div class="field"><input type="text" name="manager"></div></div>
      <div class="form-row"><label>연락처</label><div class="field"><input type="tel" name="phone" placeholder="01000000000"></div></div>
      <div class="form-row"><label>센터장아이디</label><div class="field"><input type="text" name="center_login_id"></div></div>
      <div class="form-row"><label>소개장아이디</label><div class="field"><input type="text" name="referral_id"></div></div>
      <div class="form-row"><label></label><div class="field">
        <button type="submit" class="btn btn-blue">등록</button>
        <button type="button" class="btn btn-gray" onclick="document.getElementById('center-form').style.display='none'">취소</button>
      </div></div>
    </form>
  </div>

  <table class="data">
    <thead><tr>
      <th class="center">번호</th><th class="center">등록일</th><th>센터명</th><th>담당자</th><th>연락처</th>
      <th>센터장아이디</th><th>소개장아이디</th><th class="center">관리</th>
    </tr></thead>
    <tbody>${body}</tbody>
  </table>
  <script>
    function submitCenter(e){
      e.preventDefault();
      var f=e.target, d={};
      new FormData(f).forEach(function(v,k){d[k]=v;});
      axios.post('/api/center',d).then(function(){alert('센터가 등록되었습니다.');location.reload();})
        .catch(function(err){alert('등록 실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});
      return false;
    }
  </script>`
}

// ============ 회원관리 - 목록 ============
export function memberListBody(rows: any[], q: string, field: string = 'all'): string {
  const total = rows.length
  const body = rows.length
    ? rows.map((r, i) => `
      <tr>
        <td class="center">${total - i}</td>
        <td class="center"><a href="/sales?q=${encodeURIComponent(r.member_id)}" class="btn btn-blue btn-xs">매출등록</a></td>
        <td class="center">${esc(r.sales_date || r.join_date) || '-'}</td>
        <td>${esc(r.name)}</td>
        <td class="center">${esc(r.center_name) || '-'}</td>
        <td class="center">${esc(r.member_code) || '-'}</td>
        <td class="center">${esc(r.member_id)}</td>
        <td class="right">${num(r.sales_amount)}${r.sales_count ? `(${r.sales_count})` : ''}</td>
        <td class="center">${Number(r.recognized) ? '<span style="color:#2e7d32;font-weight:700">V</span>' : '-'}</td>
        <td class="right">${num(r.commission)}</td>
        <td class="right">${num(r.c_point)}</td>
        <td class="center">${num(r.left_perf)} / ${num(r.right_perf)}</td>
        <td class="center">${esc(r.recommender_id) || '-'}</td>
        <td class="center">${esc(r.sponsor_id) || '-'}</td>
      </tr>`).join('')
    : `<tr class="empty-row"><td colspan="14">등록된 회원이 없습니다.</td></tr>`
  const opt = (v: string, t: string) => `<option value="${v}"${field === v ? ' selected' : ''}>${t}</option>`
  return `
  <form class="searchbar" method="GET" action="/member">
    <select name="field" class="sel-sm">
      ${opt('all', '전체')}${opt('name', '회원이름')}${opt('member_id', '회원아이디')}${opt('member_code', '회원코드')}${opt('center', '센터')}
    </select>
    <input type="text" name="q" value="${esc(q)}" placeholder="검색어">
    <button type="submit" class="btn btn-gray btn-sm">search</button>
    <a href="/api/member/excel${q ? `?q=${encodeURIComponent(q)}&field=${encodeURIComponent(field)}` : ''}" class="btn btn-green btn-sm"><i class="fas fa-file-excel"></i> EXCELL</a>
    <a href="/member/new" class="btn btn-blue btn-sm">회원추가</a>
  </form>
  <div style="font-size:12px;color:#666;margin:4px 0 8px">전체 <b>${num(total)}</b>명</div>
  <div style="overflow-x:auto">
  <table class="data" style="min-width:1100px">
    <thead><tr>
      <th class="center">No.</th><th class="center">매출등록</th><th class="center">날짜</th><th>회원이름</th>
      <th class="center">센터</th><th class="center">회원코드</th><th class="center">회원아이디</th>
      <th class="right">매출</th><th class="center">인정</th><th class="right">발생수당</th><th class="right">C-Point</th>
      <th class="center">좌/우 실적</th><th class="center">추천인ID</th><th class="center">후원인ID</th>
    </tr></thead>
    <tbody>${body}</tbody>
  </table>
  </div>`
}

// 회원등록 폼
export function memberFormBody(centers: any[]): string {
  return `
  <form onsubmit="return submitMember(event)" style="max-width:640px">
    <div class="form-row"><label>회원ID *</label><div class="field"><input type="text" name="member_id" required></div></div>
    <div class="form-row"><label>이름 *</label><div class="field"><input type="text" name="name" required></div></div>
    <div class="form-row"><label>연락처</label><div class="field"><input type="tel" name="phone"></div></div>
    <div class="form-row"><label>이메일</label><div class="field"><input type="email" name="email"></div></div>
    <div class="form-row"><label>직급</label><div class="field">
      <select name="rank"><option>일반</option><option>실버</option><option>골드</option><option>다이아</option><option>센터장</option></select></div></div>
    <div class="form-row"><label>후원인ID</label><div class="field"><input type="text" name="sponsor_id"></div></div>
    <div class="form-row"><label>추천인ID</label><div class="field"><input type="text" name="recommender_id"></div></div>
    <div class="form-row"><label>소속센터</label><div class="field">
      <select name="center_id"><option value="">-선택-</option>
      ${centers.map((c) => `<option value="${c.id}">${esc(c.center_name)}</option>`).join('')}</select></div></div>
    <div class="form-row"><label>은행명</label><div class="field"><input type="text" name="bank_name"></div></div>
    <div class="form-row"><label>계좌번호</label><div class="field"><input type="text" name="bank_account"></div></div>
    <div class="form-row"><label>예금주</label><div class="field"><input type="text" name="bank_holder"></div></div>
    <div class="form-row"><label></label><div class="field">
      <button type="submit" class="btn btn-blue">등록</button>
      <a href="/member" class="btn btn-gray">목록</a>
    </div></div>
  </form>
  <script>
    function submitMember(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
      axios.post('/api/member',d).then(function(){alert('회원이 등록되었습니다.');location.href='/member';})
        .catch(function(err){alert('등록 실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});return false;}
  </script>`
}

// ============ 매출관리 ============
export function salesListBody(rows: any[], q: string): string {
  const body = rows.length
    ? rows.map((r, i) => `
      <tr><td class="center">${i + 1}</td><td class="center">${esc(r.sale_date)}</td><td class="center">${esc(r.member_id)}</td>
      <td>${esc(r.member_name)}</td><td>${esc(r.product)}</td><td class="right">${num(r.amount)}</td></tr>`).join('')
    : `<tr class="empty-row"><td colspan="6">매출 내역이 없습니다.</td></tr>`
  return `
  <form class="searchbar" method="GET" action="/sales">
    <input type="text" name="q" value="${esc(q)}" placeholder="회원ID/이름">
    <button type="submit" class="btn btn-gray btn-sm">검색</button>
    <a href="/sales/new" class="btn btn-blue btn-sm">매출등록</a>
  </form>
  <table class="data"><thead><tr><th class="center">No.</th><th class="center">매출일</th><th class="center">회원ID</th><th>회원이름</th><th>상품명</th><th class="right">매출금액</th></tr></thead>
  <tbody>${body}</tbody></table>`
}

export function salesFormBody(): string {
  return `
  <form onsubmit="return submitSales(event)" style="max-width:520px">
    <div class="form-row"><label>회원ID *</label><div class="field"><input type="text" name="member_id" required></div></div>
    <div class="form-row"><label>회원이름</label><div class="field"><input type="text" name="member_name"></div></div>
    <div class="form-row"><label>상품명</label><div class="field"><input type="text" name="product"></div></div>
    <div class="form-row"><label>매출금액 *</label><div class="field"><input type="number" name="amount" required></div></div>
    <div class="form-row"><label>매출일</label><div class="field"><input type="date" name="sale_date" value="${today()}"></div></div>
    <div class="form-row"><label></label><div class="field"><button type="submit" class="btn btn-blue">등록</button><a href="/sales" class="btn btn-gray">목록</a></div></div>
  </form>
  <script>function submitSales(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
    axios.post('/api/sales',d).then(function(){alert('매출이 등록되었습니다.');location.href='/sales';})
    .catch(function(err){alert('등록 실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});return false;}</script>`
}

// ============ 입출금관리 ============
export function transactionListBody(rows: any[], type: string): string {
  const isDeposit = type === 'deposit'
  const body = rows.length
    ? rows.map((r, i) => `
      <tr><td class="center">${i + 1}</td><td class="center">${esc(r.tx_date)}</td><td class="center">${esc(r.member_id)}</td>
      <td>${esc(r.member_name)}</td><td class="center">${isDeposit ? '입금' : '출금'}</td><td class="right">${num(r.amount)}</td>
      <td class="center">${statusBadge(r.status)}</td><td>${esc(r.memo)}</td>
      <td class="center">${r.status === 'pending' ? `
        <button class="btn btn-green btn-sm" onclick="txAction(${r.id},'approve')">승인</button>
        <button class="btn btn-red btn-sm" onclick="txAction(${r.id},'reject')">반려</button>` : '-'}</td></tr>`).join('')
    : `<tr class="empty-row"><td colspan="9">${isDeposit ? '입금' : '출금'} 내역이 없습니다.</td></tr>`
  return `
  <div class="searchbar">
    <a href="/transaction?type=deposit" class="btn ${isDeposit ? 'btn-blue' : 'btn-gray'} btn-sm">입금내역</a>
    <a href="/transaction?type=withdraw" class="btn ${!isDeposit ? 'btn-blue' : 'btn-gray'} btn-sm">출금신청</a>
  </div>
  <table class="data"><thead><tr><th class="center">No.</th><th class="center">일자</th><th class="center">회원ID</th><th>회원이름</th>
  <th class="center">구분</th><th class="right">금액</th><th class="center">상태</th><th>메모</th><th class="center">처리</th></tr></thead>
  <tbody>${body}</tbody></table>
  <script>function txAction(id,act){if(!confirm(act==='approve'?'승인하시겠습니까?':'반려하시겠습니까?'))return;
    axios.post('/api/transaction/'+id+'/'+act).then(function(){location.reload();})
    .catch(function(e){alert('처리 실패');});}</script>`
}

// ============ 이머니관리 ============
export function emoneyListBody(rows: any[]): string {
  const typeLabel: any = { charge: '충전', use: '사용', payout: '수당지급' }
  const body = rows.length
    ? rows.map((r, i) => `
      <tr><td class="center">${i + 1}</td><td class="center">${esc(r.em_date)}</td><td class="center">${esc(r.member_id)}</td>
      <td>${esc(r.member_name)}</td><td class="center">${typeLabel[r.type] || r.type}</td><td class="right">${num(r.amount)}</td>
      <td class="right">${num(r.balance)}</td><td>${esc(r.memo)}</td></tr>`).join('')
    : `<tr class="empty-row"><td colspan="8">이머니 내역이 없습니다.</td></tr>`
  return `
  <div class="searchbar"><a href="/emoney/new" class="btn btn-blue btn-sm">이머니 충전</a></div>
  <table class="data"><thead><tr><th class="center">No.</th><th class="center">일자</th><th class="center">회원ID</th><th>회원이름</th>
  <th class="center">구분</th><th class="right">금액</th><th class="right">잔액</th><th>메모</th></tr></thead>
  <tbody>${body}</tbody></table>`
}

export function emoneyFormBody(): string {
  return `
  <form onsubmit="return submitEmoney(event)" style="max-width:520px">
    <div class="form-row"><label>회원ID *</label><div class="field"><input type="text" name="member_id" required></div></div>
    <div class="form-row"><label>회원이름</label><div class="field"><input type="text" name="member_name"></div></div>
    <div class="form-row"><label>구분</label><div class="field"><select name="type"><option value="charge">충전</option><option value="use">사용</option></select></div></div>
    <div class="form-row"><label>금액 *</label><div class="field"><input type="number" name="amount" required></div></div>
    <div class="form-row"><label>메모</label><div class="field"><input type="text" name="memo"></div></div>
    <div class="form-row"><label></label><div class="field"><button type="submit" class="btn btn-blue">처리</button><a href="/emoney" class="btn btn-gray">목록</a></div></div>
  </form>
  <script>function submitEmoney(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
    axios.post('/api/emoney',d).then(function(){alert('처리되었습니다.');location.href='/emoney';})
    .catch(function(err){alert('실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});return false;}</script>`
}

// ============ 게시판관리 ============
export function boardListBody(rows: any[], category: string): string {
  const catLabel: any = { notice: '공지사항', faq: 'FAQ', qna: 'Q&A' }
  const body = rows.length
    ? rows.map((r, i) => `
      <tr><td class="center">${i + 1}</td><td>${esc(r.title)}</td><td class="center">${esc(r.writer)}</td>
      <td class="center">${esc(r.created_at?.slice(0, 10))}</td><td class="center">${r.views}</td>
      <td class="center"><button class="btn btn-red btn-sm" onclick="confirmDelete('/api/board/${r.id}/delete','삭제하시겠습니까?')">삭제</button></td></tr>`).join('')
    : `<tr class="empty-row"><td colspan="6">게시글이 없습니다.</td></tr>`
  return `
  <div class="searchbar">
    <a href="/board?category=notice" class="btn ${category === 'notice' ? 'btn-blue' : 'btn-gray'} btn-sm">공지사항</a>
    <a href="/board?category=faq" class="btn ${category === 'faq' ? 'btn-blue' : 'btn-gray'} btn-sm">FAQ</a>
    <a href="/board?category=qna" class="btn ${category === 'qna' ? 'btn-blue' : 'btn-gray'} btn-sm">Q&A</a>
    <button type="button" class="btn btn-blue btn-sm" style="margin-left:auto" onclick="document.getElementById('board-form').style.display='block'">글쓰기</button>
  </div>
  <div id="board-form" style="display:none;background:#f7f9fb;border:1px solid #e2e6ea;padding:16px;margin-bottom:14px;border-radius:4px;">
    <form onsubmit="return submitBoard(event)">
      <input type="hidden" name="category" value="${esc(category)}">
      <div class="form-row"><label>제목 *</label><div class="field"><input type="text" name="title" required style="width:400px"></div></div>
      <div class="form-row" style="align-items:flex-start"><label>내용</label><div class="field" style="flex:1"><textarea name="content"></textarea></div></div>
      <div class="form-row"><label></label><div class="field"><button type="submit" class="btn btn-blue">등록</button>
        <button type="button" class="btn btn-gray" onclick="document.getElementById('board-form').style.display='none'">취소</button></div></div>
    </form>
  </div>
  <table class="data"><thead><tr><th class="center" style="width:60px">No.</th><th>제목</th><th class="center" style="width:100px">작성자</th>
  <th class="center" style="width:110px">작성일</th><th class="center" style="width:70px">조회</th><th class="center" style="width:70px">관리</th></tr></thead>
  <tbody>${body}</tbody></table>
  <script>function submitBoard(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
    axios.post('/api/board',d).then(function(){alert('등록되었습니다.');location.reload();})
    .catch(function(err){alert('실패');});return false;}</script>`
}

// ============ 환경설정 - ID관리 ============
export function adminIdListBody(rows: any[]): string {
  const body = rows.map((r, i) => `
    <tr><td class="center">${i + 1}</td><td class="center">${esc(r.username)}</td><td>${esc(r.name)}</td>
    <td class="center">${esc(r.role)}</td><td class="center">${statusBadge(r.status)}</td><td class="center">${esc(r.created_at?.slice(0, 10))}</td>
    <td class="center">${r.username !== 'admin' ? `<button class="btn btn-red btn-sm" onclick="confirmDelete('/api/admin-id/${r.id}/delete','삭제하시겠습니까?')">삭제</button>` : '<span style="color:#aaa">최고관리자</span>'}</td></tr>`).join('')
  return `
  <div class="searchbar"><a href="/settings/id/new" class="btn btn-blue btn-sm">ID등록</a></div>
  <table class="data"><thead><tr><th class="center">No.</th><th class="center">아이디</th><th>이름</th><th class="center">권한</th>
  <th class="center">상태</th><th class="center">등록일</th><th class="center">관리</th></tr></thead><tbody>${body}</tbody></table>`
}

export function adminIdFormBody(): string {
  return `
  <form onsubmit="return submitAdminId(event)" style="max-width:520px">
    <div class="form-row"><label>아이디 *</label><div class="field"><input type="text" name="username" required></div></div>
    <div class="form-row"><label>비밀번호 *</label><div class="field"><input type="password" name="password" required></div></div>
    <div class="form-row"><label>이름</label><div class="field"><input type="text" name="name"></div></div>
    <div class="form-row"><label>권한</label><div class="field"><select name="role"><option value="admin">관리자</option><option value="center">센터</option></select></div></div>
    <div class="form-row"><label></label><div class="field"><button type="submit" class="btn btn-blue">등록</button><a href="/settings/id" class="btn btn-gray">목록</a></div></div>
  </form>
  <script>function submitAdminId(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
    axios.post('/api/admin-id',d).then(function(){alert('ID가 등록되었습니다.');location.href='/settings/id';})
    .catch(function(err){alert('실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});return false;}</script>`
}

// ============ 환경설정 - 비밀번호 변경 ============
export function passwordBody(username: string): string {
  return `
  <div class="pw-wrap">
    <div class="pw-head"><i class="fas fa-key"></i> 로그인 비밀번호를 변경합니다.</div>
    <div class="pw-user"><i class="fas fa-user"></i> 계정: <b>${esc(username)}</b></div>
    <form onsubmit="return submitPassword(event)" class="pw-form">
      <div class="form-row"><label>현재 비밀번호 *</label><div class="field"><input type="password" name="current" required autocomplete="current-password"></div></div>
      <div class="form-row"><label>새 비밀번호 *</label><div class="field"><input type="password" name="next" required minlength="4" autocomplete="new-password"><span class="pw-hint">4자 이상 입력하세요.</span></div></div>
      <div class="form-row"><label>새 비밀번호 확인 *</label><div class="field"><input type="password" name="confirm" required minlength="4" autocomplete="new-password"></div></div>
      <div class="form-row"><label></label><div class="field"><button type="submit" class="btn btn-blue">비밀번호 변경</button></div></div>
    </form>
  </div>
  <script>function submitPassword(e){e.preventDefault();
    var f=e.target, d={};new FormData(f).forEach(function(v,k){d[k]=v;});
    if(d.next!==d.confirm){alert('새 비밀번호와 확인이 일치하지 않습니다.');return false;}
    if(d.next===d.current){alert('현재 비밀번호와 다른 비밀번호를 입력하세요.');return false;}
    axios.post('/api/password',{current:d.current,next:d.next}).then(function(){
      alert('비밀번호가 변경되었습니다. 다시 로그인해 주세요.');location.href='/logout';})
    .catch(function(err){alert('실패: '+(err.response&&err.response.data&&err.response.data.error||err.message));});
    return false;}</script>`
}

// ============ 환경설정 - 환경설정 ============
export function configBody(settings: Record<string, string>): string {
  const field = (key: string, label: string, unit = '') => `
    <div class="form-row"><label style="width:150px">${label}</label><div class="field">
      <input type="text" name="${key}" value="${esc(settings[key] || '')}"> ${unit}</div></div>`
  return `
  <form onsubmit="return submitConfig(event)" style="max-width:600px">
    <h4 style="margin-bottom:14px;color:#444">회사 정보</h4>
    ${field('company_name', '회사명(국문)')}
    ${field('company_name_en', '회사명(영문)')}
    <h4 style="margin:20px 0 14px;color:#444">수당 요율 (%)</h4>
    ${field('daily_rate', '데일리 요율', '%')}
    ${field('recommend_rate', '추천 요율', '%')}
    ${field('sponsor_rate', '후원 요율', '%')}
    ${field('match_rate', '추천매칭 요율', '%')}
    ${field('rank_rate', '직급 요율', '%')}
    ${field('center_rate', '센터 요율', '%')}
    <h4 style="margin:20px 0 14px;color:#444">출금 설정</h4>
    ${field('min_withdraw', '최소 출금액', '원')}
    ${field('withdraw_fee_rate', '출금 수수료', '%')}
    <div class="form-row"><label style="width:150px"></label><div class="field"><button type="submit" class="btn btn-blue">저장</button></div></div>
  </form>
  <script>function submitConfig(e){e.preventDefault();var d={};new FormData(e.target).forEach(function(v,k){d[k]=v;});
    axios.post('/api/config',d).then(function(){alert('저장되었습니다.');})
    .catch(function(err){alert('저장 실패');});return false;}</script>`
}

// ============ 조직도 공통 탭 + 검색폼 ============
function treeTabs(active: 'recommend' | 'sponsor'): string {
  const tab = (href: string, key: string, label: string, icon: string) =>
    `<a href="${href}" class="tree-tab${active === key ? ' active' : ''}"><i class="fas ${icon}"></i> ${label}</a>`
  return `<div class="tree-tabs">
    ${tab('/member/tree', 'recommend', '추천 조직도 (전체 트리)', 'fa-users')}
    ${tab('/member/tree/sponsor', 'sponsor', '후원 조직도 (이진 트리)', 'fa-sitemap')}
  </div>`
}

function treeSearchForm(action: string, root: string): string {
  // 전체를 한 화면에 렌더 → 기준 회원(root)만 선택. 비우면 최상위 전체.
  return `
  <form class="searchbar" method="GET" action="${action}">
    <input type="text" name="root" value="${esc(root)}" placeholder="기준 회원ID (비우면 최상위 전체)">
    <button type="submit" class="btn btn-blue btn-sm">조직도 보기</button>
    <a href="${action}" class="btn btn-gray btn-sm">최상위 전체</a>
  </form>`
}

// 트리 요약 배너
interface TreeInfo { html: string; shown: number; total: number; rootName: string; rootId: string; maxDepth: number }
function treeSummary(t: TreeInfo, action: string, root: string): string {
  const isSubtree = !!root
  return `<div class="tree-summary">
    <span class="ts-item"><i class="fas fa-user-check"></i> 표시 회원 <b>${t.shown}</b> / 전체 <b>${t.total}</b>명</span>
    <span class="ts-item"><i class="fas fa-layer-group"></i> 최대 깊이 <b>${t.maxDepth}</b>단계</span>
    <span class="ts-item"><i class="fas fa-crown"></i> 최상위 회원 <b>${esc(t.rootName)}</b> (@${esc(t.rootId)})</span>
    <span class="ts-badge ts-info"><i class="fas fa-hand-pointer"></i> 카드의 <b>[+]</b> 버튼으로 하위 조직을 펼치고, 휠·+/− 버튼으로 확대/축소하세요</span>
    ${isSubtree ? `<a href="${action}" class="ts-badge ts-ok ts-link"><i class="fas fa-home"></i> 최상위 전체 보기</a>` : ''}
  </div>`
}

// 확대/축소 · 접기·펼치기 · 미니맵 컨트롤 바 (뷰포트 위에 겹쳐 표시)
function treeControls(): string {
  return `<div class="tree-controls" id="tree-controls">
    <div class="tc-group">
      <button type="button" class="tc-btn" data-zoom="out" title="축소"><i class="fas fa-minus"></i></button>
      <span class="tc-zoom" id="tc-zoom">100%</span>
      <button type="button" class="tc-btn" data-zoom="in" title="확대"><i class="fas fa-plus"></i></button>
      <button type="button" class="tc-btn" data-zoom="fit" title="전체 맞춤"><i class="fas fa-expand"></i></button>
      <button type="button" class="tc-btn" data-zoom="reset" title="100%"><i class="fas fa-arrows-to-dot"></i></button>
    </div>
    <div class="tc-group">
      <button type="button" class="tc-btn tc-txt" data-tree="expand" title="모두 펼치기"><i class="fas fa-plus-square"></i> 모두 펼치기</button>
      <button type="button" class="tc-btn tc-txt" data-tree="collapse" title="상위만 보기"><i class="fas fa-minus-square"></i> 접기</button>
    </div>
  </div>`
}

// 미니맵 오버레이 (우측 하단) — 전체 조직도 축소 + 현재 보이는 영역 표시 + 클릭 이동
function treeMinimap(): string {
  return `<div class="tree-minimap" id="tree-minimap">
    <canvas id="tree-minimap-canvas" width="200" height="150"></canvas>
    <div class="tree-minimap-view" id="tree-minimap-view"></div>
  </div>`
}

// 조직도 인터랙션 스크립트 — 접기/펼치기 + 확대/축소(줌) + 미니맵 + 드래그 팬
const panScript = `<script>
(function(){
  var vp = document.getElementById('tree-viewport');
  if(!vp) return;
  var tree = vp.querySelector('.bc-tree');
  if(!tree) return;

  // ===== 확대/축소 (줌) : .bc-tree 에 transform:scale 적용 =====
  var zoom = 1, MIN = 0.15, MAX = 1.6;
  var zoomLabel = document.getElementById('tc-zoom');
  function applyZoom(){
    tree.style.transform = 'scale(' + zoom + ')';
    tree.style.transformOrigin = '0 0';
    if(zoomLabel) zoomLabel.textContent = Math.round(zoom*100) + '%';
    syncMinimap();
  }
  function setZoom(z, cx, cy){
    z = Math.max(MIN, Math.min(MAX, z));
    if(z === zoom) return;
    // 뷰포트 기준 커서 위치의 콘텐츠 좌표를 유지하면서 확대
    var rect = vp.getBoundingClientRect();
    var px = (cx==null? rect.width/2 : cx) ; var py = (cy==null? rect.height/2 : cy);
    var contentX = (vp.scrollLeft + px) / zoom;
    var contentY = (vp.scrollTop + py) / zoom;
    zoom = z; applyZoom();
    vp.scrollLeft = contentX * zoom - px;
    vp.scrollTop  = contentY * zoom - py;
  }
  // 트리를 뷰포트에 맞춰 전체가 보이도록 축소
  function fitAll(){
    tree.style.transform = 'scale(1)';
    var w = tree.scrollWidth, h = tree.scrollHeight;
    var z = Math.min(vp.clientWidth / (w+40), vp.clientHeight / (h+40), 1);
    zoom = Math.max(MIN, z); applyZoom();
    centerRoot();
  }
  function centerRoot(){
    // 루트 카드가 가로 중앙에 오도록 스크롤 (스케일 반영)
    vp.scrollLeft = Math.max(0, (tree.scrollWidth*zoom - vp.clientWidth) / 2);
    vp.scrollTop = 0;
    syncMinimap();
  }

  // ===== 접기/펼치기 =====
  function nodeOf(btn){ return btn.closest('.bc-node'); }
  function toggleNode(node){
    var collapsed = node.classList.toggle('is-collapsed');
    var btn = node.querySelector(':scope > .bc-card-wrap .bc-toggle');
    if(btn){ btn.classList.toggle('is-collapsed', collapsed);
      var ic = btn.querySelector('.bc-toggle-ic'); if(ic) ic.textContent = collapsed ? '+' : '\u2212'; }
    // 레이아웃 변경 후 미니맵 갱신
    setTimeout(syncMinimap, 30);
  }
  vp.addEventListener('click', function(e){
    var btn = e.target.closest('.bc-toggle');
    if(btn){ e.preventDefault(); e.stopPropagation(); toggleNode(nodeOf(btn)); }
  });
  // 컨트롤바: 모두 펼치기 / 접기
  var controls = document.getElementById('tree-controls');
  if(controls){
    controls.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      var t = b.getAttribute('data-tree');
      var z = b.getAttribute('data-zoom');
      if(t === 'expand'){
        tree.querySelectorAll('.bc-node.has-kids').forEach(function(n){
          n.classList.remove('is-collapsed');
          var bt=n.querySelector(':scope > .bc-card-wrap .bc-toggle');
          if(bt){bt.classList.remove('is-collapsed');var ic=bt.querySelector('.bc-toggle-ic');if(ic)ic.textContent='\u2212';}
        });
        setTimeout(syncMinimap, 30);
      } else if(t === 'collapse'){
        // 초기 상태로: depth>=2 접기 (여기선 루트 직속 2단계만 남기고 접음)
        var roots = tree.querySelectorAll('.bc-tree > .bc-node');
        collapseToDepth(tree.querySelector(':scope > .bc-node'), 0, 2);
        setTimeout(syncMinimap, 30);
      } else if(z === 'in'){ setZoom(zoom*1.25); }
      else if(z === 'out'){ setZoom(zoom/1.25); }
      else if(z === 'reset'){ zoom=1; applyZoom(); centerRoot(); }
      else if(z === 'fit'){ fitAll(); }
    });
  }
  function collapseToDepth(node, depth, openDepth){
    if(!node) return;
    var kids = node.classList.contains('has-kids');
    if(kids){
      var shouldCollapse = depth >= openDepth;
      node.classList.toggle('is-collapsed', shouldCollapse);
      var bt=node.querySelector(':scope > .bc-card-wrap .bc-toggle');
      if(bt){bt.classList.toggle('is-collapsed',shouldCollapse);var ic=bt.querySelector('.bc-toggle-ic');if(ic)ic.textContent=shouldCollapse?'+':'\u2212';}
    }
    // 하위 노드 재귀
    var childNodes = node.querySelectorAll(':scope > .bc-children > .bc-child > .bc-node');
    childNodes.forEach(function(c){ collapseToDepth(c, depth+1, openDepth); });
  }

  // ===== 휠 줌 (Ctrl/일반 휠 모두 줌으로) =====
  vp.addEventListener('wheel', function(e){
    e.preventDefault();
    var rect = vp.getBoundingClientRect();
    var factor = e.deltaY < 0 ? 1.12 : 1/1.12;
    setZoom(zoom*factor, e.clientX-rect.left, e.clientY-rect.top);
  }, { passive:false });

  // ===== 드래그 팬 =====
  var down=false, sx=0, sy=0, sl=0, st=0, moved=false;
  vp.addEventListener('mousedown', function(e){
    if(e.target.closest('a')||e.target.closest('.bc-toggle')) return;
    down=true; moved=false; sx=e.pageX; sy=e.pageY; sl=vp.scrollLeft; st=vp.scrollTop;
    vp.classList.add('grabbing');
  });
  window.addEventListener('mouseup', function(){ down=false; vp.classList.remove('grabbing'); });
  window.addEventListener('mousemove', function(e){
    if(!down) return;
    var dx=e.pageX-sx, dy=e.pageY-sy;
    if(Math.abs(dx)>3||Math.abs(dy)>3) moved=true;
    vp.scrollLeft = sl-dx; vp.scrollTop = st-dy;
    syncMinimap();
  });
  vp.addEventListener('click', function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); } }, true);
  vp.addEventListener('scroll', function(){ syncMinimap(); });

  // ===== 미니맵 =====
  var mm = document.getElementById('tree-minimap');
  var mmCanvas = document.getElementById('tree-minimap-canvas');
  var mmView = document.getElementById('tree-minimap-view');
  function drawMinimap(){
    if(!mmCanvas) return;
    var ctx = mmCanvas.getContext('2d');
    var cw = mmCanvas.width, ch = mmCanvas.height;
    ctx.clearRect(0,0,cw,ch);
    // 콘텐츠 실제 크기(스케일=1 기준)
    var contentW = tree.scrollWidth, contentH = tree.scrollHeight;
    if(!contentW||!contentH) return;
    var s = Math.min(cw/contentW, ch/contentH);
    mm._s = s; mm._ox = (cw - contentW*s)/2; mm._oy = 4;
    ctx.save(); ctx.translate(mm._ox, mm._oy); ctx.scale(s, s);
    // 카드들을 점/사각형으로 그림
    var cards = tree.querySelectorAll('.bc-node');
    var treeRect = tree.getBoundingClientRect();
    ctx.fillStyle = '#8ba2d8';
    cards.forEach(function(n){
      // is-collapsed 부모 밑의 숨은 노드는 건너뜀
      if(n.offsetParent === null) return;
      var r = n.querySelector(':scope > .bc-card-wrap');
      if(!r) return;
      var rr = r.getBoundingClientRect();
      var x = (rr.left - treeRect.left)/zoom;
      var y = (rr.top - treeRect.top)/zoom;
      var w = rr.width/zoom, h = rr.height/zoom;
      ctx.fillRect(x, y, w, h);
    });
    ctx.restore();
  }
  function syncMinimap(){
    if(!mm || !mmView) return;
    drawMinimap();
    var s = mm._s||0, ox=mm._ox||0, oy=mm._oy||0;
    // 현재 뷰포트가 보는 콘텐츠 영역(스케일=1 기준)
    var vx = vp.scrollLeft/zoom, vy = vp.scrollTop/zoom;
    var vw = vp.clientWidth/zoom, vh = vp.clientHeight/zoom;
    mmView.style.left = (ox + vx*s) + 'px';
    mmView.style.top = (oy + vy*s) + 'px';
    mmView.style.width = (vw*s) + 'px';
    mmView.style.height = (vh*s) + 'px';
  }
  if(mmCanvas){
    // 미니맵 클릭 → 해당 위치로 이동
    function mmNav(e){
      var rect = mmCanvas.getBoundingClientRect();
      var mx = e.clientX-rect.left, my = e.clientY-rect.top;
      var s = mm._s||1, ox=mm._ox||0, oy=mm._oy||0;
      var contentX = (mx-ox)/s, contentY=(my-oy)/s;
      vp.scrollLeft = contentX*zoom - vp.clientWidth/2;
      vp.scrollTop = contentY*zoom - vp.clientHeight/2;
      syncMinimap();
    }
    mmCanvas.addEventListener('click', mmNav);
  }

  // ===== 초기화 =====
  applyZoom();
  centerRoot();
  window.addEventListener('load', function(){ centerRoot(); syncMinimap(); });
  setTimeout(function(){ centerRoot(); syncMinimap(); }, 60);
})();
</script>`

// ============ 추천 조직도 (recommender_id 기준, 좌/우 이진트리) ============
export function memberRecommendTreeBody(tree: TreeInfo, root: string = ''): string {
  return `
  ${treeTabs('recommend')}
  <h4 style="margin:14px 0;color:#444"><i class="fas fa-users"></i> 추천 조직도 (직접추천 · 전체 조직도)</h4>
  ${treeSearchForm('/member/tree', root)}
  ${tree.shown ? treeSummary(tree, '/member/tree', root) : ''}
  <div class="tree-stage">
    ${tree.shown ? treeControls() : ''}
    <div class="tree-viewport" id="tree-viewport">
      ${tree.html || '<p style="color:#999">등록된 회원이 없습니다.</p>'}
    </div>
    ${tree.shown ? treeMinimap() : ''}
  </div>
  ${panScript}`
}

// ============ 후원 조직도 (sponsor_id 기준, 좌/우 이진트리) ============
export function memberSponsorTreeBody(tree: TreeInfo, root: string = ''): string {
  return `
  ${treeTabs('sponsor')}
  <h4 style="margin:14px 0;color:#444"><i class="fas fa-sitemap"></i> 후원 조직도 (후원추천 · 좌/우 이진트리)</h4>
  ${treeSearchForm('/member/tree/sponsor', root)}
  ${tree.shown ? treeSummary(tree, '/member/tree/sponsor', root) : ''}
  <div class="tree-stage">
    ${tree.shown ? treeControls() : ''}
    <div class="tree-viewport" id="tree-viewport">
      ${tree.html || '<p style="color:#999">등록된 회원이 없습니다.</p>'}
    </div>
    ${tree.shown ? treeMinimap() : ''}
  </div>
  ${panScript}`
}

// ===== helpers =====
function statusBadge(status: string): string {
  const map: any = {
    active: '<span class="badge badge-green">정상</span>',
    approved: '<span class="badge badge-green">승인</span>',
    pending: '<span class="badge badge-orange">대기</span>',
    rejected: '<span class="badge badge-red">반려</span>',
    dormant: '<span class="badge badge-gray">휴면</span>',
    withdrawn: '<span class="badge badge-red">탈퇴</span>',
  }
  return map[status] || `<span class="badge badge-gray">${esc(status)}</span>`
}

function today(): string {
  const d = new Date()
  const kst = new Date(d.getTime() + 9 * 3600 * 1000)
  return kst.toISOString().slice(0, 10)
}
