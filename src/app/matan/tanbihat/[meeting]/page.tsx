import { notFound } from 'next/navigation';
import { TANBIHAT_MEETINGS } from '@/lib/tanbihat/data';
import { TanbihatLesson } from '@/components/tanbihat/lesson';

export default async function MeetingPage({ params }: { params: Promise<{ meeting: string }> }) {
  const { meeting } = await params;
  const found = TANBIHAT_MEETINGS.find((m) => String(m.number) === meeting);
  if (!found) notFound();
  return (
    <TanbihatLesson
      meeting={meeting}
      meetingTitle={found.title}
      arabicTitle={found.arabicTitle}
    />
  );
}
