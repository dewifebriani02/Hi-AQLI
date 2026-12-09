import { NextRequest, NextResponse } from 'next/server';
import { readFile, stat } from 'fs/promises';
import path from 'path';

/**
 * Menyajikan file yang diunggah saat aplikasi berjalan (lewat /api/upload).
 *
 * `next start` hanya menyajikan isi `public/` yang sudah ada ketika server
 * dinyalakan, sehingga unggahan baru (bukti donasi, gambar kampanye, lampiran
 * penyaluran) 404 sampai deploy/restart berikutnya. File yang sudah dikenal
 * Next tetap disajikan langsung dari `public/`; route ini hanya menangani sisanya.
 */
export const dynamic = 'force-dynamic';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// Selaras dengan ALLOWED_EXTENSIONS di /api/upload.
const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.heic': 'image/heic',
  '.pdf': 'application/pdf',
};

const SAFE_SEGMENT = /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const notFound = () => new NextResponse('Not found', { status: 404 });

  if (!segments?.length || segments.length > 3 || !segments.every((s) => SAFE_SEGMENT.test(s) && s !== '..')) {
    return notFound();
  }
  const fullPath = path.resolve(UPLOAD_DIR, ...segments);
  if (!fullPath.startsWith(UPLOAD_DIR + path.sep)) return notFound();

  const type = MIME[path.extname(fullPath).toLowerCase()];
  if (!type) return notFound();

  try {
    const info = await stat(fullPath);
    if (!info.isFile()) return notFound();
    const body = await readFile(fullPath);
    return new NextResponse(new Uint8Array(body), {
      headers: {
        'Content-Type': type,
        'Content-Length': String(info.size),
        // Nama file unggahan unik (timestamp + acak) dan tidak pernah ditimpa.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return notFound();
  }
}
