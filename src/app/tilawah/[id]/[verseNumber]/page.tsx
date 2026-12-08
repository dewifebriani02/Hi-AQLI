"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  Loader2,
  BookOpen,
  BrainCircuit,
  ListTree,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  Palette,
  Languages,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  TooltipPortal,
} from "@/components/ui/tooltip";
import { getVerseAnalysis } from "@/app/actions";
import { type AnalyzeVerseOutput } from "@/ai/flows/verse-analysis";
import { Skeleton } from "@/components/ui/skeleton";
import { useFontSize } from "@/contexts/font-size-context";
import { cn } from "@/lib/utils";
import { renderTajwidWord, TajwidLegendBar } from "@/lib/tajwid-warna";

interface WordData {
  id: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  char_type_name?: string;
  translation: {
    text: string;
  };
}

interface VerseDetail {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  translations: { text: string }[];
  words: WordData[];
}

export default function VerseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const verseNumber = params.verseNumber as string;
  const currentVerseNum = parseInt(verseNumber);

  const { fontSize } = useFontSize();

  const [verse, setVerse] = useState<VerseDetail | null>(null);
  const [surahName, setSurahName] = useState("");
  const [totalVerses, setTotalVerses] = useState(0);
  const [apiTafsir, setApiTafsir] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeVerseOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [showTajwid, setShowTajwid] = useState(true);
  const [showPerKata, setShowPerKata] = useState(true);

  const [wordCounts, setWordCounts] = useState<Record<number, number>>({});

  const fetchAiAnalysis = useCallback(async (name: string, num: number, text: string) => {
    setAnalysisLoading(true);
    try {
      const result = await getVerseAnalysis({ surahName: name, verseNumber: num, verseText: text });
      if (result) {
        setAnalysis(result);
      }
    } catch (e) {
      console.error("AI Analysis Error:", e);
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  const fetchOfficialTafsir = useCallback(async (chapterId: string, vNum: string) => {
    setApiTafsir(null);
    try {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_key/${chapterId}:${vNum}?language=id&translations=33`);
      if (res.ok) {
        const data = await res.json();
        const tafsirText = data.verse?.translations?.[0]?.text;
        if (tafsirText) {
          setApiTafsir(tafsirText);
        } else {
          setApiTafsir("Penjelasan atau tafsir belum tersedia untuk ayat ini.");
        }
      } else {
        setApiTafsir("Gagal memuat penjelasan dari API Quran.");
      }
    } catch (err) {
      console.error("Tafsir Fetch Error:", err);
      setApiTafsir(null);
    }
  }, []);

  useEffect(() => {
    async function fetchAll() {
      if (!id || !verseNumber) return;
      try {
        setLoading(true);
        const sRes = await fetch(`https://api.quran.com/api/v4/chapters/${id}?language=id`);
        const sData = await sRes.json();
        setSurahName(sData.chapter.name_simple);
        setTotalVerses(sData.chapter.verses_count);

        const vRes = await fetch(
          `https://api.quran.com/api/v4/verses/by_key/${id}:${verseNumber}?language=id&words=true&word_fields=text_uthmani,text_uthmani_tajweed&word_translation_language=id&translations=33&fields=text_uthmani,text_uthmani_tajweed`
        );
        const vData = await vRes.json();
        setVerse(vData.verse);

        setTimeout(() => fetchOfficialTafsir(id, verseNumber), 300);
        if (vData.verse) fetchAiAnalysis(sData.chapter.name_simple, parseInt(verseNumber), vData.verse.text_uthmani);
      } catch (e) {
        console.error("Fetch Error:", e);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [id, verseNumber, fetchAiAnalysis, fetchOfficialTafsir]);

  const incrementWordCount = (idx: number) => {
    setWordCounts((prev) => ({
      ...prev,
      [idx]: (prev[idx] || 0) + 1,
    }));
  };

  const resetWordCounts = () => {
    setWordCounts({});
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center py-32 gap-3 text-muted-foreground">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-bold">Menyiapkan penjabaran ayat...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Selaras dengan Halaman Hi Tikrar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 px-1">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-primary">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-7 w-7 -ml-1.5 rounded-full text-primary"
            >
              <Link href={`/tilawah/${id}`}>
                <ChevronLeft className="w-5 h-5" />
              </Link>
            </Button>
            <BookOpen className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Tilawah • Fokus Pendalaman Ayat
            </span>
          </div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">
            QS. {surahName} : Ayat {verseNumber}
          </h1>
          <p className="text-muted-foreground text-sm">
            Pelajari tajwid warna, terjemah per kata, dan bimbingan hikmah ayat.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-end">
          <Button
            variant="outline"
            size="sm"
            disabled={currentVerseNum <= 1}
            onClick={() => router.push(`/tilawah/${id}/${currentVerseNum - 1}`)}
            className="rounded-xl h-9 px-3 text-xs font-bold border-primary/20 text-primary"
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Ayat {Math.max(1, currentVerseNum - 1)}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentVerseNum >= totalVerses}
            onClick={() => router.push(`/tilawah/${id}/${currentVerseNum + 1}`)}
            className="rounded-xl h-9 px-3 text-xs font-bold border-primary/20 text-primary"
          >
            Ayat {Math.min(totalVerses, currentVerseNum + 1)} <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Kartu Mushaf Ayat — Selaras dengan TilawahMushafCard di Hi Tikrar */}
      <Card className="border-2 border-primary/15 bg-white shadow-md overflow-hidden rounded-2xl">
        <div className="py-2.5 px-3 sm:px-4 bg-primary/5 border-b border-primary/15 flex items-center justify-between gap-2 flex-nowrap">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <Badge className="bg-primary text-white hover:bg-primary text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0">
              QS {id}:{verseNumber}
            </Badge>
            <span className="text-[11px] sm:text-xs font-black text-stone-900 truncate">
              {surahName} • Ayat {verseNumber} dari {totalVerses}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowTajwid((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 px-2 sm:px-2.5 h-7 rounded-full text-[10px] font-black border transition-colors",
                showTajwid
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-white text-primary border-primary/25 hover:bg-primary/5"
              )}
            >
              <Palette className="w-3 h-3 shrink-0" />
              <span>Tajwid</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPerKata((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 px-2 sm:px-2.5 h-7 rounded-full text-[10px] font-black border transition-colors",
                showPerKata
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-primary border-primary/25 hover:bg-primary/5"
              )}
            >
              <Languages className="w-3 h-3 shrink-0" />
              <span>Per Kata</span>
            </button>
          </div>
        </div>

        <CardContent className="p-4 sm:p-6 space-y-4">
          {showTajwid && <TajwidLegendBar />}

          <div className="rounded-2xl border bg-white border-stone-200 shadow-2xs p-4 space-y-4">
            <TooltipProvider delayDuration={0}>
              <div className="flex flex-wrap justify-start items-start gap-x-1.5 gap-y-2.5 w-full" dir="rtl">
                {verse?.words
                  ?.filter((w) => w.text_uthmani && w.char_type_name !== "end")
                  .map((word, wordIdx) => (
                    <Tooltip
                      key={wordIdx}
                      open={activeWordIdx === wordIdx}
                      onOpenChange={(o) => o && setActiveWordIdx(wordIdx)}
                    >
                      <TooltipTrigger asChild>
                        {showPerKata ? (
                          <span
                            tabIndex={0}
                            role="button"
                            onPointerEnter={() => setActiveWordIdx(wordIdx)}
                            className="inline-flex flex-col items-center justify-start cursor-help rounded-lg px-2 py-1 bg-white/90 hover:bg-[#D4AF37]/20 outline-none transition-colors"
                          >
                            <span
                              style={{ fontSize: `${fontSize}px`, lineHeight: 1.55 }}
                              className="font-arabic text-[#09090b]"
                            >
                              {renderTajwidWord(word, showTajwid)}
                            </span>
                            <span
                              dir="ltr"
                              className="text-[10px] font-sans font-semibold text-primary leading-tight text-center mt-0.5 max-w-[100px] break-words"
                            >
                              {word.translation?.text || "-"}
                            </span>
                          </span>
                        ) : (
                          <span
                            tabIndex={0}
                            role="button"
                            onPointerEnter={() => setActiveWordIdx(wordIdx)}
                            style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }}
                            className="font-arabic text-[#09090b] hover:bg-[#D4AF37]/20 rounded px-0.5 outline-none cursor-help inline-block"
                          >
                            {renderTajwidWord(word, showTajwid)}
                          </span>
                        )}
                      </TooltipTrigger>
                      <TooltipPortal>
                        <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                          <p className="text-xs font-bold">{word.translation?.text || "..."}</p>
                        </TooltipContent>
                      </TooltipPortal>
                    </Tooltip>
                  ))}
              </div>
            </TooltipProvider>

            <div className="text-left bg-stone-50/90 rounded-xl px-3.5 py-2.5 border-l-4 border-primary/30" dir="ltr">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">
                Terjemahan Kemenag RI
              </p>
              <div
                className="text-sm text-stone-700 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: verse?.translations[0]?.text || "" }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border-primary/15 shadow-sm overflow-hidden rounded-2xl">
          <CardHeader className="border-b bg-muted/30 py-4 flex flex-row items-start justify-between">
            <div className="flex flex-col gap-1.5">
              <CardTitle className="text-base flex items-center gap-2 font-headline">
                <ListTree className="w-4 h-4 text-primary" />
                Penjabaran &amp; Repetisi Kata
              </CardTitle>
              <p className="text-xs text-amber-800 font-medium leading-snug">
                <strong>Repetisi</strong>: Ulangi setiap kata sebanyak minimal 5 kali dengan mengetuk baris kata pada daftar di bawah.
              </p>
            </div>
            {Object.keys(wordCounts).length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetWordCounts}
                className="text-[10px] font-bold text-muted-foreground uppercase gap-1 mt-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y" dir="ltr">
              {verse?.words
                ?.filter((w) => w.text_uthmani && w.char_type_name !== "end")
                .map((word, idx) => (
                  <div
                    key={idx}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-muted/50 transition-all cursor-pointer active:scale-[0.98] select-none"
                    onClick={() => incrementWordCount(idx)}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] font-bold text-muted-foreground w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 border border-border/50">
                        {idx + 1}
                      </span>
                      <div className="flex flex-col items-start gap-1">
                        <span
                          style={{ fontSize: `${Math.max(20, Math.round(fontSize * 0.85))}px` }}
                          className="font-arabic text-[#09090b] text-right"
                          dir="rtl"
                        >
                          {renderTajwidWord(word, showTajwid)}
                        </span>
                        {wordCounts[idx] > 0 && (
                          <Badge className="bg-[#D4AF37] hover:bg-[#D4AF37] text-black text-[9px] font-bold h-4 px-1 animate-in zoom-in-50 duration-200">
                            x{wordCounts[idx]}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-1">
                      <p className="text-sm font-medium">{word.translation.text}</p>
                      <p className="text-[10px] text-muted-foreground italic">Ketuk untuk repetisi hafalan</p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50 shadow-sm rounded-2xl">
          <CardHeader className="py-4 border-b border-amber-100 flex flex-row items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-600" />
            <CardTitle className="text-base font-bold font-headline text-amber-900">
              Tips Menghafal Terjemahan Per Kata
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ul className="space-y-4">
              <li className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center text-xs font-bold">
                  1
                </div>
                <p className="text-sm text-amber-900 leading-relaxed">
                  <strong>Visualisasi</strong>: Bayangkan makna kata tersebut secara visual di dalam pikiran saat membacanya.
                </p>
              </li>
              <li className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center text-xs font-bold">
                  2
                </div>
                <p className="text-sm text-amber-900 leading-relaxed">
                  <strong>Koneksi</strong>: Fokuskan pikiran pada hubungan antara bunyi pengucapan Arab dan arti bahasa Indonesianya.
                </p>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-primary/15 shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="bg-primary text-white py-4">
            <CardTitle className="text-sm flex items-center gap-2 font-headline">
              <BookOpen className="w-4 h-4" /> Tafsir Resmi
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div
              className="text-foreground/90 leading-relaxed text-sm"
              dangerouslySetInnerHTML={{ __html: apiTafsir || "Memuat tafsir..." }}
            />
          </CardContent>
        </Card>

        <Card className="border-indigo-100 bg-indigo-50/30 rounded-2xl">
          <CardHeader className="py-4 border-b border-indigo-50">
            <CardTitle className="text-base flex items-center gap-2 font-headline text-indigo-900">
              <BrainCircuit className="w-5 h-5" /> Bimbingan Hikmah &amp; Konteks
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {analysisLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : (
              <div className="prose prose-sm max-w-none text-indigo-950">
                <p className="leading-relaxed whitespace-pre-wrap italic">
                  {analysis?.hikmah || "Memformulasikan bimbingan hikmah untuk Anda..."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
