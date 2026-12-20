'use client';

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store'
  });
  if (res.status === 401 && !path.startsWith('/api/auth/login')) {
    if (typeof window !== 'undefined' && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/signup')) {
      location.href = '/login';
    }
    throw new Error('Please log in');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const TZ = 'Asia/Dhaka';

export function fmtTime(ts) {
  return new Date(ts * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
}

export function fmtDate(ts, opts = { day: 'numeric', month: 'short' }) {
  return new Date(ts * 1000).toLocaleDateString('en-GB', { ...opts, timeZone: TZ });
}

export function dhakaDate(offset = 0) {
  return new Date(Date.now() + offset * 86400e3).toLocaleDateString('en-CA', { timeZone: TZ });
}

export const FINISHED = ['FT', 'AET', 'PEN'];
export const LIVE = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP'];
export const VOID = ['PST', 'CANC', 'ABD', 'AWD', 'WO'];

export function resultFor(teamId, f) {
  if (f.goals.home == null || !FINISHED.includes(f.status)) return null;
  const mine = f.home.id === teamId ? f.goals.home : f.goals.away;
  const theirs = f.home.id === teamId ? f.goals.away : f.goals.home;
  return mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
}

export function countdownText(ts) {
  const left = ts - Date.now() / 1000;
  if (left <= 0) return null;
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  return `${h}h ${m}m`;
}
