'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FINISHED, LIVE, VOID, fmtTime, fmtDate, countdownText } from '@/lib/client';

export function Logo({ src, alt, size = 34, className = 'logo' }) {
  if (!src) return <span className={className} style={{ width: size, height: size, borderRadius: 999, background: 'var(--soft)' }} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt || ''} width={size} height={size} className={className} loading="lazy" />;
}

export function TeamLink({ team, right = false }) {
  return (
    <Link href={`/team/${team.id}`} className={`team${right ? ' right' : ''}`} title={`${team.name}: last 5 matches`}>
      {!right && <Logo src={team.logo} alt="" />}
      <span>{team.name}</span>
      {right && <Logo src={team.logo} alt="" />}
    </Link>
  );
}

export function StatusPill({ f }) {
  if (LIVE.includes(f.status)) return <span className="pill pill-live">LIVE {f.elapsed ? `${f.elapsed}'` : ''}</span>;
  if (FINISHED.includes(f.status)) return <span className="pill pill-dark">FT</span>;
  if (VOID.includes(f.status)) return <span className="pill pill-soft">{f.statusLong || f.status}</span>;
  return <span className="pill pill-soft">{fmtTime(f.ts)}</span>;
}

export function ScoreOrTime({ f }) {
  const show = f.goals?.home != null && (LIVE.includes(f.status) || FINISHED.includes(f.status));
  return <div className="score">{show ? `${f.goals.home} – ${f.goals.away}` : fmtTime(f.ts)}</div>;
}

export function useTick(ms = 30000) {
  const [, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

export function Countdown({ ts }) {
  useTick(30000);
  const t = countdownText(ts);
  return <>{t ? `Locks in ${t}` : 'Locked at kick-off'}</>;
}

export function Skeleton({ h = 80 }) {
  return <div className="skeleton" style={{ height: h }} aria-hidden="true" />;
}

export function ApiNotice({ error }) {
  if (!error) return null;
  if (error === 'NO_API_KEY') {
    return (
      <div className="notice">
        <b>Football data is not connected yet.</b> Add your API-Football key in Vercel → Project Settings → Environment Variables as <code>API_FOOTBALL_KEY</code>, then redeploy.
      </div>
    );
  }
  return <div className="notice">{error}</div>;
}

export function FormDot({ r }) {
  if (!r) return <span className="form-dot" style={{ background: 'var(--mid)' }}>–</span>;
  return <span className={`form-dot ${r}`} aria-label={r === 'W' ? 'Win' : r === 'L' ? 'Loss' : 'Draw'}>{r}</span>;
}

export function MiniFixture({ f, teamId }) {
  const opp = f.home.id === teamId ? f.away : f.home;
  const homeSide = f.home.id === teamId;
  const fin = FINISHED.includes(f.status);
  let r = null;
  if (fin) {
    const mine = homeSide ? f.goals.home : f.goals.away;
    const theirs = homeSide ? f.goals.away : f.goals.home;
    r = mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
  }
  return (
    <Link href={`/match/${f.id}`} className="list-row">
      <FormDot r={r} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {homeSide ? 'vs' : '@'} {opp.name}
        </div>
        <div className="tiny muted">{fmtDate(f.ts)} · {f.league.name}</div>
      </div>
      <b style={{ fontFamily: 'var(--display)', fontSize: 18 }}>
        {fin ? `${f.goals.home}–${f.goals.away}` : f.status}
      </b>
    </Link>
  );
}
