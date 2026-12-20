'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Skeleton } from '@/components/ui';

function Board({ rows }) {
  const top = Math.max(1, ...rows.map((r) => r.pts));
  return rows.map((b, i) => (
    <div key={b.name} className="row" style={{ padding: '10px 0', borderTop: i ? '1px solid var(--line)' : 'none' }}>
      <b style={{ width: 24, fontFamily: 'var(--display)', fontSize: 20 }} className="muted">{i + 1}</b>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><span style={{ fontWeight: b.you ? 800 : 600 }}>{b.name}{b.you ? ' (you)' : ''}</span><b style={{ fontFamily: 'var(--display)', fontSize: 18 }}>{b.pts} pts</b></div>
        <div className="meter" style={{ margin: '6px 0' }}><div style={{ width: `${Math.max(3, (b.pts / top) * 100)}%`, background: b.you ? 'var(--blue)' : 'var(--mid)' }} /></div>
        <div className="tiny muted">{b.n} match{b.n === 1 ? '' : 'es'}{b.model ? ' · result only, 1 point each' : ` · ${b.exact} exact score${b.exact === 1 ? '' : 's'}`}</div>
      </div>
    </div>
  ));
}

export default function ExpertsPage() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/api/stats').then(setD).catch(() => setD({ board: [], weekBoard: [] })); }, []);
  if (!d) return <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}><Skeleton h={300} /></div>;
  const you = d.weekBoard?.find((r) => r.you);
  const bestOther = d.weekBoard?.filter((r) => !r.you && r.n > 0).sort((a, b) => b.pts - a.pts)[0];

  return (
    <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}>
      <div>
        <div className="eyebrow">You vs Experts</div>
        <h1 className="h1" style={{ marginTop: 4 }}>Who calls it better?</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>Everyone is scored only on the matches you predicted: exact score +3, right result +1.</p>
      </div>

      <section className="card" style={{ background: 'var(--blue)', color: 'var(--blue-ink)', border: 'none' }}>
        <div className="card-title" style={{ opacity: 0.85 }}>This week</div>
        <div style={{ fontFamily: 'var(--display)', fontWeight: 900, fontSize: 30, lineHeight: 1.1, marginTop: 6 }}>
          {you?.n ? `${you.pts} points from ${you.n} match${you.n === 1 ? '' : 'es'}` : 'No results yet this week'}
        </div>
        {you?.n > 0 && bestOther && (
          <div style={{ marginTop: 6, fontWeight: 600 }}>
            {you.pts > bestOther.pts ? `${you.pts - bestOther.pts} more than ${bestOther.name}, the best expert.`
              : you.pts === bestOther.pts ? `Level with ${bestOther.name}.`
              : `${bestOther.pts - you.pts} behind ${bestOther.name}.`}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-h"><h2 className="card-title">Season table</h2></div>
        {d.board.length > 1 ? <Board rows={d.board} /> : <p className="small muted" style={{ margin: 0 }}>Make calls, add expert calls on the match pages, and the table fills in after full time.</p>}
      </section>
    </div>
  );
}
