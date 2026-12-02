// Tải bảng giá hiện tại ra Excel (có cả giá đại lý — chỉ quản trị viên tải được, qua middleware).
// Sửa giá / tồn kho ngay trong file này rồi nhập lại ở trang "Nhập bảng giá".
import type { APIRoute } from 'astro';
import writeExcelFile from 'write-excel-file/node';
import { list } from '../../../lib/server/store';
import type { Product } from '../../../lib/catalog';

export const GET: APIRoute = async () => {
  const [products, brands] = await Promise.all([list<Product>('products'), list<{ slug: string; name: string }>('brands')]);
  const brandName = new Map(brands.map((b) => [b.slug, b.name]));
  const rows = [...products].sort((a, b) =>
    (brandName.get(a.brand) ?? a.brand).localeCompare(brandName.get(b.brand) ?? b.brand) || a.name.localeCompare(b.name, 'vi'));
  const head = (value: string) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#F3E7CC' });
  const money = (v: number | null) => (v ? { value: v, format: '#,##0' } : null);
  const data = [
    ['Mã sản phẩm', 'Tên sản phẩm', 'Thương hiệu', 'Giá bán lẻ', 'Giá đại lý', 'Tồn kho', 'Đang hiển thị'].map(head),
    ...rows.map((p) => [
      p.code ?? '', p.name, brandName.get(p.brand) ?? p.brand,
      money(p.price), money(p.dealerPrice), p.stock || null, p.published ? 'Có' : 'Không',
    ]),
  ];
  const columns = [{ width: 24 }, { width: 52 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 13 }];
  const buf = await writeExcelFile(data, { columns, sheet: 'Bảng giá' }).toBuffer();
  const day = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(buf), {
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="bang-gia-thegioisuboto-${day}.xlsx"`,
      'cache-control': 'no-store',
    },
  });
};
