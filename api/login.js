import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

const sql = neon(process.env.DATABASE_URL);

// Buat tabel sekali saja per instance server
const ready = sql`
  CREATE TABLE IF NOT EXISTS players (
    name_key      TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ DEFAULT now()
  )`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');

  if (name.length < 1 || name.length > 20) return res.status(400).json({ error: 'Name must be 1–20 characters.' });
  if (password.length < 4 || password.length > 72) return res.status(400).json({ error: 'Password must be 4–72 characters.' });

  try {
    await ready;
    const key = name.toLowerCase();

    // Nama belum terdaftar → daftarkan otomatis
    const hash = await bcrypt.hash(password, 10);
    const inserted = await sql`
      INSERT INTO players (name_key, name, password_hash)
      VALUES (${key}, ${name}, ${hash})
      ON CONFLICT (name_key) DO NOTHING
      RETURNING name`;
    if (inserted.length) return res.status(200).json({ ok: true, name, isNew: true });

    // Nama sudah ada → cocokkan password
    const rows = await sql`SELECT name, password_hash FROM players WHERE name_key = ${key}`;
    const ok = await bcrypt.compare(password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong password for this name.' });

    return res.status(200).json({ ok: true, name: rows[0].name, isNew: false });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
}

