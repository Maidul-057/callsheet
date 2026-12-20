import { getDb } from './db';

const BASE = 'https://v3.football.api-sports.io';

// Calls API-Football and keeps the answer in MongoDB so the free plan
// (100 requests a day) is enough. ttl is in seconds; ttlFn can pick a
// ttl from the data (for example longer once a match is finished).
export async function apiGet(path, params = {}, ttl = 3600, ttlFn = null) {
  const db = await getDb();
  const qs = new URLSearchParams(params).toString();
  const key = path + (qs ? '?' + qs : '');
  const cached = await db.collection('cache').findOne({ key });
  const now = Date.now();
  if (cached && cached.expiresAt > now) return cached.data;

  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) {
    if (cached) return cached.data;
    const err = new Error('API_FOOTBALL_KEY is not set yet');
    err.code = 'NO_API_KEY';
    throw err;
  }

  try {
    const res = await fetch(BASE + key, {
      headers: { 'x-apisports-key': apiKey },
      cache: 'no-store'
    });
    const body = await res.json();
    const errors = body.errors;
    const hasErrors = errors && (Array.isArray(errors) ? errors.length > 0 : Object.keys(errors).length > 0);
    if (!res.ok || hasErrors) {
      if (cached) return cached.data;
      const err = new Error('Football data error: ' + JSON.stringify(errors || res.status));
      err.code = 'API_ERROR';
      throw err;
    }
    const data = body.response;
    const useTtl = ttlFn ? ttlFn(data) : ttl;
    await db.collection('cache').updateOne(
      { key },
      { $set: { key, data, expiresAt: now + useTtl * 1000, purgeAt: new Date(now + useTtl * 1000 + 14 * 86400e3) } },
      { upsert: true }
    );
    return data;
  } catch (e) {
    if (cached) return cached.data;
    throw e;
  }
}
