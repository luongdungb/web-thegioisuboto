// Phục vụ ảnh/video do trang quản trị tải lên (UPLOAD_DIR/public).
import type { APIRoute } from 'astro';
import { readUpload } from '../../lib/server/uploads';

export const GET: APIRoute = async ({ params }) => {
  const f = await readUpload('public', params.path ?? '');
  if (!f) return new Response('Không tìm thấy', { status: 404 });
  return new Response(new Uint8Array(f.body), {
    headers: { 'content-type': f.mime, 'content-length': String(f.size), 'cache-control': 'public, max-age=31536000, immutable' },
  });
};
