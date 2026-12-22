import type { ReactNode } from 'react';

/** Kerangka halaman Hi Doa & Hi Dzikir: palet maroon + emas seperti /matan. */
export function LayoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-slate-900 selection:bg-[#800000]/10 selection:text-[#800000]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute right-0 top-0 h-[40%] w-[60%] rounded-full bg-[#800000]/5 opacity-60 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-[30%] w-[40%] rounded-full bg-[#D4AF37]/5 opacity-40 blur-[100px]" />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-2xl px-4 pb-16 pt-4">{children}</div>
      <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-transparent via-[#800000]/10 to-transparent" />
    </div>
  );
}
