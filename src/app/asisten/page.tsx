"use client";

import { AiScholarClient } from "@/components/ai/ai-scholar-client";
import { useUser } from "@/db";
import { useUserPermissions } from "@/lib/permissions";
import { Sparkles, ArrowLeft, ShieldAlert, BookOpen, MessageSquare } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AsistenAiPage() {
  const { user, isUserLoading } = useUser();
  const { isAdmin, isSuperAdmin, isMusyrifah, isLoading: isPermLoading } = useUserPermissions(user?.id);
  const canAccessAdminOnly = isAdmin || isSuperAdmin || isMusyrifah;

  if (isUserLoading || isPermLoading) {
    return (
      <div className="max-w-5xl mx-auto p-6 space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-100" />
        <div className="h-[60vh] rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!canAccessAdminOnly) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold font-headline text-slate-800 tracking-tight">
          Khusus Admin (Tahap Uji Coba)
        </h1>
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Fitur <strong>Hi Asisten AQLI</strong> saat ini baru dibuka khusus untuk Admin/Musyrifah sebelum dirilis ke seluruh thalibah.
        </p>
        <Link href="/">
          <Button className="mt-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Kembali ke Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Selaras dengan Halaman Hi Tikrar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 px-1">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-primary mb-1">
            <Sparkles className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Asisten • Manhaj Salafus Shalih
            </span>
          </div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">
            Hi Asisten AQLI
          </h1>
          <p className="text-muted-foreground text-sm max-w-2xl">
            Rujukan ilmiah Tafsir bil Ma&apos;tsur, Tadabbur Ayat, Mufradat, serta Nahwu &amp; I&apos;rab Al-Qur&apos;an berdasarkan penjelasan ulama Ahlus Sunnah wal Jama&apos;ah (Salafus Shalih).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/5 border border-primary/15 text-primary text-xs font-bold">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Tafsir Ibnu Katsir &amp; As-Sa&apos;di</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/5 border border-primary/15 text-primary text-xs font-bold">
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Atsar Sahabat &amp; Tabi&apos;in</span>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <Card className="rounded-2xl border-2 border-primary/15 shadow-md overflow-hidden bg-white">
        <CardContent className="p-3.5 sm:p-5">
          <AiScholarClient />
        </CardContent>
      </Card>
    </div>
  );
}
