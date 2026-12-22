import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LayoutShell } from '@/components/doa-dzikir/layout-shell';

export const metadata: Metadata = {
  title: 'Hafalanku · Hi Doa & Hi Dzikir',
  description: 'Hafalkan doa dan dzikir shahih dengan metode Tikrar serta jaga dengan murajaah.',
};

export default function HafalanLayout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
