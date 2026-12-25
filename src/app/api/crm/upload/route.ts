import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabaseAdmin';
import { requireCrmAuth } from '../../../../lib/crmAuth';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB direct-to-Supabase limit
const BUCKET = 'property-media';

export async function POST(request: Request) {
  const auth = await requireCrmAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const contentType = String(body.contentType || '').toLowerCase();
    const folder = String(body.folder || 'properties').replace(/[^a-z0-9-_]/gi, '');
    const fileName = String(body.fileName || 'file');
    const fileSize = Number(body.fileSize || 0);

    const ext = ALLOWED_MIME_TYPES[contentType];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload JPG, PNG, WebP, or PDF.' },
        { status: 400 },
      );
    }

    if (fileSize > MAX_BYTES) {
      return NextResponse.json(
        { error: 'File exceeds the 20 MB upload limit.' },
        { status: 400 },
      );
    }

    const baseName = fileName
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48) || 'asset';

    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${baseName}.${ext}`;

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUploadUrl(path);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        {
          error: error?.message?.includes('Bucket')
            ? 'Storage bucket "property-media" not found. Run supabase/schema.sql in Supabase SQL Editor.'
            : error?.message || 'Could not create signed upload URL.',
        },
        { status: 500 },
      );
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path,
      publicUrl: pub.publicUrl,
      contentType,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload preparation failed.' },
      { status: 500 },
    );
  }
}
