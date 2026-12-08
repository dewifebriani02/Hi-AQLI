"use client";

import React from "react";
import type { Reciter } from "@/lib/quran-reciters";
import { cn } from "@/lib/utils";

interface ReciterMetaBadgesProps {
  reciter: Reciter;
  isSelected?: boolean;
  compact?: boolean;
}

/**
 * Menampilkan tanda visual yang jelas untuk setiap Qari:
 * 1. Tanda khusus [Qari Mesir] (warna amber/emas) atau posisi Imam (Masjid Nabawi / Masjidil Haram / Saudi / dll.)
 * 2. Tanda Jalur Qira'ah (Hafs • Jalur Syathibiyyah vs Hafs • Jalur Thayyibah / Qashr Munfashil)
 * 3. Catatan ada' / mushaf (bila ada, mis. Mujawwad Maqamat, Ketua Lajnah Mushaf Madinah, Default & Fallback)
 */
export function ReciterMetaBadges({
  reciter,
  isSelected = false,
  compact = false,
}: ReciterMetaBadgesProps) {
  const isPureSyathibi =
    reciter.qiraahPath.includes("Syathibiyyah") &&
    !reciter.qiraahPath.includes("Thayyibah");

  const egyptDetail = reciter.isEgyptian
    ? reciter.imamLabel.replace(/^Qari Mesir\s*•?\s*/i, "").trim()
    : "";

  return (
    <div className="flex flex-wrap items-center gap-1 mt-1">
      {/* Tanda Khusus Qari Mesir */}
      {reciter.isEgyptian && (
        <span
          className={cn(
            "inline-flex items-center rounded-md border font-black uppercase tracking-wide",
            compact ? "px-1.5 py-0 text-[9px]" : "px-1.5 py-0.5 text-[9.5px]",
            isSelected
              ? "bg-amber-300 text-amber-950 border-amber-200"
              : "bg-amber-100 text-amber-900 border-amber-300"
          )}
        >
          Qari Mesir
        </span>
      )}

      {/* Tanda Imam Mana / Asal */}
      <span
        className={cn(
          "inline-flex items-center rounded-md border font-semibold leading-tight",
          compact ? "px-1.5 py-0 text-[9.5px]" : "px-1.5 py-0.5 text-[10px]",
          isSelected
            ? "bg-white/20 text-white border-white/30"
            : reciter.category === "nabawi"
            ? "bg-emerald-50 text-emerald-900 border-emerald-200"
            : reciter.category === "haram"
            ? "bg-[#800000]/10 text-[#800000] border-[#800000]/20"
            : reciter.isEgyptian
            ? "bg-amber-50/80 text-amber-900 border-amber-200"
            : "bg-stone-100 text-stone-700 border-stone-200"
        )}
      >
        {reciter.isEgyptian ? egyptDetail || "Mesir" : reciter.imamLabel}
      </span>

      {/* Tanda Jalur Qira'ah */}
      <span
        className={cn(
          "inline-flex items-center rounded-md border font-semibold leading-tight",
          compact ? "px-1.5 py-0 text-[9.5px]" : "px-1.5 py-0.5 text-[10px]",
          isSelected
            ? "bg-white/15 text-white/95 border-white/25"
            : isPureSyathibi
            ? "bg-teal-50 text-teal-900 border-teal-200"
            : "bg-indigo-50 text-indigo-900 border-indigo-200"
        )}
      >
        {reciter.qiraahPath}
      </span>

      {/* Catatan tambahan bila ada */}
      {!compact && reciter.adaNote && (
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9.5px] font-medium leading-tight",
            isSelected
              ? "bg-white/10 text-white/90 border-white/20"
              : "bg-stone-50 text-stone-600 border-stone-200"
          )}
        >
          {reciter.adaNote}
        </span>
      )}
    </div>
  );
}
