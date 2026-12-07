'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Sparkles, 
  CheckCircle2, 
  Shield,
  Heart,
  Info,
  CheckSquare,
  BarChart3,
  Calendar,
  Zap,
  Target as TargetIcon,
  Quote as QuoteIcon,
  Flame,
  Bell,
  BellOff,
  Send,
  Loader2,
  Check,
} from 'lucide-react';
import { getRandomQuote } from "@/lib/mutabaah-quotes";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import Link from "next/link";
import { useUser, db, useDoc, useCollection } from "@/db";
import React, { useMemo, useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { WaReminderBar } from "@/components/common/wa-reminder-bar";
import { SaveAdminWaCard } from "@/components/common/save-admin-wa-card";
import { ADMIN_WHATSAPP_LOCAL, ADMIN_WHATSAPP_NAME } from "@/lib/whatsapp";

interface MuhasabahTargetConfig {
  preset_id: string;
  preset_label: string;
  daily_target_points: number;
  active_days_per_week: number;
  focus_pillars: string[];
  personal_guard_focus: string;
  evening_reminder_time: string;
  muhasabah_pledge: string;
  updated_at?: string;
}

const MUHASABAH_PRESETS = [
  {
    id: 'pilar_utama',
    label: 'Pilar 4 Syarat & Akhlak Dasar',
    subtitle: 'Menjaga 4 Syarat Wanita Surga, Bersabar, Birrul Walidain & Sedekah Harian',
    dailyPoints: 7,
    daysPerWeek: 5,
    badge: '7 / 14 Poin Evaluasi',
    focusPillars: ['4 Syarat Wanita Surga', 'Kebaikan & Akhlak'],
    defaultGuard: 'Menjaga shalat 5 waktu tepat waktu & birrul walidain',
  },
  {
    id: 'penjagaan_hati',
    label: 'Penjagaan Lisan & Hati',
    subtitle: 'Menjaga 4 Syarat Surga + Menjauhi Ghibah, Kufur Nikmat, Tabarruj & Riba',
    dailyPoints: 11,
    daysPerWeek: 6,
    badge: '11 / 14 Poin (Direkomendasikan)',
    focusPillars: [
      '4 Syarat Wanita Surga',
      'Dosa2 besar yang biasa dilakukan wanita',
      'Kebaikan & Akhlak',
    ],
    defaultGuard: 'Menjaga lisan dari ghibah, mengeluh & kufur nikmat',
  },
  {
    id: 'kamilah_muhasabah',
    label: 'Muhasabah Kamilah (100%)',
    subtitle: 'Evaluasi menyeluruh seluruh 14 poin penjagaan akidah, lisan, kehormatan & akhlak setiap malam',
    dailyPoints: 14,
    daysPerWeek: 7,
    badge: '14 / 14 Poin Terjaga',
    focusPillars: [
      '4 Syarat Wanita Surga',
      'Dosa2 besar yang biasa dilakukan wanita',
      'Kebaikan & Akhlak',
    ],
    defaultGuard: 'Menjaga kesucian tauhid, kehormatan, lisan & akhlak mulia setiap hari',
  },
];

const ALL_MUHASABAH_PILLARS = [
  '4 Syarat Wanita Surga',
  'Dosa2 besar yang biasa dilakukan wanita',
  'Kebaikan & Akhlak',
];

const PERSONAL_GUARD_OPTIONS = [
  'Menjaga lisan dari ghibah, fitnah & mengeluh',
  'Menjaga shalat 5 waktu & ketaatan dalam keluarga',
  'Menjauhi segala bentuk syirik, ramalan/zodiak & riba',
  'Menghindari tabarruj & menjaga rasa malu/kehormatan',
  'Melatih sabar, syukur, birrul walidain & sedekah harian',
];

export default function MuhasabahPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('evaluasi');
  const [localLogs, setLocalLogs] = useState<any[]>([]);
  const [optimisticLogs, setOptimisticLogs] = useState<Record<string, boolean>>({});
  const [quote, setQuote] = useState(() => getRandomQuote());

  const { data: userData } = useDoc(user ? "users" : null, user?.id);
  const salutation = userData?.salutation || "Ukhti";

  // Target & Reminder States for Hi Muhasabah
  const [presetId, setPresetId] = useState<string>('penjagaan_hati');
  const [dailyTargetPoints, setDailyTargetPoints] = useState<number>(11);
  const [activeDaysPerWeek, setActiveDaysPerWeek] = useState<number>(6);
  const [focusPillars, setFocusPillars] = useState<string[]>(ALL_MUHASABAH_PILLARS);
  const [personalGuardFocus, setPersonalGuardFocus] = useState<string>(
    PERSONAL_GUARD_OPTIONS[0]
  );
  const [eveningReminderTime, setEveningReminderTime] = useState<string>('21:00');
  const [muhasabahPledge, setMuhasabahPledge] = useState<string>('');
  const [waReminderEnabled, setWaReminderEnabled] = useState<boolean>(true);
  const [alreadySavedAdminWa, setAlreadySavedAdminWa] = useState<boolean>(false);
  const [savedAdminWa, setSavedAdminWa] = useState<boolean>(false);
  const [savedTarget, setSavedTarget] = useState<MuhasabahTargetConfig | null>(null);
  const [savingTarget, setSavingTarget] = useState<boolean>(false);
  const [sendingTestWa, setSendingTestWa] = useState<boolean>(false);

  const muhasabahItems = useMemo(() => [
    { id: 'm_wanita_shalat', label: 'Menjaga Shalat 5 Waktu', sub: '4 Syarat Wanita Surga', dalil: 'HR. Ahmad' },
    { id: 'm_wanita_puasa', label: 'Berpuasa di bulan Ramadhan', sub: '4 Syarat Wanita Surga', dalil: 'HR. Ahmad' },
    { id: 'm_wanita_kehormatan', label: 'Menjaga Kehormatan (Kemaluan)', sub: '4 Syarat Wanita Surga', dalil: 'HR. Ahmad' },
    { id: 'm_wanita_taat', label: 'Mentaati Suami', sub: '4 Syarat Wanita Surga', dalil: 'HR. Ahmad' },
    { id: 'm_dosa_syirik', label: 'Menjauhi Syirik (Percaya ramalan/zodiak, jimat, dukun)', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'Dosa pembinasa' },
    { id: 'm_dosa_sihir', label: 'Menjauhi Sihir', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'Dosa pembinasa' },
    { id: 'm_dosa_riba', label: 'Menjauhi Riba', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'Dosa besar diperangi Allah' },
    { id: 'm_lisan_ghibah', label: 'Menjaga Lisan (Ghibah/Fitnah)', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'HR. Bukhari' },
    { id: 'm_lisan_suami', label: 'Menghindari Kufur Nikmat pada Suami', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'HR. Bukhari: Mengeluh/Mencela pemberian' },
    { id: 'm_akhlak_tabarruj', label: 'Menghindari Tabarruj', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'Tidak berhias berlebihan di luar' },
    { id: 'm_akhlak_niyahah', label: 'Menghindari Niyahah', sub: 'Dosa2 besar yang biasa dilakukan wanita', dalil: 'Ridha takdir, tidak meratapi berlebihan' },
    { id: 'm_akhlak_sabar', label: 'Bersabar & Bersyukur Hari Ini', sub: 'Kebaikan & Akhlak', dalil: 'Muhasabah Qolbu' },
    { id: 'm_akhlak_birrul', label: 'Berbakti kepada Orang Tua (Birrul Walidain)', sub: 'Kebaikan & Akhlak', dalil: 'Berbakti/Mendoakan Orang Tua' },
    { id: 'm_akhlak_infaq', label: 'Berinfaq/Sedekah Hari Ini', sub: 'Kebaikan & Akhlak', dalil: 'HR. Bukhari: Malaikat mendoakan' },
  ], []);

  // Load saved target & WA reminder preference
  useEffect(() => {
    if (!user) {
      const localTargetRaw = localStorage.getItem('muhasabah_guest_target');
      if (localTargetRaw) {
        try {
          const parsed = JSON.parse(localTargetRaw);
          setSavedTarget(parsed);
          setPresetId(parsed.preset_id || 'penjagaan_hati');
          setDailyTargetPoints(Number(parsed.daily_target_points) || 11);
          setActiveDaysPerWeek(Number(parsed.active_days_per_week) || 6);
          if (Array.isArray(parsed.focus_pillars)) setFocusPillars(parsed.focus_pillars);
          if (parsed.personal_guard_focus) setPersonalGuardFocus(parsed.personal_guard_focus);
          if (parsed.evening_reminder_time) setEveningReminderTime(parsed.evening_reminder_time);
          if (parsed.muhasabah_pledge) setMuhasabahPledge(parsed.muhasabah_pledge);
        } catch {}
      }
      return;
    }

    fetch('/api/reminders', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.wa_reminders) {
          const active =
            data.wa_reminders.global !== false && data.wa_reminders.muhasabah !== false;
          setWaReminderEnabled(active);
        }
        if (typeof data.has_saved_admin_wa === 'boolean') {
          setAlreadySavedAdminWa(data.has_saved_admin_wa);
          if (data.has_saved_admin_wa) setSavedAdminWa(true);
        }
        if (data.muhasabah_target) {
          const t = data.muhasabah_target as MuhasabahTargetConfig;
          setSavedTarget(t);
          setPresetId(t.preset_id || 'penjagaan_hati');
          setDailyTargetPoints(Number(t.daily_target_points) || 11);
          setActiveDaysPerWeek(Number(t.active_days_per_week) || 6);
          if (Array.isArray(t.focus_pillars) && t.focus_pillars.length > 0) {
            setFocusPillars(t.focus_pillars);
          }
          if (t.personal_guard_focus) setPersonalGuardFocus(t.personal_guard_focus);
          if (t.evening_reminder_time) setEveningReminderTime(t.evening_reminder_time);
          if (t.muhasabah_pledge) setMuhasabahPledge(t.muhasabah_pledge);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSelectPreset = (preset: (typeof MUHASABAH_PRESETS)[number]) => {
    setPresetId(preset.id);
    setDailyTargetPoints(preset.dailyPoints);
    setActiveDaysPerWeek(preset.daysPerWeek);
    setFocusPillars(preset.focusPillars);
    setPersonalGuardFocus(preset.defaultGuard);
  };

  const toggleFocusPillar = (pillar: string) => {
    setFocusPillars((prev) =>
      prev.includes(pillar)
        ? prev.length > 1
          ? prev.filter((p) => p !== pillar)
          : prev
        : [...prev, pillar]
    );
  };

  const handleSaveMuhasabahTarget = async () => {
    const selectedPreset =
      MUHASABAH_PRESETS.find((p) => p.id === presetId) || MUHASABAH_PRESETS[1];
    const payloadTarget: MuhasabahTargetConfig = {
      preset_id: presetId,
      preset_label: selectedPreset.label,
      daily_target_points: dailyTargetPoints,
      active_days_per_week: activeDaysPerWeek,
      focus_pillars: focusPillars,
      personal_guard_focus: personalGuardFocus,
      evening_reminder_time: eveningReminderTime,
      muhasabah_pledge: muhasabahPledge,
      updated_at: new Date().toISOString(),
    };

    if (!user) {
      localStorage.setItem('muhasabah_guest_target', JSON.stringify(payloadTarget));
      setSavedTarget(payloadTarget);
      toast({
        title: 'Target Muhasabah Tersimpan (Mode Tamu)',
        description: 'Silakan masuk akun agar pengingat evaluasi malam dikirim ke WhatsApp Anda.',
      });
      return;
    }

    if (waReminderEnabled && !alreadySavedAdminWa && !savedAdminWa) {
      toast({
        variant: 'destructive',
        title: 'Wajib Simpan Nomor Admin',
        description: `Silakan simpan nomor ${ADMIN_WHATSAPP_NAME} (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan centang konfirmasi terlebih dahulu.`,
      });
      return;
    }

    setSavingTarget(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_muhasabah_target',
          target: payloadTarget,
          wa_reminder_enabled: waReminderEnabled,
          saved_admin_wa: savedAdminWa || alreadySavedAdminWa,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan target Muhasabah');
      }

      setSavedTarget(data.muhasabah_target || payloadTarget);
      if (savedAdminWa) setAlreadySavedAdminWa(true);
      toast({
        title: 'Target & Pengingat Muhasabah Disimpan!',
        description: data.wa_sent
          ? 'Konfirmasi target evaluasi diri telah dikirimkan ke WhatsApp Anda.'
          : waReminderEnabled
            ? 'Target muhasabah berhasil diperbarui.'
            : 'Target muhasabah disimpan (Pengingat WhatsApp dalam keadaan nonaktif).',
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Menyimpan Target',
        description: err.message,
      });
    } finally {
      setSavingTarget(false);
    }
  };

  const handleSendTestReminder = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Silakan Masuk Akun',
        description: 'Masuk akun terlebih dahulu untuk mengirim pengingat ke WhatsApp.',
      });
      return;
    }
    setSendingTestWa(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_test_reminder',
          program: 'muhasabah',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim pengingat WhatsApp');
      }
      toast({
        title: 'Pengingat Muhasabah Terkirim ke WhatsApp!',
        description: 'Silakan periksa pesan masuk di WhatsApp Anda.',
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Mengirim Pengingat WA',
        description: err.message,
      });
    } finally {
      setSendingTestWa(false);
    }
  };

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const thirtyDaysAgoStr = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  }, []);

  const logsOptions = useMemo(() => ({
    filters: [
      { column: 'user_id', operator: '==', value: user?.id },
      { column: 'date', operator: '>=', value: thirtyDaysAgoStr }
    ]
  }), [user?.id, thirtyDaysAgoStr]);

  const { data: mutabaahLogs, refresh: reloadMutabaah } = useCollection(user ? "mutabaah_logs" : null, logsOptions);

  const todayLogs = useMemo(() => {
    const fetched = mutabaahLogs?.filter((l: any) => l.date === todayStr) || [];
    const result = [...fetched];
    Object.entries(optimisticLogs).forEach(([activityId, completed]) => {
      const idx = result.findIndex(l => l.activity_id === activityId);
      if (idx !== -1) {
        result[idx] = { ...result[idx], completed };
      } else if (completed) {
        result.push({ activity_id: activityId, completed: true, date: todayStr });
      }
    });

    return result;
  }, [mutabaahLogs, todayStr, optimisticLogs]);

  const [guestHistoricalLogs, setGuestHistoricalLogs] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('muhasabah_guest_logs_history');
    if (saved) setGuestHistoricalLogs(JSON.parse(saved));
  }, []);

  const saveToGuestHistory = (activityId: string, completed: boolean, date: string) => {
    setGuestHistoricalLogs(prev => {
      const newHistory = completed 
        ? [...prev, { activity_id: activityId, completed, date }]
        : prev.filter(l => !(l.activity_id === activityId && l.date === date));
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const filtered = newHistory.filter(l => new Date(l.date) >= thirtyDaysAgo);
      
      localStorage.setItem('muhasabah_guest_logs_history', JSON.stringify(filtered));
      return filtered;
    });
  };

  const toggleMutabaah = async (activityId: string) => {
    if (!user) {
      const existing = localLogs.find((l: any) => l.activity_id === activityId);
      const completed = !existing?.completed;
      const newLogs = existing 
        ? localLogs.filter((l: any) => l.activity_id !== activityId)
        : [...localLogs, { activity_id: activityId, completed: true, date: todayStr }];
      
      setLocalLogs(newLogs);
      saveToGuestHistory(activityId, completed, todayStr);
      
      toast({
        title: "Langkah Tersimpan (Lokal)",
        description: "Masyallah! Login untuk simpan permanen & raih HI Poin.",
      });
      return;
    }
    const existing = todayLogs?.find((l: any) => l.activity_id === activityId);
    const completed = !existing?.completed;

    setOptimisticLogs(prev => ({ ...prev, [activityId]: completed }));
    
    const { error } = await db
      .from("mutabaah_logs")
      .upsert({
        user_id: user.id,
        activity_id: activityId,
        date: todayStr,
        completed
      }, { onConflict: 'user_id,activity_id,date' });

    if (error) {
       setOptimisticLogs(prev => {
        const next = { ...prev };
        delete next[activityId];
        return next;
      });
      toast({
        title: "Gagal Menyimpan",
        description: `Error: ${error.message}. Mohon hubungi admin.`,
        variant: "destructive"
      });
      return;
    }

    reloadMutabaah();
  };

  const progressCount = useMemo(() => {
    const logs = user ? todayLogs : localLogs;
    return muhasabahItems.filter(m => logs?.find((l: any) => l.activity_id === m.id)?.completed).length;
  }, [user, todayLogs, localLogs, muhasabahItems]);

  const currentWeek = useMemo(() => {
    const today = new Date();
    const day = today.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + diffToMon + i);
      return d.toISOString().split('T')[0];
    });
  }, []);

  const history30Days = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      return d.toISOString().split('T')[0];
    });
  }, []);

  const effectiveTargetPoints = savedTarget?.daily_target_points || muhasabahItems.length;
  const progressPercent = Math.min(100, Math.round((progressCount / muhasabahItems.length) * 100));
  const targetAchievementPercent = Math.min(
    100,
    Math.round((progressCount / Math.max(1, effectiveTargetPoints)) * 100)
  );

  const monitoringStats = useMemo(() => {
    const logsData = user ? mutabaahLogs : guestHistoricalLogs;
    if (!logsData) return null;
    
    const itemStats = muhasabahItems.map(item => {
      const logs = logsData.filter((l: any) => l.activity_id === item.id);
      const uniqueCompletedDates = new Set(
        logs.filter((l: any) => l.completed).map((l: any) => l.date)
      );
      const percent = Math.round((uniqueCompletedDates.size / 30) * 100);
      return { ...item, completedCount: uniqueCompletedDates.size, percent };
    });

    const averageMonthly = Math.round(
      itemStats.reduce((acc, curr) => acc + curr.percent, 0) / muhasabahItems.length
    ) || 0;

    const yearlyProjection = Math.round(averageMonthly * 0.9);

    let currentStreak = 0;
    let tempDate = new Date();
    for (let i = 0; i < 30; i++) {
      const dStr = tempDate.toISOString().split('T')[0];
      const dayLogs = logsData.filter((l: any) => l.date === dStr && l.completed);
      if (dayLogs.length > 0) {
        currentStreak++;
        tempDate.setDate(tempDate.getDate() - 1);
      } else {
        if (i === 0) {
          tempDate.setDate(tempDate.getDate() - 1);
          continue; 
        }
        break;
      }
    }

    const heatmap = history30Days.map(dStr => {
      const dayLogs = logsData.filter((l: any) => l.date === dStr && l.completed && l.activity_id.startsWith('m_'));
      const uniqueDay = new Set(dayLogs.map((l: any) => l.activity_id));
      const percent = muhasabahItems.length > 0 ? (uniqueDay.size / muhasabahItems.length) : 0;
      
      let level = 0;
      if (percent > 0) level = 1;
      if (percent > 0.3) level = 2;
      if (percent > 0.6) level = 3;
      if (percent > 0.8) level = 4;

      return { date: dStr, level, count: uniqueDay.size };
    });

    const dailyTrend = history30Days.slice(-7).map(dStr => {
      const dayLogs = logsData.filter((l: any) => l.date === dStr && l.completed && l.activity_id.startsWith('m_'));
      const uniqueDay = new Set(dayLogs.map((l: any) => l.activity_id));
      return {
        date: dStr,
        percent: muhasabahItems.length > 0 ? Math.min(100, Math.round((uniqueDay.size / muhasabahItems.length) * 100)) : 0
      };
    });

    return {
      averageMonthly,
      yearlyProjection,
      currentStreak,
      heatmap,
      dailyTrend
    };
  }, [user, mutabaahLogs, guestHistoricalLogs, muhasabahItems, history30Days]);

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Selaras dengan Halaman Hi Tikrar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 px-1">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-primary mb-1">
            <Heart className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Muhasabah • Evaluasi Hati &amp; Akhlak
            </span>
          </div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Muhasabah Diri Harian</h1>
          <p className="text-muted-foreground text-sm">
            Evaluasi penjagaan hati, lisan, dan akhlak harian {salutation} agar senantiasa terjaga di atas ketaatan.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-end shrink-0">
          {user && (
            <WaReminderBar
              program="muhasabah"
              iconOnly
              onToggleChange={(val) => setWaReminderEnabled(val)}
            />
          )}
          {savedTarget && (
            <Badge
              variant="outline"
              className="border-amber-300 bg-amber-50 text-amber-900 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              onClick={() => setActiveTab('target')}
            >
              Target: {progressCount}/{savedTarget.daily_target_points} Poin ({targetAchievementPercent}%)
            </Badge>
          )}
          <Badge className="bg-primary text-white px-3.5 py-1.5 rounded-xl text-xs font-bold">
            {user ? `${progressPercent}% Tuntas Hari Ini` : 'Mode Preview'}
          </Badge>
        </div>
      </div>

      {/* Guest Preview Banner */}
      {!user && (
        <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
            <p className="text-xs font-bold text-amber-950">
              Masuk akun untuk menyimpan evaluasi muhasabah diri {salutation} secara permanen &amp; mengatur pengingat WhatsApp.
            </p>
          </div>
          <Button asChild size="sm" className="bg-primary hover:bg-primary/90 text-white font-bold text-xs h-8 px-3.5 rounded-xl shrink-0">
            <Link href="/login">Masuk Akun</Link>
          </Button>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 h-auto sm:h-12 bg-muted/50 p-1 rounded-xl gap-1">
          <TabsTrigger 
            value="evaluasi" 
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <CheckSquare className="w-4 h-4 shrink-0" /> Evaluasi Hari Ini
          </TabsTrigger>
          <TabsTrigger 
            value="target" 
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <TargetIcon className="w-4 h-4 shrink-0" /> Target &amp; Pengingat WA
          </TabsTrigger>
          <TabsTrigger 
            value="monitoring" 
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <BarChart3 className="w-4 h-4 shrink-0" /> Rekap 30 Hari
          </TabsTrigger>
        </TabsList>

        <TabsContent value="evaluasi" className="mt-0 outline-none">
          <div className="w-full space-y-6">
            {/* Progress Card */}
            <Card className="border-none shadow-xl bg-white overflow-hidden relative border-b-4 border-[#D4AF37]">
              <CardContent className="p-6">
                <div className="flex flex-wrap justify-between items-end gap-3 mb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">
                        {savedTarget
                          ? `Target Penjagaan (${savedTarget.preset_label})`
                          : 'Evaluasi Diri (Self Evaluation)'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('target')}
                        className="text-[10px] font-black text-primary underline hover:opacity-80"
                      >
                        Atur Target
                      </button>
                    </div>
                    <h2 className="text-3xl font-black text-black leading-none">
                      {progressCount}{' '}
                      <span className="text-sm font-bold text-muted-foreground">
                        / {savedTarget ? `${savedTarget.daily_target_points} Target Poin` : `${muhasabahItems.length} Poin`}
                      </span>
                    </h2>
                    {savedTarget?.personal_guard_focus && (
                      <p className="text-xs font-bold text-amber-900 pt-1">
                        🛡️ Fokus: {savedTarget.personal_guard_focus}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#800000]">
                      {savedTarget ? `${targetAchievementPercent}%` : `${progressPercent}%`}
                    </p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Hati &amp; Akhlak</p>
                  </div>
                </div>
                <Progress
                  value={savedTarget ? targetAchievementPercent : progressPercent}
                  className="h-3 bg-amber-50 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-[#800000] [&>div]:to-[#D4AF37]"
                />
              </CardContent>
            </Card>

            {/* Detailed Sections */}
            <div className="space-y-8">
              {Array.from(new Set(muhasabahItems.map(m => m.sub))).map(sub => {
                const isPriorityPillar = savedTarget?.focus_pillars?.includes(sub);
                return (
                  <div key={sub} className="space-y-3">
                    <div className="flex items-center gap-2 px-1">
                      <h3 className="text-[11px] font-black text-[#800000] uppercase tracking-[0.2em]">{sub}</h3>
                      {isPriorityPillar && (
                        <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 border-none text-[9px] font-black px-2 py-0">
                          Pilar Prioritas
                        </Badge>
                      )}
                      <div className="h-[1px] flex-1 bg-orange-100" />
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2">
                      {muhasabahItems.filter(m => m.sub === sub).map(item => {
                        const isDone = user
                          ? todayLogs?.find((l: any) => l.activity_id === item.id)?.completed
                          : localLogs.find((l: any) => l.activity_id === item.id)?.completed;

                        return (
                          <Card 
                            key={item.id}
                            className={cn(
                              "border-none shadow-sm transition-all cursor-pointer active:scale-[0.98] group overflow-hidden relative",
                              isDone ? "bg-amber-50/30" : "bg-white hover:bg-white/80"
                            )}
                            onClick={() => toggleMutabaah(item.id)}
                          >
                            {isDone && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#D4AF37]" />}
                            <CardContent className="p-4 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                                <div className={cn(
                                  "w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-sm shrink-0 border-2",
                                  isDone 
                                    ? "bg-[#D4AF37] border-[#D4AF37] text-white scale-105" 
                                    : "bg-orange-50/50 border-orange-100 text-orange-200 group-hover:border-amber-200"
                                )}>
                                  {isDone ? (
                                    <CheckSquare className="w-5 h-5" />
                                  ) : (
                                    <div className="w-5 h-5 rounded border-2 border-current opacity-20" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <div className={cn("p-1 rounded-md shrink-0", isDone ? "bg-amber-100/50 text-[#D4AF37]" : "bg-slate-100 text-slate-400")}>
                                       {sub === '4 Syarat Wanita Surga' ? <Heart className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                                    </div>
                                    <p className={cn("text-xs font-bold transition-all truncate", isDone ? "text-amber-900" : "text-black")}>
                                      {item.label}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <Info className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                                    <p className="text-[9px] text-muted-foreground font-medium uppercase truncate">
                                      {item.dalil}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              
                               <div className="flex flex-col items-end gap-1 shrink-0">
                                 <p className="text-[8px] font-bold text-muted-foreground uppercase">SEN-MIN</p>
                                 <div className="flex gap-0.5">
                                    {currentWeek.map((date, i) => {
                                      const wasDone = user
                                        ? mutabaahLogs?.find((l: any) => l.activity_id === item.id && l.date === date)?.completed
                                        : guestHistoricalLogs.find((l: any) => l.activity_id === item.id && l.date === date)?.completed;
                                      
                                      const dayName = ['S', 'S', 'R', 'K', 'J', 'S', 'M'][i];
                                      const isToday = date === todayStr;

                                      return (
                                        <div 
                                          key={i} 
                                          className={cn(
                                            "w-2 h-2 rounded-full flex items-center justify-center text-[5px] font-black transition-all", 
                                            wasDone ? "bg-amber-500 text-white scale-110 shadow-sm" : "bg-slate-100 text-slate-400",
                                            isToday && !wasDone && "border border-amber-300 animate-pulse"
                                          )} 
                                          title={date}
                                        >
                                          {dayName}
                                        </div>
                                      );
                                    })}
                                 </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: TARGET & PENGINGAT WA HI MUHASABAH (Khusus Evaluasi Hati, Lisan & Akhlak) */}
        <TabsContent value="target" className="mt-0 outline-none">
          <div className="w-full space-y-6">
            {savedTarget && (
              <Card className="border-2 border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 shadow-sm overflow-hidden">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-[#800000] text-white text-[10px] font-black uppercase">
                          Target Muhasabah Aktif
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-black uppercase",
                            waReminderEnabled
                              ? "border-amber-300 bg-amber-100/70 text-amber-900"
                              : "border-slate-300 bg-slate-100 text-slate-600"
                          )}
                        >
                          {waReminderEnabled ? '🔔 Pengingat WA Aktif' : '🔕 Pengingat WA Nonaktif'}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-black text-slate-900">
                        {savedTarget.preset_label} • Minimal {savedTarget.daily_target_points}/14 Poin Terjaga
                      </h3>
                      <p className="text-xs text-slate-700 font-bold">
                        🛡️ Fokus Penjagaan: {savedTarget.personal_guard_focus}
                      </p>
                      <p className="text-xs text-slate-600 font-medium">
                        Evaluasi {savedTarget.active_days_per_week} malam/pekan • Jadwal Pengingat WA: Pukul {savedTarget.evening_reminder_time} WIB
                      </p>
                    </div>
                    {user && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={sendingTestWa}
                        onClick={handleSendTestReminder}
                        className="rounded-xl border-amber-400 bg-white hover:bg-amber-50 text-amber-950 font-bold text-xs gap-1.5 shrink-0"
                      >
                        {sendingTestWa ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Kirim Pengingat Evaluasi ke WA
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-none shadow-lg bg-white overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-[#800000] via-red-900 to-[#D4AF37] text-white p-6">
                <div className="flex items-center gap-2 text-amber-200 text-[10px] font-black uppercase tracking-widest mb-1">
                  <Heart className="w-4 h-4" /> Komitmen Tazkiyatun Nafs (Penjagaan Hati &amp; Lisan)
                </div>
                <CardTitle className="text-xl font-black">
                  Atur Target Hi Muhasabah &amp; Pengingat Evaluasi Malam
                </CardTitle>
                <p className="text-xs text-white/90 leading-relaxed mt-1">
                  Target Hi Muhasabah dirancang khusus untuk evaluasi penjagaan diri sebelum tidur: menjaga 4 syarat wanita surga, menjauhi dosa-dosa lisan/hati, serta membiasakan akhlak mulia.
                </p>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* 1. Pilih Paket Penjagaan Muhasabah */}
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    1. Pilih Paket Target Penjagaan Diri
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {MUHASABAH_PRESETS.map((preset) => {
                      const selected = presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={cn(
                            "text-left rounded-2xl border-2 p-4 transition-all flex flex-col justify-between gap-3",
                            selected
                              ? "border-[#800000] bg-amber-50/50 shadow-md"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          )}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-black text-slate-900">{preset.label}</span>
                              {selected && (
                                <span className="h-5 w-5 rounded-full bg-[#800000] text-white flex items-center justify-center">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] font-black border-none px-2 py-0.5",
                                selected ? "bg-[#800000]/10 text-[#800000]" : "bg-slate-100 text-slate-700"
                              )}
                            >
                              {preset.badge}
                            </Badge>
                            <p className="text-xs text-slate-600 leading-relaxed pt-1">
                              {preset.subtitle}
                            </p>
                          </div>
                          <div className="text-[11px] font-bold text-slate-500 border-t border-slate-100 pt-2">
                            Evaluasi: {preset.daysPerWeek} Malam / Pekan
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Fokus Penjagaan Utama Pribadi */}
                <div className="space-y-2.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    2. Fokus Penjagaan Utama yang Ingin Diperbaiki Bulan Ini
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PERSONAL_GUARD_OPTIONS.map((opt) => {
                      const active = personalGuardFocus === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPersonalGuardFocus(opt)}
                          className={cn(
                            "text-left px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2",
                            active
                              ? "bg-[#800000] text-white border-[#800000] shadow-sm"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          )}
                        >
                          <Shield className={cn("w-3.5 h-3.5 shrink-0", active ? "text-amber-300" : "text-slate-400")} />
                          <span className="truncate">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Target Poin Evaluasi & Frekuensi Malam */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                        3. Target Poin Terjaga / Hari
                      </label>
                      <span className="text-sm font-black text-[#800000]">
                        {dailyTargetPoints} / 14 Poin ({Math.round((dailyTargetPoints / 14) * 100)}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={14}
                      value={dailyTargetPoints}
                      onChange={(e) => setDailyTargetPoints(Number(e.target.value))}
                      className="w-full accent-[#800000] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>4 Poin (Syarat Utama)</span>
                      <span>11 Poin (Lisan &amp; Hati)</span>
                      <span>14 Poin (Kamilah)</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                        4. Komitmen Malam Evaluasi / Pekan
                      </label>
                      <span className="text-sm font-black text-[#800000]">
                        {activeDaysPerWeek} Malam / Pekan
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {[4, 5, 6, 7].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setActiveDaysPerWeek(d)}
                          className={cn(
                            "py-2 rounded-xl text-xs font-black border transition-all",
                            activeDaysPerWeek === d
                              ? "bg-[#800000] text-white border-[#800000] shadow-sm"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {d} Malam
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Pilar Prioritas Muhasabah */}
                <div className="space-y-2.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    5. Pilar Muhasabah yang Diprioritaskan
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_MUHASABAH_PILLARS.map((pillar) => {
                      const active = focusPillars.includes(pillar);
                      return (
                        <button
                          key={pillar}
                          type="button"
                          onClick={() => toggleFocusPillar(pillar)}
                          className={cn(
                            "px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5",
                            active
                              ? "bg-amber-100 border-amber-400 text-amber-950 shadow-sm"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />}
                          {pillar}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6. Pengingat WhatsApp Evaluasi Malam (Bisa Dinonaktifkan oleh User) */}
                <div className="rounded-2xl border-2 border-amber-200/80 bg-amber-50/50 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "p-2.5 rounded-xl shrink-0",
                          waReminderEnabled ? "bg-primary text-white" : "bg-slate-200 text-slate-500"
                        )}
                      >
                        {waReminderEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-slate-900">
                            6. Pengingat WhatsApp Hi Muhasabah
                          </h4>
                          <Badge
                            className={cn(
                              "text-[10px] font-black uppercase border-none",
                              waReminderEnabled
                                ? "bg-primary text-white"
                                : "bg-slate-300 text-slate-700"
                            )}
                          >
                            {waReminderEnabled ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {waReminderEnabled
                            ? 'Sistem akan mengirim pengingat evaluasi diri sebelum tidur ke WhatsApp Anda.'
                            : 'Pengingat WhatsApp Hi Muhasabah dinonaktifkan. Anda tidak akan menerima pesan pengingat.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="text-xs font-bold text-slate-600">
                        {waReminderEnabled ? 'Aktifkan WA' : 'Nonaktif'}
                      </span>
                      <Switch
                        checked={waReminderEnabled}
                        onCheckedChange={setWaReminderEnabled}
                      />
                    </div>
                  </div>

                  {Boolean(user) && waReminderEnabled && !alreadySavedAdminWa && (
                    <SaveAdminWaCard
                      checked={savedAdminWa}
                      onCheckedChange={setSavedAdminWa}
                      salutation={salutation}
                      idPrefix="muhasabah-target-admin-wa"
                    />
                  )}

                  {waReminderEnabled && (
                    <div className="pt-2 border-t border-amber-200/70 max-w-xs space-y-1.5">
                      <label className="text-[11px] font-black text-stone-800 uppercase block">
                        Jam Pengingat Muhasabah Malam (Sebelum Tidur)
                      </label>
                      <Input
                        type="time"
                        value={eveningReminderTime}
                        onChange={(e) => setEveningReminderTime(e.target.value)}
                        className="bg-white border-amber-200 rounded-xl font-bold text-sm"
                      />
                    </div>
                  )}
                </div>

                {/* 7. Tekad & Doa Muhasabah */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    7. Tekad &amp; Doa Penjagaan Diri (Opsional)
                  </label>
                  <Input
                    placeholder="Contoh: Ya Allah, bantulah hamba menjaga lisan dari ghibah dan lembutkan hati hamba..."
                    value={muhasabahPledge}
                    onChange={(e) => setMuhasabahPledge(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-slate-500 font-medium">
                    {waReminderEnabled
                      ? '✅ Notifikasi ringkasan target Muhasabah akan langsung dikirim ke WhatsApp Anda saat disimpan.'
                      : 'ℹ️ Target Muhasabah akan disimpan tanpa mengirim pesan WhatsApp.'}
                  </p>
                  <Button
                    type="button"
                    onClick={handleSaveMuhasabahTarget}
                    disabled={savingTarget}
                    className="bg-[#800000] hover:bg-[#6a0000] text-white font-black rounded-xl px-6 py-5 text-sm gap-2 shadow-lg"
                  >
                    {savingTarget ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Simpan Target &amp; Pengingat Muhasabah
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="monitoring" className="mt-0 outline-none">
          <div className="w-full space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Streak Card */}
              <Card className="bg-gradient-to-br from-[#800000] to-red-600 border-none shadow-lg p-6 text-white relative overflow-hidden h-full flex flex-col justify-between">
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2 opacity-90">
                    <Flame className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Istiqomah Beruntun</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black">{monitoringStats?.currentStreak || 0}</span>
                    <span className="text-sm font-bold opacity-80 uppercase tracking-tighter">Hari</span>
                  </div>
                </div>
                <div className="relative z-10 mt-4">
                  <p className="text-[10px] font-medium leading-relaxed opacity-90">
                    Masyallah! Terus jaga muhasabahmu. {monitoringStats?.currentStreak && monitoringStats.currentStreak > 3 ? 'Pertahankan api semangat ini!' : 'Mulai langkah istiqomahmu hari ini.'}
                  </p>
                </div>
                <Flame className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 rotate-12" />
              </Card>

              {/* Today's Target Card */}
              <Card className="border-none shadow-sm p-6 bg-white flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-orange-50 rounded-lg">
                      <TargetIcon className="w-3.5 h-3.5 text-orange-600" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Evaluasi Hari Ini</span>
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-4xl font-black text-slate-800">{progressCount}</span>
                    <span className="text-sm font-black text-slate-400 uppercase tracking-tighter">
                      / {savedTarget ? `${savedTarget.daily_target_points} target` : `${muhasabahItems.length} evaluasi`}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-orange-500 h-full transition-all duration-1000" 
                      style={{ width: `${savedTarget ? targetAchievementPercent : progressPercent}%` }}
                    />
                  </div>
                </div>
                <p className="text-[10px] font-bold text-orange-600 mt-4 uppercase tracking-wide">
                  {(savedTarget ? targetAchievementPercent : progressPercent) >= 100
                    ? '🎉 Masyallah! Target evaluasi tercapai.'
                    : 'Semangat! Teruskan muhasabahnya.'}
                </p>
              </Card>
            </div>

            {/* Kalender Kebaikan (Heatmap) */}
            <Card className="border-none shadow-sm p-6 bg-white overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-50 rounded-lg">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Kalender Muhasabah (30 Hari)</span>
                </div>
                <div className="flex items-center gap-1.5">
                   <span className="text-[8px] font-bold text-slate-400">Jarang</span>
                   {[0,1,2,3,4].map(l => (
                     <div key={l} className={cn(
                       "w-2.5 h-2.5 rounded-sm",
                       l === 0 ? "bg-slate-100" : 
                       l === 1 ? "bg-amber-100" :
                       l === 2 ? "bg-amber-300" :
                       l === 3 ? "bg-orange-500" : "bg-orange-700"
                     )} />
                   ))}
                   <span className="text-[8px] font-bold text-slate-400">Istiqomah</span>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-1.5 justify-between">
                {monitoringStats?.heatmap.map((day, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "w-[calc(100%/10-6px)] aspect-square rounded-sm transition-all duration-500",
                      day.level === 0 ? "bg-slate-100" : 
                      day.level === 1 ? "bg-amber-100" :
                      day.level === 2 ? "bg-amber-300" :
                      day.level === 3 ? "bg-orange-500" : "bg-orange-700"
                    )}
                    title={`${day.date}: ${day.count} amalan`}
                  />
                ))}
              </div>
            </Card>

            {/* Daily Trend Chart */}
            <Card className="border-none shadow-sm p-6 overflow-hidden">
               <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                 <BarChart3 className="w-4 h-4 text-[#800000]" /> Tren Muhasabah 7 Hari
               </h3>
               <div className="flex items-end justify-between h-32 gap-2">
                 {monitoringStats?.dailyTrend.map((day, i) => (
                   <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                     <div className="w-full bg-slate-50 rounded-t-lg relative h-full flex items-end">
                       <div 
                        className="w-full bg-gradient-to-t from-[#800000] to-[#D4AF37] rounded-t-lg transition-all duration-500 group-hover:opacity-80" 
                        style={{ height: `${day.percent}%` }}
                       >
                         <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[8px] font-black opacity-0 group-hover:opacity-100 transition-opacity">
                           {day.percent}%
                         </div>
                       </div>
                     </div>
                     <span className="text-[8px] font-bold text-muted-foreground group-hover:text-black transition-colors">
                       {day.date.split('-').slice(1).reverse().join('/')}
                     </span>
                   </div>
                 ))}
               </div>
            </Card>

            {/* Nutrisi Qolbu */}
            <Card className="border-none shadow-sm bg-white overflow-hidden relative border-t-4 border-[#800000]">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-orange-50 p-2 rounded-xl">
                    <QuoteIcon className="w-4 h-4 text-[#800000]" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-black">Nutrisi Qolbu</h4>
                    <p className="text-[8px] font-bold text-muted-foreground uppercase mt-0.5">Renungan Muhasabah Diri</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-amber-50/50 p-5 rounded-2xl border border-amber-100 flex gap-4">
                    <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-1" />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[7px] h-3.5 px-1 font-black uppercase border-amber-200 text-amber-600 bg-amber-50/50">
                          {quote.type === 'ayat' ? 'Al-Qur\'an' : 'Hadits Shahih'}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium italic leading-relaxed text-amber-900">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      <div className="flex items-center justify-between">
                         <p className="text-[10px] font-black uppercase tracking-widest text-amber-700">{quote.source}</p>
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           className="h-6 text-[9px] font-black uppercase text-amber-600 hover:bg-amber-100"
                           onClick={() => setQuote(getRandomQuote())}
                         >
                           Hikmah Selanjutnya
                         </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Total Poin Card */}
            <Card className="bg-gradient-to-r from-[#D4AF37] to-[#800000] p-6 rounded-3xl text-white shadow-xl shadow-[#800000]/20">
              <div className="flex items-center justify-between">
                 <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 mb-1">Total HI Poin Muhasabah</p>
                   <h3 className="text-3xl font-black">{(mutabaahLogs?.filter((l: any) => l.completed && l.activity_id.startsWith('m_')).length || 0) * 5} <span className="text-sm font-bold opacity-70">POIN</span></h3>
                 </div>
                 <div className="bg-white/20 p-3 rounded-2xl">
                   <Zap className="w-8 h-8 text-amber-100 fill-current" />
                 </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
