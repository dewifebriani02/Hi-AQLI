import { Suspense } from 'react';
import { DoaLibrary } from '@/components/doa-dzikir/doa-library';

export default function DoaPage() {
  return (
    <Suspense fallback={null}>
      <DoaLibrary />
    </Suspense>
  );
}
