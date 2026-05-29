import { getDb } from '../db/schema';

const TOKEN_ROW_ID = 1;

function getTodayExpiry(): number {
  // Kite tokens expire at 6 AM IST = 00:30 UTC
  const now = new Date();
  const expiry = new Date();
  expiry.setUTCHours(0, 30, 0, 0);

  if (now >= expiry) {
    expiry.setUTCDate(expiry.getUTCDate() + 1);
  }

  return Math.floor(expiry.getTime() / 1000);
}

export function saveToken(accessToken: string): void {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = getTodayExpiry();

  db.prepare(`
    INSERT INTO tokens (id, access_token, created_at, expires_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      access_token = excluded.access_token,
      created_at   = excluded.created_at,
      expires_at   = excluded.expires_at
  `).run(TOKEN_ROW_ID, accessToken, now, expiresAt);

  db.prepare(`
    INSERT INTO auth_log (logged_in_at, token_expires_at, status)
    VALUES (?, ?, ?)
  `).run(now, expiresAt, 'SUCCESS');

  console.log(`[token] Saved. Expires at ${new Date(expiresAt * 1000).toISOString()}`);
}

export function getValidToken(): string | null {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);

  const row = db.prepare(
    'SELECT * FROM tokens WHERE id = ?'
  ).get(TOKEN_ROW_ID) as { access_token: string; expires_at: number } | undefined;

  if (!row) return null;
  if (now >= row.expires_at) return null;

  return row.access_token;
}

export function isTokenValid(): boolean {
  return getValidToken() !== null;
}