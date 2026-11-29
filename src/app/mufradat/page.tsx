'use client';

import { getCallSign } from '@/lib/utils';
import { SurahList } from '@/components/tilawah/surah-list';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  Layers,
  Loader2,
  ShieldAlert,
  Coffee,
  ArrowRight,
  Heart,
  Trophy,
  Zap as ZapIcon,
  Star,
  CheckCircle2,
  PartyPopper,
  ThumbsUp,
  Flame,
  Award,
  GraduationCap,
  CalendarDays,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { JuzList } from '@/components/tilawah/juz-list';
import { useDoc, useCollection, authFetch, db, useUser } from '@/db';
import { useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getMufradatStatus } from '@/lib/mufradat-access';
import { checkIsStudent } from '@/lib/access-control';
import { MufradatOnboarding } from '@/components/mufradat/onboarding-modal';
import { MufradatSchedule } from '@/components/mufradat/mufradat-schedule';

function MufradatPageContent() {
  const { user, isUserLoading } = useUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('surah');
  const [rankMode, setRankMode] = useState<'ayat' | 'halaman'>('ayat');
  const [showSeasonRecap, setShowSeasonRecap] = useState(false);
  const [previousLeague, setPreviousLeague] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [scheduleSummary, setScheduleSummary] = useState<any>(null);
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [hasAutoRoutedToSchedule, setHasAutoRoutedToSchedule] = useState(false);

  const fetchScheduleSummary = useCallback(async () => {
    if (!user?.id) return;
    setIsScheduleLoading(true);
    try {
      const res = await authFetch('/api/mufradat/schedule', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json?.data) {
        setScheduleSummary(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch mufradat schedule summary:', err);
    } finally {
      setIsScheduleLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      fetchScheduleSummary();
    }
  }, [user?.id, fetchScheduleSummary]);

  // Fetch all passed attempts for the current user
  const progressOptions = useMemo(
    () => ({
      filters: [
        { column: 'user_id', operator: '==', value: user?.id },
        { column: 'is_passed', operator: '==', value: true },
      ],
    }),
    [user?.id]
  );

  const { data: progress, isLoading: isProgressLoading } = useCollection(
    user ? 'quiz_attempts' : null,
    progressOptions
  );

  const registrationsOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
    }),
    [user?.id]
  );

  const { data: registrations, isLoading: isRegLoading } = useCollection(
    user ? 'halaqah_registrations' : null,
    registrationsOptions
  );

  const redemptionsOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
      select: '*, vouchers(*)',
    }),
    [user?.id]
  );

  const { data: redemptions } = useCollection(
    user ? 'voucher_redemptions' : null,
    redemptionsOptions
  );

  const { data: userData, isLoading: isUserDataLoading } = useDoc(
    user?.id ? 'users' : null,
    user?.id
  );
  const [pageVerseCounts, setPageVerseCounts] = useState<Record<number, number>>({});

  // FETCH BADGES
  const badgesOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
    }),
    [user?.id]
  );

  const { data: userBadges } = useCollection(user ? 'user_badges' : null, badgesOptions);

  // FETCH ACTIVE / UPCOMING MABAR SESSIONS
  const mabarSessionsOptions = useMemo(
    () => ({
      orderBy: { column: 'scheduled_at', ascending: true },
      filters: [{ column: 'status', operator: '!=', value: 'finished' }],
    }),
    []
  );

  const { data: mabarSessions } = useCollection('mufradat_mabar_sessions', mabarSessionsOptions);

  const hasUpcomingOrActiveMabar = useMemo(() => {
    const now = Date.now();
    return (mabarSessions || []).some((s: any) => {
      if (s.status === 'active') return true;
      if (s.status === 'pending') {
        if (!s.scheduled_at) return false;
        const scheduledMs = new Date(s.scheduled_at).getTime();
        const durationMs = (Number(s.duration_minutes) || 60) * 60 * 1000;
        return !Number.isNaN(scheduledMs) && scheduledMs + durationMs >= now;
      }
      return false;
    });
  }, [mabarSessions]);

  const isRankTab = activeTab === 'ranking';
  const group_id = userData?.mufradat_group_id;

  // GROUP LEADERBOARD DATA (Lazy load only when on rank tab)
  const groupUsersOptions = useMemo(
    () => ({
      filters: [{ column: 'mufradat_group_id', operator: '==', value: group_id }],
      limit: 50,
    }),
    [group_id]
  );

  const { data: allGroupUsers } = useCollection(
    isRankTab && group_id ? 'users' : null,
    groupUsersOptions
  );

  const startOfWeek = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
    return new Date(now.setDate(diff)).toISOString().split('T')[0] + 'T00:00:00Z';
  }, []);

  // Fetch verse counts for each page in weekly progress
  useEffect(() => {
    if (!progress) return;
    const uniquePageIds = [
      ...new Set(
        progress
          .filter((a) => a.created_at >= startOfWeek)
          .map((a) => a.page_id)
          .filter((id) => !!id)
      ),
    ];

    uniquePageIds.forEach(async (pId) => {
      if (pageVerseCounts[pId]) return;
      try {
        const res = await fetch(`https://api.quran.com/api/v4/verses/by_page/${pId}?fields=id`);
        const data = await res.json();
        if (data.verses) {
          setPageVerseCounts((prev) => ({ ...prev, [pId]: data.verses.length }));
        }
      } catch (e) {
        console.error(`Failed to fetch verse count for page ${pId}:`, e);
      }
    });
  }, [progress, startOfWeek]);

  const userWeeklyStats = useMemo(() => {
    if (!progress)
      return {
        weeklyVerses: 0,
        weeklyPages: 0,
        weeklyPageProgress: 0,
        totalPagesEver: 0,
        activity7Days: [],
      };

    const currentWeekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d.toISOString().split('T')[0];
    });

    const weeklyVerses = new Set();
    const weeklyPages = new Set();
    const totalPagesEver = new Set();
    const activeDates = new Set();
    const versesByPage = new Map<number, Set<string>>();
    const completedPagesInWeek = new Set<number>();

    progress.forEach((a) => {
      const dateStr = a.created_at.split('T')[0];
      activeDates.add(dateStr);

      if (a.quiz_id?.startsWith('mufradat_page_')) {
        const pageId = a.page_id || a.quiz_id.replace('mufradat_page_', '');
        if (pageId) totalPagesEver.add(Number(pageId));
      }

      if (a.created_at >= startOfWeek) {
        if (a.quiz_id?.startsWith('mufradat_page_')) {
          const pageId = a.page_id || a.quiz_id.replace('mufradat_page_', '');
          if (pageId) {
            weeklyPages.add(Number(pageId));
            completedPagesInWeek.add(Number(pageId));
          }
        } else {
          weeklyVerses.add(`${a.surah_id}:${a.verse_id}`);
          if (a.page_id) {
            if (!versesByPage.has(a.page_id)) versesByPage.set(a.page_id, new Set());
            versesByPage.get(a.page_id)!.add(`${a.surah_id}:${a.verse_id}`);
          }
        }
      }
    });

    let weeklyPageProgress = 0;
    const allUniquePageIds = new Set([...versesByPage.keys(), ...completedPagesInWeek]);

    allUniquePageIds.forEach((pId) => {
      if (completedPagesInWeek.has(pId)) {
        weeklyPageProgress += 1;
      } else {
        const verses = versesByPage.get(pId);
        const totalOnPage = pageVerseCounts[pId] || 15;
        weeklyPageProgress += Math.min((verses?.size || 0) / totalOnPage, 1);
      }
    });

    return {
      weeklyVerses: weeklyVerses.size,
      weeklyPages: weeklyPages.size,
      weeklyPageProgress: Math.round(weeklyPageProgress * 10) / 10,
      totalPagesEver: totalPagesEver.size,
      activity7Days: currentWeekDays.map((date) => activeDates.has(date)),
    };
  }, [progress, startOfWeek, pageVerseCounts]);

  const groupAttemptsOptions = useMemo(
    () => ({
      filters: [
        { column: 'group_id', operator: '==', value: group_id },
        { column: 'is_passed', operator: '==', value: true },
      ],
      orderBy: { column: 'created_at', ascending: false },
      limit: 4000,
    }),
    [group_id]
  );

  const { data: allGroupAttempts } = useCollection(
    isRankTab && group_id ? 'quiz_attempts' : null,
    groupAttemptsOptions
  );

  const reactionsOptions = useMemo(
    () => ({
      filters: [{ column: 'group_id', operator: '==', value: group_id }],
    }),
    [group_id]
  );

  const { data: allReactions, refresh: refreshReactions } = useCollection(
    isRankTab && group_id ? 'mufradat_reactions' : null,
    reactionsOptions
  );

  const groupRankings = useMemo(() => {
    if (!allGroupUsers || !isRankTab || !allGroupAttempts) return [];

    const attemptsByUserId = new Map<
      string,
      {
        verses: Set<string>;
        pages: Set<number>;
        count: number;
        weeklyVerses: Set<string>;
        weeklyPages: Set<number>;
      }
    >();

    allGroupAttempts.forEach((a) => {
      if (!attemptsByUserId.has(a.user_id)) {
        attemptsByUserId.set(a.user_id, {
          verses: new Set(),
          pages: new Set(),
          count: 0,
          weeklyVerses: new Set(),
          weeklyPages: new Set(),
        });
      }
      const stats = attemptsByUserId.get(a.user_id)!;
      stats.count++;

      const isWeekly = a.created_at >= startOfWeek;

      if (a.quiz_id?.startsWith('mufradat_page_')) {
        if (a.page_id) {
          stats.pages.add(Number(a.page_id));
          if (isWeekly) stats.weeklyPages.add(Number(a.page_id));
        }
      } else {
        const verseKey = `${a.surah_id}:${a.verse_id}`;
        stats.verses.add(verseKey);
        if (isWeekly) stats.weeklyVerses.add(verseKey);
      }
    });

    const reactionsByUserId = new Map<
      string,
      { mabruk: number; semangat: number; hebat: number; total: number }
    >();
    (allReactions || []).forEach((r) => {
      if (!reactionsByUserId.has(r.to_user_id)) {
        reactionsByUserId.set(r.to_user_id, { mabruk: 0, semangat: 0, hebat: 0, total: 0 });
      }
      const counts = reactionsByUserId.get(r.to_user_id)!;
      counts.total++;
      if (r.reaction_type === 'mabruk') counts.mabruk++;
      else if (r.reaction_type === 'semangat') counts.semangat++;
      else if (r.reaction_type === 'hebat') counts.hebat++;
    });

    return allGroupUsers
      .map((u) => {
        const stats = attemptsByUserId.get(u.id);
        const rx = reactionsByUserId.get(u.id) || { mabruk: 0, semangat: 0, hebat: 0, total: 0 };

        return {
          ...u,
          points: u.mufradat_weekly_points || 0,
          verseCount: stats?.weeklyVerses.size || 0,
          pageCount: stats?.weeklyPages.size || 0,
          totalVerseCount: stats?.verses.size || 0,
          totalPageCount: stats?.pages.size || 0,
          activityCount: stats?.count || 0,
          reactionSummary: rx,
        };
      })
      .sort((a: any, b: any) => {
        if (rankMode === 'halaman') {
          return b.pageCount - a.pageCount || b.points - a.points;
        }
        return b.verseCount - a.verseCount || b.points - a.points;
      })
      .slice(0, 20);
  }, [allGroupUsers, allGroupAttempts, allReactions, isRankTab, rankMode, startOfWeek]);

  const sendReaction = async (toUserId: string, type: string) => {
    if (!user) return;
    try {
      await db.from('mufradat_reactions').insert({
        from_user_id: user.id,
        to_user_id: toUserId,
        reaction_type: type,
        group_id: userData?.mufradat_group_id,
      });
      refreshReactions();
    } catch (err) {
      console.error('Error sending reaction:', err);
    }
  };

  const isStudent = useMemo(() => {
    const fromRegs = checkIsStudent(registrations || []);
    const fromProfile = Boolean(user && !userData?.is_blacklisted);
    return fromRegs || fromProfile;
  }, [registrations, user, userData]);

  const access = useMemo(() => {
    return getMufradatStatus({
      user: userData,
      registrations: registrations || [],
      isStudent,
      redemptions: redemptions || [],
    });
  }, [userData, registrations, redemptions, isStudent]);

  const fullSalutation = userData?.salutation || 'Ukhti';
  void getCallSign(fullSalutation);

  const activeTarget = scheduleSummary?.target || null;
  const hasExistingSchedule = Boolean(activeTarget?.id);
  const weeklyTargetPages =
    Number(activeTarget?.pagesPerWeek) ||
    Number(userData?.metadata?.mufradat_target?.pages_per_week) ||
    1;

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'juz' || tab === 'surah' || tab === 'ranking' || tab === 'schedule') {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Auto-route to Target & Jadwal tab when user has no active target yet (same flow as Hi Tikrar)
  useEffect(() => {
    const urlTab = searchParams.get('tab');
    if (
      user?.id &&
      scheduleSummary &&
      !isScheduleLoading &&
      !scheduleSummary.target &&
      !hasAutoRoutedToSchedule &&
      !urlTab
    ) {
      setActiveTab('schedule');
      setHasAutoRoutedToSchedule(true);
    }
  }, [user?.id, scheduleSummary, isScheduleLoading, hasAutoRoutedToSchedule, searchParams]);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`/mufradat?${params.toString()}`, { scroll: false });
  };

  // WEEKLY LEAGUE RESET LOGIC (Every Monday 00:00)
  useEffect(() => {
    async function checkWeeklyReset() {
      if (!user || !userData) return;

      const now = new Date();
      const lastResetAt = userData.last_league_reset_at
        ? new Date(userData.last_league_reset_at)
        : null;

      const mostRecentMonday = new Date(now);
      const day = mostRecentMonday.getDay();
      const diff = mostRecentMonday.getDate() - day + (day === 0 ? -6 : 1);
      mostRecentMonday.setDate(diff);
      mostRecentMonday.setHours(0, 0, 0, 0);

      if (!lastResetAt || lastResetAt < mostRecentMonday) {
        setPreviousLeague(userData.mufradat_league || 'Perunggu');
        setShowSeasonRecap(true);

        await db
          .from('users')
          .update({
            mufradat_weekly_points: 0,
            mufradat_league: 'Perunggu',
            last_league_reset_at: now.toISOString(),
          })
          .eq('id', user.id);
      }
    }
    checkWeeklyReset();
  }, [user, userData]);

  useEffect(() => {
    if (!isUserDataLoading && userData && !userData.metadata?.has_seen_mufradat_onboarding) {
      setShowOnboarding(true);
    }
  }, [userData, isUserDataLoading]);

  const handleCompleteOnboarding = async () => {
    if (!user) return;
    setShowOnboarding(false);

    try {
      const { error } = await db
        .from('users')
        .update({
          metadata: {
            ...(userData?.metadata || {}),
            has_seen_mufradat_onboarding: true,
          },
        })
        .eq('id', user.id);

      if (error) {
        console.error('Error updating onboarding status:', error);
      }
    } catch (err) {
      console.error('Error updating onboarding status:', err);
    }
  };

  const isInitialLoading =
    isUserLoading ||
    (isRegLoading && registrations.length === 0) ||
    (isUserDataLoading && !userData) ||
    (isProgressLoading && (progress || []).length === 0);

  if (isInitialLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Menyiapkan Kurikulum...
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-6 max-w-5xl mx-auto pb-32 transition-all duration-700',
        showOnboarding && 'blur-xl grayscale pointer-events-none opacity-50'
      )}
    >
      <MufradatOnboarding
        open={showOnboarding}
        onComplete={handleCompleteOnboarding}
        salutation={fullSalutation}
      />

      {/* HEADER IDENTIK DENGAN HI TIKRAR */}
      <div className="flex flex-col gap-2 mt-4 px-1">
        <div className="flex items-center gap-2 text-primary mb-1">
          <BookOpen className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            Hi Mufradat • Hafalan Kosakata Per Surat &amp; Juz
          </span>
        </div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Metode Mufradat</h1>
        <p className="text-muted-foreground text-sm">
          Pelajari setiap kata, maknai setiap ayat dalam Mushaf HI AQLI, atur jadwal target pekanan{' '}
          {fullSalutation}, dan pantau papan juara grup.
        </p>
      </div>

      {/* ACHIEVEMENT BADGES SECTION */}
      {user && (userBadges || []).length > 0 && (
        <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-left-4 duration-500">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Lencana Terkumpul
              </h2>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {(userBadges || []).length} PENGHARGAAN
            </span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
            {userBadges?.map((b) => {
              let icon = <Star className="w-4 h-4" />;
              let label = b.badge_type;
              let color = 'bg-amber-100 text-amber-700 border-amber-200';

              if (b.badge_type === 'streak_7') {
                icon = <Flame className="w-4 h-4 fill-current" />;
                label = 'Konsisten 7 Hari';
                color = 'bg-orange-100 text-orange-700 border-orange-200';
              } else if (b.badge_type === 'subuh_warrior') {
                icon = <Coffee className="w-4 h-4" />;
                label = 'Bintang Subuh';
                color = 'bg-blue-100 text-blue-700 border-blue-200';
              } else if (b.badge_type === 'hafidzah_100') {
                icon = <GraduationCap className="w-4 h-4" />;
                label = 'Ahli Mufradat';
                color = 'bg-emerald-100 text-emerald-700 border-emerald-200';
              }

              return (
                <div
                  key={b.id}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-xl border-2 shrink-0 transition-all hover:scale-105 shadow-sm',
                    color
                  )}
                >
                  {icon}
                  <span className="text-[11px] font-black uppercase tracking-tight">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MABAR PROMO CARD — Only shown if there is an active or upcoming scheduled Mabar session */}
      {hasUpcomingOrActiveMabar && (
        <Link href="/mufradat/mabar">
          <div className="group relative overflow-hidden rounded-2xl bg-primary border-b-4 border-[#D4AF37] p-5 sm:p-6 text-white shadow-md hover:shadow-lg transition-all active:scale-[0.98]">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center text-[#D4AF37] shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-lg font-headline font-black uppercase tracking-tight">
                    Mabar Al-Qur&apos;an
                  </h3>
                  <p className="text-white/80 text-xs font-medium">
                    Kompetisi Hafalan Serentak Per Juz • Live Leaderboard
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-[#D4AF37] text-stone-950 px-4 py-2 rounded-xl font-black text-xs self-start sm:self-auto">
                <span>IKUT GABUNG</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* TABS IDENTIK DENGAN HI TIKRAR (TANPA SEARCH BAR) */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-6 h-auto sm:h-12 bg-muted/50 p-1 rounded-xl gap-1">
          <TabsTrigger
            value="surah"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <BookOpen className="w-4 h-4 shrink-0" /> Daftar Surat
          </TabsTrigger>
          <TabsTrigger
            value="juz"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <GraduationCap className="w-4 h-4 shrink-0" /> Daftar Juz
          </TabsTrigger>
          <TabsTrigger
            value="schedule"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all relative"
          >
            <CalendarDays className="w-4 h-4 shrink-0" /> Target &amp; Jadwal
            {user && !hasExistingSchedule && !isScheduleLoading && (
              <span className="ml-1 px-1.5 py-0.5 text-[9px] font-black bg-amber-400 text-stone-950 rounded-full animate-pulse">
                Pengaturan
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="ranking"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <Users className="w-4 h-4 shrink-0" /> Rekap &amp; Grup
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Daftar Surat */}
        <TabsContent value="surah" className="space-y-6 outline-none">
          {user && !hasExistingSchedule && !isScheduleLoading && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5 text-amber-900" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-black uppercase text-amber-950 tracking-wider">
                    Target Jadwal Belum Ditetapkan
                  </h4>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Simpan target Juz &amp; halaman pekanan di tab Target &amp; Jadwal agar jadwal
                    belajar {fullSalutation} terpantau rapi.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => handleTabChange('schedule')}
                className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl shrink-0"
              >
                <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Atur Jadwal Sekarang
              </Button>
            </div>
          )}

          <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                    <BookOpen className="w-3.5 h-3.5" /> Mushaf Kosakata Per Surat
                  </div>
                  <CardTitle className="text-xl font-headline font-black">
                    Daftar 114 Surat Al-Qur&apos;an
                  </CardTitle>
                  <CardDescription className="text-white/80 text-xs mt-0.5">
                    Pilih surat untuk mempelajari arti per kata, tafsir ringkas, dan kuis kosakata
                    per ayat.
                  </CardDescription>
                </div>
                {user && (
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <Badge className="bg-white/15 text-white border border-white/25 text-[10px] font-black px-2.5 py-1">
                      Target Pekan Ini: {userWeeklyStats.weeklyPageProgress} / {weeklyTargetPages}{' '}
                      Hal
                    </Badge>
                    <Badge className="bg-[#D4AF37] text-stone-950 border-none text-[10px] font-black px-2.5 py-1">
                      🔥 Streak {userData?.mufradat_streak_count || 0} Hari
                    </Badge>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <SurahList
                baseUrl="/mufradat"
                userProgress={progress || []}
                showAudio={false}
                showSearch={false}
                isStudent={
                  access.status === 'active' ||
                  access.status === 'trial' ||
                  access.status === 'grace_period'
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Daftar Juz */}
        <TabsContent value="juz" className="space-y-6 outline-none">
          {user && !hasExistingSchedule && !isScheduleLoading && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5 text-amber-900" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-black uppercase text-amber-950 tracking-wider">
                    Target Jadwal Belum Ditetapkan
                  </h4>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Simpan target Juz &amp; halaman pekanan di tab Target &amp; Jadwal agar jadwal
                    belajar {fullSalutation} terpantau rapi.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => handleTabChange('schedule')}
                className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl shrink-0"
              >
                <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Atur Jadwal Sekarang
              </Button>
            </div>
          )}

          <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                    <GraduationCap className="w-3.5 h-3.5" /> Mushaf &amp; Ujian Kosakata Per Juz
                  </div>
                  <CardTitle className="text-xl font-headline font-black">
                    Daftar 30 Juz &amp; Ujian Halaman
                  </CardTitle>
                  <CardDescription className="text-white/80 text-xs mt-0.5">
                    Pilih Juz untuk membuka daftar halaman mushaf, latihan kosakata per halaman, dan
                    ujian kelulusan Juz.
                  </CardDescription>
                </div>
                {user && (
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <Badge className="bg-white/15 text-white border border-white/25 text-[10px] font-black px-2.5 py-1">
                      Total Lulus: {userWeeklyStats.totalPagesEver} Halaman
                    </Badge>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <JuzList
                userProgress={progress || []}
                mode="exam"
                variant="mufradat"
                showSearch={false}
                unlockedJuz={userData?.mufradat_accessible_juz || []}
                isStudent={
                  access.status === 'active' ||
                  access.status === 'trial' ||
                  access.status === 'grace_period'
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Target & Jadwal */}
        <TabsContent value="schedule" className="outline-none">
          {user && !hasExistingSchedule && !isScheduleLoading && (
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 p-4 sm:p-5 rounded-2xl shadow-md flex items-center gap-3.5 mb-6">
              <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-stone-950" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                  Langkah Awal: Buat Jadwal Belajar {fullSalutation}
                </h4>
                <p className="text-xs font-semibold text-stone-900 leading-relaxed">
                  Tentukan Juz, halaman mulai sampai halaman akhir, dan target halaman per pekan di
                  bawah, lalu klik <strong>&quot;Simpan &amp; Aktifkan Target&quot;</strong>.
                  Notifikasi jadwal akan dikirim otomatis ke WhatsApp {fullSalutation}.
                </p>
              </div>
            </div>
          )}

          <MufradatSchedule
            userData={userData}
            summaryData={scheduleSummary}
            onRefresh={fetchScheduleSummary}
            onStartStudy={(_juz, page) => {
              router.push(`/mufradat/page/${page}`);
            }}
          />
        </TabsContent>

        {/* Tab 4: Rekap & Grup (Ranking) */}
        <TabsContent value="ranking" className="outline-none space-y-6">
          <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                    <Trophy className="w-3.5 h-3.5" /> Rekap Keaktifan &amp; Peringkat
                  </div>
                  <CardTitle className="text-xl font-headline font-black">
                    Papan Juara Grup Pekanan
                  </CardTitle>
                  <CardDescription className="text-white/80 text-xs mt-0.5">
                    🏆 Peringkat aktivitas hafalan kosakata grup (Reset setiap hari Senin)
                  </CardDescription>
                </div>
                <div className="flex items-center bg-white/10 p-1 rounded-xl border border-white/20 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setRankMode('ayat')}
                    className={cn(
                      'px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all',
                      rankMode === 'ayat'
                        ? 'bg-[#D4AF37] text-stone-950 shadow-sm'
                        : 'text-white/80 hover:text-white'
                    )}
                  >
                    Per Ayat
                  </button>
                  <button
                    type="button"
                    onClick={() => setRankMode('halaman')}
                    className={cn(
                      'px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all',
                      rankMode === 'halaman'
                        ? 'bg-[#D4AF37] text-stone-950 shadow-sm'
                        : 'text-white/80 hover:text-white'
                    )}
                  >
                    Per Halaman
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!userData?.mufradat_group_id ? (
                <div className="py-16 text-center flex flex-col items-center gap-3 bg-[#fdfbf7]">
                  <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400">
                    <Users className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-stone-900">Belum Terdaftar di Grup</h3>
                    <p className="text-xs text-stone-500 max-w-md px-6">
                      Simpan target &amp; jadwal di tab <strong>Target &amp; Jadwal</strong> untuk
                      bergabung ke grup monitoring dan melihat peringkat pekanan.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleTabChange('schedule')}
                    className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl mt-1"
                  >
                    <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Atur Target &amp; Pilih Grup
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {groupRankings.map((u: any, idx: number) => (
                    <div
                      key={u.id}
                      className="group p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fdfbf7] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div
                          className={cn(
                            'w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs transition-all shrink-0',
                            idx === 0
                              ? 'bg-[#D4AF37] text-stone-950 shadow-sm'
                              : idx === 1
                              ? 'bg-stone-200 text-stone-800'
                              : idx === 2
                              ? 'bg-amber-700/20 text-amber-900'
                              : 'text-stone-500 bg-stone-100'
                          )}
                        >
                          {idx + 1}
                        </div>

                        <Avatar className="h-11 w-11 border border-stone-200 shadow-xs shrink-0">
                          <AvatarImage src={u.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary font-black text-xs">
                            {String(u.full_name || u.username || 'U')
                              .charAt(0)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-sm text-stone-900 leading-tight group-hover:text-primary transition-colors">
                              {u.full_name || u.username || 'Ukhti'}
                            </span>
                            {user?.id === u.id && (
                              <span className="text-[9px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-black uppercase">
                                Saya
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                            <div className="flex items-center gap-1">
                              <ZapIcon className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span className="text-xs font-black text-amber-700">
                                {u.points}{' '}
                                <span className="text-[9px] font-bold text-stone-400">
                                  POIN PEKANAN
                                </span>
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span className="text-xs font-black text-emerald-700">
                                {rankMode === 'halaman' ? u.pageCount : u.verseCount}{' '}
                                <span className="text-[9px] font-bold text-stone-400 uppercase">
                                  {rankMode === 'halaman' ? 'Halaman' : 'Ayat'}
                                </span>
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <BookOpen className="w-3 h-3 text-stone-400" />
                              <span className="text-xs font-black text-stone-600">
                                {rankMode === 'halaman' ? u.totalPageCount : u.totalVerseCount}{' '}
                                <span className="text-[9px] font-bold text-stone-400 uppercase">
                                  Total
                                </span>
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Layers className="w-3 h-3 text-stone-400" />
                              <span className="text-xs font-black text-stone-600">
                                {u.activityCount}{' '}
                                <span className="text-[9px] font-bold text-stone-400 uppercase">
                                  Kuis
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                        <div className="flex items-center gap-2">
                          {u.reactionSummary.total > 0 && (
                            <div className="flex items-center -space-x-1 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shadow-xs">
                              {u.reactionSummary.mabruk > 0 && (
                                <span title="Mabruk!" className="text-[10px]">
                                  🌟
                                </span>
                              )}
                              {u.reactionSummary.semangat > 0 && (
                                <span title="Semangat!" className="text-[10px]">
                                  💪
                                </span>
                              )}
                              {u.reactionSummary.hebat > 0 && (
                                <span title="Hebat!" className="text-[10px]">
                                  🙌
                                </span>
                              )}
                              <span className="text-[9px] font-black text-amber-800 ml-1.5">
                                {u.reactionSummary.total}
                              </span>
                            </div>
                          )}
                          {idx < 3 && (
                            <Star
                              className={cn(
                                'w-4 h-4 fill-current',
                                idx === 0
                                  ? 'text-amber-400'
                                  : idx === 1
                                  ? 'text-stone-400'
                                  : 'text-amber-700/50'
                              )}
                            />
                          )}
                        </div>

                        {user?.id !== u.id && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => sendReaction(u.id, 'mabruk')}
                              className="w-8 h-8 rounded-xl bg-stone-50 hover:bg-amber-100 border border-stone-200 hover:border-amber-300 flex items-center justify-center transition-all text-amber-600"
                              title="Kirim Mabruk!"
                            >
                              <PartyPopper className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => sendReaction(u.id, 'semangat')}
                              className="w-8 h-8 rounded-xl bg-stone-50 hover:bg-emerald-100 border border-stone-200 hover:border-emerald-300 flex items-center justify-center transition-all text-emerald-600"
                              title="Kirim Semangat!"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => sendReaction(u.id, 'hebat')}
                              className="w-8 h-8 rounded-xl bg-stone-50 hover:bg-rose-100 border border-stone-200 hover:border-rose-300 flex items-center justify-center transition-all text-rose-600"
                              title="Kirim Hebat!"
                            >
                              <Heart className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            {userData?.mufradat_group_id && (
              <CardFooter className="bg-stone-50 p-4 flex flex-col items-center border-t border-stone-200/80">
                <p className="text-[11px] font-medium text-stone-500 text-center">
                  Papan Juara diperbarui otomatis setiap thalibah menyelesaikan kuis kosakata ayat
                  maupun ujian halaman.
                </p>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Access Blocked Overlay - Only show if user is blacklisted */}
      {user && access.isBlocked && (
        <div className="fixed inset-0 z-[100] bg-white/60 backdrop-blur-md flex items-center justify-center p-6 sm:p-4">
          <Card className="w-full max-w-md border-none shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="bg-rose-600 py-10 flex flex-col items-center gap-3 text-white">
              <ShieldAlert className="h-16 w-16" />
              <h2 className="text-2xl font-black font-headline uppercase tracking-widest">
                Akses Tertutup
              </h2>
            </div>
            <CardContent className="pt-8 pb-10 space-y-6 text-center">
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-800 leading-relaxed px-4">
                  {access.message}
                </p>
              </div>
              <div className="flex flex-col gap-3 px-4">
                <Button
                  asChild
                  className={cn(
                    'w-full font-black h-14 rounded-2xl text-lg shadow-lg',
                    access.status === 'inactive'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-primary hover:bg-primary/90'
                  )}
                >
                  <Link href={access.redirectTo || '/mufradat?tab=schedule'}>
                    <BookOpen className="mr-2 w-6 h-6" />
                    {access.buttonText || 'ATUR TARGET SEKARANG'}
                  </Link>
                </Button>
                <Button asChild variant="ghost" className="text-muted-foreground font-bold">
                  <Link href="/">Kembali ke Dasbor</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Season Recap Dialog (Weekly Reset) */}
      <Dialog open={showSeasonRecap} onOpenChange={setShowSeasonRecap}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl p-0 overflow-hidden border border-stone-200 shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Musim Baru Dimulai!</DialogTitle>
            <DialogDescription>
              Informasi mengenai reset poin mingguan dan dimulainya musim baru di Hi Mufradat.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-primary border-b-4 border-[#D4AF37] p-8 text-center text-white relative">
            <PartyPopper className="w-14 h-14 mx-auto mb-3 text-[#D4AF37] animate-bounce" />
            <h2
              className="text-2xl font-black font-headline uppercase tracking-tight"
              aria-hidden="true"
            >
              Pekan Baru Dimulai!
            </h2>
            <div className="absolute top-4 right-4 bg-white/15 px-3 py-1 rounded-full text-[10px] font-bold">
              SENIN BERKAH
            </div>
          </div>
          <div className="p-6 text-center space-y-5">
            <div className="space-y-2">
              <p className="text-base font-bold text-stone-800 leading-tight">
                Barakallahu fiik! Pekan lalu {fullSalutation} berada di{' '}
                <span className="text-primary font-black">Liga {previousLeague}</span>.
              </p>
              <p className="text-xs text-stone-500 font-medium">
                Poin pekanan telah direset. Mari mulai pekan ini dengan semangat Itqan!
              </p>
            </div>
            <Button
              onClick={() => setShowSeasonRecap(false)}
              className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-black rounded-xl text-xs uppercase tracking-wider"
            >
              Pertahankan Semangat!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MufradatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Menyiapkan Kurikulum...
          </p>
        </div>
      }
    >
      <MufradatPageContent />
    </Suspense>
  );
}
