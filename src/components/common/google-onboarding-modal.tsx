'use client';

import React, { useEffect, useState } from 'react';
import { Check, Heart, Loader2, Smartphone } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { db } from '@/db';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  ADMIN_WHATSAPP_LOCAL,
  normalizeWhatsapp,
  whatsappErrorMessage,
} from '@/lib/whatsapp';
import { SaveAdminWaCard } from '@/components/common/save-admin-wa-card';

const SALUTATION_CHOICES = [
  'Ukhti',
  'Kakak',
  'Ummu',
  'Ibu',
  'Neng',
  'Mbak',
  'Uni',
  'Teteh',
  'Bunda',
  'Sahabat',
];

interface GoogleOnboardingModalProps {
  userId: string;
  userData: any;
  onCompleted?: () => void;
}

export function GoogleOnboardingModal({
  userId,
  userData,
  onCompleted,
}: GoogleOnboardingModalProps) {
  const { toast } = useToast();
  const [salutation, setSalutation] = useState<string>(userData?.salutation || 'Ukhti');
  const [whatsapp, setWhatsapp] = useState<string>(userData?.whatsapp || userData?.phone || '');
  const [savedAdminWa, setSavedAdminWa] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [completedLocal, setCompletedLocal] = useState<boolean>(false);

  useEffect(() => {
    if (userData?.salutation) setSalutation(userData.salutation);
    if (userData?.whatsapp || userData?.phone) {
      setWhatsapp((prev) => prev || userData.whatsapp || userData.phone || '');
    }
  }, [userData?.salutation, userData?.whatsapp, userData?.phone]);

  // Muncul wajib khusus untuk pendaftar baru via Google yang belum menyelesaikan simpan nomor Admin
  const needsOnboarding =
    !completedLocal &&
    Boolean(userId && userData) &&
    userData?.metadata?.has_saved_admin_wa === false;

  if (!needsOnboarding) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const waErr = whatsappErrorMessage(whatsapp);
    if (waErr) {
      toast({
        variant: 'destructive',
        title: 'Nomor WhatsApp Belum Valid',
        description: waErr,
      });
      return;
    }

    if (!savedAdminWa) {
      toast({
        variant: 'destructive',
        title: 'Wajib Simpan Nomor Admin',
        description: `Mohon simpan nomor Admin (${ADMIN_WHATSAPP_LOCAL}) di kontak HP ${salutation} dan centang konfirmasi terlebih dahulu.`,
      });
      return;
    }

    setSaving(true);
    try {
      const normalizedWa = normalizeWhatsapp(whatsapp);
      const nextMetadata = {
        ...(userData?.metadata || {}),
        has_chosen_salutation: true,
        has_saved_admin_wa: true,
        saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
        saved_admin_wa_at: new Date().toISOString(),
      };

      const { error } = await db
        .from('users')
        .update({
          salutation,
          whatsapp: normalizedWa,
          phone: normalizedWa,
          metadata: nextMetadata,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) throw error;

      setCompletedLocal(true);
      toast({
        title: 'Alhamdulillah, Pendaftaran Lengkap!',
        description: `Selamat belajar di Hi AQLI, ${salutation}.`,
      });
      onCompleted?.();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Menyimpan Data',
        description: err?.message || 'Silakan coba lagi.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={needsOnboarding} onOpenChange={() => {}}>
      <DialogContent
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-3xl p-0 border-none shadow-2xl [&>button]:hidden"
      >
        <div className="bg-gradient-to-br from-[#800000] via-[#A52A2A] to-[#800000] px-6 py-6 text-center text-white">
          <div className="mx-auto w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-2.5 border border-white/20">
            <Heart className="w-6 h-6 fill-amber-300 text-amber-300" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-xl font-black font-headline uppercase tracking-tight text-white">
              Lengkapi Pendaftaran Akun
            </DialogTitle>
            <DialogDescription className="text-xs font-medium text-white/85 mt-1">
              Satu langkah terakhir sebelum mulai belajar di Hi AQLI
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* 1. Panggilan Akrab */}
          <div className="space-y-2">
            <Label className="text-[11px] font-black uppercase tracking-wider text-[#800000]">
              1. Pilih Panggilan Akrab
            </Label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {SALUTATION_CHOICES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setSalutation(choice)}
                  className={cn(
                    'h-10 rounded-xl border-2 font-black text-[11px] transition-all flex items-center justify-center gap-1',
                    salutation === choice
                      ? 'bg-[#800000] border-[#800000] text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[#800000]/30'
                  )}
                >
                  {choice}
                  {salutation === choice && <Check className="w-3 h-3" />}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Nomor WhatsApp Peserta */}
          <div className="space-y-1.5">
            <Label
              htmlFor="google-onboarding-wa"
              className="text-[11px] font-black uppercase tracking-wider text-[#800000]"
            >
              2. Nomor WhatsApp Aktif {salutation}
            </Label>
            <div className="relative">
              <Smartphone className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="google-onboarding-wa"
                type="tel"
                inputMode="tel"
                placeholder="misal: 081234567890"
                className="pl-10 h-11 border-2 rounded-xl focus-visible:ring-[#800000] font-bold"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                required
              />
            </div>
            {whatsapp && whatsappErrorMessage(whatsapp) && (
              <p className="text-[11px] text-rose-600 font-bold px-1">
                ⚠ {whatsappErrorMessage(whatsapp)}
              </p>
            )}
          </div>

          {/* 3. Wajib Simpan Nomor Admin */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-black uppercase tracking-wider text-[#800000]">
              3. Wajib Simpan Nomor WhatsApp Admin
            </Label>
            <SaveAdminWaCard
              checked={savedAdminWa}
              onCheckedChange={setSavedAdminWa}
              salutation={salutation}
              idPrefix="google-reg-admin-wa"
            />
          </div>

          <Button
            type="submit"
            disabled={saving || !savedAdminWa}
            className="w-full h-12 bg-[#800000] hover:bg-[#800000]/90 text-white font-black rounded-xl shadow-lg uppercase tracking-wider text-xs"
          >
            {saving ? (
              <>
                <Loader2 className="animate-spin w-4 h-4 mr-2" /> Menyimpan...
              </>
            ) : (
              'Simpan & Mulai Belajar'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
