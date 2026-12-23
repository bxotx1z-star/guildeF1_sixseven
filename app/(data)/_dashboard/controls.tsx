'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Race } from '../../_f1/jolpica';
import s from './panel.module.css';

export function Selector({
  label,
  options,
  value,
}: {
  label: string;
  options: [string, string][];
  value: string;
}) {
  const router = useRouter();
  return (
    <label className={s.field}>
      {label}
      <select value={value} onChange={(e) => router.push(e.target.value)}>
        {options.map(([url, text]) => (
          <option key={url} value={url}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Tabs({ labels, panels, title }: { labels: string[]; panels: ReactNode[]; title: string }) {
  const prefix = useId();
  const [active, setActive] = useState(0);
  const buttons = useRef<HTMLButtonElement[]>([]);
  return (
    <div className={s.stack}>
      <div className={s.tabs} role="tablist" aria-label={title}>
        {labels.map((label, i) => (
          <button
            type="button"
            key={label}
            id={prefix + 't' + i}
            ref={(el) => {
              if (el) buttons.current[i] = el;
            }}
            role="tab"
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            aria-controls={prefix + 'p' + i}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              const last = labels.length - 1;
              const next = {
                ArrowRight: (i + 1) % labels.length,
                ArrowLeft: (i + last) % labels.length,
                Home: 0,
                End: last,
              }[e.key];
              if (next === undefined) return;
              e.preventDefault();
              setActive(next);
              buttons.current[next]?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div
          role="tabpanel"
          tabIndex={0}
          key={labels[i]}
          id={prefix + 'p' + i}
          aria-labelledby={prefix + 't' + i}
          hidden={active !== i}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}

export function LocalTime({ race }: { race: Race }) {
  const [zone, setZone] = useState('Asia/Bangkok');
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Bangkok'), []);
  const time = race.startsAt;
  if (!time) return <time dateTime={race.date}>{race.date} · รอเวลาเริ่ม</time>;
  const text = new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    timeZone: zone,
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date(time));
  return (
    <time dateTime={time}>
      {text} · {zone}
    </time>
  );
}

export function NextRace({ races, initial }: { races: Race[]; initial: number }) {
  const [now, setNow] = useState(initial);
  useEffect(() => setNow(Date.now()), [initial]);
  const next = races.find((r) => r.startsAt && Date.parse(r.startsAt) > now);
  useEffect(() => {
    if (!next) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [next]);
  if (!next) return <p className={s.note}>ไม่มีสนามถัดไปที่ยืนยันเวลาแล้วในฤดูกาลนี้</p>;
  const seconds = Math.ceil((Date.parse(next.startsAt) - now) / 1000);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  return (
    <section className={s.next}>
      <div>
        <small>สนามถัดไป · ROUND {next.round}</small>
        <h2>{next.name}</h2>
        <LocalTime race={next} />
      </div>
      <strong role="timer">
        {Math.floor(seconds / 86400)} วัน {clock}
      </strong>
    </section>
  );
}
