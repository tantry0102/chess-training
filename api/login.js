import bcrypt from 'bcryptjs';
import { getDb, newToken, hashToken, sendDbError } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'API is running. Use POST to log in.' });

  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');

  if (name.length < 1 || name.length > 20) return res.status(400).json({ error: 'Name must be 1–20 characters.' });
  if (password.length < 4 || password.length > 72) return res.status(400).json({ error: 'Password must be 4–72 characters.' });

  try {
    const db = await getDb();
    const key = name.toLowerCase();
    let displayName = name, isNew = true;

    // Nama belum terdaftar → daftarkan otomatis
    const hash = await bcrypt.hash(password, 10);
    const inserted = await db`
      INSERT INTO players (name_key, name, password_hash)
      VALUES (${key}, ${name}, ${hash})
      ON CONFLICT (name_key) DO NOTHING
      RETURNING name`;

    if (!inserted.length) {
      // Nama sudah ada → cocokkan password
      const rows = await db`SELECT name, password_hash FROM players WHERE name_key = ${key}`;
      const ok = await bcrypt.compare(password, rows[0].password_hash);
      if (!ok) return res.status(401).json({ error: 'Wrong password for this name.' });
      displayName = rows[0].name; isNew = false;
    }

    // Token sesi: dipakai untuk menyimpan hasil game tanpa mengirim password lagi
    const token = newToken();
    await db`UPDATE players SET session_hash = ${hashToken(token)} WHERE name_key = ${key}`;

    return res.status(200).json({ ok: true, name: displayName, isNew, token });
  } catch (err) {
    return sendDbError(res, err);
  }
}
