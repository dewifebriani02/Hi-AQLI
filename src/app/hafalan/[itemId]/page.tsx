import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { DZIKIR_ITEMS, getItem } from '@/lib/doa-dzikir';
import { HafalanRunner } from '@/components/doa-dzikir/hafalan-runner';

export function generateStaticParams() {
  return DZIKIR_ITEMS.map((item) => ({ itemId: item.id }));
}

export default async function HafalanItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  const item = getItem(itemId);
  if (!item) notFound();

  return (
    <Suspense fallback={null}>
      <HafalanRunner item={item} />
    </Suspense>
  );
}
