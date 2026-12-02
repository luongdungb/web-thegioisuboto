// Đăng nhập trang quản trị (ADMIN_PASSWORD) và khu đại lý (DEALER_ACCESS_CODE):
// cookie ký HMAC, đổi mật khẩu/mã thì mọi phiên cũ hết hiệu lực, chặn đoán mò theo IP.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { ADMIN_PASSWORD, DEALER_ACCESS_CODE, SESSION_SECRET } from 'astro:env/server';

type Role = 'admin' | 'dealer';
const ROLES: Record<Role, { cookie: string; secret: () => string | undefined; maxAge: number; norm: (s: string) => string }> = {
  admin: { cookie: 'tg_admin', secret: () => ADMIN_PASSWORD, maxAge: 60 * 60 * 12, norm: (s) => s },
  // mã đại lý hay được đọc qua điện thoại: không phân biệt hoa thường, bỏ khoảng trắng
  dealer: { cookie: 'tg_dealer', secret: () => DEALER_ACCESS_CODE, maxAge: 60 * 60 * 24 * 14, norm: (s) => s.replace(/\s+/g, '').toUpperCase() },
};

export const isConfigured = (role: Role) => Boolean(ROLES[role].secret() && SESSION_SECRET);

const sign = (payload: string) => createHmac('sha256', SESSION_SECRET!).update(payload).digest('base64url');
const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const secretTag = (role: Role) => sign(`${role}:${ROLES[role].secret()}`).slice(0, 12);

export function checkSecret(role: Role, input: string): boolean {
  if (!isConfigured(role)) return false;
  const r = ROLES[role];
  return safeEqual(sign(r.norm(input)), sign(r.norm(r.secret()!)));
}

export function startSession(role: Role, cookies: AstroCookies, secure: boolean) {
  const r = ROLES[role];
  const exp = Math.floor(Date.now() / 1000) + r.maxAge;
  const payload = `${role}.${exp}.${secretTag(role)}`;
  cookies.set(r.cookie, `${payload}.${sign(payload)}`, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: r.maxAge });
}

export function hasSession(role: Role, cookies: AstroCookies): boolean {
  if (!isConfigured(role)) return false;
  const raw = cookies.get(ROLES[role].cookie)?.value;
  if (!raw) return false;
  const parts = raw.split('.');
  if (parts.length !== 4) return false;
  const [r, exp, tag, mac] = parts;
  const payload = `${r}.${exp}.${tag}`;
  return r === role && safeEqual(mac, sign(payload)) && tag === secretTag(role) && Number(exp) > Date.now() / 1000;
}

export const endSession = (role: Role, cookies: AstroCookies) => cookies.delete(ROLES[role].cookie, { path: '/' });

const hits = new Map<string, { n: number; until: number }>();
export function tooManyAttempts(key: string, limit = 8, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + windowMs }); return false; }
  h.n++;
  return h.n > limit;
}

/** Chỉ đếm lần nhập SAI: đăng nhập đúng nhiều lần (nhiều người cùng mạng ở cửa hàng) không bị khoá. */
export function isBlocked(key: string, limit = 8): boolean {
  const h = hits.get(key);
  return Boolean(h && h.until >= Date.now() && h.n >= limit);
}
export function recordFailure(key: string, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.until < now) hits.set(key, { n: 1, until: now + windowMs });
  else h.n++;
}

export function clientIp(request: Request, fallback: string) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || fallback;
}
