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
  Star,
  Sun,
  Moon,
  Droplets,
  Shield,
  Activity,
  Book,
  MessageSquare,
  RotateCcw,
  Home,
  CheckSquare,
  ChevronLeft,
  Clock,
  BookOpen,
  Zap,
  ArrowRight,
  Settings2,
  Trophy,
  Quote as QuoteIcon,
  Flame,
  BarChart3,
  TrendingUp,
  Target as TargetIcon,
  Calendar,
  Bell,
  BellOff,
  Send,
  Loader2,
  Check,
} from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import Link from "next/link";
import { useUser, db } from "@/db";
import { useDoc, useCollection } from "@/db";
import React, { useMemo, useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { getRandomQuote } from "@/lib/mutabaah-quotes";
import { useToast } from "@/hooks/use-toast";
import { WaReminderBar } from "@/components/common/wa-reminder-bar";
import { SaveAdminWaCard } from "@/components/common/save-admin-wa-card";
import { ADMIN_WHATSAPP_LOCAL, ADMIN_WHATSAPP_NAME } from "@/lib/whatsapp";
import { useUserPermissions } from "@/lib/permissions";
import { canAccessDoaDzikirMenu } from "@/lib/doa-dzikir";
import {
  getMutabaahReadHref,
  getMutabaahTodayStr,
  markMutabaahDone,
  normalizeMutabaahDateStr,
  readGuestMutabaahHistory,
  saveToGuestHistory as persistGuestMutabaahHistory,
} from "@/lib/mutabaah";

interface MutabaahTargetConfig {
  preset_id: string;
  preset_label: string;
  daily_target_count: number;
  active_days_per_week: number;
  focus_categories: string[];
  morning_reminder_time: string;
  evening_reminder_time: string;
  commitment_note: string;
  updated_at?: string;
}

const MUTABAAH_PRESETS = [
  {
    id: 'pemula',
    label: 'Pemula Istiqomah',
    subtitle: 'Fokus Shalat 5 Waktu, Dzikir Pagi-Petang & Tilawah Harian',
    dailyCount: 12,
    daysPerWeek: 5,
    badge: '~43% Amalan',
    focusCategories: ['Subuh', 'Zhuhur & Ashar', 'Maghrib & Isya', 'Umum'],
  },
  {
    id: 'istiqomah',
    label: 'Menengah Sunnah',
    subtitle: 'Shalat Fardhu + Rawatib, Dhuha, Dzikir & Adab Sebelum Tidur',
    dailyCount: 18,
    daysPerWeek: 6,
    badge: '~65% Amalan (Direkomendasikan)',
    focusCategories: ['Subuh', 'Pagi & Dhuha', 'Zhuhur & Ashar', 'Maghrib & Isya', 'Sebelum Tidur', 'Umum'],
  },
  {
    id: 'kamilah',
    label: 'Kamilah Yaumiyah',
    subtitle: 'Komitmen Penuh Qiyamul Lail/Tahajjud hingga Seluruh Sunnah Harian',
    dailyCount: 25,
    daysPerWeek: 7,
    badge: '~90%+ Amalan',
    focusCategories: [
      'Malam & Bangun',
      'Subuh',
      'Pagi & Dhuha',
      'Zhuhur & Ashar',
      'Maghrib & Isya',
      'Sebelum Tidur',
      'Umum',
    ],
  },
];

const ALL_MUTABAAH_CATEGORIES = [
  'Malam & Bangun',
  'Subuh',
  'Pagi & Dhuha',
  'Zhuhur & Ashar',
  'Maghrib & Isya',
  'Sebelum Tidur',
  'Umum',
];

export default function MutabaahPage() {
  const { user } = useUser();
  const { isAdmin, isSuperAdmin } = useUserPermissions(user?.id);
  const showDoaDzikirLinks = canAccessDoaDzikirMenu({ isAdmin, isSuperAdmin });
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>('evaluasi');
  const [quote, setQuote] = useState(() => getRandomQuote());
  const [localLogs, setLocalLogs] = useState<any[]>([]);
  const [optimisticLogs, setOptimisticLogs] = useState<Record<string, boolean>>({});
  const [hijriData, setHijriData] = useState<any>(null);

  // Target & Reminder States
  const [presetId, setPresetId] = useState<string>('istiqomah');
  const [dailyTargetCount, setDailyTargetCount] = useState<number>(18);
  const [activeDaysPerWeek, setActiveDaysPerWeek] = useState<number>(6);
  const [focusCategories, setFocusCategories] = useState<string[]>([
    'Subuh',
    'Pagi & Dhuha',
    'Zhuhur & Ashar',
    'Maghrib & Isya',
    'Sebelum Tidur',
    'Umum',
  ]);
  const [morningReminderTime, setMorningReminderTime] = useState<string>('05:30');
  const [eveningReminderTime, setEveningReminderTime] = useState<string>('20:30');
  const [commitmentNote, setCommitmentNote] = useState<string>('');
  const [waReminderEnabled, setWaReminderEnabled] = useState<boolean>(true);
  const [alreadySavedAdminWa, setAlreadySavedAdminWa] = useState<boolean>(false);
  const [savedAdminWa, setSavedAdminWa] = useState<boolean>(false);
  const [savedTarget, setSavedTarget] = useState<MutabaahTargetConfig | null>(null);
  const [savingTarget, setSavingTarget] = useState<boolean>(false);
  const [sendingTestWa, setSendingTestWa] = useState<boolean>(false);

  useEffect(() => {
    const fetchHijri = async () => {
      try {
        const today = new Date();
        const dateStr = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;
        const res = await fetch(`https://api.aladhan.com/v1/gToH?date=${dateStr}`);
        const result = await res.json();
        if (result.data && result.data.hijri) {
          setHijriData(result.data.hijri);
        }
      } catch (e) {
        console.error("Failed to fetch Hijri date", e);
      }
    };
    fetchHijri();
  }, []);

  // Load saved target & WA reminder preference
  useEffect(() => {
    if (!user) {
      const localTargetRaw = localStorage.getItem('mutabaah_guest_target');
      if (localTargetRaw) {
        try {
          const parsed = JSON.parse(localTargetRaw);
          setSavedTarget(parsed);
          setPresetId(parsed.preset_id || 'istiqomah');
          setDailyTargetCount(Number(parsed.daily_target_count) || 18);
          setActiveDaysPerWeek(Number(parsed.active_days_per_week) || 6);
          if (Array.isArray(parsed.focus_categories)) setFocusCategories(parsed.focus_categories);
          if (parsed.morning_reminder_time) setMorningReminderTime(parsed.morning_reminder_time);
          if (parsed.evening_reminder_time) setEveningReminderTime(parsed.evening_reminder_time);
          if (parsed.commitment_note) setCommitmentNote(parsed.commitment_note);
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
            data.wa_reminders.global !== false && data.wa_reminders.mutabaah !== false;
          setWaReminderEnabled(active);
        }
        if (typeof data.has_saved_admin_wa === 'boolean') {
          setAlreadySavedAdminWa(data.has_saved_admin_wa);
          if (data.has_saved_admin_wa) setSavedAdminWa(true);
        }
        if (data.mutabaah_target) {
          const t = data.mutabaah_target as MutabaahTargetConfig;
          setSavedTarget(t);
          setPresetId(t.preset_id || 'istiqomah');
          setDailyTargetCount(Number(t.daily_target_count) || 18);
          setActiveDaysPerWeek(Number(t.active_days_per_week) || 6);
          if (Array.isArray(t.focus_categories) && t.focus_categories.length > 0) {
            setFocusCategories(t.focus_categories);
          }
          if (t.morning_reminder_time) setMorningReminderTime(t.morning_reminder_time);
          if (t.evening_reminder_time) setEveningReminderTime(t.evening_reminder_time);
          if (t.commitment_note) setCommitmentNote(t.commitment_note);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleSelectPreset = (preset: (typeof MUTABAAH_PRESETS)[number]) => {
    setPresetId(preset.id);
    setDailyTargetCount(preset.dailyCount);
    setActiveDaysPerWeek(preset.daysPerWeek);
    setFocusCategories(preset.focusCategories);
  };

  const toggleFocusCategory = (cat: string) => {
    setFocusCategories((prev) =>
      prev.includes(cat)
        ? prev.length > 1
          ? prev.filter((c) => c !== cat)
          : prev
        : [...prev, cat]
    );
  };

  const handleSaveMutabaahTarget = async () => {
    const selectedPreset =
      MUTABAAH_PRESETS.find((p) => p.id === presetId) || MUTABAAH_PRESETS[1];
    const payloadTarget: MutabaahTargetConfig = {
      preset_id: presetId,
      preset_label: selectedPreset.label,
      daily_target_count: dailyTargetCount,
      active_days_per_week: activeDaysPerWeek,
      focus_categories: focusCategories,
      morning_reminder_time: morningReminderTime,
      evening_reminder_time: eveningReminderTime,
      commitment_note: commitmentNote,
      updated_at: new Date().toISOString(),
    };

    if (!user) {
      localStorage.setItem('mutabaah_guest_target', JSON.stringify(payloadTarget));
      setSavedTarget(payloadTarget);
      toast({
        title: 'Target Mutaba\'ah Tersimpan (Mode Tamu)',
        description: 'Silakan masuk akun agar pengingat otomatis terkirim ke WhatsApp Anda.',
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
          action: 'save_mutabaah_target',
          target: payloadTarget,
          wa_reminder_enabled: waReminderEnabled,
          saved_admin_wa: savedAdminWa || alreadySavedAdminWa,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan target Mutaba\'ah');
      }

      setSavedTarget(data.mutabaah_target || payloadTarget);
      if (savedAdminWa) setAlreadySavedAdminWa(true);
      toast({
        title: 'Target & Pengingat Mutaba\'ah Disimpan!',
        description: data.wa_sent
          ? 'Konfirmasi target amalan yaumiyah telah dikirimkan ke WhatsApp Anda.'
          : waReminderEnabled
            ? 'Target harian berhasil diperbarui.'
            : 'Target harian disimpan (Pengingat WhatsApp dalam keadaan nonaktif).',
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
          program: 'mutabaah',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim pengingat WhatsApp');
      }
      toast({
        title: 'Pengingat WhatsApp Terkirim!',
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

  const baseActivities = useMemo(() => [
    { id: 'bangun', label: 'Doa Bangun Tidur', category: 'Malam & Bangun', dalil: 'HR. Bukhari: Mengidupkan hati setelah mati', icon: 'Sun' },
    { id: 'siwak', label: 'Bersiwak', category: 'Malam & Bangun', dalil: 'HR. Bukhari: Siwak membersihkan mulut & diridhai Allah', icon: 'Sparkles' },
    { id: 'tahajjud', label: 'Shalat Tahajjud', category: 'Malam & Bangun', dalil: 'HR. Muslim: Shalat malam paling utama setelah fardhu', icon: 'Moon' },
    { id: 'qabliyah_subuh', label: 'Shalat Qabliyah Subuh', category: 'Subuh', dalil: 'HR. Muslim: Lebih baik dari dunia & isinya', icon: 'Sun' },
    { id: 'subuh', label: 'Shalat Subuh', category: 'Subuh', dalil: 'HR. Muslim: Dalam jaminan Allah', icon: 'Home' },
    { id: 'dzikir_pagi', label: 'Dzikir Pagi', category: 'Subuh', dalil: 'QS. Al-Ahzab: 42', icon: 'Sun' },
    { id: 'dhuha', label: 'Shalat Dhuha', category: 'Pagi & Dhuha', dalil: 'HR. Muslim: Sedekah 360 persendian', icon: 'Sun' },
    { id: 'kajian', label: 'Menuntut Ilmu Syar\'i', category: 'Pagi & Dhuha', dalil: 'HR. Muslim: Memudahkan jalan ke surga', icon: 'BookOpen' },
    { id: 'qabliyah_zhuhur', label: 'Shalat Qabliyah Zhuhur', category: 'Zhuhur & Ashar', dalil: 'HR. Tirmidzi: Diharamkan neraka', icon: 'Clock' },
    { id: 'zhuhur', label: 'Shalat Zhuhur', category: 'Zhuhur & Ashar', dalil: 'HR. Bukhari: Amalan paling dicintai', icon: 'Sun' },
    { id: 'badiyah_zhuhur', label: 'Shalat Ba\'diyah Zhuhur', category: 'Zhuhur & Ashar', dalil: 'HR. Muslim: 12 rakaat surga', icon: 'Clock' },
    { id: 'qabliyah_ashar', label: 'Shalat Qabliyah Ashar', category: 'Zhuhur & Ashar', dalil: 'HR. Abu Dawud: Rahmat Allah', icon: 'Clock' },
    { id: 'ashar', label: 'Shalat Ashar', category: 'Zhuhur & Ashar', dalil: 'HR. Bukhari: Tidak terhapus amal', icon: 'Sun' },
    { id: 'dzikir_petang', label: 'Dzikir Petang', category: 'Zhuhur & Ashar', dalil: 'QS. Al-Furqan: 58', icon: 'Moon' },
    { id: 'maghrib', label: 'Shalat Maghrib', category: 'Maghrib & Isya', dalil: 'HR. Bukhari', icon: 'Moon' },
    { id: 'badiyah_maghrib', label: 'Shalat Ba\'diyah Maghrib', category: 'Maghrib & Isya', dalil: 'HR. Muslim', icon: 'Clock' },
    { id: 'isya', label: 'Shalat Isya', category: 'Maghrib & Isya', dalil: 'HR. Muslim: Pahala setengah malam', icon: 'Moon' },
    { id: 'badiyah_isya', label: 'Shalat Ba\'diyah Isya', category: 'Maghrib & Isya', dalil: 'HR. Muslim', icon: 'Clock' },
    { id: 'witir', label: 'Shalat Witir', category: 'Sebelum Tidur', dalil: 'HR. Bukhari: Allah menyukai ganjil', icon: 'Star' },
    { id: 'wudhu_tidur', label: 'Wudhu Tidur', category: 'Sebelum Tidur', dalil: 'HR. Thabrani: Disertai malaikat', icon: 'Droplets' },
    { id: 'al_mulk', label: 'Membaca Surat Al-Mulk', category: 'Sebelum Tidur', dalil: 'HR. Tirmidzi: Syafaat ampunan', icon: 'Book' },
    { id: 'ayat_kursi', label: 'Membaca Ayat Kursi', category: 'Sebelum Tidur', dalil: 'HR. Bukhari: Penjagaan dari setan hingga pagi', icon: 'Shield' },
    { id: 'doa_tidur', label: 'Doa Mau Tidur', category: 'Sebelum Tidur', dalil: 'HR. Bukhari', icon: 'Moon' },
    { id: 'evaluasi', label: 'Evaluasi Diri (Muhasabah)', category: 'Sebelum Tidur', dalil: 'Klik tombol di bawah untuk detail', icon: 'Activity' },
    { id: 'quran', label: 'Tilawah Al-Qur\'an', category: 'Umum', dalil: 'HR. Tirmidzi: 1 Huruf = 10 Kebaikan', icon: 'Book' },
    { id: 'doa_harian', label: 'Membaca Doa Harian', category: 'Umum', dalil: 'HR. Abu Dawud', icon: 'MessageSquare' },
    { id: 'tasbih_100', label: 'Bertasbih 100x', category: 'Umum', dalil: 'HR. Muslim: 1000 Pahala', icon: 'Zap' },
    { id: 'istighfar', label: 'Beristighfar (70-100x)', category: 'Umum', dalil: 'HR. Bukhari: Rasulullah >70x', icon: 'RotateCcw' },
  ], []);

  const { data: userData } = useDoc(user ? "users" : null, user?.id);
  const salutation = userData?.salutation || "Ukhti";

  const todayStr = useMemo(() => getMutabaahTodayStr(), []);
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

  const { data: rawMutabaahLogs, refresh: reloadMutabaah } = useCollection(user ? "mutabaah_logs" : null, logsOptions);
  const mutabaahLogs = useMemo(
    () =>
      rawMutabaahLogs?.map((l: any) => ({
        ...l,
        date: normalizeMutabaahDateStr(l.date),
      })),
    [rawMutabaahLogs]
  );

  const quizOptions = useMemo(() => (user?.id ? {
    filters: [
      { column: 'user_id', operator: '==', value: user.id },
      { column: 'created_at', operator: '>=', value: thirtyDaysAgoStr }
    ]
  } : null), [user?.id, thirtyDaysAgoStr]);

  const { data: quizAttempts } = useCollection(user ? "quiz_attempts" : null, quizOptions);

  const userWeeklyStats = useMemo(() => {
    if (!quizAttempts) return { weeklyPages: 0, activity7Days: [] };
    
    const dayOfWeek = new Date().getDay();
    const diffToMonday = new Date().getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(new Date().setDate(diffToMonday));
    monday.setHours(0,0,0,0);
    const startOfWeekStr = monday.toISOString().split('T')[0] + 'T00:00:00Z';

    const currentWeekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(d.getDate() + i);
      return d.toISOString().split('T')[0];
    });

    const activeDates = new Set();
    const weeklyPages = new Set();
    const totalPagesEver = new Set();

    quizAttempts.forEach(a => {
      const dateStr = a.created_at.split('T')[0];
      activeDates.add(dateStr);

      if (a.quiz_id?.startsWith('mufradat_page_') && a.is_passed) {
        const pageId = a.page_id || a.quiz_id.replace('mufradat_page_', '');
        if (pageId) totalPagesEver.add(Number(pageId));
        
        if (a.created_at >= startOfWeekStr) {
          weeklyPages.add(Number(pageId));
        }
      }
    });

    return {
      weeklyPages: weeklyPages.size,
      totalPagesEver: totalPagesEver.size,
      activity7Days: currentWeekDays.map(date => activeDates.has(date))
    };
  }, [quizAttempts]);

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
    const history = readGuestMutabaahHistory();
    setGuestHistoricalLogs(history);
    setLocalLogs(history.filter((l) => l.date === todayStr && l.completed));
  }, [todayStr]);

  const saveToGuestHistory = (activityId: string, completed: boolean, date: string) => {
    const filtered = persistGuestMutabaahHistory(activityId, completed, date);
    setGuestHistoricalLogs(filtered);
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
        description: "Masyaallah! Login untuk dapatkan HI Poin & simpan permanen.",
      });
      return;
    }
    const existing = todayLogs?.find((l: any) => l.activity_id === activityId);
    const completed = !existing?.completed;

    setOptimisticLogs((prev) => ({ ...prev, [activityId]: completed }));

    const { error } = completed
      ? await markMutabaahDone(db, user.id, activityId, todayStr)
      : await db
          .from("mutabaah_logs")
          .upsert(
            {
              user_id: user.id,
              activity_id: activityId,
              date: todayStr,
              completed: false,
            },
            { onConflict: "user_id,activity_id,date" }
          );

    if (error) {
      setOptimisticLogs((prev) => {
        const next = { ...prev };
        delete next[activityId];
        return next;
      });
      toast({
        title: "Gagal Menyimpan",
        description: `Error: ${error.message}. Mohon hubungi admin.`,
        variant: "destructive",
      });
      return;
    }

    reloadMutabaah();
  };

  const activeActivities = useMemo(() => {
    const activities = [...baseActivities];
    
    const tahajjudIdx = activities.findIndex(a => a.id === 'tahajjud');
    if (tahajjudIdx !== -1) {
      activities.splice(tahajjudIdx + 1, 0, { 
        id: 'doa_sahur', 
        label: 'Perbanyak Doa di Waktu Sahur', 
        category: 'Malam & Bangun', 
        dalil: 'HR. Bukhari & Muslim: Waktu mustajab di sepertiga malam', 
        icon: 'MessageSquare' 
      });
    }

    const day = new Date().getDay();
    if (day === 1 || day === 4) {
      activities.push({ 
        id: 'puasa_senin_kamis', 
        label: 'Puasa Sunnah Senin Kamis', 
        category: 'Umum', 
        dalil: 'HR. Tirmidzi: Amalan diangkat pada hari tersebut', 
        icon: 'Sun' 
      });
    }

    if (hijriData) {
      const hDay = parseInt(hijriData.day);
      if ([13, 14, 15].includes(hDay)) {
        activities.push({ 
          id: 'ayyamul_bidh', 
          label: 'Puasa Ayyamul Bidh', 
          category: 'Umum', 
          dalil: 'HR. Tirmidzi: Seperti puasa sepanjang tahun', 
          icon: 'Star' 
        });
      }
      if ([17, 19, 21].includes(hDay)) {
        activities.push({ 
          id: 'sunnah_bekam', 
          label: 'Sunnah Berbekam', 
          category: 'Kesehatan', 
          dalil: 'HR. Tirmidzi: Kesembuhan pada tiga hal...', 
          icon: 'Activity' 
        });
      }
    }

    return activities;
  }, [baseActivities, hijriData]);

  const progressCount = useMemo(() => {
    const logs = user ? todayLogs : localLogs;
    if (!logs) return 0;
    const activeIds = new Set(activeActivities.map(a => a.id));
    const uniqueCompleted = new Set(
      logs
        .filter((l: any) => l.completed && activeIds.has(l.activity_id))
        .map((l: any) => l.activity_id)
    );
    return uniqueCompleted.size;
  }, [user, todayLogs, localLogs, activeActivities]);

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

  const effectiveDailyTarget = savedTarget?.daily_target_count || activeActivities.length;
  const progressPercent = activeActivities.length > 0 
    ? Math.min(100, Math.round((progressCount / activeActivities.length) * 100)) 
    : 0;
  const targetAchievementPercent = effectiveDailyTarget > 0
    ? Math.min(100, Math.round((progressCount / effectiveDailyTarget) * 100))
    : 0;

  const monitoringStats = useMemo(() => {
    const logsData = user ? mutabaahLogs : guestHistoricalLogs;
    if (!logsData) return null;
    
    const activityStats = activeActivities.map(activity => {
      const logs = logsData.filter((l: any) => l.activity_id === activity.id);
      const uniqueCompletedDates = new Set(
        logs.filter((l: any) => l.completed).map((l: any) => l.date)
      );
      const percent = Math.round((uniqueCompletedDates.size / 30) * 100); 
      return { ...activity, completedCount: uniqueCompletedDates.size, percent };
    });

    const averageMonthly = Math.round(
      activityStats.reduce((acc, curr) => acc + curr.percent, 0) / activeActivities.length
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
      const dayLogs = logsData.filter((l: any) => l.date === dStr && l.completed && !l.activity_id.startsWith('m_'));
      const uniqueCount = new Set(dayLogs.map((l: any) => l.activity_id)).size;
      
      const percent = activeActivities.length > 0 ? (uniqueCount / activeActivities.length) : 0;
      let level = 0;
      if (percent > 0) level = 1;
      if (percent > 0.3) level = 2;
      if (percent > 0.6) level = 3;
      if (percent > 0.8) level = 4;

      return { date: dStr, level, count: uniqueCount };
    });

    const dailyTrend = history30Days.slice(-7).map(dStr => {
      const dayLogs = logsData.filter((l: any) => l.date === dStr && l.completed && !l.activity_id.startsWith('m_'));
      const uniqueCount = new Set(dayLogs.map((l: any) => l.activity_id)).size;
      return {
        date: dStr,
        percent: activeActivities.length > 0 ? Math.min(100, Math.round((uniqueCount / activeActivities.length) * 100)) : 0
      };
    });

    return {
      averageMonthly,
      yearlyProjection,
      currentStreak,
      heatmap,
      dailyTrend
    };
  }, [user, mutabaahLogs, guestHistoricalLogs, activeActivities, history30Days]);

  const IconMap: Record<string, any> = {
    Sun, Moon, BookOpen, Clock, Star, Droplets, Shield, Activity, Book, MessageSquare, RotateCcw, Sparkles, Home, CheckSquare, Zap
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Selaras dengan Halaman Hi Tikrar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 px-1">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-primary mb-1">
            <CheckSquare className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Mutaba&apos;ah • Amalan Yaumiyah HI AQLI
            </span>
          </div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Mutaba&apos;ah Yaumiyah</h1>
          <p className="text-muted-foreground text-sm">
            Catat dan pantau keistiqamahan ibadah harian {salutation} dari bangun tidur hingga menjelang tidur sesuai tuntunan Sunnah.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-end shrink-0">
          {user && (
            <WaReminderBar
              program="mutabaah"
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
              Target: {progressCount}/{savedTarget.daily_target_count} Amalan ({targetAchievementPercent}%)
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
              Masuk akun untuk menyimpan amalan harian {salutation} secara permanen &amp; mengaktifkan pengingat WhatsApp.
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
            <CheckSquare className="w-4 h-4 shrink-0" /> Amalan Hari Ini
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
            {/* Quote Card */}
            <Card className="border-none shadow-sm bg-gradient-to-br from-[#800000] to-red-900 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                <QuoteIcon className="w-20 h-20 rotate-12" />
              </div>
              <CardContent className="p-6 relative z-10">
                <div className="flex gap-4 items-start">
                  <div className="bg-white/20 p-2 rounded-xl">
                    <Sparkles className="w-5 h-5 text-amber-300" />
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-medium italic leading-relaxed">&ldquo;{quote.text}&rdquo;</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black uppercase tracking-widest text-amber-200">{quote.source}</p>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 text-[9px] font-black uppercase hover:bg-white/10 p-0 text-white/70"
                        onClick={() => setQuote(getRandomQuote())}
                      >
                        Ganti Motivasi
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Progress Card */}
            <Card className="border-none shadow-xl bg-white overflow-hidden relative border-b-4 border-[#D4AF37]">
              <CardContent className="p-6">
                <div className="flex flex-wrap justify-between items-end gap-3 mb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">
                        {savedTarget ? `Target Komitmen (${savedTarget.preset_label})` : 'Capaian Amalan Hari Ini'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('target')}
                        className="text-[10px] font-black text-primary underline hover:opacity-80"
                      >
                        Atur Target
                      </button>
                    </div>
                    <div className="flex items-end gap-2">
                      <h2 className="text-4xl font-black text-black leading-none">{progressCount}</h2>
                      <div className="flex flex-col">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase leading-none">
                          / {savedTarget ? `${savedTarget.daily_target_count} Target Amalan` : `${activeActivities.length} Total Amalan`}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {savedTarget && (
                            <Badge variant="outline" className="text-[9px] font-black border-amber-300 text-amber-900 bg-amber-50 px-1.5 py-0.5">
                              Total Sunnah: {activeActivities.length} Amalan
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[8px] font-black border-amber-300 text-amber-800 bg-amber-50 px-1.5 py-0.5 uppercase">
                            {userWeeklyStats.weeklyPages} Hal Mufradat Pekan Ini
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <div className="flex flex-col items-end gap-1.5">
                      <div className="bg-amber-100 text-[#800000] px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-sm">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        <span className="text-[10px] font-black uppercase">STREAK: {monitoringStats?.currentStreak || 0} HARI</span>
                        <div className="flex gap-0.5 ml-1 border-l border-amber-200 pl-2">
                           {userWeeklyStats.activity7Days.map((active, i) => (
                             <div key={i} className={cn("w-1 h-1 rounded-full", active ? "bg-orange-500" : "bg-amber-200/50")} />
                           ))}
                        </div>
                      </div>
                      <p className="text-2xl font-black text-[#800000]">
                        {savedTarget ? `${targetAchievementPercent}%` : `${progressPercent}%`}
                      </p>
                    </div>
                  </div>
                </div>
                <Progress
                  value={savedTarget ? targetAchievementPercent : progressPercent}
                  className="h-4 bg-amber-50 rounded-full [&>div]:bg-gradient-to-r [&>div]:from-[#800000] [&>div]:to-[#D4AF37]"
                />
              </CardContent>
            </Card>

            {/* Checklist Groups */}
            <div className="space-y-8">
              {Array.from(new Set(activeActivities.map(a => a.category))).map(category => {
                const isPriorityCategory = savedTarget?.focus_categories?.includes(category);
                return (
                  <div key={category} className="space-y-4">
                    <div className="flex items-center gap-3 px-1">
                      <h3 className="text-[11px] font-black text-black uppercase tracking-[0.2em]">{category}</h3>
                      {isPriorityCategory && (
                        <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 border-none text-[9px] font-black px-2 py-0">
                          Fokus Target
                        </Badge>
                      )}
                      <div className="h-[1px] flex-1 bg-slate-200" />
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {activeActivities.filter(activity => activity.category === category).map(activity => {
                        const isDone = user 
                          ? todayLogs?.find((l: any) => l.activity_id === activity.id)?.completed
                          : localLogs.find((l: any) => l.activity_id === activity.id)?.completed;
                        
                        const IconComponent = IconMap[activity.icon] || Sparkles;
                        const readHref = showDoaDzikirLinks ? getMutabaahReadHref(activity.id) : null;

                        return (
                          <Card 
                            key={activity.id}
                            className={cn(
                              "border-none shadow-sm transition-all cursor-pointer active:scale-[0.98] [&:has(a:active)]:scale-100 group overflow-hidden relative",
                              isDone ? "bg-primary/5 border border-primary/15" : "bg-white border border-stone-200/80 hover:border-primary/25 hover:shadow-md"
                            )}
                            onClick={() => toggleMutabaah(activity.id)}
                          >
                            {isDone && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                            <CardContent className="p-4 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                                <div className={cn(
                                  "w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-sm shrink-0 border-2",
                                  isDone 
                                    ? "bg-primary border-primary text-white scale-105" 
                                    : "bg-stone-50 border-stone-200 text-stone-300 group-hover:border-primary/35"
                                )}>
                                  {isDone ? (
                                    <CheckSquare className="w-5 h-5" />
                                  ) : (
                                    <div className="w-5 h-5 rounded border-2 border-current opacity-20" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <div className={cn("p-1 rounded-md shrink-0", isDone ? "bg-primary/10 text-primary" : "bg-stone-100 text-stone-400")}>
                                       <IconComponent className="w-3 h-3" />
                                    </div>
                                    <p className={cn("text-sm font-black transition-all truncate", isDone ? "text-primary" : "text-black")}>
                                      {activity.label}
                                    </p>
                                    {readHref && (
                                      <Link
                                        href={readHref}
                                        onClick={(e) => e.stopPropagation()}
                                        className="relative z-10 inline-flex items-center gap-1 rounded-full border border-[#800000]/25 bg-[#800000]/5 px-2.5 py-1 text-[10px] font-bold text-[#800000] hover:bg-[#800000] hover:text-white transition-colors shrink-0"
                                      >
                                        Baca
                                        <ArrowRight className="w-2.5 h-2.5" />
                                      </Link>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <p className="text-[9px] text-muted-foreground font-bold uppercase truncate">
                                      {activity.dalil}
                                    </p>
                                    {isDone && (
                                      <Badge variant="outline" className="text-[7px] h-3 px-1 border-amber-300 text-amber-800 bg-amber-50 shrink-0">
                                        ALHAMDULILLAH
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>

                               <div className="flex flex-col items-end gap-1 shrink-0">
                                 <p className="text-[8px] font-bold text-muted-foreground uppercase">SEN-MIN</p>
                                 <div className="flex gap-0.5">
                                    {currentWeek.map((date, i) => {
                                      const wasDone = user
                                        ? mutabaahLogs?.find((l: any) => l.activity_id === activity.id && l.date === date)?.completed
                                        : guestHistoricalLogs.find((l: any) => l.activity_id === activity.id && l.date === date)?.completed;
                                      
                                      const dayName = ['S', 'S', 'R', 'K', 'J', 'S', 'M'][i];
                                      const isToday = date === todayStr;

                                      return (
                                        <div 
                                          key={i} 
                                          className={cn(
                                            "w-2 h-2 rounded-full flex items-center justify-center text-[5px] font-black transition-all", 
                                            wasDone ? "bg-primary text-white scale-110 shadow-sm" : "bg-stone-100 text-stone-400",
                                            isToday && !wasDone && "border border-amber-400 animate-pulse"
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

        {/* TAB 2: TARGET & PENGINGAT WA HI MUTABA'AH (Dirancang khusus Amalan Yaumiyah, berbeda dari Mufradat/Tikrar) */}
        <TabsContent value="target" className="mt-0 outline-none">
          <div className="w-full space-y-6">
            {/* Active Target Banner if already configured */}
            {savedTarget && (
              <Card className="border-2 border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-primary/5 shadow-sm overflow-hidden">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary text-white text-[10px] font-black uppercase">
                          Target Aktif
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
                        Paket {savedTarget.preset_label} • Minimal {savedTarget.daily_target_count} Amalan / Hari
                      </h3>
                      <p className="text-xs text-slate-600 font-medium">
                        Komitmen {savedTarget.active_days_per_week} hari aktif/pekan • Jadwal Pengingat WA: Pagi {savedTarget.morning_reminder_time} WIB &amp; Malam {savedTarget.evening_reminder_time} WIB
                      </p>
                    </div>
                    {user && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={sendingTestWa}
                        onClick={handleSendTestReminder}
                        className="rounded-xl border-primary/30 bg-white hover:bg-primary/5 text-primary font-bold text-xs gap-1.5 shrink-0"
                      >
                        {sendingTestWa ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Kirim Pengingat ke WA Sekarang
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-none shadow-lg bg-white overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-[#800000] to-red-900 text-white p-6">
                <div className="flex items-center gap-2 text-amber-300 text-[10px] font-black uppercase tracking-widest mb-1">
                  <TargetIcon className="w-4 h-4" /> Komitmen Ibadah Harian
                </div>
                <CardTitle className="text-xl font-black">
                  Atur Target Amalan Yaumiyah &amp; Pengingat WhatsApp
                </CardTitle>
                <p className="text-xs text-white/85 leading-relaxed mt-1">
                  Berbeda dengan target hafalan Juz/Halaman, target Hi Mutaba&apos;ah berfokus pada konsistensi jumlah amalan sunnah &amp; wajib harian serta kategori waktu ibadah yang ingin {salutation} jaga.
                </p>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* 1. Pilih Paket Komitmen Amalan Harian */}
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    1. Pilih Paket Komitmen Amalan Harian
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {MUTABAAH_PRESETS.map((preset) => {
                      const selected = presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={cn(
                            "text-left rounded-2xl border-2 p-4 transition-all flex flex-col justify-between gap-3",
                            selected
                              ? "border-[#800000] bg-red-50/40 shadow-md"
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
                              {preset.dailyCount} Amalan/Hari • {preset.badge}
                            </Badge>
                            <p className="text-xs text-slate-600 leading-relaxed pt-1">
                              {preset.subtitle}
                            </p>
                          </div>
                          <div className="text-[11px] font-bold text-slate-500 border-t border-slate-100 pt-2">
                            Rekomendasi: {preset.daysPerWeek} Hari Aktif / Pekan
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Kustomisasi Angka Target Amalan & Hari Istiqomah */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                        2. Target Minimal Amalan / Hari
                      </label>
                      <span className="text-sm font-black text-[#800000]">
                        {dailyTargetCount} / 28 Amalan ({Math.round((dailyTargetCount / 28) * 100)}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={28}
                      value={dailyTargetCount}
                      onChange={(e) => setDailyTargetCount(Number(e.target.value))}
                      className="w-full accent-[#800000] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>5 Amalan (Ringan)</span>
                      <span>18 Amalan (Ideal)</span>
                      <span>28 Amalan (Kamilah)</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                        3. Target Hari Istiqomah / Pekan
                      </label>
                      <span className="text-sm font-black text-[#800000]">
                        {activeDaysPerWeek} Hari / Pekan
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
                          {d} Hari
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. Fokus Waktu Ibadah Prioritas */}
                <div className="space-y-2.5">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    4. Fokus Waktu Ibadah Prioritas (Pilih Kategori yang Ingin Dijaga Ketat)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_MUTABAAH_CATEGORIES.map((cat) => {
                      const active = focusCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleFocusCategory(cat)}
                          className={cn(
                            "px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5",
                            active
                              ? "bg-amber-100/80 border-amber-400 text-amber-950 shadow-sm"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />}
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Pengaturan Pengingat WhatsApp (Bisa Dinonaktifkan oleh User) */}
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
                            5. Pengingat WhatsApp Hi Mutaba&apos;ah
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
                            ? 'Sistem akan mengirim konfirmasi target dan pengingat ceklis amalan harian ke WhatsApp Anda.'
                            : 'Pengingat WhatsApp dinonaktifkan. Anda tidak akan menerima pesan pengingat Mutaba\'ah.'}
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
                      idPrefix="mutabaah-target-admin-wa"
                    />
                  )}

                  {waReminderEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-amber-200/70">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-stone-800 uppercase">
                          Waktu Pengingat Pagi (Dzikir Pagi &amp; Dhuha)
                        </label>
                        <Input
                          type="time"
                          value={morningReminderTime}
                          onChange={(e) => setMorningReminderTime(e.target.value)}
                          className="bg-white border-amber-200 rounded-xl font-bold text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-stone-800 uppercase">
                          Waktu Pengingat Malam (Rekap Sebelum Tidur)
                        </label>
                        <Input
                          type="time"
                          value={eveningReminderTime}
                          onChange={(e) => setEveningReminderTime(e.target.value)}
                          className="bg-white border-amber-200 rounded-xl font-bold text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Catatan / Niat Pribadi */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    6. Catatan Niat &amp; Doa Istiqomah (Opsional)
                  </label>
                  <Input
                    placeholder="Contoh: Bismillah, ingin menjaga shalat rawatib & dzikir pagi-petang tanpa putus bulan ini..."
                    value={commitmentNote}
                    onChange={(e) => setCommitmentNote(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-slate-500 font-medium">
                    {waReminderEnabled
                      ? '✅ Notifikasi ringkasan target akan langsung dikirim ke WhatsApp Anda saat disimpan.'
                      : 'ℹ️ Target akan disimpan tanpa mengirim pesan WhatsApp.'}
                  </p>
                  <Button
                    type="button"
                    onClick={handleSaveMutabaahTarget}
                    disabled={savingTarget}
                    className="bg-[#800000] hover:bg-[#6a0000] text-white font-black rounded-xl px-6 py-5 text-sm gap-2 shadow-lg"
                  >
                    {savingTarget ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Simpan Target &amp; Pengingat Mutaba&apos;ah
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
              <Card className="bg-gradient-to-br from-orange-500 to-red-600 border-none shadow-lg p-6 text-white relative overflow-hidden h-full flex flex-col justify-between">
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
                    Masyallah! Terus jaga amalanmu. {monitoringStats?.currentStreak && monitoringStats.currentStreak > 3 ? 'Pertahankan api semangat ini!' : 'Mulai langkah istiqomahmu hari ini.'}
                  </p>
                </div>
                <Flame className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 rotate-12" />
              </Card>

              {/* Today's Target Card */}
              <Card className="border-none shadow-sm p-6 bg-white flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-primary/10 rounded-lg">
                      <TargetIcon className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Target Hari Ini</span>
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-4xl font-black text-slate-800">{progressCount}</span>
                    <span className="text-sm font-black text-slate-400 uppercase tracking-tighter">
                      / {savedTarget ? `${savedTarget.daily_target_count} target` : `${activeActivities.length} amalan`}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-primary to-amber-500 h-full transition-all duration-1000" 
                      style={{ width: `${savedTarget ? targetAchievementPercent : progressPercent}%` }}
                    />
                  </div>
                </div>
                <p className="text-[10px] font-bold text-primary mt-4 uppercase tracking-wide">
                  {(savedTarget ? targetAchievementPercent : progressPercent) >= 100
                    ? '🎉 Sempurna! Target harian tuntas.'
                    : 'Semangat! Selesaikan amalan lainnya.'}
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
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Kalender Kebaikan (30 Hari)</span>
                </div>
                <div className="flex items-center gap-1.5">
                   <span className="text-[8px] font-bold text-slate-400">Jarang</span>
                   {[0,1,2,3,4].map(l => (
                     <div key={l} className={cn(
                       "w-2.5 h-2.5 rounded-sm",
                       l === 0 ? "bg-stone-100" : 
                       l === 1 ? "bg-amber-100" :
                       l === 2 ? "bg-amber-300" :
                       l === 3 ? "bg-primary/60" : "bg-primary"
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
                      day.level === 0 ? "bg-stone-100" : 
                      day.level === 1 ? "bg-amber-100" :
                      day.level === 2 ? "bg-amber-300" :
                      day.level === 3 ? "bg-primary/60" : "bg-primary"
                    )}
                    title={`${day.date}: ${day.count} amalan`}
                  />
                ))}
              </div>
            </Card>

            {/* Daily Trend Chart */}
            <Card className="border-none shadow-sm p-6 overflow-hidden">
               <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                 <BarChart3 className="w-4 h-4 text-[#800000]" /> Tren Istiqomah 7 Hari
               </h3>
                <div className="flex items-end justify-between h-32 gap-3">
                  {monitoringStats?.dailyTrend.map((day, i) => (
                    <div key={i} className="flex-1 h-full flex flex-col items-center gap-2 group">
                      <div className="w-full bg-slate-50 rounded-t-lg relative flex-1 flex items-end overflow-hidden">
                        <div 
                         className="w-full bg-gradient-to-t from-[#800000] to-orange-500 rounded-t-sm transition-all duration-700 ease-out group-hover:opacity-80" 
                         style={{ height: `${day.percent}%` }}
                        >
                          <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[7px] font-black opacity-0 group-hover:opacity-100 transition-opacity text-white">
                            {day.percent}%
                          </div>
                        </div>
                      </div>
                      <span className="text-[8px] font-bold text-muted-foreground whitespace-nowrap">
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
                    <p className="text-[8px] font-bold text-muted-foreground uppercase mt-0.5">Semangat Beramal Shalih</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-amber-50/50 p-5 rounded-2xl border border-amber-200/80 flex gap-4">
                    <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-1" />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[7px] h-3.5 px-1.5 font-black uppercase border-amber-300 text-amber-800 bg-amber-50">
                          {quote.type === 'ayat' ? 'Al-Qur\'an' : 'Hadits Shahih'}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium italic leading-relaxed text-stone-800">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      <div className="flex items-center justify-between">
                         <p className="text-[10px] font-black uppercase tracking-widest text-primary">{quote.source}</p>
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           className="h-6 text-[9px] font-black uppercase text-primary hover:bg-primary/10"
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
            <Card className="bg-gradient-to-r from-[#800000] to-[#5a0000] p-6 rounded-3xl text-white shadow-xl shadow-[#800000]/20">
              <div className="flex items-center justify-between">
                 <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200 mb-1">Total HI Poin Mutaba&apos;ah</p>
                   <h3 className="text-3xl font-black">{(mutabaahLogs?.filter((l: any) => l.completed).length || 0) * 5} <span className="text-sm font-bold opacity-70">POIN</span></h3>
                 </div>
                 <div className="bg-white/20 p-3 rounded-2xl">
                   <Zap className="w-8 h-8 text-amber-300 fill-current" />
                 </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
