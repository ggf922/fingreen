// Cloudflare 바인딩 타입
export type Bindings = {
  DB: D1Database;
}

// 세션에서 파싱된 사용자 정보
export type SessionUser = {
  username: string;
  name: string;
  role: string;
}

export type Variables = {
  user: SessionUser | null;
}
