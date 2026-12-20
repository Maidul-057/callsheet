import { getSession, json, unauthorized } from '@/lib/auth';
import { getTeam, getLastFive, getNextFixtures } from '@/lib/football';

export async function GET(req, { params }) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { id } = await params;
  const tid = Number(id);
  if (!tid) return json({ error: 'Bad team id' }, 400);
  try {
    const [team, last, next] = await Promise.all([
      getTeam(tid), getLastFive(tid), getNextFixtures(tid).catch(() => [])
    ]);
    if (!team) return json({ error: 'Team not found' }, 404);
    return json({ team, last, next });
  } catch (e) {
    return json({ error: e.code === 'NO_API_KEY' ? 'NO_API_KEY' : 'Could not load this team.' }, 503);
  }
}
