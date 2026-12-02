// Lấy thông tin chi tiết từng sản phẩm trên mastertune.vn:
// giá, tình trạng, thông số (theo nhóm), mô tả, video YouTube, vị trí lắp đặt, bảo hành.
// Dùng: node scripts/scrape-mastertune.mjs [đường dẫn dự án mastertune]  → seed/mastertune-details.json
// Sau đó chạy lại: node scripts/build-seed.mjs ../mastertune
// Ảnh trong phần mô tả của mastertune.vn KHÔNG được tải về (chỉ lấy chữ và video).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2] ?? '../mastertune';
const list = JSON.parse(readFileSync(join(src, 'src/data/products.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/[⁠-⁯​]/g, '');
const strip = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/\s([,.:;])/g, '$1').trim();
// bỏ các dòng nói về đơn vị phân phối cũ
const foreign = /master\s*tune|mastertune|hãy tham gia các nhóm|đăng ký theo dõi kênh|like fanpage|fanpage/i;

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (thegioisuboto catalog import)' } });
      if (res.ok) return await res.text();
    } catch {}
    await sleep(1000 * (i + 1));
  }
  return null;
}

/** HTML → danh sách khối: h (tiêu đề), p (đoạn), li (mục danh sách), yt (video). */
function blocks(html) {
  const clean = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/data-sheets-[a-z]+="[^"]*"/gi, '')
    .replace(/<br\s*\/?>/gi, '</p><p>');
  const out = [];
  const re = /<(h[1-4]|p|li|tr|iframe)\b[^>]*>([\s\S]*?)<\/\1>|<iframe[^>]*src="[^"]*embed\/([\w-]{11})[^"]*"[^>]*>/gi;
  for (const m of clean.matchAll(re)) {
    const tag = (m[1] ?? 'iframe').toLowerCase();
    const yt = m[3] ?? (m[0].match(/embed\/([\w-]{11})/)?.[1]);
    if (yt) { out.push({ t: 'yt', v: yt }); continue; }
    if (tag === 'li' && /<p\b/i.test(m[2])) {
      // <li><p>a</p><p>b</p></li> → nhiều mục
      for (const pm of m[2].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) { const v = strip(pm[1]); if (v) out.push({ t: 'li', v }); }
      continue;
    }
    const v = strip(tag === 'tr' ? m[2].replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ': ') : m[2]);
    if (!v) continue;
    const t = tag.startsWith('h') ? 'h' : tag === 'li' || tag === 'tr' ? 'li' : 'p';
    // đoạn chỉ có chữ đậm, ngắn → coi là tiêu đề nhóm
    const boldOnly = t === 'p' && /^\s*<(strong|b)>[\s\S]*<\/\1>\s*$/i.test(m[2]) && v.length < 70;
    out.push({ t: boldOnly ? 'h' : t, v });
  }
  return out.filter((b) => b.t === 'yt' || !foreign.test(b.v));
}

/** Gom khối thành nhóm thông số. */
function toGroups(bs) {
  const groups = [];
  let cur = { title: '', items: [] };
  for (const b of bs) {
    if (b.t === 'h') { if (cur.items.length) groups.push(cur); cur = { title: b.v.replace(/:$/, '').replace(/^thông số kỹ thuật.*$/i, ''), items: [] }; }
    else if (b.t === 'li' || b.t === 'p') cur.items.push(b.v);
  }
  if (cur.items.length) groups.push(cur);
  return groups;
}

const isSpecHeading = (v) => /thông số|specification/i.test(v);
const isInstall = (v) => /vị trí lắp|lắp đặt/i.test(v);
// một dòng là "vị trí lắp" thật (gầm ghế, cốp, cánh cửa…), không phải vật tư cần chuẩn bị
const isPosition = (v) => v.length < 90 && !/:/.test(v) && !/dây|cầu chì|bộ dây|cổng|màn hình|nguồn|class|công suất|spl|voltage|frequency/i.test(v)
  && /gầm ghế|cốp|cửa|cánh|cột a|táp|taplo|chân gương|ốp|dưới|phía sau|sau ghế|lốp|hông|sàn|tựa|trần|trung tâm|vị trí/i.test(v);
const isWarranty = (v) => /bảo hành/i.test(v);
const isVideo = (v) => /video|review|mở hộp|đánh giá/i.test(v);

const out = {};
let i = 0;
for (const p of list) {
  i++;
  if (!p.source) continue;
  const html = await get(p.source);
  if (!html) { console.log('lỗi', p.source); continue; }
  const price = Number(html.match(/itemprop="price"\s+content="(\d+)"/)?.[1] ?? 0) || null;
  const status = strip(html.match(/Tình trạng:\s*<span>([\s\S]*?)<\/span>/)?.[1] ?? '');
  const summaryHtml = html.match(/class="product-summary">([\s\S]*?)<div id="product">/)?.[1] ?? '';
  const descHtml = html.match(/id="tab-description"[^>]*>([\s\S]*?)<div class="tab-pane" id="tab-review"/)?.[1] ?? '';

  // 1) thông số ở cột phải (nếu có)
  let specGroups = toGroups(blocks(summaryHtml).filter((b) => !(b.t === 'h' && isSpecHeading(b.v) && b.v.length > 40)));
  // 2) chia phần mô tả theo tiêu đề lớn
  const sections = [];
  let sec = { title: '', blocks: [] };
  for (const b of blocks(descHtml)) {
    if (b.t === 'h' && (isSpecHeading(b.v) || isInstall(b.v) || isWarranty(b.v) || isVideo(b.v) || /^(tổng quan|vì sao|.*gồm những gì|đặc điểm|ưu điểm|giới thiệu)/i.test(b.v))) {
      sections.push(sec); sec = { title: b.v, blocks: [] };
    } else sec.blocks.push(b);
  }
  sections.push(sec);

  const videos = [...new Set(sections.flatMap((s) => s.blocks.filter((b) => b.t === 'yt').map((b) => b.v)))];
  const specSecs = sections.filter((s) => isSpecHeading(s.title));
  if (!specGroups.length && specSecs.length) specGroups = specSecs.flatMap((s) => toGroups(s.blocks));
  const install = [...new Set(sections.filter((s) => isInstall(s.title) && !isSpecHeading(s.title))
    .flatMap((s) => s.blocks.filter((b) => b.t === 'li' && isPosition(b.v)).map((b) => b.v)))];
  // bỏ khỏi phần lắp đặt các dòng đã đưa vào "vị trí lắp"; phần còn lại (vật tư cần chuẩn bị…) giữ trong mô tả
  for (const s of sections) if (isInstall(s.title)) s.blocks = s.blocks.filter((b) => !(b.t === 'li' && install.includes(b.v)));
  const warranty = sections.filter((s) => isWarranty(s.title)).flatMap((s) => s.blocks.filter((b) => b.t === 'p').map((b) => b.v)).join(' ');

  // mô tả: mọi phần còn lại, dạng văn bản đơn giản (## tiêu đề, - danh sách)
  const name = p.name.toLowerCase();
  const md = [];
  for (const s of sections) {
    if (isSpecHeading(s.title) || isWarranty(s.title) || isVideo(s.title)) continue;
    const body = s.blocks.filter((b) => b.t !== 'yt' && !(b.t === 'h' && b.v.toLowerCase() === name));
    if (!body.length) continue;
    if (s.title && !/^tổng quan$/i.test(s.title)) md.push(`## ${s.title}`);
    let listBuf = [];
    const flush = () => { if (listBuf.length) { md.push(listBuf.map((x) => `- ${x}`).join('\n')); listBuf = []; } };
    for (const b of body) {
      if (b.t === 'li') listBuf.push(b.v);
      else { flush(); md.push(b.t === 'h' ? `### ${b.v}` : b.v); }
    }
    flush();
  }

  out[p.slug] = { price, status, specGroups, description: md.join('\n\n'), install, warranty, videos };
  if (i % 20 === 0) console.log(`${i}/${list.length}`);
  await sleep(300);
}
writeFileSync('seed/mastertune-details.json', JSON.stringify(out, null, 1));
const n = Object.values(out);
console.log('xong', n.length, '| có giá', n.filter((x) => x.price).length, '| có thông số', n.filter((x) => x.specGroups.length).length,
  '| có mô tả', n.filter((x) => x.description).length, '| có video', n.filter((x) => x.videos.length).length);
