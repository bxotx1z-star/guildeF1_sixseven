'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { AnimationContext } from './animations';
import { useContext, useEffect, useRef } from 'react';
import { AnimationToggle } from './animations';

const pages = [
  ['/', 'หน้าแรก'], ['/basics', 'เบสิค F1'], ['/basics/steering-wheel', 'พวงมาลัย W11'],
  ['/race-center', 'สนามแข่ง'], ['/standings', 'คะแนน'], ['/drivers', 'นักขับ'], ['/teams', 'ทีม'],
  ['/technology', 'เทคโนโลยี'], ['/technology/car', 'สำรวจรถ F1'], ['/technology/power-unit', 'ชุดขับเคลื่อน'],
  ['/simulator', 'Race Engineer'], ['/circuits', 'สนามแข่ง F1'], ['/telemetry', 'เทเลเมทรี'],
  ['/#drivers', 'นักขับหน้าแรก'], ['/#teams', 'ทีมหน้าแรก'], ['/#race-results', 'ผลแข่งหน้าแรก'],
];

export function Navigation() {
  const path = usePathname();
  const { enabled } = useContext(AnimationContext);
  const menu = useRef<HTMLDetailsElement>(null);
  function close() {
    if (menu.current) menu.current.open = false;
  }
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) close();
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const primary = [1, 3, 4, 7, 10];
  const active = primary.filter(i => path === pages[i][0] || path.startsWith(pages[i][0] + '/')).at(-1);
  function link(i: number, highlight = false) {
    const [href, label] = pages[i];
    const destination = path === '/' && href.startsWith('/#') ? href.slice(1) : href;
    return <a key={href} href={destination} onClick={close}
      aria-current={path === href ? 'page' : path.startsWith(href + '/') ? 'location' : undefined}>
      {highlight && active === i && (enabled
        ? <motion.span className="nav-highlight" layoutId="primary-navigation" transition={{type:'spring',stiffness:360,damping:31}} />
        : <span className="nav-highlight" />)}
      <span className="nav-label">{label}</span>
    </a>;
  }
  return <>
    <nav className="wide-menu" aria-label="ทางลัด">{primary.map(i => link(i, true))}</nav>
    <details ref={menu} className="all-menu" onKeyDown={e => {
      if (e.key === 'Escape') { close(); menu.current?.querySelector('summary')?.focus(); }
    }} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <summary><span className="menu-mobile-label">☰ เมนู</span><span className="menu-desktop-label">สำรวจ ▾</span></summary>
      <nav aria-label="ทุกหน้า">
        {[
          ['เริ่มต้น', [0, 1, 2, 7, 8, 9]],
          ['ฤดูกาล', [3, 4, 5, 6, 13, 14, 15]],
          ['Race Engineer', [10, 11, 12]],
        ].map(([group, items]) => <div className="nav-group" key={String(group)}>
          <strong>{group}</strong>{(items as number[]).map(i => link(i))}
        </div>)}
        <a href="#top" onClick={close}>กลับขึ้นด้านบน ↑</a>
        <AnimationToggle />
      </nav>
    </details>
  </>;
}

export function Breadcrumbs() {
  const path = usePathname();
  if (path === '/') return null;
  return <nav className="shell crumbs" aria-label="เส้นทาง">
    {pages.filter(([url]) => url === '/' || path.startsWith(url + '/') || path === url).map(([url, label]) =>
      <a key={url} href={url} aria-current={url === path ? 'page' : undefined}>{label}</a>)}
  </nav>;
}

export function NavScroll() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const header = marker.current?.closest('header');
    if (!header) return;
    let scrolled = false;
    function update() {
      const next = window.scrollY > 24;
      if (next !== scrolled) header.toggleAttribute('data-scrolled', next);
      scrolled = next;
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return <span hidden ref={marker} />;
}
