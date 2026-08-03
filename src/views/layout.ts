import type { SessionUser } from '../types'

// 메뉴 구조 정의
type SubMenu = { label: string; href: string }
type Menu = { key: string; label: string; icon: string; topIcon: string; children: SubMenu[] }

export const MENUS: Menu[] = [
  {
    key: 'board', label: '게시판관리', icon: 'fa-clipboard-list', topIcon: 'fa-chart-bar',
    children: [
      { label: '공지사항', href: '/board?category=notice' },
      { label: 'FAQ', href: '/board?category=faq' },
      { label: 'Q&A', href: '/board?category=qna' },
    ],
  },
  {
    key: 'member', label: '회원관리', icon: 'fa-user', topIcon: 'fa-user',
    children: [
      { label: '회원목록', href: '/member' },
      { label: '회원등록', href: '/member/new' },
      { label: '추천 조직도', href: '/member/tree' },
      { label: '후원 조직도(이진)', href: '/member/tree/sponsor' },
    ],
  },
  {
    key: 'sales', label: '매출관리', icon: 'fa-cart-shopping', topIcon: 'fa-cart-shopping',
    children: [
      { label: '매출내역', href: '/sales' },
      { label: '매출등록', href: '/sales/new' },
    ],
  },
  {
    key: 'transaction', label: '입출금관리', icon: 'fa-money-bill-transfer', topIcon: 'fa-bag-shopping',
    children: [
      { label: '입금내역', href: '/transaction?type=deposit' },
      { label: '출금신청', href: '/transaction?type=withdraw' },
    ],
  },
  {
    key: 'emoney', label: '이머니관리', icon: 'fa-wallet', topIcon: 'fa-pen',
    children: [
      { label: '이머니내역', href: '/emoney' },
      { label: '이머니충전', href: '/emoney/new' },
    ],
  },
  {
    key: 'settings', label: '환경설정', icon: 'fa-gear', topIcon: 'fa-gears',
    children: [
      { label: 'ID관리', href: '/settings/id' },
      { label: 'ID등록', href: '/settings/id/new' },
      { label: '비밀번호 변경', href: '/settings/password' },
      { label: '환경설정', href: '/settings/config' },
      { label: '센터관리', href: '/settings/center' },
    ],
  },
  {
    key: 'commission', label: '수당관리', icon: 'fa-chart-column', topIcon: 'fa-chart-simple',
    children: [
      { label: '수당관리', href: '/commission' },
      { label: '수당내역', href: '/commission/history' },
    ],
  },
]

type LayoutOpts = {
  user: SessionUser
  activeKey: string     // 현재 대메뉴 key
  title: string         // 콘텐츠 헤더 타이틀 (예: "수당관리 - 수당관리")
  body: string          // 콘텐츠 HTML
  currentPath?: string
}

export function adminLayout(opts: LayoutOpts): string {
  const { user, activeKey, title, body } = opts

  // 사이드바 메뉴 렌더링
  const sidebar = MENUS.map((m) => {
    const active = m.key === activeKey
    const subs = m.children.map((s) => `<a href="${s.href}" class="sub-item">${s.label}</a>`).join('')
    return `
      <li class="menu-item ${active ? 'open' : ''}">
        <a href="javascript:void(0)" class="menu-link" onclick="toggleMenu(this)">
          <i class="fas ${m.icon}"></i><span>${m.label}</span>
          <i class="fas fa-angle-${active ? 'down' : 'left'} arrow"></i>
        </a>
        <ul class="submenu" style="${active ? '' : 'display:none'}">${subs}</ul>
      </li>`
  }).join('')

  // 상단 아이콘 카드 메뉴
  const topIcons = MENUS.map((m) => {
    const href = m.children[0]?.href || '#'
    const active = m.key === activeKey
    return `
      <a href="${href}" class="top-icon ${active ? 'active' : ''}">
        <i class="fas ${m.topIcon}"></i>
        <span>${m.label}</span>
      </a>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - 파이낸셜 그린 관리자</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <link href="/static/admin.css" rel="stylesheet">
</head>
<body>
  <div class="wrapper">
    <!-- 사이드바 -->
    <aside class="sidebar" id="sidebar">
      <div class="sb-profile">
        <div class="avatar"><i class="fas fa-user-circle"></i></div>
        <div class="sb-name">${user.name || user.username}</div>
        <div class="sb-actions">
          <a href="/settings/id" title="ID관리"><i class="fas fa-user"></i></a>
          <a href="/settings/password" title="비밀번호 변경"><i class="fas fa-key"></i></a>
          <a href="/settings/config" title="환경설정"><i class="fas fa-gear"></i></a>
          <a href="/logout" title="로그아웃"><i class="fas fa-right-from-bracket"></i></a>
        </div>
      </div>
      <ul class="menu">${sidebar}</ul>
    </aside>

    <!-- 메인 -->
    <div class="main">
      <header class="topbar">
        <button class="hamburger" onclick="document.getElementById('sidebar').classList.toggle('collapsed')">
          <i class="fas fa-bars"></i>
        </button>
      </header>

      <nav class="top-icons">${topIcons}</nav>

      <div class="content">
        <div class="content-header">${title}</div>
        <div class="content-body">${body}</div>
      </div>
    </div>
  </div>

  <script>
    function toggleMenu(el){
      var item = el.parentElement;
      var sub = item.querySelector('.submenu');
      var arrow = el.querySelector('.arrow');
      if(sub.style.display === 'none' || !sub.style.display){
        sub.style.display='block'; item.classList.add('open');
        arrow.classList.remove('fa-angle-left'); arrow.classList.add('fa-angle-down');
      } else {
        sub.style.display='none'; item.classList.remove('open');
        arrow.classList.remove('fa-angle-down'); arrow.classList.add('fa-angle-left');
      }
    }
  </script>
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <script src="/static/admin.js"></script>
</body>
</html>`
}

// 간단한 알림 스크립트가 포함된 성공 리다이렉트 페이지
export function redirectWithAlert(message: string, to: string): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>
  <script>alert(${JSON.stringify(message)});location.href=${JSON.stringify(to)};</script>
  </body></html>`
}
