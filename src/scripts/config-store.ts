// Cấu hình "ghép hệ thống" và danh sách so sánh, lưu trong trình duyệt của khách.
// Mọi thay đổi phát sự kiện `tgsb:store` để các phần trên trang tự cập nhật (cả khi đổi ở tab khác).
export type Line = { slug: string; qty: number };
const KEY = 'tgsb-config';
const CMP = 'tgsb-compare';
export const COMPARE_MAX = 3;
const read = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } dispatchEvent(new CustomEvent('tgsb:store')); };

export const getConfig = () => read<Line[]>(KEY, []).filter((l) => l && l.slug && l.qty > 0);
export const setConfig = (c: Line[]) => write(KEY, c.filter((l) => l.qty > 0));
export const inConfig = (slug: string) => getConfig().some((l) => l.slug === slug);
export function addToConfig(slug: string, qty = 1) {
  const c = getConfig();
  const f = c.find((l) => l.slug === slug);
  if (f) f.qty += qty; else c.push({ slug, qty });
  setConfig(c);
}

export const getCompare = () => read<string[]>(CMP, []).filter((s) => typeof s === 'string');
export const setCompare = (s: string[]) => write(CMP, [...new Set(s)].slice(0, COMPARE_MAX));
/** Bật/tắt một sản phẩm trong danh sách so sánh. Trả về 'full' nếu đã đủ 3. */
export function toggleCompare(slug: string): 'added' | 'removed' | 'full' {
  const list = getCompare();
  if (list.includes(slug)) { setCompare(list.filter((s) => s !== slug)); return 'removed'; }
  if (list.length >= COMPARE_MAX) return 'full';
  setCompare([...list, slug]);
  return 'added';
}

// đồng bộ khi khách đổi ở tab khác
addEventListener('storage', (e) => { if (e.key === KEY || e.key === CMP) dispatchEvent(new CustomEvent('tgsb:store')); });

/** Mở hộp chọn sản phẩm để so sánh, cho một nhóm sản phẩm (Sub điện, Sub hơi, Amply…). */
export const openComparePicker = (group: string, label: string) =>
  dispatchEvent(new CustomEvent('tgsb:compare-pick', { detail: { group, label } }));
