import webpush from 'web-push';
import { getDb } from './db';

let ready = false;
function setup() {
  if (ready) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails('mailto:' + (process.env.VAPID_EMAIL || 'admin@example.com'), pub, priv);
  ready = true;
  return true;
}

export async function pushToUser(userId, payload) {
  if (!setup()) return 0;
  const db = await getDb();
  const subs = await db.collection('pushsubs').find({ userId }).toArray();
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification(s.subscription, JSON.stringify(payload));
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await db.collection('pushsubs').deleteOne({ _id: s._id });
      }
    }
  }
  return sent;
}
