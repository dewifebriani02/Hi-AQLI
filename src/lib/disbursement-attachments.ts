/**
 * Lampiran penyaluran Hi Berbagi (kolom jsonb `campaign_disbursements.attachments`).
 */
export type AttachmentKind = 'bukti' | 'dokumentasi';

export interface DisbursementAttachment {
  url: string;
  kind: AttachmentKind;
  name?: string;
}

export const ATTACHMENT_LABEL: Record<AttachmentKind, string> = {
  bukti: 'Bukti Transfer',
  dokumentasi: 'Dokumentasi',
};

/** Baca kolom attachments dengan aman (bisa null, string JSON, atau array). */
export function parseAttachments(raw: unknown): DisbursementAttachment[] {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.filter(
    (a): a is DisbursementAttachment =>
      !!a && typeof a.url === 'string' && (a.kind === 'bukti' || a.kind === 'dokumentasi')
  );
}

export const isPdf = (url: string) => /\.pdf($|\?)/i.test(url);
