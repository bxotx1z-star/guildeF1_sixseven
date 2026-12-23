'use client';

import { useEffect, useState } from 'react';
import styles from './dock.module.css';

const items = [
  ['top', 'หน้าแรก', 'M3 11 12 3l9 8v10h-6v-7H9v7H3Z'],
  ['basics', 'เบสิค F1', 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'],
  ['drivers', 'นักขับ', 'M3 18v-6a9 9 0 0 1 18 0v6l-8 3H6Z M21 11H9l3 5h9'],
  ['teams', 'ทีม', 'M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 20v-2a5 5 0 0 1 10 0v2M15 5a3 3 0 0 1 0 6m1 2q6 0 6 7'],
  ['race-results', 'ผลแข่ง', 'M4 22V4c6-5 10 5 17 0v11c-7 5-11-5-17 0'],
] as const;

// CSS adaptation of https://magicui.design/docs/components/dock
export function Dock({ roster }: { roster: boolean }) {
  const [active, setActive] = useState<string>('top');
  useEffect(() => {
    if (!roster) return;
    const sections = ['drivers', 'teams', 'race-results'].map(id => document.getElementById(id));
    function update() {
      const current = sections.findLast(section => section && section.getBoundingClientRect().top <= innerHeight * 0.25);
      setActive(scrollY < 2 ? 'top' : current?.id ?? 'top');
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [roster]);

  function magnify(nav: HTMLElement, x?: number) {
    for (const link of nav.querySelectorAll('a')) {
      const rect = link.getBoundingClientRect();
      const distance = x == null ? Infinity : Math.abs(x - rect.left - rect.width / 2);
      const weight = Math.max(0, 1 - distance / (rect.width * 1.85));
      link.style.setProperty('--lift', String(weight));
    }
  }

  return (
    <nav aria-label="เมนูหลัก" className={styles.dock}
      onPointerMove={e => magnify(e.currentTarget, e.clientX)}
      onPointerDown={e => magnify(e.currentTarget, e.clientX)}
      onPointerLeave={e => magnify(e.currentTarget)}
      onPointerCancel={e => magnify(e.currentTarget)}
      onPointerUp={e => { if (e.pointerType === 'touch') magnify(e.currentTarget); }}>
      {items.map(([id, label, path]) => (
        <a key={id} href={id === 'basics' ? '/basics' : (roster ? '#' : '/#') + id}
          aria-current={(roster ? active : 'basics') === id ? 'location' : undefined}
          aria-label={id === 'race-results' ? 'ผลการแข่งขัน' : label}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} />
          </svg>
          {label}
        </a>
      ))}
    </nav>
  );
}
