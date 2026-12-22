import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LayoutShell } from '@/components/doa-dzikir/layout-shell';

export const metadata: Metadata = {
  title: 'Hi Doa',
  description: 'Doa harian dari Al-Qur\'an dan sunnah yang shahih, lengkap dengan arti per kata.',
};

export default function DoaLayout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
