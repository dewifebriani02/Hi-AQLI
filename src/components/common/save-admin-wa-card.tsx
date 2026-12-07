'use client';

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Phone,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  ADMIN_VCARD_PATH,
  ADMIN_WHATSAPP_DISPLAY,
  ADMIN_WHATSAPP_LOCAL,
  ADMIN_WHATSAPP_NAME,
  getAdminWhatsappUrl,
} from '@/lib/whatsapp';

interface SaveAdminWaCardProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  salutation?: string;
  /** Jika peserta sudah pernah konfirmasi simpan nomor Admin sebelumnya */
  previouslySaved?: boolean;
  idPrefix?: string;
  className?: string;
}

export function SaveAdminWaCard({
  checked,
  onCheckedChange,
  salutation = 'Ukhti',
  previouslySaved = false,
  idPrefix = 'save-admin-wa',
  className,
}: SaveAdminWaCardProps) {
  const { toast } = useToast();
  const [hasInteracted, setHasInteracted] = useState<boolean>(previouslySaved);
  const [copied, setCopied] = useState(false);
  const [showActionNudge, setShowActionNudge] = useState(false);

  const canCheck = previouslySaved || hasInteracted;
  const checkboxId = `${idPrefix}-confirm`;

  const markInteracted = () => {
    setHasInteracted(true);
    setShowActionNudge(false);
  };

  const handleCopyNumber = async () => {
    markInteracted();
    try {
      await navigator.clipboard.writeText(ADMIN_WHATSAPP_LOCAL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      toast({
        title: `Nomor ${ADMIN_WHATSAPP_LOCAL} Disalin!`,
        description: `Silakan simpan sebagai "${ADMIN_WHATSAPP_NAME}" di kontak HP ${salutation}, lalu centang konfirmasi.`,
      });
    } catch {
      toast({
        title: `Nomor Admin: ${ADMIN_WHATSAPP_LOCAL}`,
        description: `Silakan simpan nomor ${ADMIN_WHATSAPP_LOCAL} (${ADMIN_WHATSAPP_NAME}) di kontak HP ${salutation}.`,
      });
    }
  };

  const handleSaveVCard = () => {
    markInteracted();
    toast({
      title: 'Membuka Kartu Kontak Admin',
      description: `Tekan "Simpan / Create New Contact" di HP ${salutation}, lalu centang kotak konfirmasi di bawah.`,
    });
  };

  const handleGreetWa = () => {
    markInteracted();
  };

  const handleAttemptCheckbox = (nextVal: boolean) => {
    if (!nextVal) {
      onCheckedChange(false);
      return;
    }
    if (!canCheck) {
      setShowActionNudge(true);
      toast({
        variant: 'destructive',
        title: 'Simpan Nomor Admin Terlebih Dahulu',
        description: `Silakan ketuk tombol "Simpan Kontak", "Sapa di WA", atau "Salin Nomor" (${ADMIN_WHATSAPP_LOCAL}) terlebih dahulu ya ${salutation}.`,
      });
      return;
    }
    setShowActionNudge(false);
    onCheckedChange(true);
  };

  const greetingText = `Assalamu'alaikum ${ADMIN_WHATSAPP_NAME}, saya sudah menyimpan nomor Admin ${ADMIN_WHATSAPP_LOCAL} di kontak HP saya 🌸`;

  return (
    <div
      className={cn(
        'rounded-2xl border-2 p-4 space-y-3.5 transition-all',
        checked
          ? 'bg-emerald-50/80 border-emerald-300 shadow-sm'
          : showActionNudge
          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300/60'
          : 'bg-amber-50/70 border-amber-300/90',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              className={cn(
                'text-[9px] font-black uppercase tracking-wider border-none px-2 py-0.5',
                checked ? 'bg-emerald-600 text-white' : 'bg-[#800000] text-white'
              )}
            >
              {checked ? '✓ Nomor Admin Tersimpan' : 'Wajib Simpan Kontak Admin'}
            </Badge>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900/80">
              Anti-Blokir WA
            </span>
          </div>
          <p className="text-xs font-bold text-slate-800 leading-snug">
            Wajib simpan nomor resmi{' '}
            <span className="font-black text-[#800000]">{ADMIN_WHATSAPP_NAME}</span> di kontak HP{' '}
            {salutation} agar pengingat jadwal &amp; info kelas masuk lancar dan WhatsApp Admin
            tidak terblokir sistem:
          </p>
        </div>
      </div>

      {/* Nomor Box + Salin */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#128C7E]">
            <Phone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 leading-none">
              {ADMIN_WHATSAPP_NAME}
            </p>
            <p className="font-mono text-base sm:text-lg font-black text-slate-900 tracking-wide mt-0.5">
              {ADMIN_WHATSAPP_LOCAL}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopyNumber}
          className="h-9 px-3 rounded-xl border-slate-300 font-black text-[11px] gap-1.5 shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Disalin
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> Salin
            </>
          )}
        </Button>
      </div>

      {/* Quick Save & Greet Buttons */}
      <div
        className={cn(
          'grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl transition-all',
          showActionNudge && 'ring-2 ring-[#800000] p-1 bg-white/70 animate-pulse'
        )}
      >
        <Button
          type="button"
          asChild
          className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] uppercase tracking-wide gap-1.5 shadow-sm"
        >
          <a
            href={ADMIN_VCARD_PATH}
            download="Admin-Hi-AQLI.vcf"
            onClick={handleSaveVCard}
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            1. Simpan Kontak Otomatis
          </a>
        </Button>

        <Button
          type="button"
          variant="outline"
          asChild
          className="h-10 rounded-xl border-2 border-[#25D366] bg-white hover:bg-[#25D366]/10 text-[#075E54] font-black text-[11px] uppercase tracking-wide gap-1.5"
        >
          <a
            href={getAdminWhatsappUrl(greetingText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleGreetWa}
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            2. Sapa Admin di WA
          </a>
        </Button>
      </div>

      {showActionNudge && !canCheck && (
        <div className="flex items-start gap-2 rounded-xl bg-[#800000]/10 border border-[#800000]/25 px-3 py-2 text-[11px] font-bold text-[#800000]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Ketuk <strong>Simpan Kontak Otomatis</strong>, <strong>Sapa Admin di WA</strong>, atau{' '}
            <strong>Salin</strong> di atas terlebih dahulu, lalu centang konfirmasi di bawah ini.
          </span>
        </div>
      )}

      {/* Mandatory Confirmation Checkbox */}
      <div
        onClick={() => {
          if (!canCheck) handleAttemptCheckbox(true);
        }}
        className={cn(
          'flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors',
          checked
            ? 'bg-white border-emerald-300'
            : 'bg-white/90 border-amber-300/80 cursor-pointer'
        )}
      >
        <Checkbox
          id={checkboxId}
          checked={checked}
          onCheckedChange={(val) => handleAttemptCheckbox(val === true)}
          className="mt-0.5 border-[#800000] data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
        />
        <label
          htmlFor={checkboxId}
          onClick={(e) => {
            if (!canCheck) {
              e.preventDefault();
              handleAttemptCheckbox(true);
            }
          }}
          className="text-[11px] font-bold text-slate-800 leading-snug cursor-pointer select-none"
        >
          Saya sudah menyimpan nomor{' '}
          <span className="font-black text-[#800000]">
            {ADMIN_WHATSAPP_NAME} ({ADMIN_WHATSAPP_LOCAL})
          </span>{' '}
          di kontak HP saya. <span className="text-[#800000] font-black">*Wajib</span>
        </label>
      </div>
    </div>
  );
}

export function AdminWaSavedBanner({
  salutation = 'Ukhti',
  className,
}: {
  salutation?: string;
  className?: string;
}) {
  const greetingText = `Assalamu'alaikum ${ADMIN_WHATSAPP_NAME}, saya peserta baru Hi AQLI dan sudah menyimpan nomor Admin ${ADMIN_WHATSAPP_LOCAL} 🌸`;

  return (
    <div
      className={cn(
        'rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-left space-y-2.5',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-xs font-black text-slate-900">
            Pastikan Kontak {ADMIN_WHATSAPP_NAME} ({ADMIN_WHATSAPP_DISPLAY}) Tersimpan
          </p>
          <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
            Agar pesan pengingat otomatis dari Admin tidak terblokir WhatsApp, pastikan nomor{' '}
            <strong>{ADMIN_WHATSAPP_LOCAL}</strong> tersimpan di HP {salutation} dan kirim 1 sapaan
            singkat ke Admin:
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          asChild
          className="h-9 rounded-xl border-emerald-600 text-emerald-800 bg-white hover:bg-emerald-50 font-black text-[10px] gap-1.5"
        >
          <a href={ADMIN_VCARD_PATH} download="Admin-Hi-AQLI.vcf">
            <UserPlus className="h-3.5 w-3.5" /> Simpan Kontak
          </a>
        </Button>
        <Button
          type="button"
          size="sm"
          asChild
          className="h-9 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white font-black text-[10px] gap-1.5"
        >
          <a href={getAdminWhatsappUrl(greetingText)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="h-3.5 w-3.5" /> Sapa Admin WA
          </a>
        </Button>
      </div>
    </div>
  );
}
