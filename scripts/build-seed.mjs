// Tạo dữ liệu khởi tạo (seed/*.json) từ dự án MASTERTUNE.
// Dùng: node scripts/build-seed.mjs [đường dẫn tới thư mục mastertune]
// Seed chỉ dùng lần đầu: khi CSDL (hoặc .data/) chưa có bộ sưu tập nào thì nạp từ đây.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2] ?? '../mastertune';
const read = (f) => JSON.parse(readFileSync(join(src, 'src/data', f), 'utf8'));
const out = (name, data) => {
  mkdirSync('seed', { recursive: true });
  writeFileSync(join('seed', `${name}.json`), JSON.stringify(data, null, 1));
  console.log(`seed/${name}.json`, Array.isArray(data) ? data.length : 'object');
};

const products = read('products.json');
const extras = read('product-extras.json');
const brands = read('brands.json');
const categories = read('categories.json');

// TVC đã nén trong public/video (scripts/make-hero-video.sh)
const tvc = {
  'loa-sub-dien-steg-sa-8w': 'steg-sa-8w',
  'loa-sub-dien-o-to-bos-b8-8': 'bos-b8-8',
  'loa-sub-dien-dls-acw10i': 'dls-acw10i',
  'loa-sub-dien-vinsub-vs-8-pro': 'vinsub-vs-8-pro',
};
// Ẩn khỏi web: bộ sub DLS Cruise CRPP lắp riêng cho Volvo, mastertune.vn không xếp vào sub hơi DLS
const hidden = new Set(['loa-sub-dls-cruise-crpp-vo2-48', 'loa-sub-hoi-dls-cruise-crpp-vo2-68']);
const tags = {
  'loa-sub-dien-steg-sa-8w': ['moi-ve'],
  'loa-sub-dien-o-to-bos-b8-8': ['moi-ve'],
  'loa-sub-dien-dls-acw10i': ['noi-bat'],
  'loa-sub-dien-vinsub-vs-8-pro': ['noi-bat'],
  'loa-sub-hoi-steg-st10': ['noi-bat'],
  'amply-1-kenh-steg-dk500-1': ['noi-bat'],
};

// Danh mục theo thegioiloasuboto.com: nhóm (parent) → mục con. Nhóm "Loa & phụ kiện" giữ các sản phẩm còn lại.
const CATEGORIES = [
  { slug: 'sub-dien', label: 'Sub điện', parent: '' },
  { slug: 'sub-dien-6-5-inch', label: 'Sub điện 6.5 inch', parent: 'sub-dien' },
  { slug: 'sub-dien-8-inch', label: 'Sub điện 8 inch', parent: 'sub-dien' },
  { slug: 'sub-dien-10-inch', label: 'Sub điện 10 inch', parent: 'sub-dien' },
  { slug: 'sub-lop-du-phong', label: 'Sub lốp dự phòng', parent: 'sub-dien' },
  { slug: 'sub-hoi', label: 'Sub hơi', parent: '' },
  { slug: 'sub-hoi-8-inch', label: 'Sub hơi 8 inch', parent: 'sub-hoi' },
  { slug: 'sub-hoi-10-12-inch', label: 'Sub hơi 10 - 12 inch', parent: 'sub-hoi' },
  { slug: 'amply', label: 'Amply', parent: '' },
  { slug: 'amply-1-kenh', label: 'Amply 1 kênh', parent: 'amply' },
  { slug: 'amply-2-kenh', label: 'Amply 2 kênh', parent: 'amply' },
  { slug: 'amply-4-kenh', label: 'Amply 4 - 6 kênh', parent: 'amply' },
  { slug: 'amply-dsp', label: 'Amply tích hợp DSP', parent: 'amply' },
  { slug: 'bo-xu-ly-dsp', label: 'Bộ xử lý DSP', parent: 'amply' },
];
// Website chỉ bán Sub điện, Sub hơi, Amply: bỏ loa cánh, loa mid/treble và phụ kiện
const EXCLUDED = new Set(['loa-canh', 'mid-treble', 'phu-kien']);

// Cỡ loa (inch) đọc từ tên hoặc thông số
const inch = (p) => {
  const txt = p.name + ' ' + p.specs.map((x) => x.k + ' ' + x.v).join(' ');
  const m = txt.match(/(\d+(?:[.,]\d)?)\s*(?:inch|"|”|″)/i);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
};
// Xếp sản phẩm vào mục con, theo cách thegioiloasuboto.com xếp cùng sản phẩm
function leafOf(p) {
  const n = p.name.toLowerCase();
  if (p.category === 'sub-dien') {
    if (/sa65w|sa-55w|ks55/.test(n)) return 'sub-dien-6-5-inch';
    if (/acw68|ks68|ks69|sa-8w|vs8|b8\.8/.test(n)) return 'sub-dien-8-inch';
    const d = inch(p);
    if (d && d <= 7) return 'sub-dien-6-5-inch';
    if (d && d < 9) return 'sub-dien-8-inch';
    return 'sub-dien-10-inch';
  }
  if (p.category === 'subwoofer') {
    if (/lốp dự phòng/.test(n)) return 'sub-lop-du-phong';
    if (/\b(st|ss|mcw|rcw|rsw|pe|rcs ?|ml-s|bl-s|les)\s?1[02]|nordica 12|st10/.test(n)) return 'sub-hoi-10-12-inch';
    const d = inch(p);
    return d && d >= 9.5 ? 'sub-hoi-10-12-inch' : 'sub-hoi-8-inch';
  }
  if (p.category === 'dsp') return /bộ xử lý/.test(n) ? 'bo-xu-ly-dsp' : 'amply-dsp';
  if (p.category === 'amply') {
    if (/dsp/.test(n)) return 'amply-dsp';
    const txt = p.name + ' ' + p.specs.map((x) => x.k + ': ' + x.v).join(' | ');
    const ch = Number(n.match(/(\d+)\s*(kênh|channel|ch\b)/)?.[1] ?? (/dual mono/.test(n) ? 2 : /mono/.test(n) ? 1 : 0))
      || Number(txt.match(/số kênh:\s*(\d+)/i)?.[1] ?? 0)
      || Number(txt.match(/(\d)\s*x\s*\d+\s*w/i)?.[1] ?? txt.match(/w\s*x\s*(\d)\b/i)?.[1] ?? 0)
      || (/\bs2\b|cci2/.test(n) ? 2 : /\bs4\b/.test(n) ? 4 : /\bs1\b/.test(n) ? 1 : 0);
    return ch === 1 ? 'amply-1-kenh' : ch === 2 ? 'amply-2-kenh' : ch >= 3 ? 'amply-4-kenh' : 'amply-2-kenh';
  }
  return p.category; // loa-canh, mid-treble, phu-kien
}

// Thông tin chi tiết lấy từ mastertune.vn (scripts/scrape-mastertune.mjs)
let details = {};
try { details = JSON.parse(readFileSync('seed/mastertune-details.json', 'utf8')); } catch { console.log('chưa có seed/mastertune-details.json'); }
const kv = (line) => { const i = line.indexOf(':'); return i > 0 && i < 48 ? { k: line.slice(0, i).trim(), v: line.slice(i + 1).trim() } : null; };

const kept = products.filter((p) => !EXCLUDED.has(p.category));
out('products', kept.map((p, i) => {
  const e = extras[p.slug] ?? {};
  const v = tvc[p.slug];
  const d = details[p.slug] ?? {};
  const oldSpecs = e.specs ?? p.specs;
  // thông số theo nhóm: ưu tiên mastertune.vn; nếu không có thì dùng thông số đã tách sẵn
  const specGroups = d.specGroups?.length ? d.specGroups : (oldSpecs.length ? [{ title: '', items: oldSpecs.map((x) => (x.v ? `${x.k}: ${x.v}` : x.k)) }] : []);
  const flat = specGroups.flatMap((g) => g.items.map(kv).filter(Boolean));
  return {
    id: p.slug,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: leafOf(p),
    series: p.series,
    image: p.image,
    gallery: (e.gallery ?? []).map((g) => ({ src: g.src, alt: g.alt })),
    video: v ? `/video/${v}-tvc.mp4` : (e.video?.src ?? ''),
    videoPoster: v ? `/video/${v}-tvc.webp` : (e.video?.poster ?? ''),
    youtube: d.videos ?? [],
    specGroups,
    // bản phẳng (tên: giá trị) cho thẻ sản phẩm, so sánh, ghép hệ thống
    specs: flat.length >= 2 ? flat : oldSpecs,
    install: (d.install?.length ? d.install : [e.install ?? p.install].filter(Boolean)).join('\n'),
    warranty: p.warranty,
    warrantyNote: d.warranty ?? '',
    status: d.status || 'Còn hàng',
    description: d.description ?? '',
    // Giá bán lẻ (VNĐ) lấy từ mastertune.vn. Để trống = "Liên hệ". showPrice bật/tắt hiển thị từng sản phẩm.
    price: d.price ?? null,
    showPrice: Boolean(d.price),
    dealerPrice: null,
    stock: '',
    tags: tags[p.slug] ?? [],
    published: !hidden.has(p.slug),
    sort: i,
  };
}));

const dark = new Set(['audiocircle', 'bos', 'dls', 'ks-audio', 'resolut', 'steg', 'tikhoff', 'zelos']);
const brandInfo = {
  steg: { origin: 'Italia', story: 'Thương hiệu âm thanh xe hơi Ý, nổi tiếng với amply và loa thi đấu.' },
  dls: { origin: 'Thụy Điển', story: 'Âm thanh Bắc Âu: chi tiết, tự nhiên, bền bỉ.' },
  audiocircle: { origin: 'Đức', story: 'Sub hơi và amply/DSP thiết kế theo chuẩn kỹ thuật Đức.' },
  bos: { origin: '', story: 'BOS — Best of Sound. Sub điện gầm ghế mỏng gọn, tích hợp DSP.' },
  vinsub: { origin: 'Việt Nam', story: 'Sub điện gầm ghế cho người cần bass gọn, lắp nhanh.' },
};
// chỉ giữ thương hiệu còn sản phẩm sau khi bỏ loa/phụ kiện
out('brands', brands.filter((b) => kept.some((p) => p.brand === b.slug)).map((b, i) => ({
  id: b.slug,
  slug: b.slug,
  name: b.name,
  origin: brandInfo[b.slug]?.origin ?? b.origin ?? '',
  story: brandInfo[b.slug]?.story ?? '',
  logo: dark.has(b.slug) ? `/images/brands/${b.slug}.webp` : (b.logo ? b.logo.replace('/images/brands/', '/images/brands/') : ''),
  featured: ['steg', 'dls', 'audiocircle', 'bos', 'vinsub', 'resolut', 'ks-audio'].includes(b.slug),
  sort: i,
})));
out('categories', CATEGORIES.map((c, i) => ({ id: c.slug, ...c, sort: i })));

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const seen = new Map();
out('dealers', read('dealers.json').map((d, i) => {
  let id = slug(d.name);
  const n = (seen.get(id) ?? 0) + 1; seen.set(id, n);
  if (n > 1) id = `${id}-${n}`;
  return { id, slug: id, name: d.name, phone: d.phone, address: d.address, province: d.province, region: d.region, mapUrl: '', zalo: '', verified: true, sort: i };
}));
// Combo loa: chỉ gồm sub và amply (rút từ các gói của MASTERTUNE, bỏ loa cánh/treble/phụ kiện)
const PACKAGES = [
  { slug: 'them-bass-loa-zin', name: 'Thêm bass cho loa zin', level: 1, tier: 'Cơ bản',
    for: 'Giữ nguyên loa và màn hình zin, thêm sub điện gầm ghế cho tiếng trầm chắc. Lắp nhanh trong ngày, không mất cốp.',
    items: [{ slug: 'loa-sub-dien-steg-sa-8w', qty: 1, role: 'Sub điện gầm ghế' }] },
  { slug: 'sub-dien-dsp', name: 'Sub điện + Amply DSP', level: 2, tier: 'Trung cấp',
    for: 'Sub điện gầm ghế kèm amply DSP 8 kênh để chia dải và căn chỉnh âm thanh cả xe. Không đụng cốp.',
    items: [{ slug: 'amply-dsp-8-kenh-steg-dsp-s6', qty: 1, role: 'Amply / DSP' }, { slug: 'loa-sub-dien-steg-sa-8w', qty: 1, role: 'Sub điện' }] },
  { slug: 'sub-hoi-hi-end', name: 'Sub hơi hi-end', level: 3, tier: 'Cao cấp',
    for: 'Sub hơi DLS 10 inch với amply mono riêng và bộ xử lý DSP 8 kênh. Tiếng trầm sâu, sạch, dành cho người nghe kỹ.',
    items: [{ slug: 'amply-mono-dls-cci500', qty: 1, role: 'Amply sub' }, { slug: 'bo-xu-ly-tin-hieu-8-kenh-resolut-t-dsp-mk2', qty: 1, role: 'Bộ xử lý DSP' }, { slug: 'loa-sub-hoi-dls-mcw10', qty: 1, role: 'Subwoofer' }] },
  { slug: 'cau-hinh-thi-dau', name: 'Cấu hình thi đấu', level: 4, tier: 'Đỉnh cao',
    for: 'Sub hơi Audiocircle, amply STEG Competition và Amply/DSP 12 kênh Resolut. Cấu hình hướng tới sân khấu thi đấu.',
    items: [{ slug: 'amply-dsp-12-kenh-resolut-x12-dsp', qty: 1, role: 'Amply / DSP 12 kênh' }, { slug: 'amply-2-kenh-steg-k2-04-competition', qty: 1, role: 'Amply sub' }, { slug: 'loa-sub-hoi-audiocircle-ml-s10', qty: 1, role: 'Subwoofer' }] },
];
const keptSlugs = new Set(kept.map((p) => p.slug));
for (const pk of PACKAGES) for (const it of pk.items) if (!keptSlugs.has(it.slug)) console.log('CẢNH BÁO: combo', pk.slug, 'thiếu', it.slug);
out('packages', PACKAGES.map((p, i) => ({ id: p.slug, ...p, sort: i })));
out('cars', read('cars.json').map((c, i) => ({ id: c.slug, ...c, sort: i })));
if (!existsSync('seed/site.json')) console.log('seed/site.json: giữ bản viết tay');
