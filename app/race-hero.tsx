'use client';

import { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import type { Race } from './_f1/jolpica';
import { formatRaceDate } from './_f1/home-data';
import { ShimmerLink } from './magicui/shimmer-link';
import styles from './race-hero.module.css';

function Globe({ lat, lon }: { lat: number; lon: number }) {
  const host = useRef<HTMLDivElement>(null);
  const zoom = useRef<(factor: number) => void>(() => {});
  useEffect(() => {
    const root = host.current!;
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return;
    root.append(canvas);
    const target = -Math.PI / 2 - lon * Math.PI / 180;
    const tilt = lat * Math.PI / 180;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let phi = target - (reduced ? 0 : 2.4);
    let theta = tilt;
    const globe = createGlobe(canvas, {
      width: 420, height: 420, devicePixelRatio: Math.min(devicePixelRatio, 2),
      phi, theta, dark: 1, diffuse: 1.4, mapSamples: 24000, mapBrightness: 5,
      baseColor: [0.39, 0.41, 0.47], glowColor: [0.22, 0.23, 0.29],
      markerColor: [1, 0.06, 0.035], markers: [{ location: [lat, lon], size: 0.065 }],
    });
    let scale = reduced ? 1 : 0.62;
    let desired = 1;
    let zoomFrame = 0;
    function animateZoom() {
      const done = reduced || Math.abs(desired - scale) < 0.002;
      scale = done ? desired : scale + (desired - scale) * 0.12;
      globe.update({ scale, markers: [{ location: [lat, lon], size: 0.065 / scale }] });
      root.dataset.zoom = scale.toFixed(2);
      if (!done) zoomFrame = requestAnimationFrame(animateZoom);
    }
    zoom.current = factor => {
      desired = factor === 0 ? 1 : Math.max(1, Math.min(4, desired * factor));
      cancelAnimationFrame(zoomFrame);
      animateZoom();
    };
    canvas.onwheel = event => {
      if (event.ctrlKey || (desired === 1 && event.deltaY > 0) || (desired === 4 && event.deltaY < 0)) return;
      event.preventDefault();
      zoom.current(Math.exp(-event.deltaY * (event.deltaMode ? 0.08 : 0.002)));
    };
    animateZoom();
    let frame = 0;
    function center() {
      const delta = Math.atan2(Math.sin(target - phi), Math.cos(target - phi));
      const done = reduced || Math.abs(delta) + Math.abs(tilt - theta) < 0.001;
      phi = done ? target : phi + delta * 0.05;
      theta = done ? tilt : theta + (tilt - theta) * 0.05;
      globe.update({ phi, theta });
      if (!done) frame = requestAnimationFrame(center);
      else root.dataset.centered = 'true';
    }
    center();
    const pointers = new Map<number, PointerEvent>();
    function distance() {
      const [a, b] = pointers.values();
      return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    }
    canvas.onpointerdown = event => {
      cancelAnimationFrame(frame);
      delete root.dataset.centered;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, event);
    };
    canvas.onpointermove = event => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const before = pointers.size === 2 ? distance() : 0;
      pointers.set(event.pointerId, event);
      if (before) return zoom.current(distance() / before);
      phi += (event.clientX - previous.clientX) / (100 * scale);
      theta = Math.max(-1.55, Math.min(1.55, theta - (event.clientY - previous.clientY) / (100 * scale)));
      globe.update({ phi, theta });
    };
    canvas.onlostpointercapture = event => {
      pointers.delete(event.pointerId);
      if (!pointers.size) center();
    };
    return () => {
      canvas.onlostpointercapture = null;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(zoomFrame);
      globe.destroy();
      root.replaceChildren();
      delete root.dataset.centered;
    };
  }, [lat, lon]);
  return <div className={styles.viewport}>
    <div ref={host} className={styles.globe} aria-hidden="true" />
    <div className={styles.controls}>
      <button type="button" aria-label="ซูมออก" onClick={() => zoom.current(0.75)}>−</button>
      <button type="button" onClick={() => zoom.current(0)}>รีเซ็ต</button>
      <button type="button" aria-label="ซูมเข้า" onClick={() => zoom.current(4 / 3)}>+</button>
    </div>
  </div>;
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
