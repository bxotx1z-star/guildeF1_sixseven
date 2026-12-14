import Link from 'next/link';

export const QatarResult = 'https://www.formula1.com/en/results/2026/races/1301/qatar/race-result';

export function Arrow({ direction = 'right' }: { direction?: 'right' | 'down' | 'up' | 'left' }) {
  return (
    <svg aria-hidden="true" className={`arrow arrow-${direction}`} width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteHeader({ page, skipTo, skipLabel, resultsUrl = 'https://www.formula1.com/en/results' }: { page: 'roster' | 'basics' | 'wheel'; skipTo: string; skipLabel: string; resultsUrl?: string }) {
  const isRoster = page === 'roster';
  const basicsCurrent = page === 'basics' ? 'page' : page === 'wheel' ? 'location' : undefined;

  return (
    <>
      <a className="skip-link" href={skipTo}>{skipLabel}</a>
      <header className="site-header">
        <div className="shell masthead">
          <Link className="wordmark" href="/" lang="en">
            <span className="wordmark-stripes" aria-hidden="true" />
            F1 <span>Guide</span>
          </Link>
          <nav aria-label="เมนูหลัก">
            <Link href="/basics" aria-current={basicsCurrent}>เบสิค F1</Link>
            <a href={isRoster ? '#drivers' : '/#drivers'}>นักขับ</a>
            <a href={isRoster ? '#teams' : '/#teams'}>ทีม</a>
            <a className="nav-race" href={resultsUrl}>ผลการแข่งขัน</a>
          </nav>
        </div>
      </header>
    </>
  );
}
