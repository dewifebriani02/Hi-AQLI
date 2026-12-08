"use client";

import React from "react";
import type { Reciter, ReciterCategory } from "@/lib/quran-reciters";
import { cn } from "@/lib/utils";

interface ReciterMetaBadgesProps {
  reciter: Reciter;
  isSelected?: boolean;
  compact?: boolean;
}

function getOriginBadgeClass(category: ReciterCategory, isSelected: boolean): string {
  if (isSelected) {
    switch (category) {
      case "mesir":
        return "bg-amber-300 text-amber-950 border-amber-200";
      case "nabawi":
        return "bg-emerald-200 text-emerald-950 border-emerald-100";
      case "haram":
        return "bg-yellow-200 text-stone-950 border-yellow-100";
      default:
        return "bg-white text-primary border-white/80";
    }
  }

  switch (category) {
    case "nabawi":
      return "bg-emerald-700 text-white border-emerald-700";
    case "haram":
      return "bg-[#800000] text-white border-[#800000]";
    case "saudi":
      return "bg-sky-700 text-white border-sky-700";
    case "yaman_teluk":
      return "bg-cyan-700 text-white border-cyan-700";
    case "kuwait":
      return "bg-violet-700 text-white border-violet-700";
    case "syam":
      return "bg-purple-700 text-white border-purple-700";
    case "mesir":
      return "bg-amber-600 text-white border-amber-600";
  }
}

/**
 * Menampilkan 4 tanda visual yang lengkap, ilmiah, dan netral untuk SEMUA 45 Qari:
 * 1. Tanda Utama Kapital Berwarna (`originTag`): IMAM MASJID NABAWI, IMAM MASJID QUBA, IMAM MASJIDIL HARAM,
 *    MANTAN IMAM NABAWI • SAUDI, IMAM & QARI SAUDI, MUQRI' SAUDI, QARI YAMAN • SAUDI, MUQRI' UEA • TELUK,
 *    IMAM KUWAIT, MUQRI' SYAM, QARI MESIR.
 * 2. Tanda Jalur Qira'ah (`qiraahPath`): Hafs • Jalur Syathibiyyah (4–5 Harakat) vs Jalur Thayyibah (Qashr 2 Harakat).
 * 3. Tanda Detail Imam / Masjid / Kota (`imamLabel`).
 * 4. Keterangan Adā'* (`adaNote`): Murattal, Tahqiq, Tadwir, Hadr, Muallim, Mujawwad.
 */
export function ReciterMetaBadges({
  reciter,
  isSelected = false,
  compact = false,
}: ReciterMetaBadgesProps) {
  const isPureSyathibi =
    reciter.qiraahPath.includes("Syathibiyyah") &&
    !reciter.qiraahPath.includes("Thayyibah");

  const sizeClass = compact
    ? "px-1.5 py-0.5 text-[9px]"
    : "px-1.5 py-0.5 text-[10px]";

  return (
    <div className="flex flex-wrap items-center gap-1 mt-1">
      {/* 1. Tanda Utama (Origin / Kedudukan) — wajib tampil pada SEMUA 45 Qari */}
      <span
        className={cn(
          "inline-flex items-center rounded-md border font-black uppercase tracking-wide leading-tight",
          compact ? "px-1.5 py-0.5 text-[8.5px]" : "px-1.5 py-0.5 text-[9.5px]",
          getOriginBadgeClass(reciter.category, isSelected)
        )}
      >
        {reciter.originTag}
      </span>

      {/* 2. Tanda Jalur Qira'ah — wajib tampil pada SEMUA 45 Qari */}
      <span
        className={cn(
          "inline-flex items-center rounded-md border font-bold leading-tight",
          sizeClass,
          isSelected
            ? "bg-white/20 text-white border-white/30"
            : isPureSyathibi
            ? "bg-teal-50 text-teal-900 border-teal-300"
            : "bg-indigo-50 text-indigo-900 border-indigo-300"
        )}
      >
        {reciter.qiraahPath}
      </span>

      {/* 3. Tanda Detail Imam / Masjid / Kota — wajib tampil pada SEMUA 45 Qari */}
      <span
        className={cn(
          "inline-flex items-center rounded-md border font-semibold leading-tight",
          sizeClass,
          isSelected
            ? "bg-white/15 text-white/95 border-white/25"
            : "bg-stone-100 text-stone-800 border-stone-200"
        )}
      >
        {reciter.imamLabel}
      </span>

      {/* 4. Keterangan Adā'* (Gaya & Tempo Tilawah) — wajib tampil pada SEMUA 45 Qari */}
      <span
        title="*Adā': Cara, gaya, dan tempo pembawaan bacaan Al-Qur'an (Tahqiq, Tadwir, Hadr, Muallim, Mujawwad)"
        className={cn(
          "inline-flex items-center rounded-md border font-semibold leading-tight",
          sizeClass,
          isSelected
            ? "bg-white/15 text-white/90 border-white/25"
            : reciter.isSlowMujawwad
            ? "bg-amber-50 text-amber-900 border-amber-300"
            : "bg-emerald-50/80 text-emerald-900 border-emerald-200"
        )}
      >
        {reciter.adaNote}
      </span>
    </div>
  );
}
