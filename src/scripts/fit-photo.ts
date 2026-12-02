// Ảnh sản phẩm có hai loại:
//  - ảnh tách nền trắng (đa số): đặt giữa khung nền kem, chừa lề, hoà màu (multiply) — giữ nguyên;
//  - ảnh chụp có nền (tối, phòng, xe…): nếu để như trên sẽ thành một ô chữ nhật lọt thỏm giữa khung.
// Ảnh chụp được nhận ra bằng màu ở các góc/mép (không trắng, không trong suốt) và gắn lớp .is-photo
// để phủ kín khung (object-fit: cover, không lề). Chạy cho cả ảnh tải sau và ảnh do script vẽ ra.

const SELECTOR = [
  '.well > img',
  '.thumb:not(.vthumb) > img',
  '.cat-img > img',
  '.cmp .img > img',
  '.prow > img',
  '.builder .line > img',
  '.items img',
].join(',');

const N = 48; // mẫu 48×48: đủ mịn để mép sản phẩm không lẫn vào góc ảnh tách nền
let ctx: CanvasRenderingContext2D | null = null;

function isPhoto(img: HTMLImageElement): boolean {
  if (!ctx) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    ctx = c.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) return false;
  ctx.clearRect(0, 0, N, N);
  ctx.drawImage(img, 0, 0, N, N);
  const d = ctx.getImageData(0, 0, N, N).data;
  const at = (x: number, y: number) => {
    const k = (y * N + x) * 4;
    if (d[k + 3] < 40) return 255; // trong suốt = như nền trắng
    return (d[k] + d[k + 1] + d[k + 2]) / 3;
  };
  const m = N - 1, h = N >> 1;
  const edge = [at(0, 0), at(m, 0), at(0, m), at(m, m), at(h, 0), at(h, m), at(0, h), at(m, h)];
  // ảnh tách nền: mọi góc/mép gần trắng; ảnh chụp: nhiều điểm mép tối, trong đó có ít nhất một góc
  return edge.filter((v) => v < 200).length >= 3 && edge.slice(0, 4).some((v) => v < 200);
}

function check(img: HTMLImageElement) {
  if (!img.naturalWidth) return;
  try {
    img.classList.toggle('is-photo', isPhoto(img));
  } catch {
    /* ảnh khác nguồn không đọc được điểm ảnh: giữ nguyên */
  }
}

function watch(img: HTMLImageElement) {
  if (img.dataset.fit) return;
  img.dataset.fit = '1';
  img.addEventListener('load', () => check(img)); // cả khi đổi src (ảnh chính trang sản phẩm)
  if (img.complete) check(img);
}

export function initFitPhoto() {
  document.querySelectorAll<HTMLImageElement>(SELECTOR).forEach(watch);
  new MutationObserver((list) => {
    for (const r of list) for (const n of r.addedNodes) {
      if (!(n instanceof Element)) continue;
      if (n.matches?.(SELECTOR)) watch(n as HTMLImageElement);
      n.querySelectorAll?.<HTMLImageElement>(SELECTOR).forEach(watch);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
