import { notFound } from 'next/navigation';
import { DZIKIR_SESI, getSesi } from '@/lib/doa-dzikir';
import { DzikirReader } from '@/components/doa-dzikir/dzikir-reader';

export function generateStaticParams() {
  return DZIKIR_SESI.map((s) => ({ sesi: s.id }));
}

export default async function SesiPage({ params }: { params: Promise<{ sesi: string }> }) {
  const { sesi } = await params;
  const selected = getSesi(sesi);
  if (!selected) notFound();
  return <DzikirReader sesi={selected} />;
}
