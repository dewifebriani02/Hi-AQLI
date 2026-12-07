'use client';

import { useUser } from "@/db";
import { useDoc } from "@/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, HeartHandshake, Library, CheckCircle2, ScrollText, Search, Users } from "lucide-react";
import { ADMIN_WHATSAPP_LOCAL, getAdminWhatsappUrl } from "@/lib/whatsapp";

const PROGRAMS = [
  {
    id: "mufradat-premium",
    name: "Hi Mufradat",
    description: "Program hafalan minimal 1 halaman/pekan (lebih banyak lebih baik!) dengan quiz interaktif.",
    longDescription: "Target hafalan terukur (Min. 1 hal/pekan) dengan sistem juz dan evaluasi berkala. Gratis, akses langsung aktif setelah daftar.",
    icon: GraduationCap,
    color: "from-[#800000] to-[#a01515]",
    price: "Gratis",
    features: ["Min. 1 Halaman/Pekan", "Quiz Interaktif", "Monitoring Group", "Musyrifah Pendamping", "Semua Juz Terbuka"],
    href: "/study-circles/registration?id=mufradat-premium",
    popular: true
  },
  {
    id: "tikrar-premium",
    name: "Hi Tikrar",
    description: "Metode muroja'ah 40x repetisi untuk itqan hafalan Al-Qur'an.",
    longDescription: "Sistem repetisi terjadwal dengan target harian jelas. Gratis, akses langsung aktif setelah daftar.",
    icon: BookOpen,
    color: "from-amber-600 to-[#D4AF37]",
    price: "Gratis",
    features: ["40x Repetisi/Hari", "Tracking Progress", "Laporan Kinerja", "Semua Juz Terbuka"],
    href: "/study-circles/registration?id=tikrar-premium",
    popular: false
  },
  {
    id: "hi-ngaji",
    name: "Hi Ngaji",
    description: "Kelas belajar membaca Al-Qur'an (Tahsin/Tajwid) dari dasar hingga mahir.",
    longDescription: "Belajar tartil bersama muallimah berpengalaman secara 100% gratis.",
    icon: Library,
    color: "from-[#6b0000] to-amber-700",
    price: "Gratis",
    features: ["Metode Tartil", "Muallimah Berpengalaman", "Kelas Reguler & Intensif", "Sertifikat"],
    href: "/study-circles/registration?program=hi_ngaji",
    popular: false
  }
];

export default function ProgramsPage() {
  const { user } = useUser();
  const { data: userData } = useDoc(user?.id ? "users" : null, user?.id);
  const fullSalutation = userData?.salutation || "Ukhti";

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-amber-50/30 to-stone-100 rounded-3xl pb-24">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 text-center">
        <Badge className="mb-4 bg-amber-50 text-amber-800 border-amber-200">
          <Users className="w-3 h-3 mr-1" /> Ekosistem Pembelajaran Al-Qur'an
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mb-4 sm:mb-6">
          Pilih Program <span className="text-[#800000]">Hi AQLI</span>
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
          Bergabunglah dengan ribuan thalibah lainnya dalam perjalanan menghafal dan memahami Al-Qur'an.
          Pilih program yang sesuai dengan kebutuhan dan tujuan {fullSalutation}.
        </p>
      </div>

      {/* Programs Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {PROGRAMS.map((program) => (
            <Card
              key={program.id}
              className="group relative overflow-hidden border-2 hover:border-slate-300 transition-all duration-300 hover:shadow-xl bg-white"
            >
              {program.popular && (
                <div className="absolute top-4 right-4 z-10">
                  <Badge className="bg-amber-500 text-white border-none shadow-lg">
                    POPULER
                  </Badge>
                </div>
              )}

              <CardHeader className="pb-4">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${program.color} p-3 mb-4 group-hover:scale-110 transition-transform`}>
                  <program.icon className="w-10 h-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-black text-slate-900">
                  {program.name}
                </CardTitle>
                <CardDescription className="text-sm text-slate-600">
                  {program.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {program.longDescription}
                </p>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fitur Program:</p>
                  <ul className="space-y-2">
                    {program.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Biaya Program</p>
                    <p className="text-lg font-black text-[#800000]">{program.price}</p>
                  </div>
                  <Button
                    asChild
                    className={`bg-gradient-to-r ${program.color} text-white border-0 hover:opacity-90`}
                  >
                    <Link href={program.href} className="flex items-center gap-2">
                      Daftar Sekarang
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Other Programs Preview */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-8 sm:p-12">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-black mb-4 text-primary">
              Program Lainnya Tersedia
            </h2>
            <p className="text-stone-600 mb-8">
              Hi AQLI juga menyediakan program pendukung untuk memaksimalkan perjalanan menghafal Al-Qur'an {fullSalutation}.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 text-center">
                <ScrollText className="w-8 h-8 mx-auto mb-2 text-primary" />
                <p className="text-sm font-bold text-stone-800">Hi Tilawah</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                <HeartHandshake className="w-8 h-8 mx-auto mb-2 text-amber-600" />
                <p className="text-sm font-bold text-stone-800">Hi Berbagi</p>
              </div>
              <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 text-center">
                <Search className="w-8 h-8 mx-auto mb-2 text-primary" />
                <p className="text-sm font-bold text-stone-800">Hi Mutaba'ah</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-amber-600" />
                <p className="text-sm font-bold text-stone-800">Hi Muhasabah</p>
              </div>
            </div>
            <p className="text-sm text-stone-500">
              Program-program ini tersedia gratis di dashboard setelah {fullSalutation} terdaftar.
            </p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center pb-16">
        <div className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-8 sm:p-12">
          <h3 className="text-2xl font-black text-slate-900 mb-4">
            Bingung Memilih Program?
          </h3>
          <p className="text-slate-600 mb-2 max-w-xl mx-auto">
            Konsultasikan dengan tim Hi AQLI untuk menentukan program yang paling sesuai dengan target dan kemampuan {fullSalutation}.
          </p>
          <p className="text-xs font-bold text-[#800000] mb-6">
            Simpan nomor Admin Hi AQLI ({ADMIN_WHATSAPP_LOCAL}) terlebih dahulu agar chat konsultasi &amp; pengingat berjalan lancar.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild variant="outline" className="border-slate-300 hover:bg-slate-50">
              <Link
                href={getAdminWhatsappUrl("Assalamu'alaikum Admin Hi AQLI, saya ingin berkonsultasi mengenai pilihan program belajar 🌸")}
                target="_blank"
              >
                <Users className="w-4 h-4 mr-2" />
                Konsultasi via WhatsApp ({ADMIN_WHATSAPP_LOCAL})
              </Link>
            </Button>
            <Button asChild className="bg-[#800000] hover:bg-[#800000]/90 text-white">
              <Link href="/">
                <ArrowRight className="w-4 h-4 mr-2" />
                Kembali ke Beranda
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
