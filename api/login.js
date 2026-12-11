import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

let sql = null, ready = null;

// Sambung ke database & buat tabel (sekali per instance server)
async function getDb() {
  if (!process.env.DATABASE_URL) throw new Error('NO_DB_URL');
  if (!sql) sql = neon(process.env.DATABASE_URL);
  if (!ready) {
    ready = sql`
      CREATE TABLE IF NOT EXISTS players (
        name_key      TEXT PRIMARY KEY,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at    TIMESTAMPTZ DEFAULT now()
      )`.catch(e => { ready = null; throw e; });
  }
  await ready;
  return sql;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'API is running. Use POST to log in.' });

  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');

  if (name.length < 1 || name.length > 20) return res.status(400).json({ error: 'Name must be 1–20 characters.' });
  if (password.length < 4 || password.length > 72) return res.status(400).json({ error: 'Password must be 4–72 characters.' });

  try {
    const db = await getDb();
    const key = name.toLowerCase();

    // Nama belum terdaftar → daftarkan otomatis
    const hash = await bcrypt.hash(password, 10);
    const inserted = await db`
      INSERT INTO players (name_key, name, password_hash)
      VALUES (${key}, ${name}, ${hash})
      ON CONFLICT (name_key) DO NOTHING
      RETURNING name`;
    if (inserted.length) return res.status(200).json({ ok: true, name, isNew: true });

    // Nama sudah ada → cocokkan password
    const rows = await db`SELECT name, password_hash FROM players WHERE name_key = ${key}`;
    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong password for this name.' });

    return res.status(200).json({ ok: true, name: rows[0].name, isNew: false });
  } catch (err) {
    console.error(err);
    if (err.message === 'NO_DB_URL') return res.status(500).json({ error: 'Database not connected (DATABASE_URL missing).' });
    return res.status(500).json({ error: 'Database error. Please try again.' });
  }
}
