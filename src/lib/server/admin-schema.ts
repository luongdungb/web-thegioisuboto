// Mô tả các bộ sưu tập cho trang quản trị: tên, cột hiển thị trong danh sách, và các trường của form sửa.
// Thêm một trường mới = thêm một dòng ở đây; form và lưu dữ liệu tự xử lý theo `type`.
import type { Doc } from './store';

export type FieldType =
  | 'text' | 'textarea' | 'body' | 'number' | 'money' | 'bool' | 'select' | 'date' | 'time' | 'color'
  | 'image' | 'video' | 'images' | 'gallery' | 'specs' | 'specgroups' | 'tags' | 'refs' | 'lines' | 'json' | 'file';

export type Field = {
  name: string; label: string; type: FieldType; help?: string; required?: boolean;
  options?: { value: string; label: string }[] | 'categories' | 'categoryGroups' | 'brands' | 'carBrands';
  full?: boolean; // chiếm cả hàng
};
export type ColDef = {
  name: string; label: string; singular: string; icon: string;
  titleField: string; // trường dùng làm tiêu đề và tạo id
  columns: { name: string; label: string; type?: 'money' | 'bool' | 'image' | 'date' | 'tags' }[];
  fields: Field[];
  publicUrl?: (d: Doc) => string;
  newDefaults?: Record<string, unknown>;
  singleton?: boolean;
};

const PRODUCT_TAGS = [
  { value: 'moi-ve', label: 'Mới về' }, { value: 'ban-chay', label: 'Bán chạy' },
  { value: 'noi-bat', label: 'Nổi bật' }, { value: 'khuyen-mai', label: 'Khuyến mãi' },
  { value: 'thanh-ly', label: 'Thanh lý (hiện ở trang Hàng thanh lý)' },
];

export const COLLECTIONS: ColDef[] = [
  {
    name: 'products', label: 'Sản phẩm', singular: 'sản phẩm', icon: 'speaker', titleField: 'name',
    columns: [{ name: 'image', label: '', type: 'image' }, { name: 'name', label: 'Tên' }, { name: 'code', label: 'Mã' }, { name: 'brand', label: 'Thương hiệu' }, { name: 'price', label: 'Giá', type: 'money' }, { name: 'showPrice', label: 'Hiện giá', type: 'bool' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    publicUrl: (d) => `/san-pham/${d.slug}`,
    newDefaults: { gallery: [], specs: [], tags: [], price: null, showPrice: false, dealerPrice: null, published: true },
    fields: [
      { name: 'name', label: 'Tên sản phẩm', type: 'text', required: true, full: true },
      { name: 'slug', label: 'Đường dẫn (slug)', type: 'text', help: 'Để trống sẽ tự tạo từ tên. Đổi slug làm đổi địa chỉ trang.' },
      { name: 'code', label: 'Mã sản phẩm', type: 'text', help: 'Dùng để khớp với file Excel khi nhập bảng giá / tồn kho (ví dụ: DK500.1). Nhiều mã gọi khác nhau thì cách nhau bằng dấu phẩy.' },
      { name: 'brand', label: 'Thương hiệu', type: 'select', options: 'brands', required: true },
      { name: 'category', label: 'Danh mục', type: 'select', options: 'categories', required: true },
      { name: 'status', label: 'Tình trạng', type: 'text', help: 'Ví dụ: Còn hàng, Hết hàng, Đặt trước' },
      { name: 'series', label: 'Dòng sản phẩm', type: 'text' },
      { name: 'price', label: 'Giá bán lẻ (VNĐ)', type: 'money', help: 'Để trống = "Liên hệ báo giá".' },
      { name: 'showPrice', label: 'Hiện giá cho khách', type: 'bool', help: 'Chỉ có tác dụng khi Cài đặt → Hiển thị giá = "Theo từng sản phẩm".' },
      { name: 'dealerPrice', label: 'Giá đại lý (VNĐ)', type: 'money', help: 'Chỉ đại lý đã đăng nhập mới thấy.' },
      { name: 'stock', label: 'Tồn kho (cho đại lý)', type: 'text', help: 'Ví dụ: Còn 12 bộ, Hết hàng, Về 15/12' },
      { name: 'tags', label: 'Nhãn', type: 'tags', options: PRODUCT_TAGS },
      { name: 'image', label: 'Ảnh chính', type: 'image', required: true },
      { name: 'gallery', label: 'Ảnh thêm', type: 'gallery', help: 'Mỗi dòng: đường dẫn ảnh | mô tả ảnh', full: true },
      { name: 'video', label: 'Video / TVC (.mp4)', type: 'video' },
      { name: 'youtube', label: 'Video YouTube', type: 'lines', help: 'Mỗi dòng một mã video hoặc link YouTube' },
      { name: 'videoPoster', label: 'Ảnh bìa video', type: 'image' },
      { name: 'specGroups', label: 'Thông số kỹ thuật', type: 'specgroups', full: true, help: 'Mỗi dòng: Tên thông số: Giá trị. Dòng bắt đầu bằng # là tên nhóm (ví dụ: # Loa Treble).' },
      { name: 'install', label: 'Vị trí lắp đặt', type: 'textarea', help: 'Mỗi dòng một vị trí' },
      { name: 'warranty', label: 'Bảo hành (ngắn)', type: 'text', help: 'Ví dụ: 2 năm' },
      { name: 'warrantyNote', label: 'Chế độ bảo hành (đầy đủ)', type: 'textarea', full: true },
      { name: 'description', label: 'Mô tả', type: 'body', full: true, help: '## Tiêu đề phụ, dòng bắt đầu bằng "- " là danh sách, **chữ đậm**' },
      { name: 'published', label: 'Hiển thị trên website', type: 'bool' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'slides', label: 'Slide trang chủ', singular: 'slide', icon: 'play', titleField: 'title',
    columns: [{ name: 'poster', label: '', type: 'image' }, { name: 'group', label: 'Mục' }, { name: 'title', label: 'Tiêu đề' }, { name: 'published', label: 'Hiển thị', type: 'bool' }, { name: 'sort', label: 'Thứ tự' }],
    newDefaults: { specs: [], theme: '#120e0a', glow: '#3b2a14', published: true },
    fields: [
      { name: 'group', label: 'Tên mục ở hộp dưới hero', type: 'text', help: 'Ví dụ: Sub điện, Sub hơi, Amply / DSP, Amply mono. Hộp chia đều theo số slide đang hiển thị (nên để 4).' },
      { name: 'tagline', label: 'Câu giới thiệu dưới tên mục', type: 'text', help: 'Ngắn, nói lợi ích của dòng sản phẩm, ví dụ: Gọn gầm ghế, cắm là chạy' },
      { name: 'link', label: 'Liên kết "Xem tất cả"', type: 'text', help: 'Ví dụ: /san-pham?c=sub-dien' },
      { name: 'title', label: 'Tiêu đề lớn', type: 'text', required: true, help: 'Ngắn, ví dụ tên sản phẩm: SA-8W' },
      { name: 'subtitle', label: 'Dòng phụ (chữ nghiêng)', type: 'text' },
      { name: 'tag', label: 'Nhãn nhỏ', type: 'text', help: 'Ví dụ: STEG · Italia' },
      { name: 'echo', label: 'Chữ mờ khổng lồ phía sau', type: 'text' },
      { name: 'description', label: 'Mô tả', type: 'textarea', full: true },
      { name: 'specs', label: 'Thông số nổi bật', type: 'lines', help: 'Mỗi dòng một thông số, tối đa 3' },
      { name: 'product', label: 'Sản phẩm liên kết (slug)', type: 'refs', help: 'Nút "Khám phá" mở sản phẩm này' },
      { name: 'video', label: 'Video TVC (.mp4, khung 16:9, nên 1920×1080)', type: 'video', required: true, help: 'Chiếu nguyên video, hết video thì sang slide kế tiếp' },
      { name: 'poster', label: 'Ảnh bìa video', type: 'image' },
      { name: 'theme', label: 'Màu nền', type: 'color' },
      { name: 'glow', label: 'Màu quầng sáng', type: 'color' },
      { name: 'published', label: 'Hiển thị', type: 'bool' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'posts', label: 'Bài viết', singular: 'bài viết', icon: 'news', titleField: 'title',
    columns: [{ name: 'cover', label: '', type: 'image' }, { name: 'title', label: 'Tiêu đề' }, { name: 'type', label: 'Loại' }, { name: 'date', label: 'Ngày', type: 'date' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    publicUrl: (d) => `/bai-viet/${d.slug}`,
    newDefaults: { type: 'news', published: true },
    fields: [
      { name: 'title', label: 'Tiêu đề', type: 'text', required: true, full: true },
      { name: 'slug', label: 'Đường dẫn (slug)', type: 'text', help: 'Để trống sẽ tự tạo từ tiêu đề' },
      { name: 'type', label: 'Loại', type: 'select', options: [{ value: 'news', label: 'Tin tức' }, { value: 'promo', label: 'Khuyến mãi' }, { value: 'academy', label: 'Học viện' }] },
      { name: 'date', label: 'Ngày đăng', type: 'date', required: true },
      { name: 'until', label: 'Khuyến mãi đến ngày', type: 'date' },
      { name: 'cover', label: 'Ảnh bìa', type: 'image' },
      { name: 'excerpt', label: 'Tóm tắt', type: 'textarea', full: true },
      { name: 'body', label: 'Nội dung', type: 'body', full: true, help: 'Cách đoạn bằng một dòng trống. ## Tiêu đề phụ. Dòng bắt đầu bằng "- " là danh sách. **chữ đậm**.' },
      { name: 'published', label: 'Hiển thị', type: 'bool' },
      { name: 'sample', label: 'Đánh dấu "bài mẫu"', type: 'bool' },
    ],
  },
  {
    name: 'installs', label: 'Galeri lắp đặt', singular: 'ảnh lắp đặt', icon: 'car', titleField: 'title',
    columns: [{ name: 'images', label: '', type: 'image' }, { name: 'title', label: 'Tiêu đề' }, { name: 'car', label: 'Xe' }, { name: 'dealer', label: 'Đại lý' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    newDefaults: { images: [], products: [], published: true },
    fields: [
      { name: 'title', label: 'Tiêu đề', type: 'text', required: true, full: true },
      { name: 'car', label: 'Dòng xe', type: 'text', required: true, help: 'Ví dụ: Mazda CX-5 2023' },
      { name: 'carBrand', label: 'Hãng xe', type: 'select', options: 'carBrands' },
      { name: 'dealer', label: 'Đại lý thi công', type: 'text' },
      { name: 'images', label: 'Ảnh', type: 'images', full: true },
      { name: 'products', label: 'Sản phẩm đã dùng (slug)', type: 'refs', full: true },
      { name: 'note', label: 'Ghi chú', type: 'textarea', full: true },
      { name: 'published', label: 'Hiển thị', type: 'bool' },
      { name: 'sample', label: 'Đánh dấu "dữ liệu mẫu"', type: 'bool' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'awards', label: 'Vinh danh', singular: 'thành tích', icon: 'trophy', titleField: 'title',
    columns: [{ name: 'image', label: '', type: 'image' }, { name: 'title', label: 'Hạng mục' }, { name: 'rank', label: 'Giải' }, { name: 'event', label: 'Giải đấu' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    newDefaults: { products: [], published: true },
    fields: [
      { name: 'title', label: 'Hạng mục / tiêu đề', type: 'text', required: true, full: true },
      { name: 'rank', label: 'Giải', type: 'text', help: 'Ví dụ: Giải nhất' },
      { name: 'event', label: 'Giải đấu, năm', type: 'text' },
      { name: 'car', label: 'Xe', type: 'text' },
      { name: 'dealer', label: 'Đại lý thi công', type: 'text' },
      { name: 'image', label: 'Ảnh', type: 'image' },
      { name: 'products', label: 'Sản phẩm (slug)', type: 'refs', full: true },
      { name: 'published', label: 'Hiển thị', type: 'bool' },
      { name: 'sample', label: 'Đánh dấu "dữ liệu mẫu"', type: 'bool' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'events', label: 'Sự kiện', singular: 'sự kiện', icon: 'calendar', titleField: 'title',
    columns: [{ name: 'title', label: 'Tên' }, { name: 'date', label: 'Ngày', type: 'date' }, { name: 'place', label: 'Địa điểm' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    newDefaults: { published: true },
    fields: [
      { name: 'title', label: 'Tên sự kiện', type: 'text', required: true, full: true },
      { name: 'type', label: 'Loại', type: 'text', help: 'Workshop, Giải đấu, Ra mắt…' },
      { name: 'date', label: 'Ngày', type: 'date', required: true },
      { name: 'time', label: 'Giờ bắt đầu', type: 'time' },
      { name: 'place', label: 'Địa điểm', type: 'text' },
      { name: 'description', label: 'Mô tả', type: 'textarea', full: true },
      { name: 'published', label: 'Hiển thị', type: 'bool' },
      { name: 'sample', label: 'Đánh dấu "dữ liệu mẫu"', type: 'bool' },
    ],
  },
  {
    name: 'dealers', label: 'Đại lý', singular: 'đại lý', icon: 'pin', titleField: 'name',
    columns: [{ name: 'name', label: 'Tên' }, { name: 'province', label: 'Tỉnh' }, { name: 'phone', label: 'Điện thoại' }, { name: 'verified', label: 'Chính hãng', type: 'bool' }],
    newDefaults: { verified: true },
    fields: [
      { name: 'name', label: 'Tên đại lý', type: 'text', required: true, full: true },
      { name: 'phone', label: 'Điện thoại', type: 'text', required: true },
      { name: 'province', label: 'Tỉnh / thành', type: 'text', required: true },
      { name: 'region', label: 'Khu vực', type: 'select', options: [{ value: 'Miền Bắc', label: 'Miền Bắc' }, { value: 'Miền Trung', label: 'Miền Trung' }, { value: 'Miền Nam', label: 'Miền Nam' }] },
      { name: 'address', label: 'Địa chỉ', type: 'text', full: true },
      { name: 'mapUrl', label: 'Link Google Maps (tuỳ chọn)', type: 'text', full: true },
      { name: 'verified', label: 'Đại lý chính hãng', type: 'bool', help: 'Bỏ chọn: không hiện trong kết quả "Kiểm tra đại lý"' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'brands', label: 'Thương hiệu', singular: 'thương hiệu', icon: 'grid', titleField: 'name',
    columns: [{ name: 'logo', label: '', type: 'image' }, { name: 'name', label: 'Tên' }, { name: 'origin', label: 'Xuất xứ' }, { name: 'featured', label: 'Nổi bật', type: 'bool' }],
    newDefaults: { featured: false },
    fields: [
      { name: 'name', label: 'Tên', type: 'text', required: true },
      { name: 'slug', label: 'Slug', type: 'text' },
      { name: 'origin', label: 'Xuất xứ', type: 'text' },
      { name: 'logo', label: 'Logo (nền trong, chữ sáng)', type: 'image' },
      { name: 'story', label: 'Giới thiệu ngắn', type: 'textarea', full: true },
      { name: 'featured', label: 'Hiện ở trang chủ và chân trang', type: 'bool' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'categories', label: 'Danh mục', singular: 'danh mục', icon: 'box', titleField: 'label',
    columns: [{ name: 'label', label: 'Tên' }, { name: 'parent', label: 'Nhóm' }, { name: 'slug', label: 'Slug' }, { name: 'sort', label: 'Thứ tự' }],
    fields: [
      { name: 'label', label: 'Tên danh mục', type: 'text', required: true },
      { name: 'slug', label: 'Slug', type: 'text' },
      { name: 'parent', label: 'Thuộc nhóm', type: 'select', options: 'categoryGroups', help: 'Để trống nếu đây là nhóm (Sub điện, Sub hơi…)' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'packages', label: 'Combo loa', singular: 'combo', icon: 'sliders', titleField: 'name',
    columns: [{ name: 'name', label: 'Tên' }, { name: 'tier', label: 'Mức' }, { name: 'level', label: 'Cấp' }],
    newDefaults: { items: [], level: 1 },
    fields: [
      { name: 'name', label: 'Tên gói', type: 'text', required: true },
      { name: 'slug', label: 'Slug', type: 'text' },
      { name: 'tier', label: 'Tên mức (Cơ bản, Trung cấp…)', type: 'text' },
      { name: 'level', label: 'Cấp 1–4 (dùng cho quiz)', type: 'number' },
      { name: 'for', label: 'Dành cho ai', type: 'textarea', full: true },
      { name: 'items', label: 'Thiết bị trong gói (JSON)', type: 'json', full: true, help: '[{"slug":"slug-san-pham","qty":1,"role":"Sub điện"}]' },
      { name: 'sort', label: 'Thứ tự', type: 'number' },
    ],
  },
  {
    name: 'docs', label: 'Tài liệu đại lý', singular: 'tài liệu', icon: 'book', titleField: 'title',
    columns: [{ name: 'title', label: 'Tên' }, { name: 'file', label: 'File' }, { name: 'published', label: 'Hiển thị', type: 'bool' }],
    newDefaults: { published: true },
    fields: [
      { name: 'title', label: 'Tên tài liệu', type: 'text', required: true, full: true },
      { name: 'file', label: 'File (PDF, XLSX, DOCX, ZIP)', type: 'file', required: true },
      { name: 'note', label: 'Ghi chú', type: 'text', full: true },
      { name: 'published', label: 'Hiển thị cho đại lý', type: 'bool' },
    ],
  },
  {
    name: 'warranty', label: 'Bảo hành', singular: 'serial', icon: 'shield', titleField: 'serial',
    columns: [{ name: 'serial', label: 'Serial' }, { name: 'product', label: 'Sản phẩm' }, { name: 'expires', label: 'Hết hạn', type: 'date' }],
    fields: [
      { name: 'serial', label: 'Số serial', type: 'text', required: true },
      { name: 'product', label: 'Sản phẩm', type: 'text', required: true },
      { name: 'dealer', label: 'Đại lý bán', type: 'text' },
      { name: 'activated', label: 'Ngày kích hoạt', type: 'date', required: true },
      { name: 'expires', label: 'Ngày hết hạn', type: 'date', required: true },
    ],
  },
  {
    name: 'site', label: 'Cài đặt chung', singular: 'cài đặt', icon: 'settings', titleField: 'name', singleton: true,
    columns: [],
    fields: [
      { name: 'name', label: 'Tên thương hiệu', type: 'text', required: true },
      { name: 'tagline', label: 'Khẩu hiệu', type: 'text' },
      { name: 'description', label: 'Mô tả website (SEO)', type: 'textarea', full: true },
      { name: 'priceMode', label: 'Hiển thị giá', type: 'select', options: [{ value: 'partner', label: 'Chỉ đối tác đã đăng nhập mới thấy giá' }, { value: 'per-product', label: 'Theo từng sản phẩm (ô "Hiện giá")' }, { value: 'all', label: 'Hiện giá mọi sản phẩm có giá' }, { value: 'none', label: 'Ẩn giá toàn bộ ("Liên hệ")' }] },
      { name: 'priceNote', label: 'Ghi chú dưới giá', type: 'text', full: true },
      { name: 'hotline', label: 'Hotline (hiển thị)', type: 'text' },
      { name: 'hotlineTel', label: 'Hotline (số để gọi, không dấu cách)', type: 'text' },
      { name: 'zalo', label: 'Link Zalo', type: 'text' },
      { name: 'email', label: 'Email', type: 'text' },
      { name: 'facebook', label: 'Facebook', type: 'text' },
      { name: 'youtube', label: 'YouTube', type: 'text' },
      { name: 'tiktok', label: 'TikTok', type: 'text' },
      { name: 'addresses', label: 'Địa chỉ (JSON)', type: 'json', full: true, help: '[{"label":"Showroom","text":"Số nhà, đường, quận, tỉnh"}]' },
      { name: 'stats', label: 'Số liệu trang chủ (JSON)', type: 'json', full: true, help: '[{"value":"12","label":"thương hiệu"}]' },
    ],
  },
];

export const getColDef = (name: string) => COLLECTIONS.find((c) => c.name === name);

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);

const lines = (v: string) => v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const money = (v: string) => { const n = Number(v.replace(/[^\d]/g, '')); return v.trim() && n > 0 ? n : null; };

/** Đọc form gửi lên thành bản ghi, theo kiểu của từng trường. Trả về lỗi nếu thiếu trường bắt buộc / JSON sai. */
export function parseForm(def: ColDef, form: FormData, prev: Doc | undefined): { doc: Doc; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const doc: Doc = { ...(prev ?? { id: '' }) } as Doc;
  for (const f of def.fields) {
    const raw = form.get(f.name);
    const s = typeof raw === 'string' ? raw.trim() : '';
    switch (f.type) {
      case 'bool': doc[f.name] = form.get(f.name) === 'on'; break;
      case 'number': doc[f.name] = s === '' ? 0 : Number(s); if (s && Number.isNaN(Number(s))) errors[f.name] = 'Phải là số'; break;
      case 'money': doc[f.name] = money(s); break;
      case 'images': case 'lines': doc[f.name] = lines(s); break;
      case 'refs': doc[f.name] = f.name === 'product' ? s : lines(s.replace(/,/g, '\n')); break;
      case 'tags': doc[f.name] = form.getAll(f.name).map(String); break;
      case 'gallery': doc[f.name] = lines(s).map((l) => { const [src, ...alt] = l.split('|'); return { src: src.trim(), alt: alt.join('|').trim() }; }); break;
      case 'specgroups': {
        const groups: { title: string; items: string[] }[] = [];
        for (const l of lines(s)) {
          if (l.startsWith('#')) groups.push({ title: l.replace(/^#+\s*/, ''), items: [] });
          else { if (!groups.length) groups.push({ title: '', items: [] }); groups[groups.length - 1].items.push(l); }
        }
        doc[f.name] = groups.filter((g) => g.items.length);
        break;
      }
      case 'specs': doc[f.name] = lines(s).map((l) => { const i = l.indexOf(':'); return i > 0 ? { k: l.slice(0, i).trim(), v: l.slice(i + 1).trim() } : { k: l, v: '' }; }); break;
      case 'json':
        try { doc[f.name] = s ? JSON.parse(s) : []; } catch { errors[f.name] = 'JSON không hợp lệ'; doc[f.name] = s; }
        break;
      default: doc[f.name] = s;
    }
    const v = doc[f.name];
    if (f.required && (v === '' || v == null || (Array.isArray(v) && v.length === 0))) errors[f.name] = 'Bắt buộc';
  }
  if (def.name === 'products') {
    // bản phẳng cho thẻ sản phẩm / so sánh / ghép hệ thống
    const flat = ((doc.specGroups as { items: string[] }[]) ?? []).flatMap((g) => g.items)
      .map((l) => { const i = l.indexOf(':'); return i > 0 && i < 48 ? { k: l.slice(0, i).trim(), v: l.slice(i + 1).trim() } : null; })
      .filter(Boolean);
    if (flat.length) doc.specs = flat;
    doc.youtube = ((doc.youtube as string[]) ?? []).map((v) => v.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1] ?? v).filter((v) => /^[\w-]{11}$/.test(v));
  }
  if (def.singleton) doc.id = def.name;
  else {
    const title = String(doc[def.titleField] ?? '');
    if ('slug' in doc || def.fields.some((f) => f.name === 'slug') || def.name === 'products' || def.name === 'posts') {
      doc.slug = slugify(String(doc.slug || '') || title);
    }
    if (!doc.id) doc.id = String(doc.slug || slugify(title)) || `muc-${Date.now()}`;
    if (!doc.slug && def.name !== 'warranty') doc.slug = doc.id;
  }
  return { doc, errors };
}

/** Giá trị của trường dưới dạng chuỗi cho ô nhập. */
export function fieldValue(f: Field, d: Doc | undefined): string {
  const v = d?.[f.name];
  if (v == null) return '';
  switch (f.type) {
    case 'images': case 'lines': return (v as string[]).join('\n');
    case 'refs': return Array.isArray(v) ? (v as string[]).join('\n') : String(v);
    case 'gallery': return (v as { src: string; alt?: string }[]).map((g) => (g.alt ? `${g.src} | ${g.alt}` : g.src)).join('\n');
    case 'specs': return (v as { k: string; v: string }[]).map((s) => `${s.k}: ${s.v}`).join('\n');
    case 'specgroups': return (v as { title: string; items: string[] }[]).map((g) => [g.title ? `# ${g.title}` : '', ...g.items].filter(Boolean).join('\n')).join('\n');
    case 'json': return typeof v === 'string' ? v : JSON.stringify(v, null, 2);
    case 'money': return v ? String(v) : '';
    default: return String(v);
  }
}
