import type { APIRoute } from 'astro';
import { clientCatalog } from '../../lib/catalog';

// Giá trong gói dữ liệu tuỳ theo người xem (đối tác thấy giá) nên chỉ trình duyệt được lưu tạm.
export const GET: APIRoute = async ({ locals }) =>
  new Response(JSON.stringify(await clientCatalog(locals.partner)), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, max-age=60' },
  });
