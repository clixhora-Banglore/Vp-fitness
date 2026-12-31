import { createClient } from '@supabase/supabase-js';

interface ServerlessRequest {
  method?: string;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (data: Record<string, unknown>) => void;
  setHeader: (name: string, value: string) => void;
}

const PRIVATE_BUCKET = 'zumba-demo-videos';
const THUMBNAIL_SIGNED_URL_TTL = 900; // 15 minutes

/**
 * Public read-only endpoint returning ONLY the active demo video's metadata
 * and a short-lived signed URL for its THUMBNAIL image.
 *
 * Security guarantees:
 * - Never exposes SUPABASE_SERVICE_ROLE_KEY.
 * - Never returns `storage_path` or any MP4 signed URL.
 * - Bucket `zumba-demo-videos` remains strictly PRIVATE.
 */
export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    res.status(200).json({
      ok: true,
      configured: false,
      preview: null,
    });
    return;
  }

  try {
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Fetch ONLY the active video record — explicitly omitting storage_path
    const { data: activeVideo, error } = await supabase
      .from('demo_videos')
      .select('id, title, description, thumbnail_path, duration_seconds, updated_at, is_active')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!activeVideo) {
      res.status(200).json({
        ok: true,
        configured: true,
        preview: null,
      });
      return;
    }

    let thumbnailUrl: string | null = null;
    const rawThumbPath = (activeVideo.thumbnail_path ?? '').trim();

    // Defensive check: never sign an MP4 path through the public preview endpoint
    if (
      rawThumbPath &&
      !rawThumbPath.toLowerCase().endsWith('.mp4') &&
      !rawThumbPath.startsWith('videos/')
    ) {
      const { data: signedData, error: signErr } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .createSignedUrl(rawThumbPath, THUMBNAIL_SIGNED_URL_TTL);

      if (!signErr && signedData?.signedUrl) {
        thumbnailUrl = signedData.signedUrl;
      }
    }

    res.status(200).json({
      ok: true,
      configured: true,
      expiresInSeconds: THUMBNAIL_SIGNED_URL_TTL,
      preview: {
        id: activeVideo.id,
        title: activeVideo.title,
        description: activeVideo.description,
        durationSeconds: activeVideo.duration_seconds,
        updatedAt: activeVideo.updated_at,
        thumbnailUrl,
      },
    });
  } catch (err) {
    console.error('public-demo-preview error:', err);
    res.status(500).json({
      ok: false,
      error: 'Unable to load active demo preview.',
    });
  }
}

