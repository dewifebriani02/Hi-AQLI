'use client';

import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/db';
import { useUserPermissions } from '@/lib/permissions';
import { canPreviewDoaDzikirDraft } from '@/lib/doa-dzikir';
import { readLocal, writeLocal } from '@/lib/doa-dzikir/local-store';

/**
 * Siapa yang melihat halaman. Butir draft hanya untuk admin dan superadmin
 * (tanpa musyrifah) selama konten direview.
 */
export function useViewer() {
  const { user, isUserLoading } = useUser();
  const { isAdmin, isSuperAdmin, isLoading } = useUserPermissions(user?.id);
  return {
    isAdmin: canPreviewDoaDzikirDraft({ isAdmin, isSuperAdmin }),
    isLoading: isUserLoading || (!!user?.id && isLoading),
  };
}

/** Boolean yang diingat di localStorage; nilai awal dipakai saat SSR & bila storage gagal. */
export function usePersistedFlag(key: string, initial: boolean): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    const raw = readLocal(key);
    if (raw === '1' || raw === '0') setValue(raw === '1');
  }, [key]);
  const set = useCallback(
    (v: boolean) => {
      setValue(v);
      writeLocal(key, v ? '1' : '0');
    },
    [key]
  );
  return [value, set];
}
