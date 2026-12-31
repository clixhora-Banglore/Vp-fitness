import { requireAdmin } from '../_lib/auth';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http';
import { parseJsonBody } from '../_lib/http';
import { getSupabaseAdmin, PRIVATE_VIDEO_BUCKET } from '../_lib/supabaseAdmin';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  const admin = await requireAdmin(req);
  if (!admin) {
    res.status(401).json({ ok: false, error: 'Unauthorized: admin access required.' });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ ok: false, error: 'Database is not configured.' });
    return;
  }

  try {
    // GET: list all videos with short-lived preview/thumbnail signed URLs
    if (req.method === 'GET') {
      const { data: videos, error } = await supabase
        .from('demo_videos')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const enriched = await Promise.all(
        (videos ?? []).map(async (video) => {
          const { data: signedVideo } = await supabase.storage
            .from(PRIVATE_VIDEO_BUCKET)
            .createSignedUrl(video.storage_path, 900);

          let thumbnailUrl: string | null = null;
          if (video.thumbnail_path) {
            const { data: signedThumb } = await supabase.storage
              .from(PRIVATE_VIDEO_BUCKET)
              .createSignedUrl(video.thumbnail_path, 900);
            thumbnailUrl = signedThumb?.signedUrl ?? null;
          }

          return {
            ...video,
            previewUrl: signedVideo?.signedUrl ?? null,
            thumbnailUrl,
          };
        })
      );

      res.status(200).json({ ok: true, videos: enriched });
      return;
    }

    // POST: either generate signed upload URL OR register uploaded video metadata
    if (req.method === 'POST') {
      const body = parseJsonBody<{
        action?: 'create-upload-url' | 'register';
        filename?: string;
        folder?: 'videos' | 'thumbnails';
        title?: string;
        description?: string;
        storagePath?: string;
        thumbnailPath?: string | null;
        durationSeconds?: number | null;
        fileSizeBytes?: number | null;
        setActive?: boolean;
      }>(req.body);

      if (body.action === 'create-upload-url') {
        const rawName = (body.filename ?? 'upload.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
        const folder = body.folder === 'thumbnails' ? 'thumbnails' : 'videos';
        const storagePath = `${folder}/${Date.now()}_${rawName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from(PRIVATE_VIDEO_BUCKET)
          .createSignedUploadUrl(storagePath);

        if (uploadError || !uploadData) {
          throw new Error(uploadError?.message || 'Unable to create signed upload URL.');
        }

        res.status(200).json({
          ok: true,
          path: uploadData.path,
          token: uploadData.token,
          signedUrl: uploadData.signedUrl,
        });
        return;
      }

      if (body.action === 'register') {
        const title = (body.title ?? '').trim();
        const description = (body.description ?? '').trim();
        const storagePath = (body.storagePath ?? '').trim();

        if (!title || !storagePath) {
          res.status(400).json({ ok: false, error: 'Title and storagePath are required.' });
          return;
        }

        const shouldActivate = body.setActive !== false;
        if (shouldActivate) {
          // Ensure only ONE video is active at a time
          await supabase.from('demo_videos').update({ is_active: false }).eq('is_active', true);
        }

        const { data: created, error: insertError } = await supabase
          .from('demo_videos')
          .insert({
            title,
            description,
            storage_path: storagePath,
            thumbnail_path: body.thumbnailPath ?? null,
            duration_seconds: body.durationSeconds ?? null,
            file_size_bytes: body.fileSizeBytes ?? null,
            is_active: shouldActivate,
          })
          .select('*')
          .single();

        if (insertError) throw insertError;

        res.status(201).json({ ok: true, video: created });
        return;
      }

      res.status(400).json({ ok: false, error: 'Invalid action.' });
      return;
    }

    // PATCH: update title/description or promote video as active
    if (req.method === 'PATCH') {
      const body = parseJsonBody<{
        id?: string;
        title?: string;
        description?: string;
        setActive?: boolean;
        thumbnailPath?: string | null;
      }>(req.body);

      const id = (body.id ?? '').trim();
      if (!id) {
        res.status(400).json({ ok: false, error: 'Video id is required.' });
        return;
      }

      if (body.setActive) {
        await supabase.from('demo_videos').update({ is_active: false }).eq('is_active', true);
      }

      const updates: Record<string, unknown> = {};
      if (typeof body.title === 'string') updates.title = body.title.trim();
      if (typeof body.description === 'string') updates.description = body.description.trim();
      if (body.setActive === true) updates.is_active = true;
      if (body.setActive === false) updates.is_active = false;
      if (body.thumbnailPath !== undefined) updates.thumbnail_path = body.thumbnailPath;

      const { data: updated, error } = await supabase
        .from('demo_videos')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;

      res.status(200).json({ ok: true, video: updated });
      return;
    }

    // DELETE: remove DB record and delete objects from private bucket
    if (req.method === 'DELETE') {
      const body = parseJsonBody<{ id?: string }>(req.body);
      const id = (body.id ?? (typeof req.query?.id === 'string' ? req.query.id : '')).trim();

      if (!id) {
        res.status(400).json({ ok: false, error: 'Video id is required.' });
        return;
      }

      const { data: existing } = await supabase
        .from('demo_videos')
        .select('storage_path, thumbnail_path')
        .eq('id', id)
        .maybeSingle();

      if (existing) {
        const pathsToDelete = [existing.storage_path];
        if (existing.thumbnail_path) pathsToDelete.push(existing.thumbnail_path);
        await supabase.storage.from(PRIVATE_VIDEO_BUCKET).remove(pathsToDelete);
      }

      const { error } = await supabase.from('demo_videos').delete().eq('id', id);
      if (error) throw error;

      res.status(200).json({ ok: true });
      return;
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('admin videos error:', err);
    res.status(500).json({ ok: false, error: 'Video management operation failed.' });
  }
}

