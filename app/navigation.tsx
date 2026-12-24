'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { AnimationToggle } from './animations';

const pages = [
  ['/', 'หน้าแรก'], ['/basics', 'เบสิค F1'], ['/basics/steering-wheel', 'พวงมาลัย W11'],
  ['/race-center', 'สนามแข่ง'], ['/standings', 'คะแนน'], ['/drivers', 'นักขับ'], ['/teams', 'ทีม'],
  ['/technology', 'เทคโนโลยี'], ['/technology/car', 'สำรวจรถ F1'], ['/technology/power-unit', 'ชุดขับเคลื่อน'],
  ['/#drivers', 'นักขับหน้าแรก'], ['/#teams', 'ทีมหน้าแรก'], ['/#race-results', 'ผลแข่งหน้าแรก'],
];

export function Navigation() {
  const path = usePathname();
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
  const links = pages.map(([href, label]) => {
    const destination = path === '/' && href.startsWith('/#') ? href.slice(1) : href;
    return <a key={href} href={destination} onClick={close} aria-current={path === href ? 'page' : path.startsWith(href + '/') ? 'location' : undefined}>
      {label}
    </a>;
  });
  return <>
    <nav className="wide-menu" aria-label="ทางลัด">{links.slice(0,8)}</nav>
    <details ref={menu} className="all-menu" onKeyDown={e => {
      if (e.key === 'Escape') { close(); menu.current?.querySelector('summary')?.focus(); }
    }} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <summary>☰ เมนู</summary>
      <nav aria-label="ทุกหน้า">
        {links}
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
