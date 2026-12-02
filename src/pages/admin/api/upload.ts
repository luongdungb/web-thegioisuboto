// Tải file lên từ form quản trị (đã qua middleware kiểm tra đăng nhập).
import type { APIRoute } from 'astro';
import { saveUpload, type Area } from '../../../lib/server/uploads';

export const POST: APIRoute = async ({ request }) => {
  try {
    const form = await request.formData();
    const file = form.get('file');
    const area: Area = form.get('area') === 'private' ? 'private' : 'public';
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: 'Chưa chọn file' }, { status: 400 });
    return Response.json(await saveUpload(file, area));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
};
