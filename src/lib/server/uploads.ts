// Lưu file tải lên từ trang quản trị.
// - Ảnh/video công khai: UPLOAD_DIR/public/…  → phục vụ tại /uploads/…
// - Tài liệu đại lý:     UPLOAD_DIR/private/… → chỉ tải được khi đã đăng nhập khu đại lý
// Trên Hostinger đặt UPLOAD_DIR ngoài thư mục code, để deploy lại từ GitHub không xoá file.
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, basename, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { UPLOAD_DIR } from 'astro:env/server';

const ROOT = resolve(process.cwd(), UPLOAD_DIR || '.data/uploads');
export type Area = 'public' | 'private';

const TYPES: Record<string, { mime: string; areas: Area[]; max: number }> = {
  '.jpg': { mime: 'image/jpeg', areas: ['public'], max: 8e6 },
  '.jpeg': { mime: 'image/jpeg', areas: ['public'], max: 8e6 },
  '.png': { mime: 'image/png', areas: ['public'], max: 8e6 },
  '.webp': { mime: 'image/webp', areas: ['public'], max: 8e6 },
  '.avif': { mime: 'image/avif', areas: ['public'], max: 8e6 },
  '.gif': { mime: 'image/gif', areas: ['public'], max: 8e6 },
  '.mp4': { mime: 'video/mp4', areas: ['public'], max: 60e6 },
  '.webm': { mime: 'video/webm', areas: ['public'], max: 60e6 },
  '.pdf': { mime: 'application/pdf', areas: ['public', 'private'], max: 40e6 },
  '.xlsx': { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', areas: ['private'], max: 20e6 },
  '.docx': { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', areas: ['private'], max: 20e6 },
  '.zip': { mime: 'application/zip', areas: ['private'], max: 60e6 },
};

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'file';

export async function saveUpload(file: File, area: Area): Promise<{ url: string; name: string }> {
  const ext = extname(file.name).toLowerCase();
  const t = TYPES[ext];
  if (!t || !t.areas.includes(area)) throw new Error(`Không nhận loại file ${ext || '(không đuôi)'}`);
  if (file.size > t.max) throw new Error(`File quá lớn (tối đa ${Math.round(t.max / 1e6)} MB)`);
  const month = new Date().toISOString().slice(0, 7);
  const name = `${slugify(basename(file.name, ext))}-${randomBytes(3).toString('hex')}${ext}`;
  const dir = join(ROOT, area, month);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), Buffer.from(await file.arrayBuffer()));
  const rel = `${month}/${name}`;
  return { url: area === 'public' ? `/uploads/${rel}` : rel, name: file.name };
}

/** Đọc file đã lưu; chặn mọi đường dẫn thoát ra ngoài thư mục của vùng. */
export async function readUpload(area: Area, rel: string): Promise<{ body: Buffer; mime: string; size: number } | null> {
  const base = join(ROOT, area);
  const full = resolve(base, rel);
  if (!full.startsWith(base + sep)) return null;
  const t = TYPES[extname(full).toLowerCase()];
  if (!t || !t.areas.includes(area)) return null;
  try {
    const s = await stat(full);
    if (!s.isFile()) return null;
    return { body: await readFile(full), mime: t.mime, size: s.size };
  } catch {
    return null;
  }
}
