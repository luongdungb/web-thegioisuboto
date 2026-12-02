// Lớp lưu trữ duy nhất của website. Mọi trang và trang quản trị chỉ đọc/ghi qua đây.
//
// Mỗi "bộ sưu tập" (products, posts, dealers…) là danh sách bản ghi JSON có `id`.
// - Có DATABASE_URL  → MySQL, một bảng `tg_items(collection, id, data JSON, sort)`.
// - Không có         → file JSON trong DATA_DIR (mặc định .data/), để chạy thử trên máy.
// Lần đầu một bộ sưu tập chưa từng có dữ liệu, nó được nạp từ seed/<tên>.json.
//
// Chuyển sang Supabase/Postgres sau này: viết thêm một backend cùng 4 hàm bên dưới
// (bảng tương tự, cột data kiểu jsonb) rồi chép dữ liệu — phần còn lại của website không phải sửa.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DATABASE_URL, DATA_DIR } from 'astro:env/server';

export type Doc = { id: string; sort?: number; [k: string]: unknown };

interface Backend {
  all(col: string): Promise<Doc[] | null>; // null = bộ sưu tập chưa từng được khởi tạo
  put(col: string, doc: Doc): Promise<void>;
  remove(col: string, id: string): Promise<void>;
  replaceAll(col: string, docs: Doc[]): Promise<void>;
}

const SEED_DIR = resolve(process.cwd(), 'seed');

async function readSeed(col: string): Promise<Doc[]> {
  const f = join(SEED_DIR, `${col}.json`);
  if (!existsSync(f)) return [];
  return JSON.parse(await readFile(f, 'utf8')) as Doc[];
}

// ---------- File backend (máy cá nhân) ----------
function fileBackend(): Backend {
  const dir = resolve(process.cwd(), DATA_DIR || '.data', 'collections');
  const path = (col: string) => join(dir, `${col}.json`);
  const load = async (col: string) => (existsSync(path(col)) ? (JSON.parse(await readFile(path(col), 'utf8')) as Doc[]) : null);
  const save = async (col: string, docs: Doc[]) => {
    await mkdir(dir, { recursive: true });
    const tmp = `${path(col)}.tmp`;
    await writeFile(tmp, JSON.stringify(docs, null, 1));
    await rename(tmp, path(col)); // ghi nguyên khối, không để file dở dang
  };
  return {
    all: load,
    async put(col, doc) {
      const docs = (await load(col)) ?? [];
      const i = docs.findIndex((d) => d.id === doc.id);
      if (i >= 0) docs[i] = doc; else docs.push(doc);
      await save(col, docs);
    },
    async remove(col, id) {
      await save(col, ((await load(col)) ?? []).filter((d) => d.id !== id));
    },
    replaceAll: save,
  };
}

// ---------- MySQL backend (Hostinger) ----------
function mysqlBackend(url: string): Backend {
  type Pool = import('mysql2/promise').Pool;
  let pool: Promise<Pool> | null = null;
  const getPool = () =>
    (pool ??= (async () => {
      const mysql = await import('mysql2/promise');
      const p = mysql.createPool({ uri: url, connectionLimit: 5, charset: 'utf8mb4', dateStrings: true });
      await p.query(`CREATE TABLE IF NOT EXISTS tg_items (
        collection VARCHAR(40) NOT NULL,
        id VARCHAR(191) NOT NULL,
        data JSON NOT NULL,
        sort INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      // ghi nhớ bộ sưu tập nào đã khởi tạo, để xoá hết bản ghi không làm seed nạp lại
      await p.query(`CREATE TABLE IF NOT EXISTS tg_collections (
        name VARCHAR(40) NOT NULL PRIMARY KEY,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      return p;
    })());
  const parse = (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v) as Doc;
  const upsertSql = 'INSERT INTO tg_items (collection, id, data, sort) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), sort = VALUES(sort)';
  return {
    async all(col) {
      const p = await getPool();
      const [known] = await p.query('SELECT name FROM tg_collections WHERE name = ?', [col]);
      if ((known as unknown[]).length === 0) return null;
      const [rows] = await p.query('SELECT data FROM tg_items WHERE collection = ? ORDER BY sort, id', [col]);
      return (rows as { data: unknown }[]).map((r) => parse(r.data));
    },
    async put(col, doc) {
      const p = await getPool();
      await p.query('INSERT IGNORE INTO tg_collections (name) VALUES (?)', [col]);
      await p.query(upsertSql, [col, doc.id, JSON.stringify(doc), Number(doc.sort ?? 0)]);
    },
    async remove(col, id) {
      const p = await getPool();
      await p.query('DELETE FROM tg_items WHERE collection = ? AND id = ?', [col, id]);
    },
    async replaceAll(col, docs) {
      const p = await getPool();
      const c = await p.getConnection();
      try {
        await c.beginTransaction();
        await c.query('INSERT IGNORE INTO tg_collections (name) VALUES (?)', [col]);
        await c.query('DELETE FROM tg_items WHERE collection = ?', [col]);
        for (const d of docs) await c.query(upsertSql, [col, d.id, JSON.stringify(d), Number(d.sort ?? 0)]);
        await c.commit();
      } catch (e) {
        await c.rollback();
        throw e;
      } finally {
        c.release();
      }
    },
  };
}

const backend: Backend = DATABASE_URL ? mysqlBackend(DATABASE_URL) : fileBackend();
export const backendName = DATABASE_URL ? 'MySQL' : 'File JSON (.data/)';

// ---------- Bộ nhớ đệm ----------
// Website chạy một tiến trình Node; ghi qua store sẽ xoá đệm ngay. TTL ngắn phòng khi sửa thẳng trong CSDL.
const TTL = 60_000;
const cache = new Map<string, { at: number; docs: Promise<Doc[]> }>();

const bySort = (a: Doc, b: Doc) => (Number(a.sort ?? 0) - Number(b.sort ?? 0)) || String(a.id).localeCompare(String(b.id));

async function loadCol(col: string): Promise<Doc[]> {
  const docs = await backend.all(col);
  if (docs) return docs.sort(bySort);
  const seed = await readSeed(col);
  await backend.replaceAll(col, seed);
  return seed.sort(bySort);
}

export function list<T = Doc>(col: string): Promise<T[]> {
  const hit = cache.get(col);
  if (hit && Date.now() - hit.at < TTL) return hit.docs as Promise<T[]>;
  const docs = loadCol(col);
  cache.set(col, { at: Date.now(), docs });
  docs.catch(() => cache.delete(col));
  return docs as Promise<T[]>;
}

export async function get<T = Doc>(col: string, id: string): Promise<T | undefined> {
  return (await list<Doc>(col)).find((d) => d.id === id) as T | undefined;
}

export async function put(col: string, doc: Doc) {
  await list(col); // bảo đảm đã khởi tạo (nạp seed) trước khi ghi
  await backend.put(col, doc);
  cache.delete(col);
}

export async function remove(col: string, id: string) {
  await list(col);
  await backend.remove(col, id);
  cache.delete(col);
}

export async function replaceAll(col: string, docs: Doc[]) {
  await backend.replaceAll(col, docs);
  cache.delete(col);
}
