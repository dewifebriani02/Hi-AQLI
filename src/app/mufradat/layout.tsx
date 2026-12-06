import type { ReactNode } from 'react';
import { MufradatAccessPing } from '@/components/mufradat/access-ping';

export default function MufradatLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <MufradatAccessPing />
    </>
  );
}
