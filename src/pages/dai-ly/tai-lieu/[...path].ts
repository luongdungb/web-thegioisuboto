// Tài liệu đại lý: chỉ tải được khi đã đăng nhập khu đại lý.
import type { APIRoute } from 'astro';
import { hasSession } from '../../../lib/server/auth';
import { readUpload } from '../../../lib/server/uploads';

export const GET: APIRoute = async ({ params, cookies, redirect }) => {
  if (!hasSession('dealer', cookies)) return redirect('/dai-ly/khu-vuc-rieng', 303);
  const f = await readUpload('private', params.path ?? '');
  if (!f) return new Response('Không tìm thấy tài liệu', { status: 404 });
  const name = (params.path ?? 'tai-lieu').split('/').pop()!;
  return new Response(new Uint8Array(f.body), {
    headers: { 'content-type': f.mime, 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' },
  });
};
