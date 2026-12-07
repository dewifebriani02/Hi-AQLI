import { NextResponse } from 'next/server';
import {
  ADMIN_WHATSAPP_E164,
  ADMIN_WHATSAPP_LOCAL,
  ADMIN_WHATSAPP_NAME,
} from '@/lib/whatsapp';

export async function GET() {
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${ADMIN_WHATSAPP_NAME}`,
    'N:Hi AQLI;Admin;;;',
    'ORG:Hi AQLI',
    `TEL;TYPE=CELL,VOICE,WHATSAPP:+${ADMIN_WHATSAPP_E164}`,
    'URL:https://hiaqli.pro',
    `NOTE:Nomor Resmi WhatsApp Admin & Pengingat Belajar Hi AQLI (${ADMIN_WHATSAPP_LOCAL})`,
    'END:VCARD',
    '',
  ].join('\r\n');

  return new NextResponse(vcard, {
    status: 200,
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': 'attachment; filename="Admin-Hi-AQLI.vcf"',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
