'use client';

import { useCallback } from 'react';
import { db, useUser } from '@/db';
import { useToast } from '@/hooks/use-toast';
import type { DzikirSesi } from '@/lib/doa-dzikir';
import {
  getMutabaahTodayStr,
  markGuestMutabaahDone,
  markMutabaahDone,
} from '@/lib/mutabaah';
import { DzikirReader } from './dzikir-reader';

export function DzikirSesiClient({ sesi }: { sesi: DzikirSesi }) {
  const { user } = useUser();
  const { toast } = useToast();

  const handleSesiSelesai = useCallback(async () => {
    const activityId = sesi.mutabaahActivityId;
    if (!activityId) return;

    const todayStr = getMutabaahTodayStr();

    if (!user?.id) {
      const { alreadyDone } = markGuestMutabaahDone(activityId, todayStr);
      toast({
        title: alreadyDone
          ? `${sesi.judul} sudah tercatat hari ini`
          : `${sesi.judul} tercatat di Mutabaah (Lokal)`,
        description: 'Masuk akun untuk menyimpan amalan secara permanen & dapatkan HI Poin.',
      });
      return;
    }

    const { alreadyDone, error } = await markMutabaahDone(db, user.id, activityId, todayStr);
    if (error) {
      toast({
        variant: 'destructive',
        title: 'Gagal mencatat ke Mutabaah',
        description: error.message || 'Silakan coba kembali.',
      });
      return;
    }

    if (alreadyDone) {
      toast({
        title: `${sesi.judul} sudah tercatat hari ini`,
        description: 'Amalan ini sudah tercakup di Mutabaah hari ini.',
      });
      return;
    }

    toast({
      title: `${sesi.judul} tercatat di Mutabaah`,
      description: 'Alhamdulillah, +5 HI Poin berhasil ditambahkan.',
    });
  }, [sesi.judul, sesi.mutabaahActivityId, toast, user?.id]);

  return <DzikirReader sesi={sesi} onSesiSelesai={handleSesiSelesai} />;
}
