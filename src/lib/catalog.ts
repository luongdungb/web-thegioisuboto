// Kiểu dữ liệu và hàm đọc nội dung cho các trang (chạy trên máy chủ).
import { list, get } from './server/store';

export type Spec = { k: string; v: string };
export type Media = { src: string; alt?: string };
export type SpecGroup = { title: string; items: string[] };
export type Product = {
  id: string; slug: string; name: string; brand: string; category: string; series: string;
  /** Mã sản phẩm (DK500.1, ST10 Pro…) để khớp với file Excel bảng giá / tồn kho. Nhiều mã cách nhau bằng dấu phẩy. */
  code?: string;
  image: string; gallery: Media[]; video: string; videoPoster: string; youtube?: string[];
  specGroups?: SpecGroup[]; specs: Spec[];
  install: string; warranty: string; warrantyNote?: string; status?: string; description: string;
  price: number | null; showPrice: boolean; dealerPrice: number | null; stock: string;
  tags: string[]; published: boolean; sort: number;
};
export type Brand = { id: string; slug: string; name: string; origin: string; story: string; logo: string; featured: boolean; sort: number };
/** Danh mục 2 cấp: nhóm (parent rỗng) → mục con. Sản phẩm luôn gắn vào mục con. */
export type Category = { id: string; slug: string; label: string; parent?: string; sort: number };
export type CatGroup = Category & { children: Category[] };

/** Cây danh mục: các nhóm kèm mục con, theo thứ tự `sort`. */
export function categoryTree(cats: Category[]): CatGroup[] {
  return cats.filter((c) => !c.parent).map((g) => ({ ...g, children: cats.filter((c) => c.parent === g.slug) }));
}
/** Nhóm của một mục (hoặc chính nó nếu là nhóm). */
export const groupOf = (cats: Category[], slug: string) => {
  const c = cats.find((x) => x.slug === slug);
  return c?.parent ? cats.find((x) => x.slug === c.parent) ?? c : c;
};
/** Sản phẩm thuộc mục `slug` — nếu là nhóm thì gồm mọi mục con. */
export const inCategory = (cats: Category[], p: { category: string }, slug: string) =>
  p.category === slug || cats.some((c) => c.slug === p.category && c.parent === slug);
export type Slide = {
  id: string; tag: string; title: string; subtitle: string; description: string; specs: string[]; echo: string;
  video: string; poster: string; product: string; theme: string; glow: string; published: boolean;
  /** tên mục ở hộp dưới hero (vd. Sub điện) và trang "Xem tất cả" của mục đó */
  group?: string; link?: string;
  /** câu giới thiệu ngắn của nhóm, hiện dưới tên mục trong hộp */
  tagline?: string;
};
export type Post = {
  id: string; slug: string; type: 'news' | 'promo' | 'academy'; title: string; excerpt: string; cover: string;
  date: string; until?: string; body: string; sample?: boolean; published: boolean;
};
export type Dealer = {
  id: string; slug: string; name: string; phone: string; address: string; province: string; region: string;
  mapUrl: string; zalo: string; verified: boolean;
};
export type Install = {
  id: string; slug: string; title: string; car: string; carBrand: string; dealer: string; images: string[];
  products: string[]; note: string; sample?: boolean; published: boolean;
};
export type Award = {
  id: string; slug: string; title: string; event: string; rank: string; car: string; dealer: string; image: string;
  products: string[]; sample?: boolean; published: boolean;
};
export type Event = {
  id: string; slug: string; title: string; type: string; date: string; time: string; place: string; description: string;
  sample?: boolean; published: boolean;
};
export type Pkg = {
  id: string; slug: string; name: string; level: number; tier: string; for: string;
  items: { slug: string; qty: number; role: string }[];
};
export type Doc = { id: string; title: string; file: string; note: string; published: boolean };
export type Site = {
  id: 'site'; name: string; tagline: string; description: string; hotline: string; hotlineTel: string; zalo: string;
  email: string; facebook: string; youtube: string; tiktok: string; addresses: { label: string; text: string }[];
  priceMode: 'partner' | 'all' | 'none' | 'per-product'; priceNote: string; stats: { value: string; label: string }[];
};

const pub = <T extends { published?: boolean }>(xs: T[]) => xs.filter((x) => x.published !== false);

export const getSite = async () => (await get<Site>('site', 'site'))!;
export const getProducts = async () => pub(await list<Product>('products'));
export const getProduct = async (slug: string) => (await getProducts()).find((p) => p.slug === slug);
export const getBrands = async () => list<Brand>('brands');
export const getCategories = async () => list<Category>('categories');
export const getSlides = async () => pub(await list<Slide>('slides'));
export const getPosts = async (type?: Post['type']) =>
  pub(await list<Post>('posts')).filter((p) => !type || p.type === type).sort((a, b) => b.date.localeCompare(a.date));
export const getDealers = async () => list<Dealer>('dealers');
export const getInstalls = async () => pub(await list<Install>('installs'));
export const getAwards = async () => pub(await list<Award>('awards'));
export const getEvents = async () => pub(await list<Event>('events')).sort((a, b) => a.date.localeCompare(b.date));
export const getPackages = async () => list<Pkg>('packages');
export type Car = { id: string; slug: string; brand: string; model: string; body: string; tier: string };
export const getCars = async () => list<Car>('cars');
export const getDocs = async () => pub(await list<Doc>('docs'));

/**
 * Giá có được hiện không. Đối tác (đại lý đã đăng nhập) luôn thấy mọi giá đã nhập.
 * Khách thường: theo chế độ trong Cài đặt — "partner" (mặc định) thì không thấy giá nào.
 */
export function priceVisible(p: Product, site: Site, partner = false): boolean {
  if (p.price == null || !(p.price > 0)) return false;
  if (partner) return true;
  if (site.priceMode === 'partner') return false;
  if (site.priceMode === 'all') return true;
  if (site.priceMode === 'none') return false;
  return Boolean(p.showPrice);
}

export const vnd = (n: number) => n.toLocaleString('vi-VN') + ' ₫';

/** Tối đa n thông số ngắn cho thẻ sản phẩm: ưu tiên công suất / kênh / tần số / kích thước. */
export function keySpecs(p: Product, n = 2): Spec[] {
  const prio = [/công suất|power|rms/i, /kênh|channel/i, /tần|frequency/i, /kích thước|size|đường kính|inch/i, /trở kháng|impedance|ohm/i, /độ nhạy|sensitivity/i];
  const picked: Spec[] = [];
  for (const re of prio) {
    const s = p.specs.find((x) => re.test(x.k) && !picked.includes(x) && x.v.length <= 28);
    if (s) picked.push(s);
    if (picked.length >= n) break;
  }
  return picked;
}

export const TAGS: Record<string, string> = { 'moi-ve': 'Mới về', 'ban-chay': 'Bán chạy', 'noi-bat': 'Nổi bật', 'khuyen-mai': 'Khuyến mãi', 'thanh-ly': 'Thanh lý' };
export const POST_TYPES: Record<Post['type'], string> = { news: 'Tin tức', promo: 'Khuyến mãi', academy: 'Học viện' };

/** Gói dữ liệu cho trình duyệt (ghép hệ thống, so sánh, quiz): chỉ trường cần thiết, giá đã lọc theo quyền xem. */
export async function clientCatalog(partner = false) {
  const [products, brands, categories, site] = await Promise.all([getProducts(), getBrands(), getCategories(), getSite()]);
  const brandName = new Map(brands.map((b) => [b.slug, b.name]));
  return {
    products: products.map((p) => ({
      s: p.slug, n: p.name, b: p.brand, bn: brandName.get(p.brand) ?? p.brand, c: p.category,
      cl: categories.find((c) => c.slug === p.category)?.label ?? '',
      g: groupOf(categories, p.category)?.slug ?? p.category, gl: groupOf(categories, p.category)?.label ?? '', i: p.image,
      sp: p.specs.slice(0, 24), pr: priceVisible(p, site, partner) ? p.price : null, t: p.tags,
      // cho trang so sánh: vị trí lắp, bảo hành, tình trạng
      ins: (p.install ?? '').split(/\n+/).filter(Boolean).join('; '), w: p.warranty ?? '', st: p.status ?? '',
    })),
    categories: categories.map((c) => ({ s: c.slug, l: c.label, p: c.parent ?? '' })),
    brands: brands.map((b) => ({ s: b.slug, n: b.name })),
  };
}
export type ClientCatalog = Awaited<ReturnType<typeof clientCatalog>>;

/** Văn bản bài viết: đoạn, ## tiêu đề, - danh sách, **đậm**. Mọi HTML trong nội dung đều bị escape. */
export function renderBody(src: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return src.trim().split(/\n{2,}/).map((block) => {
    const lines = block.split('\n');
    if (lines.every((l) => /^\s*-\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*-\s+/, ''))}</li>`).join('')}</ul>`;
    if (block.startsWith('## ')) return `<h2>${inline(block.slice(3))}</h2>`;
    if (block.startsWith('### ')) return `<h3>${inline(block.slice(4))}</h3>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}

export const fmtDate = (d: string) => {
  const [y, m, day] = d.split('-');
  return y && m && day ? `${day}/${m}/${y}` : d;
};
