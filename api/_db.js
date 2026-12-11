// File berawalan _ tidak dijadikan alamat API oleh Vercel, hanya dipakai bersama.
import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';

let sql = null, ready = null;

export async function getDb() {
  if (!process.env.DATABASE_URL) throw new Error('NO_DB_URL');
  if (!sql) sql = neon(process.env.DATABASE_URL);
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS players (
        name_key      TEXT PRIMARY KEY,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at    TIMESTAMPTZ DEFAULT now()
      )`;
      await sql`ALTER TABLE players ADD COLUMN IF NOT EXISTS session_hash TEXT`;
      await sql`CREATE TABLE IF NOT EXISTS games (
        id           SERIAL PRIMARY KEY,
        name_key     TEXT NOT NULL REFERENCES players(name_key),
        result       TEXT NOT NULL,
        reason       TEXT,
        color        TEXT NOT NULL,
        level        TEXT NOT NULL,
        my_time_left INT  NOT NULL,
        ai_time_left INT  NOT NULL,
        time_used    INT  NOT NULL,
        moves        INT  NOT NULL,
        played_at    TIMESTAMPTZ DEFAULT now()
      )`;
    })().catch(e => { ready = null; throw e; });
  }
  await ready;
  return sql;
}

export const hashToken = t => crypto.createHash('sha256').update(t).digest('hex');
export const newToken = () => crypto.randomBytes(32).toString('hex');

export function sendDbError(res, err) {
  console.error(err);
  if (err.message === 'NO_DB_URL') return res.status(500).json({ error: 'Database not connected (DATABASE_URL missing).' });
  return res.status(500).json({ error: 'Database error. Please try again.' });
}

