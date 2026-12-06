"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Search,
  Navigation,
  X,
  Check,
  BookOpen,
  Layers,
  CornerDownLeft,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { QURAN_CHAPTERS, type Chapter } from "@/lib/quran-data";
import {
  JUZ_PAGE_MAPPING,
  SURAH_START_PAGES,
  getJuzForPage,
  getPagesForJuz,
} from "@/lib/quran-mapping";

const SURAH_ALIASES: Record<number, string[]> = {
  1: ["fatihah", "alfatihah"],
  2: ["baqoroh", "bakarah", "albakarah", "albaqoroh"],
  3: ["aliimran", "alimran", "imron"],
  4: ["nisa", "annisa", "anisa"],
  5: ["maidah", "almaidah"],
  6: ["anam", "alanam"],
  7: ["araf", "alaraf", "arof"],
  9: ["taubah", "attaubah", "tobah", "tawbah"],
  13: ["rad", "arrad"],
  17: ["isra", "alisra", "isro"],
  18: ["kahfi", "alkahfi", "kahf"],
  20: ["thaha", "toha", "taha"],
  21: ["anbiya", "alanbiya"],
  23: ["mukminun", "muminun", "almukminun"],
  26: ["syuara", "asyuara", "assyuara"],
  36: ["yasin", "yaasin", "yasiin"],
  37: ["shaffat", "asshaffat", "saffat"],
  38: ["shad", "shod", "sad"],
  40: ["ghafir", "gofir", "mukmin"],
  41: ["fushshilat", "fussilat"],
  42: ["syura", "assyura"],
  45: ["jatsiyah", "aljatsiyah"],
  50: ["qof", "qaf"],
  51: ["dzariyat", "adzdzariyat"],
  52: ["thur", "atthur"],
  55: ["rahman", "arrahman", "rohman"],
  56: ["waqiah", "alwaqiah", "wakiah"],
  58: ["mujadilah", "mujadalah", "almujadilah"],
  59: ["hasyr", "alhasyr"],
  62: ["jumuah", "jumat", "aljumuah"],
  67: ["mulk", "almulk", "tabarak", "tabarok"],
  73: ["muzammil", "muzzammil"],
  74: ["mudatsir", "muddatsir"],
  78: ["naba", "annaba", "amma"],
  79: ["naziat", "annaziat"],
  80: ["abasa"],
  87: ["ala", "alala"],
  88: ["ghasyiyah", "alghasyiyah"],
  91: ["syams", "assyams"],
  92: ["lail", "allail", "layl"],
  93: ["dhuha", "duha", "addhuha"],
  94: ["insyirah", "alinsyirah", "syarh", "alamnasyrah"],
  96: ["alaq", "alalaq", "alak"],
  97: ["qadar", "alqadar", "qadr"],
  103: ["ashr", "alashr", "asar", "asr"],
  106: ["quraisy", "qurais", "quraysh"],
  108: ["kautsar", "alkautsar", "kausar", "kawthar"],
  110: ["nashr", "annashr", "nasr"],
  111: ["lahab", "allahab", "masad", "almasad"],
  112: ["ikhlas", "alikhlas", "iklas"],
  113: ["falaq", "alfalaq", "falak"],
  114: ["nas", "annas"],
};

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/['’`\-_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function compactText(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

interface SurahSearchMeta {
  chapter: Chapter;
  startPage: number;
  endPage: number;
  juz: number;
  searchCompact: string;
  searchSpaced: string;
}

const SURAH_SEARCH_META: SurahSearchMeta[] = QURAN_CHAPTERS.map((chapter, idx) => {
  const startPage = SURAH_START_PAGES[chapter.id] || 1;
  const nextChapter = QURAN_CHAPTERS[idx + 1];
  const nextStart = nextChapter ? SURAH_START_PAGES[nextChapter.id] || 604 : 604;
  const endPage = nextChapter ? Math.max(startPage, nextStart) : 604;
  const aliases = SURAH_ALIASES[chapter.id] || [];
  const rawTerms = [
    String(chapter.id),
    chapter.name_simple,
    chapter.translated_name,
    ...aliases,
  ];
  return {
    chapter,
    startPage,
    endPage,
    juz: getJuzForPage(startPage) || 1,
    searchCompact: rawTerms.map(compactText).join(" "),
    searchSpaced: rawTerms.map(normalizeText).join(" "),
  };
});

interface PageMeta {
  page: number;
  juz: number;
  primarySurah: Chapter;
  surahLabel: string;
  surahsOnPage: Chapter[];
  searchCompact: string;
}

const ALL_PAGES_META: PageMeta[] = Array.from({ length: 604 }, (_, idx) => {
  const p = idx + 1;
  const juz = getJuzForPage(p) || 1;

  const surahsStarting = QURAN_CHAPTERS.filter((c) => SURAH_START_PAGES[c.id] === p);
  let activeSurahId = 1;
  for (let i = 0; i < QURAN_CHAPTERS.length; i++) {
    const ch = QURAN_CHAPTERS[i];
    if ((SURAH_START_PAGES[ch.id] || 1) <= p) {
      activeSurahId = ch.id;
    } else {
      break;
    }
  }
  const activeSurah =
    QURAN_CHAPTERS.find((c) => c.id === activeSurahId) || QURAN_CHAPTERS[0];

  // Include active surah plus any surahs starting on this page
  const surahsOnPage: Chapter[] = [];
  if (surahsStarting.length > 0) {
    surahsStarting.forEach((s) => surahsOnPage.push(s));
  } else {
    surahsOnPage.push(activeSurah);
  }

  const primarySurah = surahsOnPage[0] || activeSurah;
  const surahLabel =
    surahsOnPage.length > 1
      ? surahsOnPage.map((s) => s.name_simple).join(" • ")
      : primarySurah.name_simple;

  const searchTerms: string[] = [
    String(p),
    `hal${p}`,
    `halaman${p}`,
    `juz${juz}`,
  ];
  surahsOnPage.forEach((s) => {
    searchTerms.push(s.name_simple, s.translated_name, ...(SURAH_ALIASES[s.id] || []));
  });

  return {
    page: p,
    juz,
    primarySurah,
    surahLabel,
    surahsOnPage,
    searchCompact: searchTerms.map(compactText).join(" "),
  };
});

interface JuzMeta {
  juz: number;
  startPage: number;
  endPage: number;
  surahRangeLabel: string;
  searchCompact: string;
}

const ALL_JUZ_META: JuzMeta[] = Array.from({ length: 30 }, (_, idx) => {
  const j = idx + 1;
  const mapping = JUZ_PAGE_MAPPING[j] || { startPage: 1, endPage: 21 };
  const firstPageMeta = ALL_PAGES_META[mapping.startPage - 1];
  const lastPageMeta = ALL_PAGES_META[mapping.endPage - 1];

  const firstSurah = firstPageMeta?.primarySurah?.name_simple || "";
  const lastSurah =
    lastPageMeta?.surahsOnPage?.[lastPageMeta.surahsOnPage.length - 1]?.name_simple ||
    lastPageMeta?.primarySurah?.name_simple ||
    "";

  const surahRangeLabel =
    firstSurah === lastSurah ? firstSurah : `${firstSurah} – ${lastSurah}`;

  const extraAliases: string[] = [];
  if (j === 30) extraAliases.push("amma", "juzamma");
  if (j === 29) extraAliases.push("tabarak", "tabarok", "juztabarak");

  const coveredSurahTerms: string[] = [];
  for (let p = mapping.startPage; p <= mapping.endPage; p++) {
    const pm = ALL_PAGES_META[p - 1];
    pm?.surahsOnPage.forEach((s) => {
      coveredSurahTerms.push(s.name_simple, ...(SURAH_ALIASES[s.id] || []));
    });
  }

  return {
    juz: j,
    startPage: mapping.startPage,
    endPage: mapping.endPage,
    surahRangeLabel,
    searchCompact: [
      String(j),
      `juz${j}`,
      String(mapping.startPage),
      String(mapping.endPage),
      ...extraAliases,
      ...coveredSurahTerms,
    ]
      .map(compactText)
      .join(" "),
  };
});

const PAGE_RANGES = [
  { id: "1-100", label: "1–100", start: 1, end: 100 },
  { id: "101-200", label: "101–200", start: 101, end: 200 },
  { id: "201-300", label: "201–300", start: 201, end: 300 },
  { id: "301-400", label: "301–400", start: 301, end: 400 },
  { id: "401-500", label: "401–500", start: 401, end: 500 },
  { id: "501-604", label: "501–604", start: 501, end: 604 },
];

function getRangeIdForPage(p: number): string {
  const found = PAGE_RANGES.find((r) => p >= r.start && p <= r.end);
  return found ? found.id : "1-100";
}

function matchSurahs(query: string): SurahSearchMeta[] {
  const raw = query.trim();
  if (!raw) return SURAH_SEARCH_META;
  const compact = compactText(raw);
  const asNum = /^\d+$/.test(raw) ? Number(raw) : null;

  const scored: Array<{ meta: SurahSearchMeta; score: number }> = [];
  for (const meta of SURAH_SEARCH_META) {
    let score = 0;
    const simpleCompact = compactText(meta.chapter.name_simple);
    const aliases = (SURAH_ALIASES[meta.chapter.id] || []).map(compactText);

    if (asNum !== null) {
      if (meta.chapter.id === asNum) score = 100;
      else if (String(meta.chapter.id).startsWith(raw)) score = 60;
      else if (String(meta.chapter.id).includes(raw)) score = 20;
    } else if (compact) {
      if (simpleCompact === compact || aliases.includes(compact)) score = 100;
      else if (
        simpleCompact.startsWith(compact) ||
        simpleCompact.replace(/^(al|ar|as|at|an|az|ad|ash|adh)/, "").startsWith(compact) ||
        aliases.some((a) => a.startsWith(compact))
      ) {
        score = 80;
      } else if (meta.searchCompact.includes(compact)) {
        score = 45;
      }
    }

    if (score > 0) scored.push({ meta, score });
  }

  scored.sort((a, b) => b.score - a.score || a.meta.chapter.id - b.meta.chapter.id);
  return scored.map((s) => s.meta);
}

export interface JuzSurahChip {
  surahId: number;
  name: string;
  firstAyah: number;
  lastAyah: number;
}

interface MushafNavigationProps {
  juz: number;
  page: number;
  loading: boolean;
  verses: Array<{ verse_key: string }>;
  highlightedVerseKey: string | null;
  jumpingAyah?: boolean;
  contextMode?: "mushaf" | "surah" | "juz";
  defaultSurahId?: number;
  juzSurahChips?: JuzSurahChip[];
  onSelectJuz: (juz: number) => void;
  onSelectPage: (page: number) => void;
  onSelectSurahAyah: (surahId: number, ayahNum: number) => Promise<void> | void;
}

export function MushafNavigation({
  juz,
  page,
  loading,
  verses,
  highlightedVerseKey,
  jumpingAyah = false,
  contextMode = "mushaf",
  defaultSurahId,
  juzSurahChips,
  onSelectJuz,
  onSelectPage,
  onSelectSurahAyah,
}: MushafNavigationProps) {
  // Popover open states
  const [juzOpen, setJuzOpen] = useState(false);
  const [pageOpen, setPageOpen] = useState(false);
  const [ayahOpen, setAyahOpen] = useState(false);

  // Search states
  const [juzQuery, setJuzQuery] = useState("");
  const [pageQuery, setPageQuery] = useState("");
  const [pageRangeId, setPageRangeId] = useState<string>(() => getRangeIdForPage(page));

  // Ayat popover states
  const [ayahSmartQuery, setAyahSmartQuery] = useState("");
  const [selectedSurahId, setSelectedSurahId] = useState<number>(defaultSurahId || 1);
  const [pickingSurah, setPickingSurah] = useState(false);
  const [surahFilterQuery, setSurahFilterQuery] = useState("");
  const [ayahNumInput, setAyahNumInput] = useState("");

  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const juzListRef = useRef<HTMLDivElement | null>(null);
  const pageListRef = useRef<HTMLDivElement | null>(null);
  const activePageBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeJuzBtnRef = useRef<HTMLButtonElement | null>(null);
  const [popoverMaxHeight, setPopoverMaxHeight] = useState<number | undefined>(undefined);
  const anyPopoverOpen = juzOpen || pageOpen || ayahOpen;

  const currentPageMeta = ALL_PAGES_META[page - 1] || ALL_PAGES_META[0];
  const selectedSurah = useMemo(
    () => QURAN_CHAPTERS.find((c) => c.id === selectedSurahId) || QURAN_CHAPTERS[0],
    [selectedSurahId]
  );

  // Sync default surah & page range when current page/surah changes
  useEffect(() => {
    setPageRangeId(getRangeIdForPage(page));
    if (defaultSurahId) {
      setSelectedSurahId(defaultSurahId);
    } else if (verses.length > 0) {
      const [s] = verses[0].verse_key.split(":");
      if (Number(s)) setSelectedSurahId(Number(s));
    } else if (currentPageMeta?.primarySurah) {
      setSelectedSurahId(currentPageMeta.primarySurah.id);
    }
  }, [page, verses, currentPageMeta, defaultSurahId]);

  // Ensure the navigation bar sits cleanly below the sticky top header before
  // opening a popover on mobile / compact viewports so the popover always opens
  // downward with comfortable space above the virtual keyboard.
  const ensureNavPositionForPopover = () => {
    if (typeof window === "undefined") return;
    const el = navContainerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;
    const headerOffset = window.innerWidth >= 640 ? 92 : 76;
    const vvHeight = window.visualViewport?.height || window.innerHeight;
    const spaceBelow = vvHeight - rect.bottom;
    const needsScroll = isMobile
      ? rect.top > headerOffset + 20
      : spaceBelow < 360 && rect.top > headerOffset + 20;

    if (needsScroll) {
      const targetScrollY = Math.max(0, window.scrollY + rect.top - headerOffset);
      window.scrollTo({ top: targetScrollY, behavior: "instant" as ScrollBehavior });
    }
  };

  // Track visualViewport (including mobile on-screen keyboard) while a popover is open
  // so popover height never overflows above the top edge or behind the keyboard.
  useEffect(() => {
    if (!anyPopoverOpen || typeof window === "undefined") {
      setPopoverMaxHeight(undefined);
      return;
    }

    const updateMaxHeight = () => {
      const el = navContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vv = window.visualViewport;
      const visibleTop = vv ? vv.offsetTop : 0;
      const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      const topSafe = visibleTop + (window.innerWidth >= 640 ? 84 : 72);
      const spaceBelow = visibleBottom - rect.bottom - 14;
      const spaceAbove = rect.top - topSafe - 8;
      const chosenSpace = spaceBelow >= 160 ? spaceBelow : Math.max(spaceBelow, spaceAbove);
      if (chosenSpace > 140) {
        setPopoverMaxHeight(Math.max(180, Math.min(460, Math.floor(chosenSpace))));
      }
    };

    updateMaxHeight();
    const vv = window.visualViewport;
    window.addEventListener("resize", updateMaxHeight);
    window.addEventListener("scroll", updateMaxHeight, { passive: true });
    vv?.addEventListener("resize", updateMaxHeight);
    vv?.addEventListener("scroll", updateMaxHeight);

    return () => {
      window.removeEventListener("resize", updateMaxHeight);
      window.removeEventListener("scroll", updateMaxHeight);
      vv?.removeEventListener("resize", updateMaxHeight);
      vv?.removeEventListener("scroll", updateMaxHeight);
    };
  }, [anyPopoverOpen]);

  // Auto-scroll ONLY the inner list container (never the outer page) to active Juz/Page
  useEffect(() => {
    if (juzOpen && !juzQuery) {
      const timer = setTimeout(() => {
        const list = juzListRef.current;
        const btn = activeJuzBtnRef.current;
        if (list && btn) {
          const listRect = list.getBoundingClientRect();
          const btnRect = btn.getBoundingClientRect();
          list.scrollTop += btnRect.top - listRect.top - (listRect.height / 2 - btnRect.height / 2);
        }
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [juzOpen, juzQuery]);

  useEffect(() => {
    if (pageOpen && !pageQuery) {
      const timer = setTimeout(() => {
        const list = pageListRef.current;
        const btn = activePageBtnRef.current;
        if (list && btn) {
          const listRect = list.getBoundingClientRect();
          const btnRect = btn.getBoundingClientRect();
          list.scrollTop += btnRect.top - listRect.top - (listRect.height / 2 - btnRect.height / 2);
        }
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [pageOpen, pageQuery, pageRangeId]);

  // --- 1. JUZ RECOMMENDATIONS ---
  const filteredJuz = useMemo(() => {
    const raw = juzQuery.trim();
    if (!raw) return ALL_JUZ_META;

    const strippedNum = raw.toLowerCase().replace(/^juz\s*/i, "").trim();
    const isNum = /^\d+$/.test(strippedNum);
    const compact = compactText(raw);

    const scored: Array<{ item: JuzMeta; score: number }> = [];
    for (const item of ALL_JUZ_META) {
      let score = 0;
      if (isNum) {
        const num = Number(strippedNum);
        if (item.juz === num) score = 100;
        else if (String(item.juz).startsWith(strippedNum)) score = 70;
        else if (String(item.juz).includes(strippedNum)) score = 40;
        else if (num > 30 && num >= item.startPage && num <= item.endPage) score = 30;
      } else if (compact) {
        if (item.searchCompact.includes(compact)) score = 60;
      }
      if (score > 0) scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score || a.item.juz - b.item.juz);
    return scored.map((s) => s.item);
  }, [juzQuery]);

  // --- 2. HALAMAN (1-604) RECOMMENDATIONS ---
  const filteredPages = useMemo(() => {
    const raw = pageQuery.trim();
    if (!raw) {
      const range = PAGE_RANGES.find((r) => r.id === pageRangeId) || PAGE_RANGES[0];
      return ALL_PAGES_META.slice(range.start - 1, range.end);
    }

    // Check "juz X"
    const juzMatch = raw.toLowerCase().match(/^juz\s*(\d{1,2})$/);
    if (juzMatch) {
      const jNum = Number(juzMatch[1]);
      if (jNum >= 1 && jNum <= 30) {
        const pagesInJuz = getPagesForJuz(jNum);
        return pagesInJuz
          .map((p) => ALL_PAGES_META[p - 1])
          .filter(Boolean);
      }
    }

    // Check numeric page (e.g. "248", "hal 248", "halaman 582")
    const cleanedNum = raw
      .toLowerCase()
      .replace(/^(hal\.?|halaman|page|p)\s*/i, "")
      .trim();

    if (/^\d+$/.test(cleanedNum)) {
      const num = Number(cleanedNum);
      const scored: Array<{ item: PageMeta; score: number }> = [];
      for (const item of ALL_PAGES_META) {
        const pStr = String(item.page);
        if (item.page === num) scored.push({ item, score: 100 });
        else if (pStr.startsWith(cleanedNum)) scored.push({ item, score: 70 });
        else if (pStr.includes(cleanedNum)) scored.push({ item, score: 35 });
      }
      scored.sort((a, b) => b.score - a.score || a.item.page - b.item.page);
      return scored.slice(0, 40).map((s) => s.item);
    }

    // Search by surah name across all 604 pages (prioritize starting page of matching surahs)
    const matchedSurahs = matchSurahs(raw);
    if (matchedSurahs.length > 0) {
      const seen = new Set<number>();
      const results: PageMeta[] = [];

      // Starting pages of matching surahs first
      for (const sm of matchedSurahs) {
        const pm = ALL_PAGES_META[sm.startPage - 1];
        if (pm && !seen.has(pm.page)) {
          seen.add(pm.page);
          results.push(pm);
        }
      }
      // If only 1-2 surahs matched, also include their subsequent pages (up to 35 total)
      if (matchedSurahs.length <= 2) {
        for (const sm of matchedSurahs) {
          for (let p = sm.startPage + 1; p <= sm.endPage && results.length < 35; p++) {
            const pm = ALL_PAGES_META[p - 1];
            if (pm && !seen.has(pm.page)) {
              seen.add(pm.page);
              results.push(pm);
            }
          }
        }
      }
      return results.slice(0, 40);
    }

    // Fallback text match across all pages
    const compact = compactText(raw);
    if (!compact) return [];
    return ALL_PAGES_META.filter((pm) => pm.searchCompact.includes(compact)).slice(0, 40);
  }, [pageQuery, pageRangeId]);

  // --- 3. AYAT SMART RECOMMENDATIONS ---
  type SmartAyahRecommendation =
    | {
        kind: "verse";
        key: string;
        surah: Chapter;
        ayah: number;
        startPage: number;
        juz: number;
        badge?: string;
      }
    | {
        kind: "surah";
        key: string;
        surah: Chapter;
        startPage: number;
        juz: number;
      };

  const smartAyahResults = useMemo((): {
    items: SmartAyahRecommendation[];
    hint: string | null;
  } => {
    const raw = ayahSmartQuery.trim();
    if (!raw) return { items: [], hint: null };

    const items: SmartAyahRecommendation[] = [];
    let hint: string | null = null;

    // Case A: "2:255" or "2 255" or "yusuf 104" or "al baqarah 255" or "yusuf:104"
    const surahAndAyahMatch = raw.match(/^(.+?)[\s:]+(\d+)$/);
    if (surahAndAyahMatch) {
      const surahPart = surahAndAyahMatch[1].trim();
      const ayahStr = surahAndAyahMatch[2].trim();
      const ayahNum = Number(ayahStr);
      const matchedSurahs = matchSurahs(surahPart).slice(0, 5);

      for (const sm of matchedSurahs) {
        const ch = sm.chapter;
        if (ayahNum >= 1 && ayahNum <= ch.verses_count) {
          items.push({
            kind: "verse",
            key: `exact-${ch.id}:${ayahNum}`,
            surah: ch,
            ayah: ayahNum,
            startPage: sm.startPage,
            juz: sm.juz,
            badge: "Cocok",
          });
          // Add prefix recommendations if this is the top surah match and ayahStr is 1-2 digits
          if (matchedSurahs[0].chapter.id === ch.id && ayahStr.length <= 2) {
            let added = 0;
            for (let n = 1; n <= ch.verses_count && added < 6; n++) {
              if (n !== ayahNum && String(n).startsWith(ayahStr)) {
                items.push({
                  kind: "verse",
                  key: `prefix-${ch.id}:${n}`,
                  surah: ch,
                  ayah: n,
                  startPage: sm.startPage,
                  juz: sm.juz,
                });
                added++;
              }
            }
          }
        } else if (matchedSurahs[0].chapter.id === ch.id && ayahNum > ch.verses_count) {
          hint = `QS. ${ch.name_simple} memiliki 1 – ${ch.verses_count} ayat.`;
          items.push({
            kind: "verse",
            key: `max-${ch.id}:${ch.verses_count}`,
            surah: ch,
            ayah: ch.verses_count,
            startPage: sm.startPage,
            juz: sm.juz,
            badge: "Ayat Terakhir",
          });
          items.push({
            kind: "verse",
            key: `first-${ch.id}:1`,
            surah: ch,
            ayah: 1,
            startPage: sm.startPage,
            juz: sm.juz,
            badge: "Ayat 1",
          });
        }
      }

      return { items: items.slice(0, 12), hint };
    }

    // Case B: Pure number (e.g. "104" or "36") -> Recommend Ayah in current Juz/Surah AND Surah #N
    if (/^\d+$/.test(raw)) {
      const num = Number(raw);
      const curMeta =
        SURAH_SEARCH_META.find((m) => m.chapter.id === selectedSurah.id) ||
        SURAH_SEARCH_META[0];
      const addedVerseKeys = new Set<string>();

      if (contextMode === "juz" && verses.length > 0) {
        for (const v of verses) {
          const [sStr, aStr] = v.verse_key.split(":");
          if (Number(aStr) === num) {
            const sId = Number(sStr);
            const sm = SURAH_SEARCH_META[sId - 1];
            if (sm && !addedVerseKeys.has(v.verse_key)) {
              addedVerseKeys.add(v.verse_key);
              items.push({
                kind: "verse",
                key: `juz-exact-${v.verse_key}`,
                surah: sm.chapter,
                ayah: num,
                startPage: sm.startPage,
                juz: sm.juz,
                badge: "Di Juz Ini",
              });
            }
          }
        }
      }

      const curVerseKey = `${selectedSurah.id}:${num}`;
      if (num >= 1 && num <= selectedSurah.verses_count && !addedVerseKeys.has(curVerseKey)) {
        addedVerseKeys.add(curVerseKey);
        items.push({
          kind: "verse",
          key: `cur-exact-${curVerseKey}`,
          surah: selectedSurah,
          ayah: num,
          startPage: curMeta.startPage,
          juz: curMeta.juz,
          badge: "Surat Aktif",
        });
      }

      // Matching Surah by number (1..114)
      if (num >= 1 && num <= 114) {
        const sMeta = SURAH_SEARCH_META[num - 1];
        if (sMeta) {
          items.push({
            kind: "surah",
            key: `surah-num-${sMeta.chapter.id}`,
            surah: sMeta.chapter,
            startPage: sMeta.startPage,
            juz: sMeta.juz,
          });
        }
      }

      // Prefix ayahs in current surah
      let addedPrefix = 0;
      for (let n = 1; n <= selectedSurah.verses_count && addedPrefix < 5; n++) {
        if (n !== num && String(n).startsWith(raw)) {
          items.push({
            kind: "verse",
            key: `cur-prefix-${selectedSurah.id}:${n}`,
            surah: selectedSurah,
            ayah: n,
            startPage: curMeta.startPage,
            juz: curMeta.juz,
          });
          addedPrefix++;
        }
      }

      return { items: items.slice(0, 10), hint };
    }

    // Case C: Surah name search (e.g. "yusuf", "kahfi", "baqarah")
    const matchedSurahs = matchSurahs(raw).slice(0, 10);
    matchedSurahs.forEach((sm) => {
      items.push({
        kind: "surah",
        key: `surah-name-${sm.chapter.id}`,
        surah: sm.chapter,
        startPage: sm.startPage,
        juz: sm.juz,
      });
    });

    return { items, hint };
  }, [ayahSmartQuery, selectedSurah, contextMode, verses]);

  // Filtered surah list for "Ganti Surat" inline picker
  const filteredSurahsForPicker = useMemo(
    () => matchSurahs(surahFilterQuery),
    [surahFilterQuery]
  );

  // Filtered ayah numbers for the selected surah
  const filteredAyahNumbers = useMemo(() => {
    const total = selectedSurah.verses_count;
    const raw = ayahNumInput.trim();
    if (!raw) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const clean = raw.replace(/\D/g, "");
    if (!clean) return Array.from({ length: total }, (_, i) => i + 1);
    const exactNum = Number(clean);
    const exact: number[] = [];
    const prefix: number[] = [];
    const contains: number[] = [];
    for (let n = 1; n <= total; n++) {
      const s = String(n);
      if (n === exactNum) exact.push(n);
      else if (s.startsWith(clean)) prefix.push(n);
      else if (s.includes(clean)) contains.push(n);
    }
    return [...exact, ...prefix, ...contains];
  }, [selectedSurah, ayahNumInput]);

  // Handlers
  const chooseJuz = (jNum: number) => {
    onSelectJuz(jNum);
    setJuzQuery("");
    setJuzOpen(false);
  };

  const choosePage = (pNum: number) => {
    onSelectPage(pNum);
    setPageQuery("");
    setPageOpen(false);
  };

  const chooseSurahAyah = async (surahId: number, ayahNum: number) => {
    await onSelectSurahAyah(surahId, ayahNum);
    setAyahSmartQuery("");
    setAyahNumInput("");
    setPickingSurah(false);
    setSurahFilterQuery("");
    setAyahOpen(false);
  };

  const popoverCollisionPadding = { top: 72, bottom: 12, left: 12, right: 12 };
  const popoverDynamicStyle = popoverMaxHeight
    ? ({ "--nav-popover-max-h": `${popoverMaxHeight}px` } as React.CSSProperties)
    : undefined;

  return (
    <div
      ref={navContainerRef}
      className="flex items-center gap-1.5 sm:gap-2 w-full flex-nowrap min-w-0"
    >
      {/* 1. PILIH JUZ (Searchable Popover 1-30) */}
      <Popover
        open={juzOpen}
        onOpenChange={(open) => {
          if (open) {
            ensureNavPositionForPopover();
            setPageOpen(false);
            setAyahOpen(false);
            setJuzQuery("");
          }
          setJuzOpen(open);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Pilih Juz"
            disabled={loading}
            className="h-9 sm:h-10 rounded-xl border-2 border-primary/20 bg-white hover:bg-primary/5 px-2 sm:px-2.5 text-xs sm:text-sm font-black text-primary shrink-0 inline-flex items-center justify-between gap-1 transition-colors disabled:opacity-50"
          >
            <span className="whitespace-nowrap">Juz {juz}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          sideOffset={6}
          align="start"
          collisionPadding={popoverCollisionPadding}
          style={popoverDynamicStyle}
          className="w-[min(calc(100vw-24px),20rem)] max-h-[min(calc(var(--radix-popover-content-available-height)-8px),var(--nav-popover-max-h,460px),460px)] p-3 rounded-2xl border-2 border-primary/15 bg-white shadow-xl flex flex-col gap-2.5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                Pilih Juz (1 – 30)
              </h4>
              <p className="text-[10px] text-muted-foreground">
                Ketik angka juz atau nama surat
              </p>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Juz {juz}
            </span>
          </div>

          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={juzQuery}
              onChange={(e) => setJuzQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredJuz.length > 0) {
                  e.preventDefault();
                  chooseJuz(filteredJuz[0].juz);
                }
              }}
              placeholder="Ketik juz (cth: 13, 30, Yusuf)..."
              className="w-full h-9 pl-8 pr-8 rounded-xl bg-stone-50 border border-primary/20 text-xs font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            {juzQuery && (
              <button
                type="button"
                onClick={() => setJuzQuery("")}
                aria-label="Hapus pencarian juz"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div ref={juzListRef} className="flex-1 min-h-0 max-h-64 overflow-y-auto space-y-1 pr-0.5">
            {filteredJuz.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Juz tidak ditemukan. Coba ketik angka 1–30.
              </div>
            ) : (
              filteredJuz.map((item, idx) => {
                const isActive = item.juz === juz;
                const isTopMatch = Boolean(juzQuery.trim()) && idx === 0;
                return (
                  <button
                    key={item.juz}
                    ref={isActive ? activeJuzBtnRef : null}
                    type="button"
                    onClick={() => chooseJuz(item.juz)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition-colors",
                      isActive
                        ? "bg-primary text-white border-primary shadow-sm"
                        : isTopMatch
                        ? "bg-amber-50/90 hover:bg-amber-100/80 text-stone-900 border-amber-300"
                        : "bg-stone-50/70 hover:bg-primary/5 text-stone-800 border-stone-200/70"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black">Juz {item.juz}</span>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-1.5 py-0 rounded-md",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-white text-stone-500 border border-stone-200"
                          )}
                        >
                          Hal. {item.startPage}–{item.endPage}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "text-[10px] truncate mt-0.5",
                          isActive ? "text-white/85" : "text-muted-foreground"
                        )}
                      >
                        {item.surahRangeLabel}
                      </p>
                    </div>
                    {isActive ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : isTopMatch ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md shrink-0">
                        <CornerDownLeft className="w-2.5 h-2.5" /> Buka
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Prev Page (khusus mode Mushaf) */}
      {contextMode === "mushaf" && (
        <Button
          variant="outline"
          size="icon"
          onClick={() => onSelectPage(Math.max(1, page - 1))}
          disabled={loading || page <= 1}
          aria-label="Halaman Sebelumnya"
          className="rounded-xl h-9 w-8 sm:h-10 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
        </Button>
      )}

      {/* 2. PILIH HALAMAN (Searchable Popover Bebas 1-604 Tanpa Dibatasi Juz) */}
      <Popover
        open={pageOpen}
        onOpenChange={(open) => {
          if (open) {
            ensureNavPositionForPopover();
            setJuzOpen(false);
            setAyahOpen(false);
            setPageQuery("");
            setPageRangeId(getRangeIdForPage(page));
          }
          setPageOpen(open);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Pilih Halaman Mushaf"
            disabled={loading}
            className={cn(
              "h-9 sm:h-10 rounded-xl border-2 border-primary/20 bg-stone-50 hover:bg-primary/5 px-2 sm:px-2.5 text-xs sm:text-sm font-black text-primary inline-flex items-center justify-between gap-1 transition-colors disabled:opacity-50",
              contextMode === "mushaf" ? "flex-1 min-w-0" : "shrink-0"
            )}
          >
            <span className="truncate whitespace-nowrap">
              {contextMode === "mushaf"
                ? `Hal. ${page} • ${currentPageMeta.primarySurah.name_simple}`
                : `Hal. ${page}`}
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          sideOffset={6}
          align="center"
          collisionPadding={popoverCollisionPadding}
          style={popoverDynamicStyle}
          className="w-[min(calc(100vw-24px),21rem)] max-h-[min(calc(var(--radix-popover-content-available-height)-8px),var(--nav-popover-max-h,460px),460px)] p-3 rounded-2xl border-2 border-primary/15 bg-white shadow-xl flex flex-col gap-2.5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                Pilih Halaman (1 – 604)
              </h4>
              <p className="text-[10px] text-muted-foreground">
                Bebas pilih semua halaman, tanpa dibatasi juz
              </p>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
              Hal. {page}
            </span>
          </div>

          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={pageQuery}
              onChange={(e) => setPageQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredPages.length > 0) {
                  e.preventDefault();
                  choosePage(filteredPages[0].page);
                }
              }}
              placeholder="Ketik no. halaman (1–604) / surat..."
              className="w-full h-9 pl-8 pr-8 rounded-xl bg-stone-50 border border-primary/20 text-xs font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            {pageQuery && (
              <button
                type="button"
                onClick={() => setPageQuery("")}
                aria-label="Hapus pencarian halaman"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter rentang 1-604 saat kolom pencarian kosong */}
          {!pageQuery.trim() && (
            <div className="grid grid-cols-3 gap-1 shrink-0">
              {PAGE_RANGES.map((r) => {
                const isSelected = pageRangeId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setPageRangeId(r.id)}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[10px] font-black border transition-colors",
                      isSelected
                        ? "bg-primary/10 text-primary border-primary/30"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:border-primary/25"
                    )}
                  >
                    Hal. {r.label}
                  </button>
                );
              })}
            </div>
          )}

          <div ref={pageListRef} className="flex-1 min-h-0 max-h-60 overflow-y-auto space-y-1 pr-0.5">
            {filteredPages.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Halaman tidak ditemukan. Ketik angka 1–604 atau nama surat.
              </div>
            ) : (
              filteredPages.map((pm, idx) => {
                const isActive = pm.page === page;
                const isTopMatch = Boolean(pageQuery.trim()) && idx === 0;
                return (
                  <button
                    key={pm.page}
                    ref={isActive ? activePageBtnRef : null}
                    type="button"
                    onClick={() => choosePage(pm.page)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition-colors",
                      isActive
                        ? "bg-primary text-white border-primary shadow-sm"
                        : isTopMatch
                        ? "bg-amber-50/90 hover:bg-amber-100/80 text-stone-900 border-amber-300"
                        : "bg-stone-50/70 hover:bg-primary/5 text-stone-800 border-stone-200/70"
                    )}
                  >
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <span
                        className={cn(
                          "text-xs font-black shrink-0 min-w-[46px]",
                          isActive ? "text-white" : "text-primary"
                        )}
                      >
                        Hal. {pm.page}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold truncate",
                          isActive ? "text-white/95" : "text-stone-700"
                        )}
                      >
                        {pm.surahLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "text-[10px] font-bold px-1.5 py-0.5 rounded-md",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-white text-stone-500 border border-stone-200"
                        )}
                      >
                        Juz {pm.juz}
                      </span>
                      {isActive ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : isTopMatch ? (
                        <CornerDownLeft className="w-3 h-3 text-amber-700 shrink-0" />
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Next Page (khusus mode Mushaf) */}
      {contextMode === "mushaf" && (
        <Button
          variant="outline"
          size="icon"
          onClick={() => onSelectPage(Math.min(604, page + 1))}
          disabled={loading || page >= 604}
          aria-label="Halaman Berikutnya"
          className="rounded-xl h-9 w-8 sm:h-10 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
        </Button>
      )}

      {/* 3. PILIH AYAT (Smart Search Surat & Ayat + Step-by-step tanpa <select>) */}
      <Popover
        open={ayahOpen}
        onOpenChange={(open) => {
          if (open) {
            ensureNavPositionForPopover();
            setJuzOpen(false);
            setPageOpen(false);
            setAyahSmartQuery("");
            setAyahNumInput("");
            setPickingSurah(false);
            setSurahFilterQuery("");
          }
          setAyahOpen(open);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            aria-label="Cari Surat dan Ayat"
            className={cn(
              "rounded-xl h-9 sm:h-10 px-2.5 sm:px-3 border-2 border-primary/20 bg-white text-primary hover:bg-primary/5 font-black text-xs gap-1.5",
              contextMode === "mushaf"
                ? "shrink-0"
                : "flex-1 min-w-0 justify-between bg-primary/5 border-primary/25"
            )}
            title="Lompat ke Surat & Ayat"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <Navigation className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <span className="truncate">
                {contextMode === "mushaf" ? "Ayat" : "Cari Surat & Ayat"}
              </span>
            </span>
            <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          sideOffset={6}
          align="end"
          collisionPadding={popoverCollisionPadding}
          style={popoverDynamicStyle}
          className="w-[min(calc(100vw-24px),21.5rem)] max-h-[min(calc(var(--radix-popover-content-available-height)-8px),var(--nav-popover-max-h,460px),460px)] p-3.5 rounded-2xl border-2 border-primary/15 bg-white shadow-xl flex flex-col gap-2.5 overflow-hidden"
        >
          <div className="space-y-0.5 shrink-0">
            <h4 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-amber-600" />
              Cari Surat &amp; Ayat
            </h4>
            <p className="text-[10px] text-muted-foreground">
              Ketik surat &amp; ayat (cth: <span className="font-bold text-stone-700">Yusuf 104</span> atau <span className="font-bold text-stone-700">2:255</span>)
            </p>
          </div>

          {/* Input Pencarian Cerdas Surat & Ayat */}
          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={ayahSmartQuery}
              onChange={(e) => {
                setAyahSmartQuery(e.target.value);
                setPickingSurah(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && smartAyahResults.items.length > 0) {
                  e.preventDefault();
                  const top = smartAyahResults.items[0];
                  if (top.kind === "verse") {
                    chooseSurahAyah(top.surah.id, top.ayah);
                  } else {
                    setSelectedSurahId(top.surah.id);
                    setAyahSmartQuery("");
                    setAyahNumInput("");
                    setPickingSurah(false);
                  }
                }
              }}
              placeholder="Ketik surat & ayat (Yusuf 104, Kahfi 10)..."
              className="w-full h-9 pl-8 pr-8 rounded-xl bg-stone-50 border border-primary/20 text-xs font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            {ayahSmartQuery && (
              <button
                type="button"
                onClick={() => setAyahSmartQuery("")}
                aria-label="Hapus pencarian ayat"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Hasil Rekomendasi Pencarian Cerdas */}
          {ayahSmartQuery.trim() ? (
            <div className="flex-1 min-h-0 max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
              {smartAyahResults.hint && (
                <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                  {smartAyahResults.hint}
                </p>
              )}
              {smartAyahResults.items.length === 0 ? (
                <div className="py-5 text-center text-xs text-muted-foreground">
                  Tidak ada surat/ayat yang cocok. Coba ketik misal &ldquo;Baqarah 255&rdquo; atau &ldquo;36:1&rdquo;.
                </div>
              ) : (
                smartAyahResults.items.map((rec, idx) => {
                  const isTop = idx === 0;
                  if (rec.kind === "verse") {
                    return (
                      <button
                        key={rec.key}
                        type="button"
                        disabled={jumpingAyah}
                        onClick={() => chooseSurahAyah(rec.surah.id, rec.ayah)}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left border transition-colors",
                          isTop
                            ? "bg-amber-50 hover:bg-amber-100/80 border-amber-300 text-stone-900"
                            : "bg-stone-50/70 hover:bg-primary/5 border-stone-200/70 text-stone-800"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-primary truncate">
                              QS. {rec.surah.name_simple}: {rec.ayah}
                            </span>
                            {rec.badge && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 shrink-0">
                                {rec.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground">
                            Surat {rec.surah.id} • {rec.surah.translated_name} ({rec.surah.verses_count} Ayat)
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-white bg-primary px-2 py-1 rounded-lg shrink-0">
                          {jumpingAyah ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            "Buka"
                          )}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={rec.key}
                      className={cn(
                        "w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border transition-colors",
                        isTop
                          ? "bg-amber-50 border-amber-300"
                          : "bg-stone-50/70 border-stone-200/70"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSurahId(rec.surah.id);
                          setAyahSmartQuery("");
                          setAyahNumInput("");
                          setPickingSurah(false);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-xs font-black text-primary truncate">
                          {rec.surah.id}. {rec.surah.name_simple}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {rec.surah.verses_count} Ayat • Hal. {rec.startPage} • Juz {rec.juz}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSurahId(rec.surah.id);
                            setAyahSmartQuery("");
                            setAyahNumInput("");
                            setPickingSurah(false);
                          }}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg border border-primary/25 bg-white text-primary hover:bg-primary/5"
                        >
                          Pilih Ayat
                        </button>
                        <button
                          type="button"
                          disabled={jumpingAyah}
                          onClick={() => chooseSurahAyah(rec.surah.id, 1)}
                          className="text-[10px] font-black px-2 py-1 rounded-lg bg-primary text-white hover:bg-primary/90"
                        >
                          Ayat 1
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
              {/* Quick Jump: Ayat di Halaman Ini (Mushaf) atau Surat di Juz Ini (Detail Juz) */}
              {contextMode === "mushaf" && verses.length > 0 && !pickingSurah && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                    Ayat di Halaman {page} Ini
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1">
                    {verses.map((v) => {
                      const [s, a] = v.verse_key.split(":");
                      const isHigh = highlightedVerseKey === v.verse_key;
                      return (
                        <button
                          key={`quick-${v.verse_key}`}
                          type="button"
                          onClick={() => chooseSurahAyah(Number(s), Number(a))}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors",
                            isHigh
                              ? "bg-primary text-white border-primary"
                              : "bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40 hover:text-primary"
                          )}
                        >
                          {v.verse_key}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {contextMode === "juz" && juzSurahChips && juzSurahChips.length > 0 && !pickingSurah && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                    Surat di Juz {juz} Ini
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                    {juzSurahChips.map((chip) => (
                      <button
                        key={`juz-surah-${chip.surahId}`}
                        type="button"
                        onClick={() => chooseSurahAyah(chip.surahId, chip.firstAyah)}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold border bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
                      >
                        {chip.surahId}. {chip.name}{" "}
                        <span className="text-[9px] text-muted-foreground font-semibold">
                          ({chip.firstAyah}–{chip.lastAyah})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Pemilih Surat & Ayat Interaktif (Tanpa Native <select>) */}
              <div className="space-y-2.5 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-stone-500 block">
                      Surat Terpilih
                    </span>
                    <p className="text-xs font-black text-primary truncate">
                      {selectedSurah.id}. {selectedSurah.name_simple} ({selectedSurah.verses_count} Ayat)
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPickingSurah((v) => !v);
                      setSurahFilterQuery("");
                    }}
                    className="h-7 px-2.5 rounded-lg border-primary/25 text-primary hover:bg-primary/5 text-[10px] font-black shrink-0"
                  >
                    {pickingSurah ? "Tutup Daftar" : "Ganti Surat"}
                  </Button>
                </div>

                {pickingSurah ? (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        autoFocus
                        value={surahFilterQuery}
                        onChange={(e) => setSurahFilterQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && filteredSurahsForPicker.length > 0) {
                            e.preventDefault();
                            setSelectedSurahId(filteredSurahsForPicker[0].chapter.id);
                            setPickingSurah(false);
                            setSurahFilterQuery("");
                            setAyahNumInput("");
                          }
                        }}
                        placeholder="Ketik nama / nomor surat (1–114)..."
                        className="w-full h-8 pl-8 pr-7 rounded-xl bg-stone-50 border border-primary/20 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      {surahFilterQuery && (
                        <button
                          type="button"
                          onClick={() => setSurahFilterQuery("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                      {filteredSurahsForPicker.map((sm) => {
                        const isCur = sm.chapter.id === selectedSurahId;
                        return (
                          <button
                            key={sm.chapter.id}
                            type="button"
                            onClick={() => {
                              setSelectedSurahId(sm.chapter.id);
                              setPickingSurah(false);
                              setSurahFilterQuery("");
                              setAyahNumInput("");
                            }}
                            className={cn(
                              "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs border transition-colors",
                              isCur
                                ? "bg-primary text-white border-primary font-black"
                                : "bg-stone-50/70 hover:bg-primary/5 text-stone-800 border-stone-200/70 font-bold"
                            )}
                          >
                            <span className="truncate">
                              {sm.chapter.id}. {sm.chapter.name_simple}
                            </span>
                            <span
                              className={cn(
                                "text-[10px] shrink-0",
                                isCur ? "text-white/80" : "text-muted-foreground"
                              )}
                            >
                              {sm.chapter.verses_count} Ayat • Hal. {sm.startPage}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={ayahNumInput}
                          onChange={(e) => setAyahNumInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && filteredAyahNumbers.length > 0) {
                              e.preventDefault();
                              chooseSurahAyah(selectedSurah.id, filteredAyahNumbers[0]);
                            }
                          }}
                          placeholder={`Ketik nomor ayat (1 – ${selectedSurah.verses_count})...`}
                          className="w-full h-9 px-3 pr-7 rounded-xl bg-stone-50 border border-primary/20 text-xs font-bold text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/25"
                        />
                        {ayahNumInput && (
                          <button
                            type="button"
                            onClick={() => setAyahNumInput("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={jumpingAyah || filteredAyahNumbers.length === 0}
                        onClick={() => {
                          if (filteredAyahNumbers.length > 0) {
                            chooseSurahAyah(selectedSurah.id, filteredAyahNumbers[0]);
                          }
                        }}
                        className="h-9 px-3.5 rounded-xl bg-primary text-white font-black text-xs hover:bg-primary/90 shrink-0"
                      >
                        {jumpingAyah ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          "Buka"
                        )}
                      </Button>
                    </div>

                    {/* Grid Rekomendasi Nomor Ayat */}
                    {filteredAyahNumbers.length === 0 ? (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 font-semibold">
                        Ayat tidak tersedia. QS. {selectedSurah.name_simple} hanya memiliki 1 – {selectedSurah.verses_count} ayat.
                      </p>
                    ) : (
                      <div className="grid grid-cols-5 gap-1 max-h-32 overflow-y-auto pr-0.5">
                        {filteredAyahNumbers.slice(0, 120).map((num, idx) => {
                          const isTopMatch = Boolean(ayahNumInput.trim()) && idx === 0;
                          return (
                            <button
                              key={num}
                              type="button"
                              disabled={jumpingAyah}
                              onClick={() => chooseSurahAyah(selectedSurah.id, num)}
                              className={cn(
                                "h-7 rounded-lg text-[11px] font-bold border transition-colors",
                                isTopMatch
                                  ? "bg-amber-100 text-primary border-amber-400 font-black"
                                  : "bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                              )}
                            >
                              {num}
                            </button>
                          );
                        })}
                        {filteredAyahNumbers.length > 120 && (
                          <div className="col-span-5 text-center text-[10px] text-muted-foreground py-1">
                            Ketik nomor ayat untuk langsung ke ayat 121–{selectedSurah.verses_count}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
