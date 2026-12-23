'use client';

import { useState } from 'react';
import Image from 'next/image';

export function Media({ team, driver, local, alt, hero = false, localOnly = false }: {
  team: string; driver?: string; local: boolean; alt: string; hero?: boolean; localOnly?: boolean;
}) {
  const [failed, setFailed] = useState(0);
  const file = driver ? 'drivers/' + driver : 'cars/' + team;
  const path = driver ? team + '/' + driver + '/2026' + team + driver : team + '/2026' + team + 'car';
  const remote = 'https://media.formula1.com/image/upload/c_lfill,w_' + (driver ? 440 : 1040)
    + '/q_auto/v1740000001/common/f1/2026/' + path + 'right.webp';
  const useLocal = local && !failed;
  if ((localOnly && !useLocal) || failed >= (local ? 2 : 1)) return <span className="media-alt" role="img" aria-label={alt}>
    {driver ? alt.split(' ').map(word => word[0]).join('') : 'ภาพรถไม่พร้อม'}
  </span>;
  return <Image src={useLocal ? '/' + file + '.webp' : remote} unoptimized={!useLocal}
    width={driver ? 440 : 1040} height={driver ? 440 : 231} loading={hero ? 'eager' : 'lazy'}
    className={hero ? undefined : driver ? 'driver-image' : 'car-image'} alt={alt}
    onError={() => setFailed(n => n + 1)} />;
}
