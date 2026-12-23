'use client';

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  HeartHandshake,
  CheckCircle2,
  Loader2,
  Landmark,
  QrCode,
  Copy,
  Calendar,
  User,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  ChevronRight,
  Target,
  Users,
  Clock,
  Zap,
  Share2,
  Info,
  Send,
  Wallet
} from "lucide-react";
import { useUser } from "@/db";
import { useDoc, useCollection, useCount } from "@/db";
import { addDocumentNonBlocking } from "@/db";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Separator } from "@/components/ui/separator";
import { ATTACHMENT_LABEL, isPdf, parseAttachments } from "@/lib/disbursement-attachments";

/** Catatan penyaluran; tautan (mis. dokumen laporan) dibuat bisa diklik. */
function NoteText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <p className={cn("whitespace-pre-line break-words", className)}>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#800000] underline underline-offset-2 break-all"
          >
            Lihat laporan
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </p>
  );
}

type Campaign = {
  id: string;
  title: string;
  description: string;
  category: string;
  goal: number;
  current: number;
  donors: number;
  days_left: number;
  image_url: string | null;
  is_active: boolean;
  beneficiaries_count?: number;
  created_at?: string;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_holder?: string | null;
  contact_person?: string | null;
};

type Donation = {
  id: string;
  campaign_title: string;
  amount: number;
  sender_name: string;
  status: string;
  transfer_date: string;
  is_anonymous?: boolean;
  created_at: string;
};

type Disbursement = {
  id: string;
  campaign_id?: string | null;
  campaign_title?: string | null;
  amount: number;
  disbursed_at: string;
  note?: string | null;
  created_at?: string;
  attachments?: unknown;
};

/** Bukti transfer & foto dokumentasi penyaluran; klik untuk membuka ukuran penuh. */
function AttachmentGallery({ raw }: { raw: unknown }) {
  const items = parseAttachments(raw);
  if (items.length === 0) return null;
  const groups = (['bukti', 'dokumentasi'] as const)
    .map((kind) => ({ kind, list: items.filter((a) => a.kind === kind) }))
    .filter((g) => g.list.length > 0);
  return (
    <div className="space-y-2">
      {groups.map(({ kind, list }) => (
        <div key={kind} className="space-y-1">
          <p className="text-[9px] font-black uppercase tracking-widest text-stone-500">
            {ATTACHMENT_LABEL[kind]} ({list.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {list.map((a, i) => (
              <a
                key={a.url + i}
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block h-16 w-16 overflow-hidden rounded-lg border border-stone-200 bg-stone-50 hover:ring-2 hover:ring-amber-400"
                aria-label={`${ATTACHMENT_LABEL[kind]} ${i + 1}`}
              >
                {isPdf(a.url) ? (
                  <span className="flex h-full w-full items-center justify-center text-[10px] font-black text-[#800000]">PDF</span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={`${ATTACHMENT_LABEL[kind]} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                )}
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const paymentMethods = [
  { id: 'transfer', label: 'Transfer Bank (BSI)', icon: Landmark, detail: 'Bank Syariah Indonesia (Detail rekening muncul di tahap berikutnya)' },
];

const normalizeTitle = (title: string) => (title || "").toLowerCase().replace(/[^a-z0-9]/g, '');

const maskName = (name: string) => {
  if (!name) return "Hamba Allah";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    const s = parts[0];
    if (s.length <= 3) return s;
    return s.substring(0, 2) + "xxx" + s.substring(s.length - 1);
  }
  const first = parts[0];
  const last = parts[parts.length - 1];
  return first.substring(0, 2) + "xxx " + "xxx" + last.substring(last.length - 2);
};

export default function BerbagiPage() {
  const { user } = useUser();
  const { toast } = useToast();

  // Fetch campaigns from database (aktif + selesai; yang selesai tetap tampil beserta laporannya)
  const campaignOptions = useMemo(() => ({
    orderBy: { column: 'created_at', ascending: false }
  }), []);
  const { data: campaignsRaw, isLoading: isCampaignsLoading } = useCollection("campaigns", campaignOptions);
  const campaigns = campaignsRaw as Campaign[];
  
  // Real-time stats from users
  const { count: learnersCount } = useCount("users", useMemo(() => ({
    filters: [{ column: 'role_id', operator: '==', value: 'learner' }]
  }), []));

  // Fetch real donations
  const donationOptions = useMemo(() => ({
    filters: [{ column: 'status', operator: 'in', value: ['verified', 'pending_verification'] }],
    orderBy: { column: 'created_at', ascending: false }
  }), []);
  const { data: allDonationsRaw, isLoading: isDonationsLoading } = useCollection("donations", donationOptions);
  const allDonations = (allDonationsRaw || []) as Donation[];
  // Include both verified and pending for the feed, but only verified for stats
  const verifiedDonations = allDonations.filter(d => d.status === 'verified');

  // Fetch Mufradat Payouts for transparency
  const { data: mufradatPayouts } = useCollection("mufradat_payouts");
  const mufradatContribution = useMemo(() => {
    if (!mufradatPayouts) return 0;
    return mufradatPayouts.reduce((acc, p: any) => acc + (p.payout_breakdown?.hiBerbagiTotal || 0), 0);
  }, [mufradatPayouts]);

  // Penyaluran dana per kampanye (dicatat admin)
  const disbursementOptions = useMemo(() => ({
    orderBy: { column: 'disbursed_at', ascending: false }
  }), []);
  const { data: disbursementsRaw, isLoading: isDisbursementsLoading } = useCollection("campaign_disbursements", disbursementOptions);
  const disbursements = useMemo(() => {
    const list = ((disbursementsRaw || []) as Disbursement[]).slice();
    list.sort((a, b) => {
      const da = new Date(a.disbursed_at || a.created_at || 0).getTime();
      const db = new Date(b.disbursed_at || b.created_at || 0).getTime();
      if (db !== da) return db - da;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
    return list;
  }, [disbursementsRaw]);
  const [showAllDisbursements, setShowAllDisbursements] = useState(false);

  const disbursedByCampaign = useMemo(() => {
    const totals: Record<string, number> = {};
    disbursements.forEach((d) => {
      if (!d.campaign_id) return;
      totals[d.campaign_id] = (totals[d.campaign_id] || 0) + (Number(d.amount) || 0);
    });
    return totals;
  }, [disbursements]);
  const totalDisbursed = useMemo(
    () => disbursements.reduce((acc, d) => acc + (Number(d.amount) || 0), 0),
    [disbursements]
  );

  // Aggregation Logic
  const { donationStats, totalDonated, totalDonorsCount } = useMemo(() => {
    const stats: Record<string, { total: number; count: number }> = {};
    let total = 0;
    const uniqueDonors = new Set();

    verifiedDonations.forEach(d => {
      const amount = Number(d.amount) || 0;
      total += amount;
      uniqueDonors.add((d.sender_name || "Hamba Allah") + d.amount + d.created_at);

      const titleKey = normalizeTitle(d.campaign_title);
      if (!stats[titleKey]) {
        stats[titleKey] = { total: 0, count: 0 };
      }
      stats[titleKey].total += amount;
      stats[titleKey].count += 1;
    });

    return { donationStats: stats, totalDonated: total, totalDonorsCount: uniqueDonors.size };
  }, [verifiedDonations]);

  const totalDonors = totalDonorsCount || 0;

  const { totalBeneficiaries, enrichedCampaigns, completedCampaigns } = useMemo(() => {
    let manualBeneficiaries = 0;
    const all = campaigns?.map(camp => {
      let realDaysLeft = camp.days_left;
      if (camp.created_at && camp.days_left > 0) {
        const created = new Date(camp.created_at).getTime();
        const now = new Date().getTime();
        const diffDays = Math.floor((now - created) / (1000 * 60 * 60 * 24));
        realDaysLeft = Math.max(0, camp.days_left - diffDays);
      }

      const titleKey = normalizeTitle(camp.title);
      return {
        ...camp,
        goal: Number(camp.goal || 0),
        current: Number(donationStats[titleKey]?.total || 0),
        donors: Number(donationStats[titleKey]?.count || 0),
        disbursed: Number(disbursedByCampaign[camp.id] || 0),
        days_left: realDaysLeft
      };
    }) || [];

    // Aktif = masih menerima infaq. Selesai = dinonaktifkan dan sudah ada penyaluran.
    // Nonaktif tanpa penyaluran disembunyikan.
    const enriched = all.filter(camp => camp.is_active);
    const completed = all.filter(camp => !camp.is_active && camp.disbursed > 0);
    [...enriched, ...completed].forEach(camp => { manualBeneficiaries += (camp.beneficiaries_count || 0); });

    return {
      totalBeneficiaries: manualBeneficiaries + (learnersCount || 0),
      enrichedCampaigns: enriched,
      completedCampaigns: completed
    };
  }, [campaigns, donationStats, disbursedByCampaign, learnersCount]);

  const totalCollected = totalDonated + mufradatContribution;
  const remainingBalance = Math.max(0, totalCollected - totalDisbursed);
  const disbursedPercent = totalCollected > 0 ? Math.min(100, (totalDisbursed / totalCollected) * 100) : 0;

  const [step, setStep] = useState(1);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [method, setMethod] = useState<string>("transfer");
  const [uniqueCode, setUniqueCode] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [proofFile, setProofFile] = useState<File | null>(null);

  const donationAmounts = [50000, 100000, 250000, 500000, 1000000];

  useEffect(() => {
    if (step === 3) {
      setUniqueCode(Math.floor(100 + Math.random() * 899));
    }
  }, [step]);

  const handleCampaignSelect = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAmountSelect = (val: number) => {
    setAmount(val);
    setCustomAmount("");
  };

  const goToPayment = () => {
    const baseAmount = amount || parseInt(customAmount);
    if (!baseAmount || baseAmount < 10000) {
      toast({ variant: "destructive", title: "Minimal Infaq Rp 10.000." });
      return;
    }
    setStep(3);
  };

  const handleConfirmDonation = async () => {
    if (!senderName) {
      toast({ variant: "destructive", title: "Mohon isi nama pengirim." });
      return;
    }

    setLoading(true);
    try {
      let uploadedFilePath = null;

      if (proofFile) {
        const fileExt = proofFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        // Important: Needs standard db client to use storage, assuming it's exported from @/db
        const { db } = await import('@/db');
        
        const { error: uploadError, data } = await db.storage
          .from('gambar')
          .upload(`donations/${fileName}`, proofFile);

        if (uploadError) {
          console.error("Upload error:", uploadError);
          toast({ variant: "destructive", title: "Gagal mengupload bukti transfer. Melanjutkan tanpa bukti." });
        } else {
          uploadedFilePath = data?.path;
        }
      }

      const baseAmount = amount || parseInt(customAmount);
      const finalAmount = baseAmount + uniqueCode;

      addDocumentNonBlocking("donations", {
        user_id: user?.id || null,
        campaign_title: selectedCampaign?.title,
        amount: finalAmount,
        unique_code: uniqueCode,
        payment_method: method,
        sender_name: senderName,
        is_anonymous: isAnonymous,
        transfer_date: transferDate,
        status: "pending_verification",
        proof_file_name: uploadedFilePath,
        created_at: new Date().toISOString()
      });

      setSubmitted(true);
      toast({ title: "Konfirmasi Terkirim", description: "Jazakallahu Khairan!" });
    } catch (error) {
      toast({ variant: "destructive", title: "Terjadi kesalahan." });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ description: "Teks disalin." });
  };

  if (submitted) {
    return (
      <div className="flex justify-center items-center min-h-[60vh] px-4">
        <Card className="w-full max-w-md text-center border-none shadow-2xl overflow-hidden bg-white">
          <div className="bg-[#800000] py-12 flex flex-col items-center gap-4 text-white">
            <CheckCircle2 className="h-20 w-20 text-[#D4AF37] animate-bounce" />
            <h2 className="text-3xl font-black font-headline uppercase tracking-widest">Jazakallahu Khairan!</h2>
          </div>
          <CardContent className="pt-10 pb-10 space-y-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Terima kasih, <strong>{senderName}</strong>. Infaq Ukhti untuk <strong>{selectedCampaign?.title}</strong> sedang dalam proses verifikasi.
              </p>
              <p className="text-xs italic bg-[#800000]/5 p-4 rounded-xl text-[#800000]">"Harta tidak akan berkurang karena sedekah." (HR. Muslim)</p>
            </div>
            <Button onClick={() => window.location.href = '/'} className="w-full bg-[#800000] text-white hover:bg-[#800000]/90 font-black h-14 rounded-2xl shadow-xl">
              KEMBALI KE BERANDA
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      <div className="flex flex-col gap-2 mt-4 px-1">
        <div className="flex items-center gap-2 text-primary mb-1">
          <HeartHandshake className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary">Hi Berbagi • Infaq Digital</span>
        </div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Tabungan Akhirat</h1>
        <p className="text-muted-foreground text-sm">
          Salurkan infaq terbaik Ukhti untuk mendukung operasional dakwah dan fasilitas hafalan Qur'an para thalibah. Semoga menjadi pemberat timbangan amal di hari akhir.
        </p>
      </div>

      {/* Ringkasan Dana Hi Berbagi */}
      <div className="px-1">
        <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary/10">
                  <HeartHandshake className="w-4 h-4 text-primary" />
                </div>
                <span className="text-xs font-black uppercase tracking-widest text-primary">Ringkasan Dana</span>
              </div>
              <Badge className="bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[9px] uppercase tracking-widest hover:bg-amber-50">
                Transparan &amp; Amanah
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-primary/5 border border-primary/10 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-stone-500">
                  <Wallet className="w-3.5 h-3.5 text-primary" /> Dana Terkumpul
                </div>
                <p className="text-2xl sm:text-3xl font-black text-primary break-words">
                  Rp {totalCollected.toLocaleString('id-ID')}
                </p>
                {mufradatContribution > 0 && (
                  <p className="text-[11px] font-medium text-stone-500">
                    Termasuk Rp {mufradatContribution.toLocaleString('id-ID')} kontribusi Hi Mufradat
                  </p>
                )}
              </div>
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-stone-500">
                  <Send className="w-3.5 h-3.5 text-amber-600" /> Dana Tersalurkan
                </div>
                <p className="text-2xl sm:text-3xl font-black text-amber-700 break-words">
                  Rp {totalDisbursed.toLocaleString('id-ID')}
                </p>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[11px] font-medium text-stone-500">
                    Sisa belum tersalurkan Rp {remainingBalance.toLocaleString('id-ID')}
                  </p>
                  {disbursements.length > 0 && (
                    <a
                      href="#riwayat-penyaluran"
                      className="text-[10px] font-black uppercase tracking-wider text-amber-800 hover:text-primary underline underline-offset-2"
                    >
                      Lihat rincian ({disbursements.length})
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-stone-500">
                <span>Persentase Tersalurkan</span>
                <span className="text-amber-700">{Math.round(disbursedPercent)}%</span>
              </div>
              <Progress value={disbursedPercent} className="h-2 bg-stone-100 [&>div]:bg-amber-500" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Donatur", value: Number(totalDonors).toLocaleString('id-ID'), icon: Users },
                { label: "Kampanye Aktif", value: (enrichedCampaigns?.length || 0).toString(), icon: Target },
                { label: "Pemanfaat", value: Number(totalBeneficiaries).toLocaleString('id-ID'), icon: Zap },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col items-center text-center gap-0.5 rounded-xl bg-stone-50 border border-stone-100 py-2.5">
                  <stat.icon className="w-4 h-4 text-amber-600" />
                  <span className="text-base font-black text-primary">{stat.value}</span>
                  <span className="text-[8px] font-bold text-stone-500 uppercase tracking-widest">{stat.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {step === 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-1">
          {isCampaignsLoading ? (
            <div className="col-span-full flex flex-col items-center py-20 gap-3">
              <Loader2 className="animate-spin h-8 w-8 text-[#800000]" />
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Memuat Kampanye...</p>
            </div>
          ) : enrichedCampaigns.length === 0 ? (
            <div className="col-span-full text-center py-20">
              <HeartHandshake className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-sm text-muted-foreground italic">Belum ada kampanye aktif saat ini.</p>
            </div>
          ) : enrichedCampaigns.map((camp) => {
            const progress = camp.goal > 0 ? (camp.current / camp.goal) * 100 : 0;
            return (
              <Card key={camp.id} className="overflow-hidden border-none shadow-lg bg-white flex flex-col group hover:scale-[1.02] transition-transform">
                <div className="relative h-48 w-full bg-gradient-to-br from-[#800000] to-[#5a0000]">
                  {camp.image_url ? (
                    <Image 
                      src={camp.image_url} 
                      alt={camp.title} 
                      fill 
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      priority={enrichedCampaigns.indexOf(camp) < 3}
                      className="object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <HeartHandshake className="w-16 h-16 text-white/20" />
                    </div>
                  )}
                  <Badge className="absolute top-3 left-3 bg-[#800000] text-white font-black text-[9px] px-2 py-0.5 tracking-widest border-none">
                    {camp.category}
                  </Badge>
                </div>
                <CardContent className="p-5 flex-1 flex flex-col gap-4">
                  <div className="space-y-1">
                    <h3 className="font-black text-sm uppercase leading-tight text-[#800000] group-hover:underline">{camp.title}</h3>
                    <p className="text-[10px] text-muted-foreground line-clamp-2">{camp.description}</p>
                    {camp.description && camp.description.length > 100 && (
                      <button 
                        onClick={() => handleCampaignSelect(camp)}
                        className="text-[9px] font-black text-[#800000] uppercase hover:underline flex items-center gap-1"
                      >
                        <Info className="w-2.5 h-2.5" /> Baca Selengkapnya
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 mt-auto">
                    <div className="flex justify-between items-end">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] font-bold text-muted-foreground uppercase">Terkumpul</span>
                          <span className="text-[9px] font-bold text-muted-foreground">/</span>
                          <span className="text-[9px] font-bold text-[#800000] uppercase">Target</span>
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-black text-[#800000]">Rp {Number(camp.current || 0).toLocaleString('id-ID')}</span>
                          <span className="text-[10px] font-bold text-muted-foreground">/ Rp {Number(camp.goal || 0).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-[#D4AF37]">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5 bg-muted [&>div]:bg-[#D4AF37]" />
                    {camp.disbursed > 0 && (
                      <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#800000]">
                        <Send className="w-3 h-3 text-[#D4AF37]" />
                        <span>Tersalurkan Rp {camp.disbursed.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground">
                        <Users className="w-3 h-3 text-[#D4AF37]" />
                        <span>{camp.beneficiaries_count || 0} Penerima</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground">
                        <Clock className="w-3 h-3 text-[#800000]" />
                        <span>{camp.days_left > 0 ? `${camp.days_left} Hari Lagi` : 'Ongoing'}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="p-0 border-t flex flex-row">
                  <Button
                    variant="ghost"
                    className="flex-1 rounded-none h-12 bg-white text-[#800000] hover:bg-muted font-black uppercase text-[10px] tracking-widest transition-colors gap-2 border-r border-[#800000]/10"
                    asChild
                  >
                    <a 
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                        `*PROGRAM INFAQ HI BERBAGI* 🌿\n\n*${camp.title.toUpperCase()}*\n\n${camp.description}\n\n🎯 *Target:* Rp ${Number(camp.goal || 0).toLocaleString('id-ID')}\n💰 *Terkumpul:* Rp ${Number(camp.current || 0).toLocaleString('id-ID')} (${Math.round(progress)}%)\n\nSalurkan infaq terbaik melalui:\n🔗 https://hiaqli.pro/berbagi`
                      )}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      <Share2 className="w-4 h-4" /> Bagikan
                    </a>
                  </Button>
                  <Button
                    onClick={() => handleCampaignSelect(camp)}
                    className="flex-[2] rounded-none h-12 bg-[#800000] text-white hover:bg-[#5a0000] font-black uppercase text-[10px] tracking-widest transition-colors gap-2"
                  >
                    Infaq Sekarang <ChevronRight className="w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {step === 1 && completedCampaigns.length > 0 && (
        <div className="mt-12 space-y-6 px-1">
          <div className="flex items-center justify-between gap-2 border-b-2 border-dashed pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h2 className="text-xl font-black font-headline text-[#800000] uppercase tracking-tight">Kampanye Selesai</h2>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Dana telah disalurkan kepada penerima</p>
              </div>
            </div>
            <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[9px] uppercase tracking-tighter hover:bg-emerald-50 shrink-0">
              {completedCampaigns.length} Selesai
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {completedCampaigns.map((camp) => {
              const progress = camp.goal > 0 ? Math.min(100, (camp.current / camp.goal) * 100) : 0;
              const campDisbursements = disbursements.filter((d) => d.campaign_id === camp.id);
              return (
                <Card key={camp.id} className="overflow-hidden border border-emerald-100 shadow-md bg-white flex flex-col">
                  <div className="relative h-36 w-full bg-gradient-to-br from-[#800000] to-[#5a0000]">
                    {camp.image_url ? (
                      <Image
                        src={camp.image_url}
                        alt={camp.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <HeartHandshake className="w-14 h-14 text-white/20" />
                      </div>
                    )}
                    <Badge className="absolute top-3 left-3 bg-emerald-600 text-white font-black text-[9px] px-2 py-0.5 tracking-widest border-none gap-1 hover:bg-emerald-600">
                      <CheckCircle2 className="w-3 h-3" /> SELESAI
                    </Badge>
                  </div>
                  <CardContent className="p-5 flex-1 flex flex-col gap-4">
                    <h3 className="font-black text-sm uppercase leading-tight text-[#800000]">{camp.title}</h3>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-stone-50 border border-stone-100 p-3">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">Terkumpul</p>
                        <p className="text-sm font-black text-[#800000] break-words">Rp {Number(camp.current || 0).toLocaleString('id-ID')}</p>
                        <p className="text-[9px] font-bold text-muted-foreground">{Math.round(progress)}% dari Rp {Number(camp.goal || 0).toLocaleString('id-ID')}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
                        <p className="text-[9px] font-bold text-emerald-800/70 uppercase">Tersalurkan</p>
                        <p className="text-sm font-black text-emerald-700 break-words">Rp {camp.disbursed.toLocaleString('id-ID')}</p>
                        <p className="text-[9px] font-bold text-emerald-800/70">{campDisbursements.length}× penyaluran</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-black uppercase tracking-widest text-stone-500">Laporan Penyaluran</p>
                      {campDisbursements.map((d) => (
                        <div key={d.id} className="rounded-xl border border-amber-200/80 bg-amber-50/40 px-3 py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                            <span className="flex items-center gap-1 text-stone-500">
                              <Calendar className="w-3 h-3 text-amber-600 shrink-0" />
                              {d.disbursed_at
                                ? new Date(d.disbursed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                                : '-'}
                            </span>
                            <span className="text-amber-700 font-black">Rp {Number(d.amount || 0).toLocaleString('id-ID')}</span>
                          </div>
                          {d.note && <NoteText text={d.note} className="text-[11px] text-stone-600 leading-relaxed" />}
                          <AttachmentGallery raw={d.attachments} />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {step === 2 && selectedCampaign && (
        <div className="max-w-lg mx-auto w-full px-1">
          <Card className="border-none shadow-2xl overflow-hidden bg-white">
            <CardHeader className="bg-[#800000] text-white relative py-8">
              <Button variant="ghost" size="icon" className="absolute left-4 top-4 text-white hover:bg-white/10" onClick={() => setStep(1)}><ArrowLeft className="h-5 w-5" /></Button>
              <div className="text-center space-y-2">
                <Badge className="bg-[#D4AF37] text-black font-black text-[9px] mx-auto border-none uppercase">{selectedCampaign.category}</Badge>
                <CardTitle className="font-headline text-lg sm:text-xl font-black uppercase leading-tight px-10 sm:px-8">{selectedCampaign.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-8 space-y-6 sm:space-y-8">
              <div className="bg-muted/30 p-4 rounded-2xl border border-dashed border-[#800000]/20">
                <p className="text-xs font-bold text-[#800000] uppercase mb-2 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5" /> Tentang Program
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed whitespace-pre-line font-medium italic">
                  {selectedCampaign.description}
                </p>
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Pilih Nominal Infaq</Label>
                <div className="grid grid-cols-2 gap-3">
                  {donationAmounts.map((val) => (
                    <Button
                      key={val}
                      variant="outline"
                      className={cn(
                        "h-14 text-sm font-black transition-all rounded-xl border-2",
                        amount === val ? "bg-[#D4AF37] border-[#D4AF37] text-black shadow-lg" : "border-[#800000]/10 text-[#800000] hover:border-[#800000]"
                      )}
                      onClick={() => handleAmountSelect(val)}
                    >
                      Rp {val.toLocaleString('id-ID')}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-dashed" /></div>
                <div className="relative flex justify-center text-[10px] uppercase font-black"><span className="bg-white px-4 text-muted-foreground">Atau Nominal Lain</span></div>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#800000] font-black">Rp</span>
                  <Input type="number" placeholder="Contoh: 150000" className="pl-11 h-14 text-lg font-black border-2 border-[#800000]/10 focus-visible:ring-[#800000] rounded-xl" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} />
                </div>
                <p className="text-[9px] text-muted-foreground font-bold italic">*Minimal Infaq Rp 10.000</p>
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Metode Pembayaran</Label>
                <div className="flex flex-col gap-2">
                  {paymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      onClick={() => setMethod(pm.id)}
                      className={cn(
                        "flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all",
                        method === pm.id ? "border-[#800000] bg-[#800000]/5 text-[#800000]" : "border-[#800000]/5 bg-muted/30 hover:border-[#800000]/20"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <pm.icon className={cn("h-5 w-5", method === pm.id ? "text-[#D4AF37]" : "text-[#800000]")} />
                        <div className="flex flex-col">
                          <span className="font-black text-xs uppercase">{pm.label}</span>
                          <span className={cn("text-[9px] font-medium truncate max-w-[180px]", method === pm.id ? "text-[#800000]/60" : "text-muted-foreground")}>{pm.detail}</span>
                        </div>
                      </div>
                      {method === pm.id && <CheckCircle2 className="h-4 w-4 text-[#D4AF37]" />}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="p-4 sm:p-8 pt-0">
              <Button onClick={goToPayment} className="w-full h-16 bg-[#800000] hover:bg-[#800000]/90 text-white font-black text-lg rounded-2xl uppercase tracking-widest shadow-xl">
                Lanjut Infaq <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {step === 3 && selectedCampaign && (
        <div className="max-w-lg mx-auto w-full px-1">
          <Card className="border-none shadow-2xl overflow-hidden bg-white">
            <CardHeader className="bg-[#800000] text-white relative py-8 text-center">
              <Button variant="ghost" size="icon" className="absolute left-4 top-4 text-white hover:bg-white/10" onClick={() => setStep(2)}><ArrowLeft className="h-5 w-5" /></Button>
              <CardTitle className="font-headline text-2xl font-black uppercase">Instruksi Pembayaran</CardTitle>
              <CardDescription className="text-white/60 font-bold uppercase text-[9px] tracking-widest">Hi Berbagi • Digital Receipt</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-8 space-y-6 sm:space-y-8">
              <div className="bg-[#800000] text-white p-5 sm:p-8 rounded-[1.5rem] sm:rounded-[2rem] border-b-8 border-[#D4AF37] space-y-5 sm:space-y-6 relative overflow-hidden">
                <div className="absolute right-[-20px] top-[-20px] opacity-10"><Landmark className="w-32 h-32 text-[#D4AF37]" /></div>
                <div className="text-center space-y-2 relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37]">Total Infaq</p>
                  <div className="text-2xl sm:text-4xl font-black flex flex-wrap items-center justify-center gap-2">
                    Rp {((amount || parseInt(customAmount) || 0) + uniqueCode).toLocaleString('id-ID')}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-[#D4AF37]" onClick={() => copyToClipboard(((amount || parseInt(customAmount) || 0) + uniqueCode).toString())}><Copy className="h-4 w-4" /></Button>
                  </div>
                  <p className="text-[9px] text-[#D4AF37] font-bold uppercase tracking-widest animate-pulse">*Sudah termasuk kode unik {uniqueCode}</p>
                </div>

                <Separator className="bg-white/10" />

                {method === 'transfer' && (
                  <div className="space-y-4 relative z-10">
                    <p className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest text-center">Rekening Tujuan ({selectedCampaign.bank_name || "BSI"})</p>
                    <div className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-white/10">
                      <span className="font-mono font-black text-xl tracking-widest text-white">{selectedCampaign.bank_account_number || "7209432468"}</span>
                      <Button variant="ghost" size="sm" className="text-[#D4AF37] font-black hover:bg-white/10" onClick={() => copyToClipboard(selectedCampaign.bank_account_number || "7209432468")}>SALIN</Button>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37]">a.n. {selectedCampaign.bank_account_holder || "Dewi Febriani"}</p>
                      {selectedCampaign.contact_person && (
                        <p className="text-[9px] font-bold text-white/60 mt-1 uppercase">CP: {selectedCampaign.contact_person}</p>
                      )}
                    </div>
                  </div>
                )}

                {method === 'qris' && (
                  <div className="space-y-4 text-center relative z-10">
                    <div className="mx-auto w-44 h-44 bg-white p-2 border-4 border-[#D4AF37] rounded-3xl flex items-center justify-center">
                      <Image src="https://placehold.co/400x400/png?text=QRIS+AQLI" alt="QRIS" width={160} height={160} className="rounded-lg" />
                    </div>
                    <p className="text-[9px] text-white/60 font-bold uppercase tracking-widest">Pindai menggunakan Aplikasi Bank/E-Wallet</p>
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Konfirmasi Pengirim</Label>
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-[#800000]">Atas Nama Rekening</Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#800000]" />
                      <Input placeholder="Contoh: Fulanah binti Fulan" className="pl-11 h-12 font-bold border-2 rounded-xl focus-visible:ring-[#800000]" value={senderName} onChange={(e) => setSenderName(e.target.value)} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 py-1">
                    <div 
                      onClick={() => setIsAnonymous(!isAnonymous)}
                      className={cn(
                        "w-5 h-5 rounded border-2 flex items-center justify-center cursor-pointer transition-all",
                        isAnonymous ? "bg-[#800000] border-[#800000]" : "bg-white border-muted-foreground/30"
                      )}
                    >
                      {isAnonymous && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <Label className="text-[10px] font-bold text-muted-foreground cursor-pointer" onClick={() => setIsAnonymous(!isAnonymous)}>Infaq sebagai "Hamba Allah" (Sembunyikan Nama di Feed Publik)</Label>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-[#800000]">Tanggal Transfer</Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#800000]" />
                      <Input type="date" className="pl-11 h-12 font-bold border-2 rounded-xl focus-visible:ring-[#800000]" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-[#800000]">Upload Bukti Transfer (Opsional)</Label>
                    <Input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      className="h-12 border-2 rounded-xl text-xs py-3 cursor-pointer file:bg-[#800000] file:text-white file:border-0 file:rounded file:px-3 file:py-1 file:mr-3 file:font-bold file:-mt-1 hover:file:bg-[#800000]/90"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="p-4 sm:p-8 pt-0">
              <Button
                onClick={handleConfirmDonation}
                disabled={loading}
                className="w-full h-16 bg-[#800000] hover:bg-[#800000]/90 text-white font-black text-lg rounded-2xl uppercase tracking-widest shadow-xl"
              >
                {loading ? <Loader2 className="animate-spin h-6 w-6" /> : "SAYA SUDAH TRANSFER"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {/* Riwayat Penyaluran Dana Section */}
      <div id="riwayat-penyaluran" className="mt-12 space-y-6 px-1 scroll-mt-24">
        <div className="flex items-center justify-between gap-2 border-b-2 border-dashed pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg">
              <Send className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h2 className="text-xl font-black font-headline text-[#800000] uppercase tracking-tight">Riwayat Penyaluran Dana</h2>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Laporan Transparansi Penyaluran Hi Berbagi</p>
            </div>
          </div>
          <Badge className="bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[9px] uppercase tracking-tighter hover:bg-amber-50 shrink-0">
            {disbursements.length} Penyaluran
          </Badge>
        </div>

        <div className="space-y-3">
          {isDisbursementsLoading ? (
            <div className="py-10 flex flex-col items-center gap-2">
              <Loader2 className="animate-spin h-6 w-6 text-muted-foreground opacity-30" />
              <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest">Memuat Riwayat Penyaluran...</span>
            </div>
          ) : disbursements.length === 0 ? (
            <div className="py-10 px-4 text-center border-2 border-dashed border-stone-200 rounded-3xl bg-stone-50/50">
              <Send className="w-7 h-7 text-amber-500/50 mx-auto mb-2" />
              <p className="text-xs font-bold text-stone-600">Belum ada riwayat penyaluran yang dicatat.</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Setiap dana yang disalurkan oleh tim Hi AQLI akan tampil secara transparan di sini beserta tanggal, nominal, dan keterangannya.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(showAllDisbursements ? disbursements : disbursements.slice(0, 6)).map((item) => {
                  const formattedDate = item.disbursed_at
                    ? new Date(item.disbursed_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '-';
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2.5 p-4 bg-white rounded-2xl border border-amber-200/80 hover:border-primary/30 transition-all shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0 mt-0.5">
                            <Send className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-primary uppercase leading-snug">
                              {item.campaign_title || "Penyaluran Hi Berbagi"}
                            </p>
                            <span className="text-[10px] font-bold text-stone-500 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3 text-amber-600 shrink-0" />
                              {formattedDate}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-black text-amber-700 block">
                            Rp {Number(item.amount || 0).toLocaleString('id-ID')}
                          </span>
                          <Badge className="bg-amber-50 text-amber-800 border border-amber-200 text-[8px] font-black uppercase px-1.5 py-0 h-4 hover:bg-amber-50">
                            Tersalurkan
                          </Badge>
                        </div>
                      </div>
                      {item.note && (
                        <NoteText
                          text={item.note}
                          className="text-xs text-stone-600 leading-relaxed bg-stone-50 border border-stone-100 rounded-xl px-3 py-2"
                        />
                      )}
                      <AttachmentGallery raw={item.attachments} />
                    </div>
                  );
                })}
              </div>

              {disbursements.length > 6 && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllDisbursements((v) => !v)}
                    className="rounded-xl border-primary/25 text-primary hover:bg-primary/5 font-bold text-xs"
                  >
                    {showAllDisbursements
                      ? "Tampilkan Lebih Sedikit"
                      : `Lihat Semua Riwayat Penyaluran (${disbursements.length})`}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Donasi Terbaru Section */}
      <div className="mt-12 space-y-6 px-1">
        <div className="flex items-center justify-between border-b-2 border-dashed pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#800000] rounded-lg">
              <HeartHandshake className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black font-headline text-[#800000] uppercase tracking-tight">Donatur Terbaru</h2>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none">Aktivitas Kebaikan Thalibah</p>
            </div>
          </div>
          <Badge className="bg-[#D4AF37]/10 text-[#800000] border-[#D4AF37]/30 font-bold text-[9px] uppercase tracking-tighter">Real-time Feed</Badge>
        </div>

        <div className="space-y-3">
          {isDonationsLoading ? (
            <div className="py-10 flex flex-col items-center gap-2">
              <Loader2 className="animate-spin h-6 w-6 text-muted-foreground opacity-30" />
              <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest">Sinkronisasi Riwayat...</span>
            </div>
          ) : allDonations.length === 0 ? (
            <div className="py-10 text-center border-2 border-dashed rounded-3xl bg-muted/5">
              <p className="text-xs text-muted-foreground italic">Belum ada donasi untuk ditampilkan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allDonations.slice(0, 10).map((don) => (
                <div key={don.id} className="flex items-center justify-between gap-2 p-3 sm:p-4 bg-white rounded-2xl border border-[#800000]/5 hover:border-[#800000]/20 transition-all shadow-sm animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#800000]/5 flex items-center justify-center text-[#800000] shrink-0">
                      <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-[#800000] uppercase truncate max-w-[110px]">
                          {don.is_anonymous ? "Hamba Allah" : maskName(don.sender_name)}
                        </span>
                        <Badge className={cn(
                          "text-[7px] font-black px-1.5 py-0 h-4 border-none shrink-0",
                          don.status === 'verified' ? "bg-[#800000]/10 text-[#800000]" : "bg-amber-500/10 text-amber-600"
                        )}>
                          {don.status === 'verified' ? "VERIFIED" : "PENDING"}
                        </Badge>
                      </div>
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter truncate">{don.campaign_title || "Infaq Umum"}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-xs font-black text-[#800000]">Rp {Number(don.amount || 0).toLocaleString('id-ID')}</span>
                    <span className="text-[8px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-tighter">
                      <Calendar className="w-2 h-2" /> {new Date(don.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
