// Danh mục rút gọn cho trình duyệt (ghép hệ thống, so sánh, quiz). Tải một lần mỗi trang.
import type { ClientCatalog } from '../lib/catalog';
export type CP = ClientCatalog['products'][number];

let pending: Promise<ClientCatalog> | null = null;
export const loadCatalog = () => (pending ??= fetch('/api/catalog.json').then((r) => r.json() as Promise<ClientCatalog>));
export async function catalogMap() {
  const c = await loadCatalog();
  return new Map(c.products.map((p) => [p.s, p]));
}
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const vnd = (n: number) => n.toLocaleString('vi-VN') + ' ₫';
