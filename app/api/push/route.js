import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { subscription } = await req.json().catch(() => ({}));
  if (!subscription?.endpoint || !/^https:\/\//.test(subscription.endpoint)) return json({ error: 'Bad subscription' }, 400);
  const db = await getDb();
  await db.collection('pushsubs').updateOne(
    { endpoint: subscription.endpoint },
    { $set: { endpoint: subscription.endpoint, subscription, userId: s.uid, updatedAt: new Date() } },
    { upsert: true }
  );
  return json({ ok: true });
}

export async function GET() {
  const s = await getSession();
  if (!s) return unauthorized();
  const db = await getDb();
  const n = await db.collection('pushsubs').countDocuments({ userId: s.uid });
  return json({ devices: n, publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null });
}
