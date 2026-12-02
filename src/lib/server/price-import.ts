// Nhập bảng giá / tồn kho từ file Excel (.xlsx) hoặc CSV vào sản phẩm.
//
// File chỉ cần một dòng tiêu đề có cột "Mã sản phẩm" và ít nhất một trong các cột
// "Giá bán lẻ", "Giá đại lý", "Tồn kho" (tên cột không phân biệt hoa thường, có dấu hay không dấu).
// Các cột khác (STT, thương hiệu, thông số…) được bỏ qua. Ô trống = giữ nguyên giá trị cũ.
// Mã trong file được so với ô "Mã sản phẩm" của từng sản phẩm, bỏ qua khoảng trắng, dấu chấm,
// gạch nối và tên hãng đứng trước ("STEG -ST10 Pro" khớp với mã "ST10 Pro").
import readExcelFile from 'read-excel-file/node';
import { list, put } from './store';
import type { Product } from '../catalog';

type Cell = string | number | boolean | Date | null | undefined;
type Field = 'price' | 'dealerPrice' | 'stock';

export type ImportRow = {
  sheet: string; line: number; code: string;
  price?: number | null; dealerPrice?: number | null; stock?: string;
};
export type Change = {
  id: string; name: string; slug: string; code: string; sheet: string; line: number;
  price?: [number | null, number | null];
  dealerPrice?: [number | null, number | null];
  stock?: [string, string];
};
export type ImportResult = {
  sheets: string[];
  columns: Record<Field, boolean>;
  rows: number;
  changes: Change[];
  unchanged: number;
  unmatched: { code: string; sheet: string; line: number }[];
  ambiguous: { code: string; sheet: string; line: number; names: string[] }[];
  warnings: string[];
  applied?: boolean;
};

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_PRICE = 100_000; // giá dưới mức này nhiều khả năng nhập theo nghìn đồng → báo lỗi thay vì ghi sai

/** "Giá Đại Lý (VNĐ)" → "gia dai ly vnd" */
const words = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** "STEG -ST10 Pro" → "STEGST10PRO" */
export const codeKey = (s: unknown) => words(s).replace(/ /g, '').toUpperCase();

function role(header: Cell): Field | 'code' | null {
  const h = words(header);
  if (!h) return null;
  if (/^(ma|ma sp|ma hang|ma hang hoa|ma san pham|ma model|model|sku|code)\b/.test(h)) return 'code';
  if (/\b(dai ly|gia dl|gia si)\b/.test(h)) return 'dealerPrice';
  if (/\b(ban le|gia le|niem yet)\b/.test(h) || h === 'gia' || h === 'gia ban') return 'price';
  if (/\b(ton|so luong|con lai)\b/.test(h) || h === 'sl') return 'stock';
  return null;
}

function money(v: Cell, warn: (m: string) => void): number | null | undefined {
  if (v == null || v === '') return undefined;
  let n: number;
  if (typeof v === 'number') n = Math.round(v);
  else {
    const s = String(v).trim();
    if (!s || s === '-') return undefined;
    if (/lien he/.test(words(s))) return null; // "Liên hệ" = bỏ giá
    const digits = s.replace(/[^\d]/g, '');
    if (!digits) { warn(`"${s}" không phải số`); return undefined; }
    n = Number(digits);
  }
  if (n === 0) return null;
  if (n < MIN_PRICE) { warn(`giá ${n.toLocaleString('vi-VN')} quá thấp (file có đang ghi theo nghìn đồng?) — bỏ qua`); return undefined; }
  return n;
}

function stockText(v: Cell): string | undefined {
  if (v == null || v === '') return undefined;
  if (typeof v === 'number' || /^\s*\d+\s*$/.test(String(v))) {
    const n = Number(v);
    return n > 0 ? `Còn ${n}` : 'Hết hàng';
  }
  const s = String(v).trim();
  return s || undefined;
}

/** CSV đơn giản: tự nhận dấu phân cách , ; hoặc tab, hỗ trợ ô trong ngoặc kép. */
function parseCsv(text: string): Cell[][] {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows: Cell[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function readSheets(file: File): Promise<{ sheet: string; data: Cell[][] }[]> {
  if (file.size > MAX_BYTES) throw new Error('File quá lớn (tối đa 5 MB).');
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv')) return [{ sheet: 'CSV', data: parseCsv(await file.text()) }];
  if (!name.endsWith('.xlsx')) throw new Error('Chỉ nhận file Excel .xlsx hoặc .csv. File .xls cũ: mở bằng Excel rồi "Lưu thành" .xlsx.');
  try {
    return (await readExcelFile(Buffer.from(await file.arrayBuffer()))) as { sheet: string; data: Cell[][] }[];
  } catch {
    throw new Error('Không đọc được file Excel. Thử mở file bằng Excel rồi lưu lại dạng .xlsx.');
  }
}

/** Tìm dòng tiêu đề trong mỗi sheet và lấy các dòng dữ liệu bên dưới. */
export function extractRows(sheets: { sheet: string; data: Cell[][] }[], warnings: string[]) {
  const rows: ImportRow[] = [];
  const used: string[] = [];
  const columns: Record<Field, boolean> = { price: false, dealerPrice: false, stock: false };
  for (const { sheet, data } of sheets) {
    let head = -1;
    let map: Partial<Record<Field | 'code', number>> = {};
    for (let r = 0; r < Math.min(data.length, 40) && head < 0; r++) {
      const m: typeof map = {};
      (data[r] ?? []).forEach((c, i) => { const k = role(c); if (k && m[k] == null) m[k] = i; });
      if (m.code != null && (m.price != null || m.dealerPrice != null || m.stock != null)) { head = r; map = m; }
    }
    if (head < 0) continue;
    used.push(sheet);
    (['price', 'dealerPrice', 'stock'] as Field[]).forEach((f) => { if (map[f] != null) columns[f] = true; });
    for (let r = head + 1; r < data.length; r++) {
      const cells = data[r] ?? [];
      const code = String(cells[map.code!] ?? '').trim();
      if (!code) continue;
      const line = r + 1;
      const warn = (m: string) => warnings.push(`${sheet} dòng ${line} (${code}): ${m}`);
      const row: ImportRow = { sheet, line, code };
      if (map.price != null) row.price = money(cells[map.price], warn);
      if (map.dealerPrice != null) row.dealerPrice = money(cells[map.dealerPrice], warn);
      if (map.stock != null) row.stock = stockText(cells[map.stock]);
      rows.push(row);
    }
  }
  return { rows, sheets: used, columns };
}

// Tên hãng có thể đứng trước mã trong file ("KS Audio KS69", "KingSub KS B10", "STEG (Italy) DK500.1")
const EXTRA_BRAND_NAMES: Record<string, string[]> = { 'ks-audio': ['KingSub', 'KSAudio'], steg: ['STEG Italy'], dls: ['DLS Thuy Dien'] };

async function buildIndex() {
  const [products, brands] = await Promise.all([list<Product>('products'), list<{ slug: string; name: string }>('brands')]);
  const brandKeys = new Map<string, Set<string>>();
  for (const p of products) {
    if (brandKeys.has(p.brand)) continue;
    const b = brands.find((x) => x.slug === p.brand);
    brandKeys.set(p.brand, new Set([p.brand, b?.name, ...(EXTRA_BRAND_NAMES[p.brand] ?? [])].filter(Boolean).map(codeKey)));
  }
  const index = new Map<string, Product[]>();
  const add = (k: string, p: Product) => {
    if (!k) return;
    const arr = index.get(k) ?? [];
    if (!arr.includes(p)) arr.push(p);
    index.set(k, arr);
  };
  for (const p of products) {
    for (const alias of String(p.code ?? '').split(/[,;\n]/)) {
      const k = codeKey(alias);
      if (!k) continue;
      add(k, p);
      for (const b of brandKeys.get(p.brand) ?? []) add(b + k, p);
    }
  }
  return { products, index };
}

const same = (a: unknown, b: unknown) => (a ?? null) === (b ?? null);

export async function analyze(file: File): Promise<ImportResult> {
  const warnings: string[] = [];
  const { rows, sheets, columns } = extractRows(await readSheets(file), warnings);
  if (!sheets.length) throw new Error('Không tìm thấy dòng tiêu đề. File cần có cột "Mã sản phẩm" và ít nhất một cột "Giá bán lẻ", "Giá đại lý" hoặc "Tồn kho".');
  const { index } = await buildIndex();
  const byProduct = new Map<string, Change>();
  const unmatched: ImportResult['unmatched'] = [];
  const ambiguous: ImportResult['ambiguous'] = [];
  const matched = new Set<string>();
  for (const r of rows) {
    // ô mã có thể ghi nhiều mã cách nhau dấu phẩy (như file tải ra từ web): lấy mã đầu tiên khớp được
    const keys = [r.code, ...r.code.split(/[,;\n]/)].map(codeKey).filter(Boolean);
    const hits = keys.map((k) => index.get(k)).find((h) => h?.length) ?? [];
    if (!hits.length) { unmatched.push({ code: r.code, sheet: r.sheet, line: r.line }); continue; }
    if (hits.length > 1) { ambiguous.push({ code: r.code, sheet: r.sheet, line: r.line, names: hits.map((p) => p.name) }); continue; }
    const p = hits[0];
    if (matched.has(p.id)) warnings.push(`${r.sheet} dòng ${r.line}: mã ${r.code} lặp lại — dùng giá trị ở dòng này cho ${p.name}.`);
    matched.add(p.id);
    const prev = byProduct.get(p.id);
    const ch: Change = { id: p.id, name: p.name, slug: p.slug, code: r.code, sheet: r.sheet, line: r.line };
    if (r.price !== undefined && !same(p.price, r.price)) ch.price = [p.price ?? null, r.price];
    else if (prev?.price) ch.price = prev.price;
    if (r.dealerPrice !== undefined && !same(p.dealerPrice, r.dealerPrice)) ch.dealerPrice = [p.dealerPrice ?? null, r.dealerPrice];
    else if (prev?.dealerPrice) ch.dealerPrice = prev.dealerPrice;
    if (r.stock !== undefined && !same(p.stock || '', r.stock)) ch.stock = [p.stock || '', r.stock];
    else if (prev?.stock) ch.stock = prev.stock;
    if (ch.price || ch.dealerPrice || ch.stock) byProduct.set(p.id, ch);
    else byProduct.delete(p.id);
  }
  const changes = [...byProduct.values()];
  return { sheets, columns, rows: rows.length, changes, unchanged: matched.size - changes.length, unmatched, ambiguous, warnings };
}

export async function applyImport(file: File): Promise<ImportResult> {
  const res = await analyze(file);
  const products = await list<Product>('products');
  for (const ch of res.changes) {
    const p = products.find((x) => x.id === ch.id);
    if (!p) continue;
    const doc = { ...p } as Product & { id: string };
    if (ch.price) {
      doc.price = ch.price[1];
      if (doc.price && !p.price) doc.showPrice = true; // sản phẩm trước đây "Liên hệ" nay có giá
    }
    if (ch.dealerPrice) doc.dealerPrice = ch.dealerPrice[1];
    if (ch.stock) doc.stock = ch.stock[1];
    await put('products', doc);
  }
  const at = new Date().toISOString();
  await put('imports', {
    id: at.replace(/[^0-9]/g, ''), at, file: file.name, changed: res.changes.length,
    unmatched: res.unmatched.length, sort: -Date.parse(at) / 1000,
  });
  return { ...res, applied: true };
}
