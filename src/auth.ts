import type { Context, Next } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import type { SessionUser } from './types'

const SESSION_COOKIE = 'fg_session'
const SESSION_SECRET = 'financial-green-2607-secret-key'

// SHA-256 해시 (Web Crypto API - Cloudflare Workers 호환)
export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// 간단한 HMAC 서명 (세션 위변조 방지)
async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// base64url 인코딩/디코딩 (유니코드 안전)
function b64encode(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function b64decode(str: string): string {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

// 로그인 성공 시 세션 쿠키 발급
export async function createSession(c: Context, user: SessionUser): Promise<void> {
  const payload = b64encode(JSON.stringify(user))
  const sig = await sign(payload)
  const token = `${payload}.${sig}`
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 60 * 60 * 12, // 12시간
  })
}

// 세션 파싱 및 검증
export async function getSession(c: Context): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = await sign(payload)
  if (sig !== expected) return null
  try {
    return JSON.parse(b64decode(payload)) as SessionUser
  } catch {
    return null
  }
}

export function destroySession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
}

// 인증 미들웨어: 페이지 보호 (미인증 시 로그인으로 리다이렉트)
export async function requireAuthPage(c: Context, next: Next) {
  const user = await getSession(c)
  if (!user) {
    return c.redirect('/')
  }
  c.set('user', user)
  await next()
}

// 인증 미들웨어: API 보호 (미인증 시 401)
export async function requireAuthApi(c: Context, next: Next) {
  const user = await getSession(c)
  if (!user) {
    return c.json({ error: 'unauthorized' }, 401)
  }
  c.set('user', user)
  await next()
}
