'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Bell, BellOff, Loader2, MessageSquare, CheckCircle2, UserPlus } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  ADMIN_VCARD_PATH,
  ADMIN_WHATSAPP_LOCAL,
  ADMIN_WHATSAPP_NAME,
} from '@/lib/whatsapp';

export type ProgramReminderKey =
  | 'global'
  | 'mufradat'
  | 'tikrar'
  | 'mutabaah'
  | 'muhasabah'
  | 'sehat'
  | 'tilawah'
  | 'ngaji';

const DEFAULT_PROGRAM_LABELS: Record<ProgramReminderKey, string> = {
  global: 'Semua Program',
  mufradat: 'Hi Mufradat',
  tikrar: 'Hi Tikrar',
  mutabaah: "Hi Mutaba'ah",
  muhasabah: 'Hi Muhasabah',
  sehat: 'Hi Sehat',
  tilawah: 'Hi Tilawah',
  ngaji: 'Hi Ngaji',
};

interface WaReminderBarProps {
  program: ProgramReminderKey;
  programLabel?: string;
  /** Optional heading override for the bar/compact layouts */
  title?: string;
  description?: string;
  compact?: boolean;
  /** Render only a small bell toggle button (no text) */
  iconOnly?: boolean;
  className?: string;
  /** Optional controlled state callback when toggled */
  onToggleChange?: (enabled: boolean) => void;
}

export function WaReminderBar({
  program,
  programLabel: programLabelProp,
  title,
  description,
  compact = false,
  iconOnly = false,
  className,
  onToggleChange,
}: WaReminderBarProps) {
  const programLabel = programLabelProp || DEFAULT_PROGRAM_LABELS[program];
  const { toast } = useToast();
  const [enabled, setEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [hasWhatsapp, setHasWhatsapp] = useState<boolean>(true);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/reminders', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.wa_reminders) {
        const isGlobalOn = data.wa_reminders.global !== false;
        const isProgramOn = data.wa_reminders[program] !== false;
        const active = program === 'global' ? isGlobalOn : isGlobalOn && isProgramOn;
        setEnabled(active);
      }
      if (typeof data?.has_whatsapp === 'boolean') {
        setHasWhatsapp(data.has_whatsapp);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [program]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleToggle = async (nextVal: boolean) => {
    const prev = enabled;
    setEnabled(nextVal);
    setSaving(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_reminder',
          program,
          enabled: nextVal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui pengingat WhatsApp');
      }

      onToggleChange?.(nextVal);
      toast({
        title: nextVal
          ? `Pengingat WA ${programLabel} Diaktifkan`
          : `Pengingat WA ${programLabel} Dinonaktifkan`,
        description: nextVal
          ? `Pastikan nomor ${ADMIN_WHATSAPP_NAME} (${ADMIN_WHATSAPP_LOCAL}) tersimpan di kontak HP Anda agar pengingat masuk lancar.`
          : `Pengingat WhatsApp untuk ${programLabel} telah dimatikan. Anda dapat mengaktifkannya kembali kapan saja.`,
      });
    } catch (err: any) {
      setEnabled(prev);
      toast({
        variant: 'destructive',
        title: 'Gagal Memperbarui Pengingat',
        description: err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  if (iconOnly) {
    const busy = loading || saving;
    const label = enabled
      ? `Pengingat WhatsApp ${programLabel} aktif — ketuk untuk menonaktifkan`
      : `Pengingat WhatsApp ${programLabel} nonaktif — ketuk untuk mengaktifkan`;
    return (
      <button
        type="button"
        onClick={() => handleToggle(!enabled)}
        disabled={busy}
        title={!hasWhatsapp ? `${label}. Nomor WhatsApp belum tercatat di Profil.` : label}
        aria-label={label}
        aria-pressed={enabled}
        className={cn(
          'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-60',
          enabled
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100',
          className
        )}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : enabled ? (
          <Bell className="h-4 w-4" />
        ) : (
          <BellOff className="h-4 w-4" />
        )}
        {!hasWhatsapp && !busy && (
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
        )}
      </button>
    );
  }

  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-all',
          enabled
            ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-950'
            : 'border-slate-200 bg-slate-50/80 text-slate-600',
          className
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors',
              enabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
            )}
          >
            {enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black tracking-tight">
                {title || `Pengingat WhatsApp ${programLabel}`}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'h-4 px-1.5 text-[9px] font-black uppercase tracking-wider border-none',
                  enabled ? 'bg-emerald-600/15 text-emerald-700' : 'bg-slate-200 text-slate-600'
                )}
              >
                {enabled ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>
            <p className="text-[11px] font-medium opacity-75 truncate">
              {description ||
                (enabled
                  ? `Pengirim: ${ADMIN_WHATSAPP_NAME} (${ADMIN_WHATSAPP_LOCAL}) — wajib simpan kontak`
                  : 'Pengingat WhatsApp dimatikan untuk program ini')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {(loading || saving) && <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60" />}
          <Switch
            checked={enabled}
            disabled={loading || saving}
            onCheckedChange={handleToggle}
            aria-label={`Toggle pengingat WhatsApp ${programLabel}`}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-2xl border p-4 transition-all shadow-sm',
        enabled
          ? 'border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/40'
          : 'border-slate-200 bg-slate-50/70',
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm transition-colors',
              enabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
            )}
          >
            {enabled ? <MessageSquare className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-black text-slate-900">
                {title || `Notifikasi & Pengingat WhatsApp (${programLabel})`}
              </h4>
              <Badge
                className={cn(
                  'text-[10px] font-black uppercase tracking-wider border-none px-2 py-0.5',
                  enabled
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-200'
                )}
              >
                {enabled ? (
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Aktif
                  </span>
                ) : (
                  'Dinonaktifkan'
                )}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              {description ||
                (enabled
                  ? `Pengingat otomatis ${programLabel} dikirim dari nomor resmi ${ADMIN_WHATSAPP_NAME} (${ADMIN_WHATSAPP_LOCAL}).`
                  : `Pengingat WhatsApp untuk ${programLabel} sedang dinonaktifkan. Geser tombol di samping untuk mengaktifkan kembali.`)}
            </p>
            {enabled && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <a
                  href={ADMIN_VCARD_PATH}
                  download="Admin-Hi-AQLI.vcf"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-black text-white hover:bg-emerald-700 transition-colors"
                >
                  <UserPlus className="h-3 w-3" /> Simpan Kontak Admin ({ADMIN_WHATSAPP_LOCAL})
                </a>
                <span className="text-[10px] font-bold text-slate-500">
                  Wajib simpan agar pengingat WA tidak terblokir.
                </span>
              </div>
            )}
            {!hasWhatsapp && (
              <p className="text-[11px] font-bold text-amber-700 pt-1">
                ⚠️ Nomor WhatsApp belum tercatat di Profil Anda. Lengkapi nomor WA di menu Profil agar notifikasi terkirim.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
          <span className="text-xs font-bold text-slate-600 sm:hidden">
            {enabled ? 'Pengingat Aktif' : 'Pengingat Nonaktif'}
          </span>
          <div className="flex items-center gap-2">
            {(loading || saving) && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
            <Switch
              checked={enabled}
              disabled={loading || saving}
              onCheckedChange={handleToggle}
              aria-label={`Toggle pengingat WhatsApp ${programLabel}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
