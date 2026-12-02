// Chặn trang quản trị khi chưa đăng nhập, đánh dấu khách là đối tác (được xem giá)
// và thêm header bảo mật cơ bản cho mọi trang.
import { defineMiddleware } from 'astro:middleware';
import { hasSession } from './lib/server/auth';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/admin/') && !hasSession('admin', ctx.cookies)) {
    if (path.startsWith('/admin/api/')) return new Response(JSON.stringify({ error: 'Chưa đăng nhập' }), { status: 401, headers: { 'content-type': 'application/json' } });
    return ctx.redirect(`/admin?next=${encodeURIComponent(path)}`, 303);
  }
  ctx.locals.partner = hasSession('dealer', ctx.cookies);
  const res = await next();
  // Trang có thể chứa giá (chỉ đối tác thấy) nên không cho proxy/CDN lưu bản dùng chung.
  if (!res.headers.has('Cache-Control')) res.headers.set('Cache-Control', 'private, no-cache');
  res.headers.append('Vary', 'Cookie');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  if (path.startsWith('/admin')) {
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.set('X-Robots-Tag', 'noindex');
  }
  return res;
});
