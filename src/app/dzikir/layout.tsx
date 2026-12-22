import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LayoutShell } from '@/components/doa-dzikir/layout-shell';

export const metadata: Metadata = {
  title: 'Hi Dzikir',
  description: 'Dzikir harian dari Al-Qur\'an dan sunnah yang shahih, lengkap dengan arti per kata dan penghitung.',
};

export default function DzikirLayout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
