import { getDb, hashToken, sendDbError } from './_db.js';

const LEVELS = ['easy', 'medium', 'hard', 'master'];
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });

  const b = req.body || {};
  const token = String(b.token || '');
  const reason = String(b.reason || '').slice(0, 60);

  if (!token) return res.status(401).json({ error: 'Not logged in.' });
  if (!['win', 'loss', 'draw'].includes(b.result)) return res.status(400).json({ error: 'Invalid result.' });
  if (!['w', 'b'].includes(b.color)) return res.status(400).json({ error: 'Invalid color.' });
  if (!LEVELS.includes(b.level)) return res.status(400).json({ error: 'Invalid level.' });
  if (!int(b.myTimeLeft, 0, 600) || !int(b.aiTimeLeft, 0, 600) || !int(b.moves, 0, 2000))
    return res.status(400).json({ error: 'Invalid numbers.' });

  try {
    const db = await getDb();
    const who = await db`SELECT name_key FROM players WHERE session_hash = ${hashToken(token)}`;
    if (!who.length) return res.status(401).json({ error: 'Session expired. Please log in again.' });

    await db`
      INSERT INTO games (name_key, result, reason, color, level, my_time_left, ai_time_left, time_used, moves)
      VALUES (${who[0].name_key}, ${b.result}, ${reason}, ${b.color}, ${b.level},
              ${b.myTimeLeft}, ${b.aiTimeLeft}, ${600 - b.myTimeLeft}, ${b.moves})`;

    return res.status(200).json({ ok: true });
  } catch (err) {
    return sendDbError(res, err);
  }
}

