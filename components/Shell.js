'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

const LINKS = [
  ['/', 'Today'],
  ['/teams', 'My Teams'],
  ['/experts', 'You vs Experts'],
  ['/stats', 'Stats'],
  ['/league', 'Friends League']
];
const SHORT = { '/': 'Today', '/teams': 'Teams', '/experts': 'Experts', '/stats': 'Stats', '/league': 'League' };

export default function Shell({ children }) {
  const path = usePathname();
  const [theme, setTheme] = useState('light');
  const bare = path.startsWith('/login') || path.startsWith('/signup');

  useEffect(() => {
    setTheme(document.documentElement.getAttribute('data-theme') || 'light');
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  function toggleTheme() {
    const t = theme === 'dark' ? 'light' : 'dark';
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('cs-theme', t); } catch {}
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    location.href = '/login';
  }

  const on = (href) => (href === '/' ? path === '/' : path.startsWith(href));

  if (bare) return <>{children}</>;
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <div className="row" style={{ gap: 24 }}>
            <Link href="/" className="brand" aria-label="Callsheet home">
              <span className="brand-mark">C</span>
              <span className="brand-name">CALLSHEET</span>
            </Link>
            <nav className="nav" aria-label="Main">
              {LINKS.map(([href, label]) => (
                <Link key={href} href={href} className={on(href) ? 'on' : ''}>{label}</Link>
              ))}
            </nav>
          </div>
          <div className="top-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label="Switch light or dark mode">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {theme === 'dark'
                  ? (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)
                  : (<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />)}
              </svg>
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button className="icon-btn" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <div className="wrap">{children}</div>
      <nav className="bottom-nav" aria-label="Main">
        {LINKS.map(([href]) => (
          <Link key={href} href={href} className={on(href) ? 'on' : ''}>{SHORT[href]}</Link>
        ))}
      </nav>
    </>
  );
}
