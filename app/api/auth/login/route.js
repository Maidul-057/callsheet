import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { createSession, json } from '@/lib/auth';

export async function POST(req) {
  const { email, password } = await req.json().catch(() => ({}));
  const db = await getDb();
  const user = await db.collection('users').findOne({ email: String(email || '').trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.hash))) {
    return json({ error: 'Wrong email or password.' }, 401);
  }
  await createSession(user);
  return json({ ok: true });
}
