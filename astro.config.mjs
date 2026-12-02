// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

// Toàn bộ trang render trên máy chủ Node vì nội dung (sản phẩm, giá, bài viết) sửa được trong trang quản trị.
export default defineConfig({
  site: 'https://thegioisuboto.vn',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  security: {
    checkOrigin: true,
    // Website chạy sau proxy (Hostinger, Cloudflare Tunnel) nhận https ở ngoài nhưng http ở trong.
    // Chỉ tin X-Forwarded-Host/Proto với các tên miền dưới đây — THÊM TÊN MIỀN THẬT khi gắn domain.
    allowedDomains: [
      { hostname: 'thegioisuboto.vn' },
      { hostname: '**.thegioisuboto.vn' },
      { hostname: '**.hostingersite.com' },
      { hostname: '**.trycloudflare.com', protocol: 'https' },
    ],
  },
  build: { inlineStylesheets: 'auto' },
  env: {
    schema: {
      // mysql://user:pass@host:3306/dbname — để trống thì dùng file JSON trong DATA_DIR (chỉ nên dùng khi chạy thử trên máy)
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      DATA_DIR: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Thư mục lưu ảnh tải lên từ trang quản trị. Trên Hostinger đặt NGOÀI thư mục code để deploy lại không mất ảnh.
      UPLOAD_DIR: envField.string({ context: 'server', access: 'secret', optional: true }),
      ADMIN_PASSWORD: envField.string({ context: 'server', access: 'secret', optional: true }),
      DEALER_ACCESS_CODE: envField.string({ context: 'server', access: 'secret', optional: true }),
      SESSION_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
