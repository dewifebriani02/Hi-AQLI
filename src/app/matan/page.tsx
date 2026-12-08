'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Lock,
  BookOpen,
  CheckCircle2,
  BarChart3,
  Layers,
  Play,
  Loader2,
  ScrollText,
  Library,
  EyeOff,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useUser, useCollection, useDoc } from '@/db';
import { authFetch } from '@/db/client';
import {
  AJURUMIYAH_CHAPTERS,
  isMatanChapterCompleted,
} from '@/lib/matan-data';
import { TANBIHAT_MEETINGS, TANBIHAT_UPCOMING_MEETINGS } from '@/lib/tanbihat/data';
import type { present } from '@/lib/tanbihat/progress';

type TanbihatView = ReturnType<typeof present>;

const ARABIC_RUN_RE =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

function renderRichText(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(ARABIC_RUN_RE);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span
          key={idx}
          dir="rtl"
          className="font-arabic text-[1.28em] leading-[1.75] text-[#800000] font-normal px-1 inline-block align-baseline"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const TANBIHAT_BAB_OVERVIEW = [
  {
    num: 1,
    range: 'Bagian 1–10',
    title: 'Hakikat Husnul Adā’ & Fondasi Tilawah',
    desc: 'Pengertian حُسْنُ الْأَدَاءِ, fondasi makhraj & sifat huruf, kefasihan اللَّهْجَةُ الْعَرَبِيَّةُ, serta pemurnian dari logat daerah.',
  },
  {
    num: 2,
    range: 'Bagian 11–20',
    title: 'Tadabbur, Makna Ayat & Uslūb Kalimat',
    desc: 'Keselarasan pelafalan dengan tadabbur makna, perbedaan أُسْلُوبُ الْخَبَرِ, الِاسْتِفْهَامُ, dan adab doa dalam Al-Qur’an.',
  },
  {
    num: 3,
    range: 'Bagian 21–30',
    title: 'Pilar Manhaj Adā’, Tahqīq & Nabr',
    desc: 'Keseimbangan harakat pada حَاضِرَةً, kestabilan durasi, serta batas perbedaan antara التَّحْقِيقُ dan النَّبْرُ.',
  },
  {
    num: 4,
    range: 'Bagian 31–40',
    title: 'Ikhtilās, Kata Berakhir Sukun & Tanwin',
    desc: 'Dua bentuk الِاخْتِلَاسُ, kaidah wazan pada هَوَىٰ dan غَوَىٰ, serta larangan memberi nabr pada التَّنْوِينُ.',
  },
  {
    num: 5,
    range: 'Bagian 41–50',
    title: 'Kejelasan Batas Antarkata & Kadar Sukun',
    desc: 'Menjaga kemandirian kata pada قَالَ لَهُ dan إِيَّاكَ نَعْبُدُ, serta ketenangan sukun pada الْمَغْضُوبِ.',
  },
  {
    num: 6,
    range: 'Bagian 51–60',
    title: 'Kadar Tasydid & Perbandingan الَّذِينَ vs الَّذِي',
    desc: 'Ketepatan tasydid pada الضَّالِّينَ dan الصَّاخَّةُ serta perbedaan timbangan antara الَّذِينَ dan الَّذِي.',
  },
];

function normalizeBookSearchText(value: string): string {
  if (!value) return '';
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/['’‘`\-_.,•/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type CategoryFilter = 'all' | 'nahwu' | 'ada' | 'tajwid';

export default function MatanDashboard() {
  const { user } = useUser();
  const { data: userData } = useDoc(user?.id ? 'users' : null, user?.id);
  const fullSalutation = userData?.salutation || 'Ukhti';

  const [activeTab, setActiveTab] = useState<'kitab' | 'silabus' | 'capaian'>('kitab');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  // Null by default so Peta Materi ALWAYS shows all books first before drilling into one book's syllabus
  const [selectedSyllabusSlug, setSelectedSyllabusSlug] = useState<'ajurumiyah' | 'tanbihat' | null>(null);
  const [expandedBookIds, setExpandedBookIds] = useState<Record<string, boolean>>({});
  const [tanbihatProgress, setTanbihatProgress] = useState<TanbihatView | null>(null);

  const toggleBookDetail = (bookId: string) => {
    setExpandedBookIds((prev) => ({ ...prev, [bookId]: !prev[bookId] }));
  };

  const { data: matans, isLoading: isMatansLoading } = useCollection('matans');
  const { data: allChapters } = useCollection('matan_chapters');

  const progressOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
    }),
    [user?.id]
  );

  const { data: progress } = useCollection(user ? 'matan_user_progress' : null, progressOptions);
  const { data: quizAttempts } = useCollection(user ? 'quiz_attempts' : null, progressOptions);

  // Fetch Tanbihat Modul 1 progress for unified multi-kitab dashboard
  useEffect(() => {
    if (!user?.id) {
      setTanbihatProgress(null);
      return;
    }
    let active = true;
    authFetch('/api/tanbihat/1', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as TanbihatView;
      })
      .then((data) => {
        if (active && data) setTanbihatProgress(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Al-Ajurumiyah chapters & completion
  const ajurumiyahChapters = useMemo(() => {
    if (allChapters?.length) {
      return [...allChapters].sort(
        (a: any, b: any) => (a.chapter_number || 0) - (b.chapter_number || 0)
      );
    }
    return AJURUMIYAH_CHAPTERS;
  }, [allChapters]);

  const ajurumiyahCompletedFlags = useMemo(() => {
    return ajurumiyahChapters.map((c: any) =>
      isMatanChapterCompleted(c, 'ajurumiyah', progress, quizAttempts)
    );
  }, [ajurumiyahChapters, progress, quizAttempts]);

  const ajurumiyahDoneCount = ajurumiyahCompletedFlags.filter(Boolean).length;
  const ajurumiyahTotalCount = ajurumiyahChapters.length || 7;
  const ajurumiyahPercent = Math.round((ajurumiyahDoneCount / Math.max(1, ajurumiyahTotalCount)) * 100);

  const nextAjurumiyahChapter = useMemo(() => {
    const firstUncompletedIdx = ajurumiyahCompletedFlags.findIndex((done) => !done);
    if (firstUncompletedIdx >= 0) {
      return ajurumiyahChapters[firstUncompletedIdx];
    }
    return ajurumiyahChapters[0];
  }, [ajurumiyahChapters, ajurumiyahCompletedFlags]);

  // Tanbihat Modul 1 completion
  const tanbihatModule1 = TANBIHAT_MEETINGS[0];
  const tanbihatTotalSegments = tanbihatModule1?.segments.length || 60;
  const tanbihatAnsweredCount = tanbihatProgress?.answered || 0;
  const tanbihatIsComplete = tanbihatProgress?.phase === 'complete';
  const tanbihatPercent = Math.round(
    (tanbihatAnsweredCount / Math.max(1, tanbihatTotalSegments)) * 100
  );

  // Combined XP across ALL Matan books
  const ajurumiyahXp = useMemo(() => {
    const progressXp =
      progress?.reduce(
        (acc: number, p: any) =>
          acc + (p.points_awarded ?? (p.memorized || p.status_paham ? 40 : 0)),
        0
      ) || 0;
    const matanQuizXp = (quizAttempts || [])
      .filter((q: any) => String(q.quiz_id || '').startsWith('matan_'))
      .reduce((acc: number, q: any) => acc + (Number(q.score) || 0) * 20, 0);
    return Math.max(progressXp, matanQuizXp, ajurumiyahDoneCount * 80);
  }, [progress, quizAttempts, ajurumiyahDoneCount]);

  const tanbihatXp = useMemo(() => {
    if (!tanbihatProgress) return 0;
    if (tanbihatProgress.phase === 'complete') {
      return tanbihatProgress.score * 15;
    }
    return tanbihatAnsweredCount * 10;
  }, [tanbihatProgress, tanbihatAnsweredCount]);

  const totalCombinedXp = ajurumiyahXp + tanbihatXp;

  // Normalized Multi-Kitab Catalog
  const catalogBooks = useMemo(() => {
    const dbAjurumiyah = matans?.find((m: any) => m.slug === 'ajurumiyah');
    const dbTuhfah = matans?.find((m: any) => m.slug === 'tuhfatul-athfal');
    const dbJazariyah = matans?.find((m: any) => m.slug === 'jazariyah');

    const ajurumiyahComplete = ajurumiyahDoneCount >= ajurumiyahTotalCount;

    return [
      {
        id: dbAjurumiyah?.id || 'ajurumiyah',
        slug: 'ajurumiyah' as const,
        filterKey: 'nahwu' as const,
        category: 'Ilmu Nahwu',
        shortLevel: 'Dasar',
        arabicTitle: 'مَتْنُ الْآجُرُّومِيَّةِ',
        title: 'Matan Al-Ajurumiyah',
        author: dbAjurumiyah?.author || 'Al-Imam Ibnu Ajurrum Ash-Shinhaji',
        description:
          "Kitab pokok kaidah dasar ilmu Nahwu untuk memahami perubahan i'rab, kedudukan kata bahasa Arab, serta penerapan struktur ayat di dalam Al-Qur'an.",
        methodBadge: 'Bait Berharakat • Syarah • Kuis Bab',
        isUnlocked: true,
        unitText: `${ajurumiyahTotalCount} Bab Kurikulum`,
        syllabusSummary: `${ajurumiyahTotalCount} Bab Ilmu Nahwu • Bait, Syarah & Kuis Bab`,
        doneUnits: ajurumiyahDoneCount,
        totalUnits: ajurumiyahTotalCount,
        progressLabel: `${ajurumiyahDoneCount} / ${ajurumiyahTotalCount} Bab Tuntas`,
        progressPercent: ajurumiyahPercent,
        isCompleted: ajurumiyahComplete,
        hasStarted: ajurumiyahDoneCount > 0,
        primaryHref: `/matan/ajurumiyah/${nextAjurumiyahChapter?.id || 'initial'}`,
        primaryLabel: ajurumiyahComplete
          ? 'Murāja‘ah Bab 1'
          : ajurumiyahDoneCount > 0
            ? `Lanjut Bab ${nextAjurumiyahChapter?.chapter_number || 1}`
            : 'Mulai Bab 1',
        secondaryHref: '/matan/ajurumiyah',
        secondaryLabel: 'Daftar Bab',
      },
      {
        id: 'tanbihat',
        slug: 'tanbihat' as const,
        filterKey: 'ada' as const,
        category: 'Adā’ Tilawah',
        shortLevel: 'Mutawassith',
        arabicTitle: 'مَنْظُومَةُ تَنْبِيهَاتٍ فِي الْأَدَاءِ',
        title: 'Kitab Tanbīhāt fil Adā’',
        author: 'Manhaj Syaikh Ibrahim Al-Akhdar & Syaikh Abdullah bin Jarallah',
        description:
          'Rujukan kaidah penyempurnaan pelafalan Al-Qur’an, kemurnian lahjah Arabiyyah, tahqīq, nabr, dan uslūb ayat dengan evaluasi bergantian.',
        methodBadge: 'Lembar Syarah → Soal Terkunci',
        isUnlocked: true,
        unitText: `${TANBIHAT_MEETINGS.length} Modul • 6 Bab (${tanbihatTotalSegments} Bagian)`,
        syllabusSummary: `Modul 1 (6 Bab • ${tanbihatTotalSegments} Lembar Syarah & Soal)`,
        doneUnits: tanbihatAnsweredCount,
        totalUnits: tanbihatTotalSegments,
        progressLabel: tanbihatIsComplete
          ? `Modul 1 Tuntas • Skor ${tanbihatProgress?.phase === 'complete' ? tanbihatProgress.score : tanbihatTotalSegments}/${tanbihatTotalSegments}`
          : `${tanbihatAnsweredCount} / ${tanbihatTotalSegments} Bagian Tuntas`,
        progressPercent: tanbihatPercent,
        isCompleted: tanbihatIsComplete,
        hasStarted: Boolean(
          tanbihatProgress && (tanbihatAnsweredCount > 0 || tanbihatProgress.phase !== 'material')
        ),
        primaryHref: '/matan/tanbihat/1',
        primaryLabel: tanbihatIsComplete
          ? 'Hasil & Murāja‘ah'
          : tanbihatAnsweredCount > 0
            ? `Lanjut Bagian ${Math.min(tanbihatTotalSegments, tanbihatAnsweredCount + 1)}`
            : 'Mulai Modul 1',
        secondaryHref: '/matan/tanbihat',
        secondaryLabel: 'Detail Kitab',
      },
      {
        id: dbTuhfah?.id || 'tuhfatul-athfal',
        slug: 'tuhfatul-athfal' as const,
        filterKey: 'tajwid' as const,
        category: 'Ilmu Tajwid',
        shortLevel: 'Dasar',
        arabicTitle: 'مَتْنُ تُحْفَةِ الْأَطْفَالِ',
        title: dbTuhfah?.title || 'Matan Tuhfatul Athfal',
        author: dbTuhfah?.author || 'Syaikh Sulaiman Al-Jamzuri',
        description:
          'Manzhumah bait syair kaidah dasar ilmu Tajwid yang mencakup hukum Nun Sakinah, Tanwin, Mim Sakinah, Lam Ta‘rif, serta pembagian Mad.',
        methodBadge: '61 Bait Nazham • Syarah & Kuis',
        isUnlocked: Boolean(dbTuhfah?.is_active),
        unitText: '10 Bab Tajwid Dasar',
        syllabusSummary: '10 Bab Tajwid Dasar • 61 Bait Nazham',
        doneUnits: 0,
        totalUnits: 10,
        progressLabel: 'Segera Hadir',
        progressPercent: 0,
        isCompleted: false,
        hasStarted: false,
        primaryHref: '/matan/tuhfatul-athfal',
        primaryLabel: 'Buka Kitab',
        secondaryHref: '/matan/tuhfatul-athfal',
        secondaryLabel: 'Daftar Bab',
      },
      {
        id: dbJazariyah?.id || 'jazariyah',
        slug: 'jazariyah' as const,
        filterKey: 'tajwid' as const,
        category: 'Ilmu Tajwid',
        shortLevel: 'Menengah',
        arabicTitle: 'الْمُقَدِّمَةُ الْجَزَرِيَّةُ',
        title: dbJazariyah?.title || 'Matan Al-Jazariyah',
        author: dbJazariyah?.author || 'Al-Imam Ibnul Jazari',
        description:
          "Manzhumah rujukan utama Makhārijul Hurūf, Shifātul Hurūf, Tafkhīm & Tarqīq, Waqaf, Ibtidā', serta kaidah Rasm Mushaf.",
        methodBadge: '109 Bait Nazham • Syarah & Kuis',
        isUnlocked: Boolean(dbJazariyah?.is_active),
        unitText: '17 Bab Tajwid Lanjutan',
        syllabusSummary: '17 Bab Tajwid Lanjutan • 109 Bait Nazham',
        doneUnits: 0,
        totalUnits: 17,
        progressLabel: 'Segera Hadir',
        progressPercent: 0,
        isCompleted: false,
        hasStarted: false,
        primaryHref: '/matan/jazariyah',
        primaryLabel: 'Buka Kitab',
        secondaryHref: '/matan/jazariyah',
        secondaryLabel: 'Daftar Bab',
      },
    ];
  }, [
    matans,
    ajurumiyahDoneCount,
    ajurumiyahTotalCount,
    ajurumiyahPercent,
    nextAjurumiyahChapter,
    tanbihatTotalSegments,
    tanbihatAnsweredCount,
    tanbihatIsComplete,
    tanbihatProgress,
    tanbihatPercent,
  ]);

  const activeBooks = useMemo(() => catalogBooks.filter((b) => b.isUnlocked), [catalogBooks]);
  const normalizedQuery = useMemo(() => normalizeBookSearchText(searchQuery), [searchQuery]);

  const searchMatchedBooks = useMemo(() => {
    if (!normalizedQuery) return catalogBooks;
    const tokens = normalizedQuery.split(' ').filter(Boolean);
    return catalogBooks.filter((b) => {
      const haystack = normalizeBookSearchText(
        `${b.title} ${b.arabicTitle} ${b.author} ${b.category} ${b.shortLevel} ${b.unitText}`
      );
      const compactHaystack = haystack.replace(/\s+/g, '');
      return tokens.every(
        (tok) => haystack.includes(tok) || compactHaystack.includes(tok)
      );
    });
  }, [catalogBooks, normalizedQuery]);

  const categoryCounts = useMemo(
    () => ({
      all: searchMatchedBooks.length,
      nahwu: searchMatchedBooks.filter((b) => b.filterKey === 'nahwu').length,
      ada: searchMatchedBooks.filter((b) => b.filterKey === 'ada').length,
      tajwid: searchMatchedBooks.filter((b) => b.filterKey === 'tajwid').length,
    }),
    [searchMatchedBooks]
  );

  const filteredBooks = useMemo(() => {
    if (categoryFilter === 'all') return searchMatchedBooks;
    return searchMatchedBooks.filter((b) => b.filterKey === categoryFilter);
  }, [searchMatchedBooks, categoryFilter]);

  const filteredActiveBooks = filteredBooks.filter((b) => b.isUnlocked);
  const filteredUpcomingBooks = filteredBooks.filter((b) => !b.isUnlocked);

  const areAllDetailsExpanded =
    filteredBooks.length > 0 && filteredBooks.every((b) => Boolean(expandedBookIds[b.id]));

  const toggleAllBookDetails = () => {
    const nextValue = !areAllDetailsExpanded;
    setExpandedBookIds((prev) => {
      const updated = { ...prev };
      for (const b of filteredBooks) {
        updated[b.id] = nextValue;
      }
      return updated;
    });
  };

  if (isMatansLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#800000]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full px-3.5 sm:px-6 pt-4 pb-32">
      {/* Header — Multi-Kitab Library */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[#800000]">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="text-[11px] font-black uppercase tracking-widest text-[#800000]">
            Hi Matan • Perpustakaan Mutun Ilmiyah
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black font-headline tracking-tight text-slate-900">
          Pusat Matan &amp; Syarah
        </h1>
        <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-2xl">
          Pelajari kitab-kitab rujukan ilmu Nahwu, Adā’ Tilawah, dan Tajwid untuk {fullSalutation} secara bertahap lengkap dengan teks Arab berharakat, uraian syarah, serta evaluasi pemahaman.
        </p>
      </div>

      {/* Ringkasan Multi-Kitab — 2x2 di Mobile, 4 Kolom di Desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <Card className="border-slate-200/85 shadow-2xs rounded-2xl bg-white">
          <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Koleksi Kitab
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#800000]/10 text-[#800000] flex items-center justify-center shrink-0">
                <Library className="w-3.5 h-3.5" />
              </div>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {activeBooks.length} Kitab Aktif
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Dari {catalogBooks.length} kurikulum kitab
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/85 shadow-2xs rounded-2xl bg-white">
          <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Ilmu Nahwu
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                <ScrollText className="w-3.5 h-3.5" />
              </div>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {ajurumiyahDoneCount} / {ajurumiyahTotalCount} Bab
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Matan Al-Ajurumiyah
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/85 shadow-2xs rounded-2xl bg-white">
          <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Adā’ Tilawah
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#FCF6E8] text-[#800000] flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {tanbihatAnsweredCount} / {tanbihatTotalSegments} Bagian
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Kitab Tanbīhāt fil Adā’
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/85 shadow-2xs rounded-2xl bg-white">
          <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-2 h-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Total Poin
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Trophy className="w-3.5 h-3.5" />
              </div>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black text-[#800000] leading-tight">
                {totalCombinedXp} XP
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Akumulasi seluruh kitab
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigasi Tab */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          const nextTab = v as 'kitab' | 'silabus' | 'capaian';
          setActiveTab(nextTab);
          if (nextTab === 'silabus') {
            setSelectedSyllabusSlug(null);
          }
        }}
        className="w-full space-y-4"
      >
        <TabsList className="grid w-full grid-cols-3 h-11 bg-slate-200/70 p-1 rounded-xl gap-1">
          <TabsTrigger
            value="kitab"
            className="font-bold gap-1.5 px-2 py-2 data-[state=active]:bg-[#800000] data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Daftar Kitab</span>
          </TabsTrigger>
          <TabsTrigger
            value="silabus"
            onClick={() => {
              if (activeTab === 'silabus') {
                setSelectedSyllabusSlug(null);
              }
            }}
            className="font-bold gap-1.5 px-2 py-2 data-[state=active]:bg-[#800000] data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Peta Materi</span>
          </TabsTrigger>
          <TabsTrigger
            value="capaian"
            className="font-bold gap-1.5 px-2 py-2 data-[state=active]:bg-[#800000] data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>Capaian</span>
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 1: DAFTAR KITAB ================= */}
        <TabsContent value="kitab" className="space-y-4 outline-none mt-0">
          {/* Pencarian Judul Kitab + Filter Bidang Ilmu + Kontrol Ringkas/Detail Semua */}
          <div className="space-y-2.5">
            <div className="relative group">
              <Search className="w-4 h-4 text-slate-400 group-focus-within:text-[#800000] transition-colors pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul kitab (Indonesia / Arab) atau penulis..."
                aria-label="Cari judul kitab"
                className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-slate-200/90 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:border-[#800000]/55 focus:ring-2 focus:ring-[#800000]/10 transition-all"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-100 hover:bg-[#800000]/10 text-slate-500 hover:text-[#800000] flex items-center justify-center transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { key: 'all', label: `Semua (${categoryCounts.all})` },
                  { key: 'nahwu', label: `Ilmu Nahwu (${categoryCounts.nahwu})` },
                  { key: 'ada', label: `Adā’ Tilawah (${categoryCounts.ada})` },
                  { key: 'tajwid', label: `Ilmu Tajwid (${categoryCounts.tajwid})` },
                ] as const
              ).map((pill) => {
                const active = categoryFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setCategoryFilter(pill.key)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold shrink-0 border transition-all',
                      active
                        ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#800000]/35 hover:text-[#800000]'
                    )}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {filteredBooks.length > 0 && (
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {filteredActiveBooks.length > 0
                    ? `Kitab Aktif (${filteredActiveBooks.length})`
                    : `Daftar Kitab (${filteredBooks.length})`}
                </span>
                <button
                  type="button"
                  onClick={toggleAllBookDetails}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#800000] hover:text-[#660000] transition-colors"
                >
                  <span>{areAllDetailsExpanded ? 'Ringkas semua detail' : 'Buka semua detail'}</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 transition-transform duration-200',
                      areAllDetailsExpanded && 'rotate-180'
                    )}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Kitab Aktif — Ringkas, Rapi & Detail Bisa Hide/Unhide */}
          {filteredActiveBooks.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredActiveBooks.map((book) => {
                const isExpanded = Boolean(expandedBookIds[book.id]);
                return (
                  <Card
                    key={book.id}
                    className="rounded-2xl border border-slate-200/85 hover:border-[#800000]/35 bg-white shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div className="h-1 bg-gradient-to-r from-[#800000] via-[#D4AF37] to-[#800000]" />
                    <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 flex-1">
                      <div className="space-y-2.5">
                        {/* Baris Badge Seragam */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#800000]/[0.07] text-[#800000] text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 whitespace-nowrap">
                            {book.category} • {book.shortLevel}
                          </span>
                          {book.isCompleted ? (
                            <Badge className="rounded-full bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-0.5 shrink-0 whitespace-nowrap">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Tuntas
                            </Badge>
                          ) : book.hasStarted ? (
                            <Badge
                              variant="outline"
                              className="rounded-full border-[#E3C56B] bg-[#FDF8EA] text-[#7A5400] text-[10px] font-bold px-2.5 py-0.5 shrink-0 whitespace-nowrap"
                            >
                              Sedang Dipelajari
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="rounded-full border-[#DFC272]/60 bg-[#FDFBF6] text-[#800000] text-[10px] font-bold px-2.5 py-0.5 shrink-0 whitespace-nowrap"
                            >
                              Kitab Aktif
                            </Badge>
                          )}
                        </div>

                        {/* Kotak Judul Kitab — Arab di Atas, Indonesia & Penulis di Bawah */}
                        <div className="rounded-xl bg-gradient-to-b from-[#FDFBF6] to-[#F7F0DE]/85 border border-[#DFC272]/45 px-3.5 py-2.5 text-center space-y-1.5">
                          <p
                            dir="rtl"
                            className="font-arabic text-[22px] sm:text-2xl text-[#7D0A0A] leading-[1.6] text-center w-full"
                          >
                            {book.arabicTitle}
                          </p>
                          <div className="h-px w-10 mx-auto bg-[#D4AF37]/45" />
                          <div className="space-y-0.5">
                            <h2 className="text-[15px] sm:text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                              {book.title}
                            </h2>
                            <p className="text-[11px] font-medium text-[#7A5C35] leading-snug">
                              {book.author}
                            </p>
                          </div>
                        </div>

                        {/* Baris Ringkas Unit + Toggle Hide/Unhide Detail Kitab */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 min-w-0">
                            <Layers className="w-3.5 h-3.5 text-[#800000]/75 shrink-0" />
                            <span className="truncate">{book.unitText}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleBookDetail(book.id)}
                            aria-expanded={isExpanded}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap',
                              isExpanded
                                ? 'border-[#800000]/30 bg-[#800000]/[0.06] text-[#800000]'
                                : 'border-slate-200/90 bg-slate-50/90 text-slate-600 hover:border-[#800000]/35 hover:text-[#800000]'
                            )}
                          >
                            <span>{isExpanded ? 'Tutup detail' : 'Detail kitab'}</span>
                            <ChevronDown
                              className={cn(
                                'w-3.5 h-3.5 transition-transform duration-200',
                                isExpanded && 'rotate-180'
                              )}
                            />
                          </button>
                        </div>

                        {/* Panel Detail Kitab (Tersembunyi Secara Default) */}
                        {isExpanded && (
                          <div className="rounded-xl bg-slate-50/90 border border-slate-200/75 px-3 py-2.5 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {book.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A5400] bg-[#FDF8EA] border border-[#E6CE88]/65 px-2.5 py-0.5 rounded-full">
                                <Sparkles className="w-3 h-3 text-[#B8860B] shrink-0" />
                                {book.methodBadge}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Progres & Tombol Aksi */}
                      <div className="space-y-2.5 pt-2.5 border-t border-slate-100">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="text-slate-600 truncate">{book.progressLabel}</span>
                            <span className="text-[#800000] font-black tabular-nums shrink-0">
                              {book.progressPercent}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all duration-300',
                                book.isCompleted
                                  ? 'bg-emerald-600'
                                  : 'bg-gradient-to-r from-[#800000] to-[#C59B27]'
                              )}
                              style={{ width: `${book.progressPercent}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                          <Button
                            asChild
                            className="bg-[#800000] hover:bg-[#660000] text-white font-bold text-xs h-9 rounded-xl shadow-2xs px-3.5"
                          >
                            <Link href={book.primaryHref}>
                              <Play className="w-3.5 h-3.5 mr-1.5 fill-current shrink-0" />
                              <span className="truncate">{book.primaryLabel}</span>
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="outline"
                            className="border-slate-200 hover:border-[#800000]/35 hover:text-[#800000] font-bold text-xs h-9 px-3 rounded-xl bg-white whitespace-nowrap"
                          >
                            <Link href={book.secondaryHref}>
                              {book.secondaryLabel}
                              <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Kitab Segera Hadir — Ringkas & Bisa Hide/Unhide Detail */}
          {filteredUpcomingBooks.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-0.5">
                Kurikulum Berikutnya • Segera Hadir ({filteredUpcomingBooks.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredUpcomingBooks.map((book) => {
                  const isExpanded = Boolean(expandedBookIds[book.id]);
                  return (
                    <Card
                      key={book.id}
                      className="rounded-2xl border border-slate-200/75 bg-slate-50/75 shadow-none overflow-hidden"
                    >
                      <CardContent className="p-3.5 sm:p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-slate-200/75 text-slate-700 text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 whitespace-nowrap">
                            {book.category} • {book.shortLevel}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-slate-200/80 px-2.5 py-0.5 text-[10px] font-bold text-slate-400 shrink-0 whitespace-nowrap">
                            <Lock className="w-3 h-3" /> Segera Hadir
                          </span>
                        </div>

                        <div className="rounded-xl bg-white/90 border border-slate-200/75 px-3.5 py-2.5 text-center space-y-1.5">
                          <p
                            dir="rtl"
                            className="font-arabic text-xl sm:text-[22px] text-slate-600 text-center w-full leading-[1.6]"
                          >
                            {book.arabicTitle}
                          </p>
                          <div className="h-px w-10 mx-auto bg-slate-200" />
                          <div className="space-y-0.5">
                            <h4 className="text-sm sm:text-[15px] font-bold text-slate-800 leading-snug">
                              {book.title}
                            </h4>
                            <p className="text-[11px] font-medium text-slate-500">
                              {book.author}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 min-w-0">
                            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{book.unitText}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleBookDetail(book.id)}
                            aria-expanded={isExpanded}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap',
                              isExpanded
                                ? 'border-slate-300 bg-white text-slate-700'
                                : 'border-slate-200/90 bg-white/80 text-slate-500 hover:border-slate-300 hover:text-slate-700'
                            )}
                          >
                            <span>{isExpanded ? 'Tutup detail' : 'Detail kitab'}</span>
                            <ChevronDown
                              className={cn(
                                'w-3.5 h-3.5 transition-transform duration-200',
                                isExpanded && 'rotate-180'
                              )}
                            />
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="rounded-xl bg-white/90 border border-slate-200/75 px-3 py-2.5 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                            <p className="text-xs text-slate-500 leading-relaxed">
                              {book.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                                <Sparkles className="w-3 h-3 text-slate-400 shrink-0" />
                                {book.methodBadge}
                              </span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {filteredBooks.length === 0 && (
            <Card className="rounded-2xl border border-dashed border-slate-300 bg-white/90 shadow-none">
              <CardContent className="p-6 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-full bg-[#800000]/10 text-[#800000] flex items-center justify-center mx-auto">
                  <Search className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-800">
                    Kitab tidak ditemukan
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Tidak ada judul kitab atau penulis yang cocok{' '}
                    {searchQuery.trim() ? (
                      <>
                        dengan kata kunci{' '}
                        <span className="font-semibold text-slate-700">&ldquo;{searchQuery.trim()}&rdquo;</span>
                      </>
                    ) : (
                      'pada kategori ini'
                    )}
                    .
                  </p>
                </div>
                <div className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                    }}
                    className="h-8 px-3.5 rounded-xl text-xs font-bold border-slate-200 text-[#800000] hover:bg-[#800000]/5 hover:border-[#800000]/35"
                  >
                    Reset Pencarian &amp; Filter
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================= TAB 2: PETA MATERI (DAFTAR SEMUA KITAB DULU → BARU SILABUS KITAB) ================= */}
        <TabsContent value="silabus" className="space-y-4 outline-none mt-0">
          {/* LANGKAH 1: TAMPILKAN SEMUA DAFTAR KITAB TERLEBIH DAHULU */}
          {selectedSyllabusSlug === null && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200/85 p-4 flex items-start gap-3 shadow-2xs">
                <div className="w-9 h-9 rounded-xl bg-[#800000]/10 text-[#800000] flex items-center justify-center shrink-0 mt-0.5">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-black text-slate-900">
                    Pilih Kitab untuk Membuka Peta Materi
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Pilih salah satu kitab di bawah ini untuk menelusuri urutan bab, cakupan kaidah, serta status ketuntasannya.
                  </p>
                </div>
              </div>

              <div className="relative group">
                <Search className="w-4 h-4 text-slate-400 group-focus-within:text-[#800000] transition-colors pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul kitab di Peta Materi..."
                  aria-label="Cari judul kitab di Peta Materi"
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-slate-200/90 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:border-[#800000]/55 focus:ring-2 focus:ring-[#800000]/10 transition-all"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus kata kunci pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-100 hover:bg-[#800000]/10 text-slate-500 hover:text-[#800000] flex items-center justify-center transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {searchMatchedBooks.length === 0 ? (
                <Card className="rounded-2xl border border-dashed border-slate-300 bg-white/90 shadow-none">
                  <CardContent className="p-6 text-center space-y-2.5">
                    <p className="text-sm font-bold text-slate-800">Kitab tidak ditemukan</p>
                    <p className="text-xs text-slate-500">
                      Tidak ada kitab yang cocok dengan &ldquo;{searchQuery.trim()}&rdquo;.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      className="h-8 px-3.5 rounded-xl text-xs font-bold border-slate-200 text-[#800000]"
                    >
                      Reset Pencarian
                    </Button>
                  </CardContent>
                </Card>
              ) : (
              /* Daftar Seluruh Kitab (Aktif + Segera Hadir) */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {searchMatchedBooks.map((book) => {
                  const canOpenSyllabus = book.slug === 'ajurumiyah' || book.slug === 'tanbihat';

                  if (canOpenSyllabus && book.isUnlocked) {
                    const targetSlug = book.slug;
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => setSelectedSyllabusSlug(targetSlug)}
                        className="group rounded-2xl border border-slate-200/85 hover:border-[#800000]/60 bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2.5 w-full">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center rounded-full bg-[#800000]/[0.07] text-[#800000] text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 whitespace-nowrap">
                              {book.category}
                            </span>
                            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full whitespace-nowrap tabular-nums">
                              {book.doneUnits} / {book.totalUnits} {book.slug === 'ajurumiyah' ? 'Bab' : 'Bagian'}
                            </span>
                          </div>

                          <div className="rounded-xl bg-gradient-to-b from-[#FDFBF6] to-[#F7F0DE]/85 border border-[#DFC272]/45 px-3.5 py-2.5 text-center space-y-1.5">
                            <p
                              dir="rtl"
                              className="font-arabic text-[22px] sm:text-2xl text-[#7D0A0A] leading-[1.6] text-center w-full"
                            >
                              {book.arabicTitle}
                            </p>
                            <div className="h-px w-10 mx-auto bg-[#D4AF37]/45" />
                            <div className="space-y-0.5">
                              <h3 className="text-[15px] sm:text-base font-extrabold text-slate-900 group-hover:text-[#800000] transition-colors tracking-tight leading-snug">
                                {book.title}
                              </h3>
                              <p className="text-[11px] font-medium text-[#7A5C35] leading-snug">
                                {book.author}
                              </p>
                            </div>
                          </div>

                          <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                            {book.syllabusSummary}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between w-full text-xs font-bold text-[#800000]">
                          <span>Lihat Peta Materi Kitab Ini</span>
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#800000]/10 group-hover:bg-[#800000] group-hover:text-white transition-colors">
                            <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={book.id}
                      className="rounded-2xl border border-slate-200/75 bg-slate-50/75 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 opacity-90"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-slate-200/75 text-slate-700 text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 whitespace-nowrap">
                            {book.category}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-slate-200/80 px-2.5 py-0.5 text-[10px] font-bold text-slate-400 whitespace-nowrap">
                            <Lock className="w-3 h-3" /> Segera Hadir
                          </span>
                        </div>

                        <div className="rounded-xl bg-white/90 border border-slate-200/75 px-3.5 py-2.5 text-center space-y-1.5">
                          <p dir="rtl" className="font-arabic text-xl sm:text-[22px] text-slate-600 text-center w-full leading-[1.6]">
                            {book.arabicTitle}
                          </p>
                          <div className="h-px w-10 mx-auto bg-slate-200" />
                          <div className="space-y-0.5">
                            <h3 className="text-sm sm:text-[15px] font-bold text-slate-800">{book.title}</h3>
                            <p className="text-[11px] font-medium text-slate-500">{book.author}</p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-medium text-slate-500">
                        <span>{book.syllabusSummary}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          )}

          {/* LANGKAH 2A: SILABUS MATAN AL-AJURUMIYAH SETELAH DIPILIH */}
          {selectedSyllabusSlug === 'ajurumiyah' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSyllabusSlug(null)}
                  className="h-9 px-3.5 rounded-xl text-xs font-bold bg-white border-slate-200 hover:border-[#800000]/40 hover:text-[#800000]"
                >
                  <ChevronLeft className="w-4 h-4 mr-1 text-[#800000]" />
                  Semua Daftar Kitab
                </Button>
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold border-[#800000]/25 bg-white text-[#800000] px-2.5 py-1"
                >
                  {ajurumiyahDoneCount} / {ajurumiyahTotalCount} Bab Tuntas
                </Badge>
              </div>

              <Card className="border-slate-200/85 rounded-2xl bg-white shadow-sm overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-[#800000] via-[#D4AF37] to-[#800000]" />
                <CardContent className="p-4 sm:p-5 space-y-4">
                  <div className="rounded-xl bg-[#FCF9F1] border border-[#D4AF37]/35 px-4 py-4 text-center space-y-2">
                    <p dir="rtl" className="font-arabic text-2xl sm:text-[26px] text-[#800000] text-center leading-[1.85]">
                      مَتْنُ الْآجُرُّومِيَّةِ
                    </p>
                    <div className="h-px w-14 mx-auto bg-[#D4AF37]/45" />
                    <div className="pt-0.5 space-y-1">
                      <h3 className="text-base sm:text-lg font-black text-slate-900">
                        Peta Materi 7 Bab • Matan Al-Ajurumiyah
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-xl mx-auto">
                        Setiap bab memuat bait Arab berharakat, penjelasan syarah, contoh ayat, dan kuis pemahaman (lulus minimal 80%).
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {ajurumiyahChapters.map((chapter: any, idx: number) => {
                      const isCompleted = ajurumiyahCompletedFlags[idx];
                      const isPrevCompleted = idx > 0 ? ajurumiyahCompletedFlags[idx - 1] : true;
                      const isUnlocked = idx === 0 || isCompleted || isPrevCompleted;
                      const targetHref = isUnlocked ? `/matan/ajurumiyah/${chapter.id}` : '#';

                      return (
                        <div
                          key={chapter.id || idx}
                          className={cn(
                            'p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all',
                            isCompleted
                              ? 'border-emerald-200 bg-emerald-50/35'
                              : isUnlocked
                                ? 'border-slate-200 bg-white hover:border-[#800000]/35'
                                : 'border-slate-100 bg-slate-50/70 opacity-65'
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={cn(
                                'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 mt-0.5',
                                isCompleted
                                  ? 'bg-emerald-600 text-white'
                                  : isUnlocked
                                    ? 'bg-[#800000] text-white'
                                    : 'bg-slate-200 text-slate-500'
                              )}
                            >
                              {isCompleted ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                chapter.chapter_number || idx + 1
                              )}
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#800000]">
                                  Bab {chapter.chapter_number || idx + 1}
                                </span>
                                {isCompleted && (
                                  <Badge className="bg-emerald-600 text-white text-[9px] px-2 py-0">
                                    Tuntas
                                  </Badge>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{chapter.title}</h4>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                {chapter.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-end shrink-0">
                            {isUnlocked ? (
                              <Button
                                asChild
                                size="sm"
                                variant={isCompleted ? 'outline' : 'default'}
                                className={cn(
                                  'rounded-xl text-xs font-bold h-9 px-4 w-full sm:w-auto',
                                  isCompleted
                                    ? 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                    : 'bg-[#800000] hover:bg-[#660000] text-white'
                                )}
                              >
                                <Link href={targetHref}>
                                  {isCompleted ? 'Murāja‘ah & Kuis' : 'Mulai Bab'}
                                  <ChevronRight className="w-4 h-4 ml-1" />
                                </Link>
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 px-2">
                                <Lock className="w-3.5 h-3.5" /> Terkunci
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* LANGKAH 2B: SILABUS KITAB TANBIHAT FIL ADA' SETELAH DIPILIH */}
          {selectedSyllabusSlug === 'tanbihat' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSyllabusSlug(null)}
                  className="h-9 px-3.5 rounded-xl text-xs font-bold bg-white border-slate-200 hover:border-[#800000]/40 hover:text-[#800000]"
                >
                  <ChevronLeft className="w-4 h-4 mr-1 text-[#800000]" />
                  Semua Daftar Kitab
                </Button>
                <Badge
                  variant="outline"
                  className="border-[#D4AF37]/50 bg-[#FCF9F1] text-[#800000] text-[10px] font-bold gap-1 px-2.5 py-1"
                >
                  <EyeOff className="w-3 h-3" /> Materi Terkunci Saat Soal
                </Badge>
              </div>

              <Card className="border-slate-200/85 rounded-2xl bg-white shadow-sm overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-[#800000] via-[#D4AF37] to-[#800000]" />
                <CardContent className="p-4 sm:p-5 space-y-4">
                  <div className="rounded-xl bg-[#FCF9F1] border border-[#D4AF37]/35 px-4 py-4 text-center space-y-2.5">
                    <p dir="rtl" className="font-arabic text-2xl sm:text-[26px] text-[#800000] text-center leading-[1.85]">
                      مَنْظُومَةُ تَنْبِيهَاتٍ فِي الْأَدَاءِ
                    </p>
                    <div className="h-px w-14 mx-auto bg-[#D4AF37]/45" />
                    <div className="pt-0.5 space-y-1">
                      <h3 className="text-base sm:text-lg font-black text-slate-900">
                        Peta Materi Modul 1 • Kitab Tanbīhāt fil Adā’
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-xl mx-auto">
                        60 lembaran syarah dan 60 soal evaluasi yang terbagi ke dalam 6 Bab pembahasan:
                      </p>
                    </div>
                    <div className="pt-1">
                      <Button
                        asChild
                        size="sm"
                        className="bg-[#800000] hover:bg-[#660000] text-white rounded-xl text-xs font-black h-9 px-5 w-full sm:w-auto"
                      >
                        <Link href="/matan/tanbihat/1">
                          <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                          {tanbihatIsComplete
                            ? 'Lihat Hasil Modul 1'
                            : tanbihatAnsweredCount > 0
                              ? `Lanjut Bagian ${tanbihatAnsweredCount + 1}`
                              : 'Buka Modul 1'}
                        </Link>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {TANBIHAT_BAB_OVERVIEW.map((bab) => {
                      const startIdx = (bab.num - 1) * 10;
                      const babAnswered = Math.max(0, Math.min(10, tanbihatAnsweredCount - startIdx));
                      const isBabDone = babAnswered >= 10;
                      const isBabActive =
                        !tanbihatIsComplete &&
                        tanbihatAnsweredCount >= startIdx &&
                        tanbihatAnsweredCount < bab.num * 10;

                      return (
                        <div
                          key={bab.num}
                          className={cn(
                            'p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all',
                            isBabDone
                              ? 'border-emerald-200 bg-emerald-50/35'
                              : isBabActive
                                ? 'border-[#D4AF37] bg-[#FCF9F1]/80'
                                : 'border-slate-200/80 bg-white'
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={cn(
                                'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 mt-0.5',
                                isBabDone
                                  ? 'bg-emerald-600 text-white'
                                  : isBabActive
                                    ? 'bg-[#800000] text-[#F7E3A1]'
                                    : 'bg-slate-100 text-slate-600'
                              )}
                            >
                              {isBabDone ? <CheckCircle2 className="w-4 h-4" /> : bab.num}
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#800000]">
                                  Bab {bab.num} • {bab.range}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    'text-[9px] px-2 py-0 font-bold',
                                    isBabDone
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                      : isBabActive
                                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                                        : 'border-slate-200 text-slate-500'
                                  )}
                                >
                                  {babAnswered}/10 Bagian
                                </Badge>
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">
                                {renderRichText(bab.title)}
                              </h4>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                {renderRichText(bab.desc)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Modul Mendatang */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Modul Lanjutan dalam Kitab Ini
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {TANBIHAT_UPCOMING_MEETINGS.map((up) => (
                        <div
                          key={up.meeting_number}
                          className="rounded-xl border border-slate-100 bg-slate-50/75 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-700 truncate">{up.title}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{up.summary}</p>
                          </div>
                          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* ================= TAB 3: CAPAIAN & REKAP (LINTAS SELURUH KITAB AKTIF) ================= */}
        <TabsContent value="capaian" className="space-y-4 outline-none mt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kartu Capaian 1: Matan Al-Ajurumiyah */}
            <Card className="border-slate-200/85 rounded-2xl bg-white shadow-sm flex flex-col justify-between">
              <CardContent className="p-4 sm:p-5 space-y-4 flex flex-col justify-between h-full">
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#800000]">
                        Rekap Ilmu Nahwu
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900">
                        Matan Al-Ajurumiyah
                      </h3>
                    </div>
                    <Badge className="bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-50 text-xs font-black shrink-0">
                      {ajurumiyahXp} XP
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-600">
                        {ajurumiyahDoneCount} dari {ajurumiyahTotalCount} Bab Lulus Evaluasi
                      </span>
                      <span className="text-[#800000] font-black">{ajurumiyahPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#800000] rounded-full transition-all duration-500"
                        style={{ width: `${ajurumiyahPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Ringkasan Status 7 Bab */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ajurumiyahChapters.map((ch: any, idx: number) => {
                      const done = ajurumiyahCompletedFlags[idx];
                      return (
                        <Link
                          key={ch.id || idx}
                          href={`/matan/ajurumiyah/${ch.id}`}
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors',
                            done
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[#800000]/30'
                          )}
                        >
                          {done && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          <span>Bab {ch.chapter_number || idx + 1}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <Button
                    asChild
                    size="sm"
                    className="flex-1 bg-[#800000] hover:bg-[#660000] text-white rounded-xl text-xs font-bold h-9"
                  >
                    <Link href={`/matan/ajurumiyah/${nextAjurumiyahChapter?.id || 'initial'}`}>
                      {ajurumiyahDoneCount > 0
                        ? `Lanjut Bab ${nextAjurumiyahChapter?.chapter_number || 1}`
                        : 'Mulai Bab 1'}
                      <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs font-bold h-9 border-slate-200"
                  >
                    <Link href="/irab">Lab Hi I&apos;rab</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Kartu Capaian 2: Kitab Tanbihat fil Ada' */}
            <Card className="border-slate-200/85 rounded-2xl bg-white shadow-sm flex flex-col justify-between">
              <CardContent className="p-4 sm:p-5 space-y-4 flex flex-col justify-between h-full">
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#800000]">
                        Rekap Adā’ Tilawah
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900">
                        Kitab Tanbīhāt fil Adā’
                      </h3>
                    </div>
                    <Badge className="bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-50 text-xs font-black shrink-0">
                      {tanbihatXp} XP
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-600">
                        Modul 1: {tanbihatAnsweredCount} dari {tanbihatTotalSegments} Bagian
                        {tanbihatIsComplete && tanbihatProgress?.phase === 'complete'
                          ? ` (Skor ${tanbihatProgress.score}/${tanbihatTotalSegments})`
                          : ''}
                      </span>
                      <span className="text-[#800000] font-black">{tanbihatPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#800000] to-[#C59B27] rounded-full transition-all duration-500"
                        style={{ width: `${tanbihatPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Ringkasan Status 6 Bab Modul 1 */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {TANBIHAT_BAB_OVERVIEW.map((bab) => {
                      const done = tanbihatAnsweredCount >= bab.num * 10;
                      return (
                        <Link
                          key={bab.num}
                          href="/matan/tanbihat/1"
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors',
                            done
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[#800000]/30'
                          )}
                        >
                          {done && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          <span>Bab {bab.num}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <Button
                    asChild
                    size="sm"
                    className="flex-1 bg-[#800000] hover:bg-[#660000] text-white rounded-xl text-xs font-bold h-9"
                  >
                    <Link href="/matan/tanbihat/1">
                      {tanbihatIsComplete
                        ? 'Lihat Hasil Modul 1'
                        : tanbihatAnsweredCount > 0
                          ? `Lanjut Bagian ${tanbihatAnsweredCount + 1}`
                          : 'Mulai Modul 1'}
                      <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs font-bold h-9 border-slate-200"
                  >
                    <Link href="/matan/tanbihat">Detail Modul</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
