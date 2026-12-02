// Địa chỉ cũ → Combo loa
import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ redirect }) => redirect('/combo-loa', 301);
