// Tệp lịch .ics cho một sự kiện: mở trên điện thoại để thêm vào ứng dụng Lịch.
import type { APIRoute } from 'astro';
import { getEvents, getSite } from '../../lib/catalog';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`);

export const GET: APIRoute = async ({ params }) => {
  const [events, site] = await Promise.all([getEvents(), getSite()]);
  const e = events.find((x) => x.id === params.id);
  if (!e) return new Response('Không tìm thấy sự kiện', { status: 404 });
  const d = e.date.replaceAll('-', '');
  const [h, m] = (e.time || '09:00').split(':');
  const start = `${d}T${h.padStart(2, '0')}${(m ?? '00').padStart(2, '0')}00`;
  const endH = String(Math.min(23, Number(h) + 2)).padStart(2, '0');
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${site.name}//su-kien//VI`, 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${e.id}@${site.name}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Ho_Chi_Minh:${start}`, `DTEND;TZID=Asia/Ho_Chi_Minh:${d}T${endH}${(m ?? '00').padStart(2, '0')}00`,
    `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.place)}`, `DESCRIPTION:${esc(e.description)}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="${e.id}.ics"` } });
};
