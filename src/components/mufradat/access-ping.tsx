'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { authFetch, useUser } from '@/db';

/** Catat waktu terakhir peserta membuka Hi Mufradat (server membatasi 1x per 5 menit) */
export function MufradatAccessPing() {
  const { user } = useUser();
  const pathname = usePathname();

  useEffect(() => {
    if (!user?.id) return;
    authFetch('/api/mufradat/access', { method: 'POST' }).catch(() => {});
  }, [user?.id, pathname]);

  return null;
}
