'use client';

import { SurahList } from "@/components/tilawah/surah-list";
import { MushafPage } from "@/components/tilawah/mushaf-page";
import { JuzList } from "@/components/tilawah/juz-list";
import { ReciterMetaBadges } from "@/components/common/reciter-meta-badges";
import { Button } from "@/components/ui/button";
import { BookOpen, Layers, ListFilter, Mic2, Check, Search, ChevronDown } from "lucide-react";
import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useUser, useDoc } from "@/db";
import {
  DEFAULT_RECITER_ID,
  RECITERS,
  getStoredReciterId,
  matchesReciterSearch,
  setStoredReciterId,
} from "@/lib/quran-reciters";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { WaReminderBar } from "@/components/common/wa-reminder-bar";

function TilawahPageContent() {
  const { user } = useUser();
  const { data: userData } = useDoc<any>(user?.id ? 'users' : null, user?.id);
  const fullSalutation = userData?.salutation || 'Ukhti';

  const searchParams = useSearchParams();
  const router = useRouter();
  const isStudent = true;

  const [activeTab, setActiveTab] = useState<string>('mushaf');
  const [selectedReciterId, setSelectedReciterId] = useState<number>(DEFAULT_RECITER_ID);
  const [searchReciter, setSearchReciter] = useState("");
  const [showReciterDialog, setShowReciterDialog] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['mushaf', 'surah', 'juz'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`/tilawah?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    setSelectedReciterId(getStoredReciterId());
  }, []);

  const selectReciter = (reciterId: number) => {
    setSelectedReciterId(reciterId);
    setStoredReciterId(reciterId);
    setShowReciterDialog(false);
  };

  const filteredReciters = useMemo(() => {
    return RECITERS.filter((r) => matchesReciterSearch(r, searchReciter));
  }, [searchReciter]);

  const activeReciter = useMemo(() => {
    return RECITERS.find(r => r.id === selectedReciterId) || RECITERS[0];
  }, [selectedReciterId]);

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Bersih & identik dengan Halaman Hi Tikrar (tanpa tombol duplikat) */}
      <div className="flex flex-col gap-2 mt-4 px-1">
        <div className="flex items-center gap-2 text-primary mb-1">
          <BookOpen className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            Hi Tilawah • Tadabbur &amp; Mushaf Al-Qur&apos;an
          </span>
          {user && <WaReminderBar program="tilawah" iconOnly className="ml-auto" />}
        </div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Al-Qur&apos;anul Karim</h1>
        <p className="text-muted-foreground text-sm">
          Baca, simak murottal qari, dan tadabburi ayat-ayat suci Al-Qur&apos;an {fullSalutation} dengan tajwid warna serta terjemah per kata.
        </p>
      </div>

      {/* Dialog Pilih Qari Terpusat */}
      <Dialog open={showReciterDialog} onOpenChange={setShowReciterDialog}>
        <DialogContent className="max-w-md max-h-[82vh] overflow-hidden flex flex-col rounded-2xl border shadow-xl">
          <DialogHeader>
            <DialogTitle className="font-bold text-lg text-primary">Pilih Qari Murottal</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground space-y-1">
              <span className="block">Semua Qari dilengkapi tanda kedudukan/asal Imam, jalur qira&apos;ah (Syathibiyyah / Thayyibah), detail masjid/kota, serta keterangan Adā&apos;*.</span>
              <span className="block text-[11px] italic text-stone-500">*Adā&apos;: cara, gaya, &amp; tempo pembawaan bacaan Al-Qur&apos;an (Tahqiq, Tadwir, Hadr, Muallim, Mujawwad).</span>
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 flex flex-col gap-3 overflow-hidden">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="Cari Syaikh, Nabawi, Haram, Saudi, Syathibiyyah, Mesir..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-muted/50 border border-border/60 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={searchReciter}
                onChange={(e) => setSearchReciter(e.target.value)}
              />
            </div>
            <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar max-h-[52vh]">
              {filteredReciters.map((r) => {
                const isSelected = selectedReciterId === r.id;
                return (
                  <Button
                    key={r.id}
                    variant={isSelected ? "default" : "outline"}
                    onClick={() => selectReciter(r.id)}
                    className={cn(
                      "w-full justify-between font-bold h-auto py-3 px-3.5 rounded-xl transition-all text-left whitespace-normal",
                      isSelected
                        ? "bg-primary hover:bg-primary/90 text-white shadow-sm"
                        : "border-primary/15 hover:bg-primary/5 text-stone-800"
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-0.5",
                          isSelected ? "bg-white text-primary" : "bg-primary/10 text-primary"
                        )}
                      >
                        {isSelected ? <Check className="w-4 h-4" /> : <Mic2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex flex-col items-start leading-tight min-w-0">
                        <span className="text-sm font-bold break-words">{r.name}</span>
                        <ReciterMetaBadges reciter={r} isSelected={isSelected} />
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 shrink-0 ml-2" />}
                  </Button>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Tabs — Selaras dengan TabsList Hi Tikrar */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 h-auto sm:h-12 bg-muted/50 p-1 rounded-xl gap-1">
          <TabsTrigger
            value="mushaf"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <BookOpen className="w-4 h-4 shrink-0" /> Mushaf &amp; Audio
          </TabsTrigger>
          <TabsTrigger
            value="surah"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <Layers className="w-4 h-4 shrink-0" /> Daftar Surat
          </TabsTrigger>
          <TabsTrigger
            value="juz"
            className="font-bold gap-1.5 py-2 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-xs transition-all"
          >
            <ListFilter className="w-4 h-4 shrink-0" /> Daftar Juz
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="mushaf"
          forceMount
          className={cn("focus-visible:outline-none space-y-4", activeTab !== "mushaf" && "hidden")}
        >
          <MushafPage
            isStudent={isStudent}
            selectedReciterId={selectedReciterId}
            initialPage={Number(searchParams.get("page")) || null}
            onSelectReciter={selectReciter}
            onOpenReciterDialog={() => setShowReciterDialog(true)}
          />
        </TabsContent>

        <TabsContent value="surah" className="space-y-4 focus-visible:outline-none">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-base font-bold font-headline text-slate-900">Daftar 114 Surat</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowReciterDialog(true)}
              title={`${activeReciter.name} • [${activeReciter.originTag}] • ${activeReciter.qiraahPath}`}
              className="h-8 px-2.5 text-xs font-bold border-primary/20 text-primary rounded-xl"
            >
              <Mic2 className="w-3.5 h-3.5 mr-1 text-primary shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-[260px]">
                {activeReciter.name} • [{activeReciter.shortTag}]
              </span>
              <ChevronDown className="w-3 h-3 ml-1 opacity-70 shrink-0" />
            </Button>
          </div>
          <SurahList baseUrl="/tilawah" isStudent={isStudent} selectedReciterId={selectedReciterId} />
        </TabsContent>

        <TabsContent value="juz" className="space-y-4 focus-visible:outline-none">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-base font-bold font-headline text-slate-900">Daftar 30 Juz</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowReciterDialog(true)}
              title={`${activeReciter.name} • [${activeReciter.originTag}] • ${activeReciter.qiraahPath}`}
              className="h-8 px-2.5 text-xs font-bold border-primary/20 text-primary rounded-xl"
            >
              <Mic2 className="w-3.5 h-3.5 mr-1 text-primary shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-[260px]">
                {activeReciter.name} • [{activeReciter.shortTag}]
              </span>
              <ChevronDown className="w-3 h-3 ml-1 opacity-70 shrink-0" />
            </Button>
          </div>
          <JuzList baseUrl="/tilawah" variant="tilawah" isStudent={isStudent} selectedReciterId={selectedReciterId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function QuranPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20" />}>
      <TilawahPageContent />
    </Suspense>
  );
}
