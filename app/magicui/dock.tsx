'use client';

import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react';
import { AnimationContext } from '../animations';
import { useContext, useRef, useEffect, useState } from 'react';
import styles from './dock.module.css';

const items = [
  ['top', 'หน้าแรก', 'M3 11 12 3l9 8v10h-6v-7H9v7H3Z'],
  ['basics', 'เบสิค F1', 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'],
  ['drivers', 'นักขับ', 'M3 18v-6a9 9 0 0 1 18 0v6l-8 3H6Z M21 11H9l3 5h9'],
  ['teams', 'ทีม', 'M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 20v-2a5 5 0 0 1 10 0v2M15 5a3 3 0 0 1 0 6m1 2q6 0 6 7'],
  ['race-results', 'ผลแข่ง', 'M4 22V4c6-5 10 5 17 0v11c-7 5-11-5-17 0'],
] as const;

// Adapted from of https://magicui.design/docs/components/dock
export function Dock({ roster }: { roster: boolean }) {
  const { enabled } = useContext(AnimationContext);
  const pointer = useMotionValue(-1000);
  const [active, setActive] = useState<string>('top');
  useEffect(() => {
    if (!roster) return;
    const sections = ['drivers', 'teams', 'race-results'].map(id => document.getElementById(id));
    function update() {
      const current = sections.findLast(section => section && section.getBoundingClientRect().top <= innerHeight * 0.25);
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      setActive(scrollY < 2 ? 'top' : atEnd ? 'race-results' : current?.id ?? 'top');
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [roster]);

  return (
    <nav aria-label="เมนูหลัก" className={styles.dock} data-motion={enabled || undefined}
      onPointerMove={e => pointer.set(e.clientX)}
      onPointerDown={e => pointer.set(e.clientX)}
      onPointerLeave={() => pointer.set(-1000)}
      onPointerCancel={() => pointer.set(-1000)}
      onPointerUp={e => { if (e.pointerType === 'touch') pointer.set(-1000); }}>
      {items.map(item => <DockIcon key={item[0]} item={item} pointer={pointer}
        current={(roster ? active : 'basics') === item[0]}
        href={item[0] === 'basics' ? '/basics' : (roster ? '#' : '/#') + item[0]} />)}
    </nav>
  );
}

function DockIcon({ item, pointer, current, href }: {
  item: typeof items[number]; pointer: MotionValue<number>; current: boolean; href: string;
}) {
  const { enabled } = useContext(AnimationContext);
  const link = useRef<HTMLAnchorElement>(null);
  const focus = useMotionValue(0);
  const proximity = useTransform(() => {
    const x = pointer.get();
    const rect = link.current?.getBoundingClientRect();
    const distance = rect ? Math.abs(x - rect.left - rect.width / 2) : Infinity;
    return Math.max(focus.get(), 1 - distance / 145);
  });
  const lift = useSpring(proximity, { stiffness: 360, damping: 21, mass: 0.65 });
  const spacing = useTransform(lift, [0, 1], ['0px', '12px']);
  const scale = useTransform(lift, [0, 1], [1, 1.9]);
  const y = useTransform(lift, [0, 1], [0, -16]);
  const [id, label, path] = item;
  return <motion.a ref={link} href={href} style={{ marginInline: enabled ? spacing : 0 }}
    onFocus={e => focus.set(e.currentTarget.matches(':focus-visible') ? 1 : 0)}
    onBlur={() => focus.set(0)} aria-current={current ? 'location' : undefined}
    aria-label={id === 'race-results' ? 'ผลการแข่งขัน' : label}>
    <motion.svg style={{ scale: enabled ? scale : 1, y: enabled ? y : 0 }}
      aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </motion.svg>
    {label}
  </motion.a>;
}
