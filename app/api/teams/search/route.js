import { getSession, json, unauthorized } from '@/lib/auth';
import { searchTeams } from '@/lib/football';

export async function GET(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (q.length < 3) return json({ results: [] });
  try {
    return json({ results: await searchTeams(q.replace(/[^\p{L}\p{N} ]/gu, '')) });
  } catch (e) {
    return json({ error: e.code === 'NO_API_KEY' ? 'Football data key is not set yet.' : 'Search failed, try again.' }, 503);
  }
}
