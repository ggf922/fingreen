// 로그인 페이지 HTML (PNIX 스타일 재현, 제목: (주)파이낸셜 그린/Financial Green)
export function loginPage(error?: string): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>파이낸셜 그린 - 관리자 로그인</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body {
      font-family: 'Malgun Gothic','맑은 고딕',sans-serif;
      min-height:100vh;
      display:flex; align-items:center; justify-content:center;
      background: #0a1a3f;
      background-image:
        radial-gradient(circle at 15% 50%, rgba(0,140,255,0.35) 0%, transparent 35%),
        radial-gradient(circle at 85% 45%, rgba(0,180,255,0.35) 0%, transparent 40%),
        linear-gradient(135deg, #071233 0%, #0d2a66 50%, #071845 100%);
      overflow:hidden;
      position:relative;
    }
    /* 사이버 회로 배경 효과 */
    body::before, body::after {
      content:''; position:absolute; border-radius:50%;
      border:1px solid rgba(0,170,255,0.25);
    }
    body::before { width:600px; height:600px; left:-150px; top:50%; transform:translateY(-50%);
      box-shadow:0 0 0 60px rgba(0,170,255,0.05), inset 0 0 80px rgba(0,170,255,0.1); }
    body::after { width:700px; height:700px; right:-200px; top:45%; transform:translateY(-50%);
      box-shadow:0 0 0 80px rgba(0,170,255,0.05), inset 0 0 80px rgba(0,170,255,0.1); }
    .login-wrap { position:relative; z-index:10; width:340px; }
    .login-box {
      background: rgba(6,15,40,0.85);
      border:1px solid rgba(0,150,255,0.2);
      padding:35px 30px 30px;
      text-align:center;
      box-shadow:0 10px 40px rgba(0,0,0,0.5);
    }
    .login-title { color:#fff; font-size:26px; font-weight:700; letter-spacing:1px; }
    .login-title .en { display:block; font-size:13px; font-weight:400; color:#8fb8e0; margin-top:6px; letter-spacing:0.5px; }
    .lock-icon { margin:25px 0; }
    .lock-icon i { font-size:70px;
      background:linear-gradient(135deg,#c0c0c0,#8a8a8a);
      -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent;
      filter:drop-shadow(0 3px 6px rgba(0,0,0,0.5)); }
    .please-login { color:#9aa5b5; font-size:15px; margin-top:5px; }
    .please-login b { color:#dfe6ee; }
    .input-group { position:relative; margin-top:12px; }
    .input-group i {
      position:absolute; left:16px; top:50%; transform:translateY(-50%);
      color:#3f5a80; font-size:15px;
    }
    .input-group input {
      width:100%; padding:14px 14px 14px 45px;
      border:none; border-radius:3px; font-size:14px;
      background:#fff; color:#333;
    }
    .input-group input:focus { outline:2px solid #2f8fd8; }
    .btn-login {
      margin-top:16px; float:right;
      background:#2f9fd8; color:#fff; border:none;
      padding:9px 20px; font-size:13px; border-radius:3px; cursor:pointer;
      transition:background .2s;
    }
    .btn-login:hover { background:#2585c0; }
    .error-msg { color:#ff6b6b; font-size:13px; margin-top:12px; text-align:left;
      background:rgba(255,80,80,0.1); padding:8px 12px; border-radius:3px; border:1px solid rgba(255,80,80,0.3); }
    .clear { clear:both; }
    form { margin-top:15px; }
  </style>
</head>
<body>
  <div class="login-wrap">
    <div class="login-box">
      <h1 class="login-title">(주)파이낸셜 그린<span class="en">Financial Green</span></h1>
      <div class="lock-icon"><i class="fas fa-shield-halved"></i></div>
      <p class="please-login">Please <b>Login</b></p>
    </div>
    <form method="POST" action="/login">
      ${error ? `<div class="error-msg"><i class="fas fa-circle-exclamation"></i> ${error}</div>` : ''}
      <div class="input-group">
        <i class="fas fa-user"></i>
        <input type="text" name="username" placeholder="id" autocomplete="username" required autofocus>
      </div>
      <div class="input-group">
        <i class="fas fa-key"></i>
        <input type="password" name="password" placeholder="Password" autocomplete="current-password" required>
      </div>
      <button type="submit" class="btn-login"><i class="fas fa-angle-right"></i> Login</button>
      <div class="clear"></div>
    </form>
  </div>
</body>
</html>`
}
