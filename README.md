# thegioisuboto — website

Website phân phối âm thanh xe hơi chính hãng. **Astro 7 + Node.js** (adapter `@astrojs/node`, chế độ standalone), dữ liệu trong **MySQL**, có trang quản trị `/admin`.

## Chạy trên máy

```bash
npm install
cp .env.example .env      # điền ADMIN_PASSWORD, SESSION_SECRET, DEALER_ACCESS_CODE
npm run dev               # http://localhost:4321
npm run build             # build vào dist/
npm start                 # chạy bản build bằng Node
npm run check             # kiểm tra lỗi kiểu dữ liệu
```

Khi chạy trên máy **không cần MySQL**: để trống `DATABASE_URL`, dữ liệu lưu trong thư mục `.data/` (không đưa lên Git).

## Dữ liệu

Mọi nội dung đọc/ghi qua một lớp duy nhất: `src/lib/server/store.ts`.

| Bộ sưu tập | Nội dung | Sửa ở |
|---|---|---|
| `products` | 197 sản phẩm: ảnh, thông số, **giá**, bật/tắt hiện giá, giá đại lý, tồn kho, video | /admin/products |
| `slides` | 4 slide video ở đầu trang chủ | /admin/slides |
| `posts` | Tin tức, khuyến mãi, Học viện | /admin/posts |
| `installs`, `awards`, `events` | Galeri lắp đặt, Vinh danh, Lịch sự kiện | /admin/… |
| `dealers` | 102 đại lý (tìm đại lý + kiểm tra đại lý chính hãng) | /admin/dealers |
| `brands`, `categories`, `packages` | Thương hiệu, hạng mục, gói âm thanh | /admin/… |
| `docs`, `warranty` | Tài liệu đại lý, serial bảo hành | /admin/… |
| `site` | Hotline, Zalo, địa chỉ, **chế độ hiển thị giá** | /admin/site/site |

**Lần chạy đầu tiên**, mỗi bộ sưu tập còn trống được nạp từ `seed/*.json`. Sau đó dữ liệu sống trong CSDL; sửa file seed không ảnh hưởng nữa.

Nguồn dữ liệu seed:
- Danh sách sản phẩm, ảnh, thương hiệu, đại lý: dự án MASTERTUNE.
- **Giá, tình trạng, thông số theo nhóm, mô tả, video YouTube, vị trí lắp, bảo hành**: mastertune.vn — `node scripts/scrape-mastertune.mjs ../mastertune` → `seed/mastertune-details.json` (ảnh trong phần mô tả không tải về).
- **Danh mục** theo thegioiloasuboto.com: Sub điện (6.5 / 8 / 10 inch, lốp dự phòng — STEG S10 có amply tích hợp), Sub hơi (8 / 10–12 inch), Amply (1 / 2 / 4–6 kênh, tích hợp DSP, bộ xử lý DSP), Combo loa, Hàng thanh lý; thêm nhóm "Loa & phụ kiện" cho loa cánh, mid/treble, phụ kiện. Quy tắc xếp mục nằm ở `leafOf()` trong `scripts/build-seed.mjs`.

Gộp lại: `node scripts/build-seed.mjs ../mastertune`. Trên máy, xoá file tương ứng trong `.data/collections/` để nạp lại seed.

Các mục có nhãn **"Dữ liệu mẫu" / "Bài mẫu"** (1 khuyến mãi, 1 galeri, 1 vinh danh, 1 sự kiện) chỉ để xem bố cục — sửa hoặc xoá trong trang quản trị trước khi chạy thật.

### Giá sản phẩm

- Cài đặt chung → **Hiển thị giá**: *Chỉ đối tác đã đăng nhập mới thấy giá* (mặc định) / *Theo từng sản phẩm* / *Hiện mọi giá* / *Ẩn toàn bộ*.
- **Đăng nhập đối tác**: nút hình người ở góc phải header → `/dai-ly/khu-vuc-rieng` (mật khẩu chung = biến `DEALER_ACCESS_CODE`, không phân biệt hoa thường).
  Đối tác đã đăng nhập thấy mọi giá đã nhập (thẻ sản phẩm, trang chi tiết, combo, ghép hệ thống, so sánh, API `/api/catalog.json`), kèm giá đại lý + tồn kho.
  Khách thường không nhận được giá nào, kể cả trong API. Đổi mật khẩu = sửa biến môi trường rồi khởi động lại; mọi phiên cũ tự hết hạn.
  Nhập sai 8 lần trong 10 phút thì IP bị khoá 10 phút (đăng nhập đúng không bị tính).
- Trong danh sách Sản phẩm: nhập giá, tick **Hiện**, bấm **Lưu** ngay trên dòng.
- Không có giá hoặc không tick → khách thấy "Liên hệ báo giá". Giá đại lý và tồn kho chỉ hiện khi đã đăng nhập khu đại lý.
- 83 sản phẩm có giá lấy từ mastertune.vn và đang bật "Hiện"; các sản phẩm còn lại là "Liên hệ" (giống mastertune.vn).
- "Hàng thanh lý": gắn nhãn **Thanh lý** cho sản phẩm trong trang quản trị.

### Chuyển sang Supabase sau này

Supabase dùng PostgreSQL. Chỉ cần viết thêm một backend trong `src/lib/server/store.ts` (cùng 4 hàm `all / put / remove / replaceAll`, bảng `tg_items` với cột `data jsonb`), chép dữ liệu từ MySQL sang, rồi đổi biến môi trường. Các trang không phải sửa.
Ảnh tải lên nằm trong `UPLOAD_DIR` (`src/lib/server/uploads.ts`) — chuyển sang Supabase Storage cũng chỉ sửa file này.

## Video hero

Hero chiếu **nguyên TVC** của từng sản phẩm, khung 16:9 trọn vẹn — không chữ đè, không phủ tối, không làm mờ.
Hết một TVC thì tự sang TVC kế tiếp. Khung video gọn (tối đa 1280px, vừa màn hình đầu cùng hộp bên dưới). Ngay dưới video là **hộp 4 mục chia đều** — Sub điện · Sub hơi · Amply / DSP · Amply mono — mỗi mục là một video (trường `group` của slide, thanh vàng chạy theo thời lượng). Dưới hộp: nút **Khám phá** (sản phẩm của video đang chiếu), **Tất cả <mục>** (trường `link` của slide) và **Tư vấn lắp đặt** (Zalo). Trước/sau, tạm dừng, bật tiếng hiện khi rê chuột vào video.

File: `public/video/<slug>-hero.mp4` (1920×1080, CRF 23, kèm tiếng nếu TVC có) + ảnh bìa `<slug>-hero.webp`. Bản nhẹ hơn `<slug>-tvc.mp4` (1280×720) dùng ở trang sản phẩm.

```bash
ffmpeg -i "<TVC gốc>.mp4" -vf "scale=1920:-2,fps=30" -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart public/video/<slug>-hero.mp4
ffmpeg -ss 0.6 -i public/video/<slug>-hero.mp4 -frames:v 1 -q:v 85 public/video/<slug>-hero.webp
```

DLS ACW10I dùng file `FINAL DLS ACW10I (sua anh dau).mp4`; chữ "Master Tune" góc trên trái được xoá bằng `delogo=x=86:y=38:w=206:h=52`.
STEG DSP S6 dùng `STEG S6.mp4` (bản bitrate cao). STEG MDSP8 dùng `STEG MDSP8.mp4`; chữ "MASTER TUNE" góc dưới trái được xoá bằng `delogo=x=62:y=1018:w=178:h=32` (đặt trước `scale`). Bản trang sản phẩm `-tvc.mp4`: `scale=1280:-2`, CRF 26. Ảnh bìa lấy ở giây 4,5.
STEG ST10P (sub hơi) dùng `TVC_STEG_ST10P.mp4`. STEG DK500.1 (amply mono) dùng `E:/auto-edit-tiktok/output/STEG DK500.1 16x9.mp4` → `steg-dk500-1-v2-*` (tên mới để trình duyệt khách không giữ bản cũ).
Thứ tự hero: ACW10I (Sub điện) → ST10P (Sub hơi) → DSP S6 (Amply / DSP) → DK500.1 (Amply mono). Slide SA-8W, VS-8 PRO, B8.8 và MDSP8 đang ẩn (`published: false`), bật lại trong /admin/slides nếu cần.
Cũng có thể tải video lên ngay trong /admin/slides.

## Thiết kế

- Ảnh sản phẩm: ảnh tách nền trắng đặt giữa khung nền kem; ảnh chụp có nền (ảnh thư viện, ảnh Abyss…) được `src/scripts/fit-photo.ts` nhận ra theo màu góc/mép và phủ kín khung (lớp `.is-photo`).

- Màu: đen ấm `#0b0907` + vàng đồng (`--gold #d9b26a`, `--gold-grad`). Token trong `src/styles/global.css`.
- Chữ: Be Vietnam Pro (tiêu đề, nội dung — đủ dấu tiếng Việt) + Cormorant Garamond nghiêng (điểm nhấn). Font tự host qua `@fontsource`, không gọi Google Fonts.
- Hero (`src/components/HeroSlider.astro`): chiếu nguyên TVC, chuyển video bằng mờ dần nhẹ; vuốt trên điện thoại, phím ← →; tự dừng khi cuộn khỏi màn hình. Với `prefers-reduced-motion` thì không tự phát.
- Logo trong `src/components/Logo.astro` là **logo chữ tạm**. Có logo chính thức thì thay phần SVG bằng `<img>` và cập nhật `public/favicon.svg`.

## Deploy lên Hostinger (gói Business / Cloud — Node.js Web App)

1. **Đưa code lên GitHub** (repo riêng tư):
   ```bash
   git add -A && git commit -m "thegioisuboto website"
   git remote add origin https://github.com/<tài-khoản>/thegioisuboto-web.git
   git push -u origin main
   ```
2. **Tạo CSDL MySQL**: hPanel → Databases → MySQL Databases → tạo database + user. Ghi lại tên DB, user, mật khẩu. Host thường là `localhost`.
3. **Tạo Node.js app**: hPanel → Websites → thêm website loại **Node.js Web App** → kết nối GitHub, chọn repo và nhánh `main`.
   - Node.js: **20 hoặc 22**
   - Install: `npm install` · Build: `npm run build` · Start: `npm start` (file chạy: `dist/server/entry.mjs`)
4. **Biến môi trường** (trong phần Environment variables của app):

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | `mysql://USER:MAT_KHAU@localhost:3306/TEN_DB` (ký tự đặc biệt trong mật khẩu phải mã hoá URL, ví dụ `@` → `%40`) |
   | `UPLOAD_DIR` | thư mục **ngoài** thư mục code, ví dụ `/home/u123456789/tgsb-uploads` |
   | `ADMIN_PASSWORD` | mật khẩu dài, khác mật khẩu khác của bạn |
   | `SESSION_SECRET` | chuỗi ngẫu nhiên: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
   | `DEALER_ACCESS_CODE` | mật khẩu chung để đối tác/đại lý đăng nhập xem giá |
   | `HOST` | `0.0.0.0` (nếu app không nhận kết nối) |

   `PORT` do Hostinger tự đặt — adapter Node của Astro tự đọc.
5. **Deploy**. Lần truy cập đầu tiên, website tự tạo bảng `tg_items` trong MySQL và nạp dữ liệu từ `seed/`.
6. Vào `https://<tên-miền>/admin`, đăng nhập bằng `ADMIN_PASSWORD`, cập nhật hotline/Zalo/địa chỉ ở **Cài đặt chung**, xoá các mục mẫu, nhập giá.
7. Gắn tên miền và bật SSL trong hPanel. **Thêm tên miền đó vào `security.allowedDomains` trong `astro.config.mjs`** (đã có sẵn `thegioisuboto.vn`, `*.hostingersite.com`, `*.trycloudflare.com`). Thiếu bước này thì các form (đăng nhập quản trị, khu đại lý) báo "Cross-site POST form submissions are forbidden".

### Gửi link xem thử cho khách (chưa deploy)

Chạy bản build trên máy rồi mở đường hầm Cloudflare (cần `cloudflared`):

```bash
npm run build && npm start                       # cổng 4321, hoặc đặt PORT=4410
cloudflared tunnel --url http://localhost:4321   # in ra https://<tên-ngẫu-nhiên>.trycloudflare.com
```

Link chỉ sống khi máy bật và hai lệnh trên còn chạy; mỗi lần mở lại đường hầm sẽ ra link mới.

Mỗi lần `git push` lên `main`, Hostinger build lại (nếu bật auto-deploy). Dữ liệu trong MySQL và ảnh trong `UPLOAD_DIR` không bị ảnh hưởng.

## Bảo mật

- `/admin/*` bị chặn ở `src/middleware.ts` nếu chưa đăng nhập; cookie ký HMAC, đổi `ADMIN_PASSWORD` là mọi phiên cũ hết hạn; giới hạn số lần nhập sai theo IP.
- Form POST từ tên miền khác bị Astro chặn (`security.checkOrigin`).
- File tải lên: chỉ nhận ảnh/video/PDF (công khai) và PDF/XLSX/DOCX/ZIP (tài liệu đại lý, chỉ tải khi đã đăng nhập khu đại lý); chặn đường dẫn `..`.
- Nội dung bài viết được escape HTML; chỉ hỗ trợ `##`, `-`, `**đậm**`.
