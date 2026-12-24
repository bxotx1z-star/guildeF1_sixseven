'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export const AnimationContext = createContext({ enabled: false, toggle: () => {} });

export function AnimationProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {
      let saved = null;
      try { saved = localStorage.getItem('f1-motion'); } catch {}
      setEnabled(saved === null ? !media.matches : saved === 'on');
    }
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-glass-motion', enabled);
    return () => document.documentElement.removeAttribute('data-glass-motion');
  }, [enabled]);
  function toggle() {
    setEnabled(!enabled);
    try { localStorage.setItem('f1-motion', enabled ? 'off' : 'on'); } catch {}
  }
  return <AnimationContext.Provider value={{ enabled, toggle }}>{children}</AnimationContext.Provider>;
}

export function AnimationToggle() {
  const { enabled, toggle } = useContext(AnimationContext);
  return <button type="button" className="section-link motion-toggle" aria-pressed={enabled} onClick={toggle}>
    {enabled ? 'หยุดแอนิเมชัน' : 'เปิดแอนิเมชัน'}
  </button>;
}
