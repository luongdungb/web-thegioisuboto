// Nhập bảng giá / tồn kho từ Excel: mode=preview chỉ so sánh, mode=apply ghi vào sản phẩm.
// Đã qua middleware kiểm tra đăng nhập quản trị.
import type { APIRoute } from 'astro';
import { analyze, applyImport } from '../../../lib/server/price-import';

export const POST: APIRoute = async ({ request }) => {
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: 'Chưa chọn file' }, { status: 400 });
    const res = form.get('mode') === 'apply' ? await applyImport(file) : await analyze(file);
    return Response.json(res);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
};
