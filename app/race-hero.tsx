'use client';

import { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import type { Race } from './_f1/jolpica';
import { formatRaceDate } from './_f1/home-data';
import { ShimmerLink } from './magicui/shimmer-link';
import styles from './race-hero.module.css';

function Globe({ lat, lon }: { lat: number; lon: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = host.current!;
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return;
    root.append(canvas);
    const target = -Math.PI / 2 - lon * Math.PI / 180;
    const tilt = lat * Math.PI / 180;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let phi = target - (reduced ? 0 : 1.3);
    let theta = tilt;
    const globe = createGlobe(canvas, {
      width: 420, height: 420, devicePixelRatio: Math.min(devicePixelRatio, 2),
      phi, theta, dark: 1, diffuse: 1.4, mapSamples: 24000, mapBrightness: 5,
      baseColor: [0.39, 0.41, 0.47], glowColor: [0.22, 0.23, 0.29],
      markerColor: [1, 0.06, 0.035], markers: [{ location: [lat, lon], size: 0.065 }],
    });
    let frame = 0;
    function center() {
      const delta = Math.atan2(Math.sin(target - phi), Math.cos(target - phi));
      const done = reduced || Math.abs(delta) + Math.abs(tilt - theta) < 0.001;
      phi = done ? target : phi + delta * 0.08;
      theta = done ? tilt : theta + (tilt - theta) * 0.08;
      globe.update({ phi, theta });
      if (!done) frame = requestAnimationFrame(center);
      else root.dataset.centered = 'true';
    }
    center();
    let x = 0, y = 0;
    canvas.onpointerdown = event => {
      cancelAnimationFrame(frame);
      delete root.dataset.centered;
      canvas.setPointerCapture(event.pointerId);
      x = event.clientX;
      y = event.clientY;
    };
    canvas.onpointermove = event => {
      if (!canvas.hasPointerCapture(event.pointerId)) return;
      phi += (event.clientX - x) / 100;
      theta = Math.max(-1.55, Math.min(1.55, theta - (event.clientY - y) / 100));
      x = event.clientX;
      y = event.clientY;
      globe.update({ phi, theta });
    };
    canvas.onlostpointercapture = center;
    return () => {
      canvas.onlostpointercapture = null;
      cancelAnimationFrame(frame);
      globe.destroy();
      root.replaceChildren();
      delete root.dataset.centered;
    };
  }, [lat, lon]);
  return <div ref={host} className={styles.globe} aria-hidden="true" />;
}

export function RaceHero({ calendar, latest, initialTime, snapshot }: {
  calendar: Race[]; latest: Race | null; initialTime: number; snapshot: boolean;
}) {
  const [now, setNow] = useState(initialTime);
  const next = calendar.find(r => r.startsAt && Date.parse(r.startsAt) > now);
  useEffect(() => {
    if (!next) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [next]);
  const race = next ?? latest ?? calendar.at(-1);
  if (!race) return null;
  const venue = race.venue ?? calendar.find(r => r.circuitId === race.circuitId)?.venue;
  const seconds = next?.startsAt ? Math.ceil((Date.parse(next.startsAt) - now) / 1000) : 0;
  const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return <section className={styles.hero} aria-label="ข้อมูลสนาม">
    <div className={`shell ${styles.inner}`}>
      <div>
        <strong>{next ? 'NEXT RACE' : snapshot ? 'สนามอ้างอิง' : latest ? 'สนามล่าสุดที่มีผล' : 'สนามในปฏิทิน'} · ROUND {race.round}</strong>
        <h2>{race.name}</h2>
        {venue && <p>{[venue.name, venue.city, venue.country].filter(Boolean).join(' · ')}</p>}
        <time dateTime={race.startsAt ?? race.date}>{formatRaceDate(race)}{race.startsAt && ' เวลาไทย'}</time>
        {next && <div className={styles.timer} role="timer">{units.map((n, i) =>
          <span key={i}><b>{String(n).padStart(2, '0')}</b>{['วัน','ชม.','นาที','วินาที'][i]}</span>)}</div>}
        {venue && <ShimmerLink className="section-link" href={`https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lon}`}>ดูสนามบนแผนที่ ↗</ShimmerLink>}
      </div>
      {venue && <Globe lat={venue.lat} lon={venue.lon} />}
    </div>
  </section>;
}
