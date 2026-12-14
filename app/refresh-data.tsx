'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export function RefreshData() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button className="section-link roster-retry" type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
    {pending ? 'กำลังลองใหม่…' : 'ลองใหม่'}
  </button>;
}
