'use client';

import SpotlightCard from './react-bits/SpotlightCard';
import ShinyText from './react-bits/ShinyText';
import { AnimationContext } from './animations';
import { useContext, useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import type { Race } from './_f1/jolpica';
import { formatRaceDate } from './_f1/home-data';
import { ShimmerLink } from './magicui/shimmer-link';
import styles from './race-hero.module.css';

export function Globe({ lat, lon }: { lat: number; lon: number }) {
  const { enabled } = useContext(AnimationContext);
  const host = useRef<HTMLDivElement>(null);
  const zoom = useRef<(factor: number) => void>(() => {});
  useEffect(() => {
    const root = host.current!;
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
      root.dataset.unavailable = 'true';
      return;
    }
    delete root.dataset.unavailable;
    root.append(canvas);
    const target = -Math.PI / 2 - lon * Math.PI / 180;
    const tilt = lat * Math.PI / 180;
    const reduced = !enabled;
    let phi = target - (reduced ? 0 : 2.4);
    let theta = tilt;
    const globe = createGlobe(canvas, {
      width: 420, height: 420, devicePixelRatio: Math.min(devicePixelRatio, 2),
      phi, theta, dark: 0.65, diffuse: 1.8, mapSamples: 32000, mapBrightness: 4,
      baseColor: [0.39, 0.41, 0.47], glowColor: [0.22, 0.23, 0.29],
      markerColor: [1, 0.06, 0.035], markers: [{ location: [lat, lon], size: 0.065 }],
    });
    // COBE's sphere spans 80% of the canvas at unit scale.
    const min = 0.65, max = 1.2;
    let scale = reduced ? 1 : min;
    let desired = 1;
    let zoomFrame = 0;
    function animateZoom() {
      const done = reduced || Math.abs(desired - scale) < 0.002;
      scale = done ? desired : scale + (desired - scale) * 0.065;
      globe.update({ scale, markers: [{ location: [lat, lon], size: 0.065 / scale }] });
      root.dataset.zoom = scale.toFixed(2);
      if (!done) zoomFrame = requestAnimationFrame(animateZoom);
    }
    zoom.current = factor => {
      desired = factor === 0 ? 1 : Math.max(min, Math.min(max, desired * factor));
      cancelAnimationFrame(zoomFrame);
      animateZoom();
    };
    canvas.onwheel = event => {
      if (event.ctrlKey || (desired === min && event.deltaY > 0) || (desired === max && event.deltaY < 0)) return;
      event.preventDefault();
      zoom.current(Math.exp(-event.deltaY * (event.deltaMode ? 0.03 : 0.001)));
    };
    animateZoom();
    let frame = 0;
    let idleStart = 0;
    let last = 0;
    function drift(time: number) {
      frame = requestAnimationFrame(drift);
      if (time - last < 33) return;
      last = time;
      const t = (time - idleStart) / 1000;
      phi = target + Math.sin(t * 0.65) * 0.2;
      theta = tilt + Math.sin(t * 0.9) * 0.055;
      globe.update({ phi, theta, markers: [{
        location: [lat, lon], size: (0.065 + 0.017 * Math.sin(t * 4)) / scale,
      }] });
    }
    function center() {
      const delta = Math.atan2(Math.sin(target - phi), Math.cos(target - phi));
      const done = reduced || Math.abs(delta) + Math.abs(tilt - theta) < 0.001;
      phi = done ? target : phi + delta * 0.05;
      theta = done ? tilt : theta + (tilt - theta) * 0.05;
      globe.update({ phi, theta });
      if (!done) frame = requestAnimationFrame(center);
      else {
        root.dataset.centered = 'true';
        if (enabled) {
          idleStart = performance.now();
          frame = requestAnimationFrame(drift);
        }
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) center();
    });
    observer.observe(root);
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
      observer.disconnect();
      globe.destroy();
      root.replaceChildren();
      delete root.dataset.centered;
    };
  }, [lat, lon, enabled]);
  return <div className={styles.viewport}>
    <div ref={host} className={styles.globe} aria-hidden="true" />
    <div className={styles.controls}>
      <button type="button" aria-label="ซูมออก" onClick={() => zoom.current(1 / 1.1)}>−</button>
      <button type="button" onClick={() => zoom.current(0)}>รีเซ็ต</button>
      <button type="button" aria-label="ซูมเข้า" onClick={() => zoom.current(1.1)}>+</button>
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
    <SpotlightCard spotlightSize={390} intensity={0.12} className={`shell ${styles.inner}`}>
      <div className={styles.raceCopy}>
        <strong>{next ? 'NEXT RACE' : snapshot ? 'สนามอ้างอิง' : latest ? 'สนามล่าสุดที่มีผล' : 'สนามในปฏิทิน'} · ROUND {race.round}</strong>
        <h2><ShinyText text={race.name} color="#c7c6d1" speed={2.4} delay={3} glow={0.18} /></h2>
        {venue && <p>{[venue.name, venue.city, venue.country].filter(Boolean).join(' · ')}</p>}
        <time dateTime={race.startsAt ?? race.date}>{formatRaceDate(race)}{race.startsAt && ' เวลาไทย'}</time>
        {next && <div className={styles.timer} role="timer">{units.map((n, i) =>
          <span key={i}><b>{String(n).padStart(2, '0')}</b>{['วัน','ชม.','นาที','วินาที'][i]}</span>)}</div>}
        {venue && <ShimmerLink className="section-link" href={`https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lon}`}>ดูสนามบนแผนที่ ↗</ShimmerLink>}
      </div>
      {venue && <Globe lat={venue.lat} lon={venue.lon} />}
    </SpotlightCard>
  </section>;
}
