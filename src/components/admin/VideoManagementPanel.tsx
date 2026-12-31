import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Power,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const PRIVATE_BUCKET = 'zumba-demo-videos';
const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // 500 MB bucket cap
const MAX_THUMB_BYTES = 10 * 1024 * 1024; // 10 MB
const TUS_THRESHOLD_BYTES = 6 * 1024 * 1024; // Supabase recommends TUS above 6 MB
const TUS_CHUNK_BYTES = 6 * 1024 * 1024; // 6 MB exact chunk size required by Supabase TUS

export interface AdminDemoVideo {
  id: string;
  title: string;
  description: string;
  storage_path: string;
  thumbnail_path: string | null;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  previewUrl: string | null;
  thumbnailUrl: string | null;
}

interface VideoManagementPanelProps {
  onToast: (type: 'ok' | 'err', text: string) => void;
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileNameFromPath(storagePath: string): string {
  const base = storagePath.split('/').pop() ?? storagePath;
  return base.replace(/^\d+_/, '');
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function getStorageErrorMessage(status: number, rawText: string, fileSizeBytes?: number): string {
  let message = `Upload failed (HTTP ${status}).`;
  try {
    const parsed = JSON.parse(rawText) as { message?: string; error?: string };
    if (parsed.message || parsed.error) {
      message = parsed.message || parsed.error || message;
    }
  } catch {
    if (rawText && rawText.trim().length > 0 && rawText.trim().length < 280) {
      message = rawText.trim();
    }
  }

  const lower = message.toLowerCase();
  if (
    status === 413 ||
    lower.includes('exceeded the maximum allowed size') ||
    lower.includes('payload too large') ||
    lower.includes('file size')
  ) {
    const sizeInfo = fileSizeBytes
      ? ` Selected file size: ${(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB (${fileSizeBytes.toLocaleString()} bytes).`
      : '';
    return `Supabase rejected this upload: "${message}".${sizeInfo} Even when the bucket limit is set to 500 MB, Supabase enforces a project-wide Global File Size Limit (50 MB max on the Free plan). Increase it under Supabase Dashboard → Storage → Settings (Pro plan or higher), or compress the video below 50 MB before uploading.`;
  }

  if (lower.includes('bucket not found')) {
    return 'Private bucket "zumba-demo-videos" was not found. Run supabase/migrations/002_demo_videos_and_storage.sql in Supabase SQL Editor.';
  }

  if (lower.includes('row-level security')) {
    return 'Storage permission denied by RLS. Confirm your account has role admin/super_admin in public.admin_profiles and storage policy admins_manage_zumba_videos is active.';
  }

  return message;
}

function encodeTusMetadata(entries: Record<string, string>): string {
  return Object.entries(entries)
    .map(([key, value]) => `${key} ${btoa(unescape(encodeURIComponent(value)))}`)
    .join(',');
}

/**
 * Resumable TUS v1.0.0 upload directly to Supabase's dedicated storage host
 * using 6 MB chunks and the authenticated admin's Supabase JWT.
 */
async function uploadViaTusResumable(
  path: string,
  file: File,
  supabaseUrl: string,
  accessToken: string,
  onProgress: (pct: number) => void
): Promise<void> {
  const storageBaseUrl = supabaseUrl.includes('.supabase.co')
    ? supabaseUrl.replace('.supabase.co', '.storage.supabase.co')
    : supabaseUrl;
  const createUrl = `${storageBaseUrl}/storage/v1/upload/resumable`;

  // 1. Create resumable upload session
  const createRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Tus-Resumable': '1.0.0',
      'Upload-Length': String(file.size),
      'Upload-Metadata': encodeTusMetadata({
        bucketName: PRIVATE_BUCKET,
        objectName: path,
        contentType: file.type || 'video/mp4',
        cacheControl: '3600',
      }),
      'x-upsert': 'false',
    },
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(getStorageErrorMessage(createRes.status, errText, file.size));
  }

  const rawLocation = createRes.headers.get('location');
  if (!rawLocation) {
    throw new Error('Supabase TUS server did not return an upload Location URL.');
  }

  const uploadUrl = rawLocation.startsWith('http')
    ? rawLocation
    : new URL(rawLocation, storageBaseUrl).toString();

  // 2. Upload file in 6 MB chunks sequentially with retry support
  let offset = 0;
  while (offset < file.size) {
    const chunkEnd = Math.min(offset + TUS_CHUNK_BYTES, file.size);
    const chunk = file.slice(offset, chunkEnd);

    let attempt = 0;
    let uploaded = false;
    while (!uploaded && attempt < 3) {
      attempt += 1;
      try {
        const patchRes = await fetch(uploadUrl, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Tus-Resumable': '1.0.0',
            'Upload-Offset': String(offset),
            'Content-Type': 'application/offset+octet-stream',
          },
          body: chunk,
        });

        if (!patchRes.ok) {
          const errText = await patchRes.text();
          throw new Error(getStorageErrorMessage(patchRes.status, errText, file.size));
        }

        const nextOffsetHeader = patchRes.headers.get('upload-offset');
        offset = nextOffsetHeader ? Number(nextOffsetHeader) : chunkEnd;
        onProgress(Math.min(100, Math.round((offset / file.size) * 100)));
        uploaded = true;
      } catch (err) {
        if (attempt >= 3) throw err;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
}

/**
 * Direct authenticated upload to Supabase Storage.
 * - Uses TUS resumable chunked uploads for files > 6 MB (recommended by Supabase).
 * - Uses standard XHR POST with progress for smaller files (thumbnails, short clips).
 */
async function uploadFileWithProgress(
  path: string,
  file: File,
  onProgress: (pct: number) => void
): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (sessionErr || !accessToken) {
    throw new Error('Your admin session expired. Please sign in again.');
  }

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string).trim().replace(/\/+$/, '');
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string).trim();

  if (file.size > TUS_THRESHOLD_BYTES) {
    await uploadViaTusResumable(path, file, supabaseUrl, accessToken, onProgress);
    return;
  }

  const encodedPath = path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const endpoint = `${supabaseUrl}/storage/v1/object/${PRIVATE_BUCKET}/${encodedPath}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('apikey', anonKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      reject(new Error(getStorageErrorMessage(xhr.status, xhr.responseText, file.size)));
    };

    xhr.onerror = () => {
      reject(new Error('Network error during upload. Check your connection and try again.'));
    };

    xhr.send(file);
  });
}

export function VideoManagementPanel({ onToast }: VideoManagementPanelProps) {
  const [videos, setVideos] = useState<AdminDemoVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Upload / Replace modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<AdminDemoVideo | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null);
  const [uploadThumbFile, setUploadThumbFile] = useState<File | null>(null);
  const [uploadSetActive, setUploadSetActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Edit / Preview / Thumbnail modals
  const [previewVideo, setPreviewVideo] = useState<AdminDemoVideo | null>(null);
  const [editingVideo, setEditingVideo] = useState<AdminDemoVideo | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [thumbBusyId, setThumbBusyId] = useState<string | null>(null);

  const loadVideos = useCallback(async () => {
    if (!supabase) {
      setLoadError('Supabase client is not configured.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const { data, error } = await supabase
        .from('demo_videos')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === 'PGRST205' || error.code === '42P01') {
          throw new Error(
            'Table "public.demo_videos" was not found. Please run supabase/migrations/002_demo_videos_and_storage.sql in your Supabase SQL Editor.'
          );
        }
        throw error;
      }

      const enriched: AdminDemoVideo[] = await Promise.all(
        (data ?? []).map(async (row) => {
          const { data: videoSigned } = await supabase!.storage
            .from(PRIVATE_BUCKET)
            .createSignedUrl(row.storage_path, 900);

          let thumbnailUrl: string | null = null;
          if (row.thumbnail_path) {
            const { data: thumbSigned } = await supabase!.storage
              .from(PRIVATE_BUCKET)
              .createSignedUrl(row.thumbnail_path, 900);
            thumbnailUrl = thumbSigned?.signedUrl ?? null;
          }

          return {
            ...row,
            previewUrl: videoSigned?.signedUrl ?? null,
            thumbnailUrl,
          };
        })
      );

      setVideos(enriched);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load demo videos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);

  const openNewUploadModal = () => {
    setReplaceTarget(null);
    setUploadTitle('');
    setUploadDesc('');
    setUploadVideoFile(null);
    setUploadThumbFile(null);
    setUploadSetActive(true);
    setUploadProgress(0);
    setUploadStage(null);
    setUploadError(null);
    setUploadModalOpen(true);
  };

  const openReplaceModal = (video: AdminDemoVideo) => {
    setReplaceTarget(video);
    setUploadTitle(video.title);
    setUploadDesc(video.description);
    setUploadVideoFile(null);
    setUploadThumbFile(null);
    setUploadSetActive(video.is_active);
    setUploadProgress(0);
    setUploadStage(null);
    setUploadError(null);
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setUploadError(null);

    const trimmedTitle = uploadTitle.trim();
    if (!trimmedTitle) {
      setUploadError('Please enter a video title.');
      return;
    }

    if (!uploadVideoFile) {
      setUploadError('Please select an MP4 video file.');
      return;
    }

    const isMp4 =
      uploadVideoFile.type === 'video/mp4' || uploadVideoFile.name.toLowerCase().endsWith('.mp4');
    if (!isMp4) {
      setUploadError('Only MP4 video files are supported.');
      return;
    }

    if (uploadVideoFile.size > MAX_VIDEO_BYTES) {
      setUploadError('Video file exceeds the 500 MB maximum limit.');
      return;
    }

    if (uploadThumbFile && uploadThumbFile.size > MAX_THUMB_BYTES) {
      setUploadError('Thumbnail image exceeds the 10 MB maximum limit.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const safeName = sanitizeFileName(uploadVideoFile.name);
      const videoStoragePath = `videos/${Date.now()}_${safeName}`;

      setUploadStage('Uploading MP4 to private storage…');
      await uploadFileWithProgress(videoStoragePath, uploadVideoFile, (pct) => {
        setUploadProgress(pct);
      });

      let thumbStoragePath: string | null = replaceTarget?.thumbnail_path ?? null;
      if (uploadThumbFile) {
        setUploadStage('Uploading custom thumbnail…');
        const safeThumb = sanitizeFileName(uploadThumbFile.name);
        const newThumbPath = `thumbnails/${Date.now()}_${safeThumb}`;
        await uploadFileWithProgress(newThumbPath, uploadThumbFile, () => {});
        thumbStoragePath = newThumbPath;
      }

      setUploadStage('Saving metadata to database…');

      if (uploadSetActive) {
        // Deactivate any previously active video first (enforces single active video)
        await supabase.from('demo_videos').update({ is_active: false }).eq('is_active', true);
      }

      if (replaceTarget) {
        const oldVideoPath = replaceTarget.storage_path;
        const oldThumbPath =
          uploadThumbFile && replaceTarget.thumbnail_path ? replaceTarget.thumbnail_path : null;

        const { error: updateErr } = await supabase
          .from('demo_videos')
          .update({
            title: trimmedTitle,
            description: uploadDesc.trim(),
            storage_path: videoStoragePath,
            thumbnail_path: thumbStoragePath,
            file_size_bytes: uploadVideoFile.size,
            is_active: uploadSetActive,
          })
          .eq('id', replaceTarget.id);

        if (updateErr) throw updateErr;

        // Clean up replaced storage files
        const toRemove = [oldVideoPath];
        if (oldThumbPath) toRemove.push(oldThumbPath);
        await supabase.storage.from(PRIVATE_BUCKET).remove(toRemove);

        onToast('ok', 'Video replaced and saved in private storage!');
      } else {
        const { error: insertErr } = await supabase.from('demo_videos').insert({
          title: trimmedTitle,
          description: uploadDesc.trim(),
          storage_path: videoStoragePath,
          thumbnail_path: thumbStoragePath,
          file_size_bytes: uploadVideoFile.size,
          is_active: uploadSetActive,
        });

        if (insertErr) throw insertErr;
        onToast('ok', 'Video uploaded to private storage successfully!');
      }

      setUploadModalOpen(false);
      await loadVideos();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadStage(null);
    }
  };

  const handleToggleActive = async (video: AdminDemoVideo, nextActive: boolean) => {
    if (!supabase) return;
    try {
      if (nextActive) {
        await supabase.from('demo_videos').update({ is_active: false }).eq('is_active', true);
      }
      const { error } = await supabase
        .from('demo_videos')
        .update({ is_active: nextActive })
        .eq('id', video.id);

      if (error) throw error;
      onToast('ok', nextActive ? 'Video set as active ₹29 demo!' : 'Video deactivated.');
      await loadVideos();
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not update video status.');
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !editingVideo) return;
    try {
      const { error } = await supabase
        .from('demo_videos')
        .update({ title: editTitle.trim(), description: editDesc.trim() })
        .eq('id', editingVideo.id);
      if (error) throw error;
      onToast('ok', 'Video details updated.');
      setEditingVideo(null);
      await loadVideos();
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not update video.');
    }
  };

  const handleChangeThumbnail = async (video: AdminDemoVideo, file: File) => {
    if (!supabase) return;
    if (file.size > MAX_THUMB_BYTES) {
      onToast('err', 'Thumbnail exceeds 10 MB limit.');
      return;
    }

    setThumbBusyId(video.id);
    try {
      const newPath = `thumbnails/${Date.now()}_${sanitizeFileName(file.name)}`;
      await uploadFileWithProgress(newPath, file, () => {});
      const { error } = await supabase
        .from('demo_videos')
        .update({ thumbnail_path: newPath })
        .eq('id', video.id);
      if (error) throw error;

      if (video.thumbnail_path) {
        await supabase.storage.from(PRIVATE_BUCKET).remove([video.thumbnail_path]);
      }
      onToast('ok', 'Thumbnail updated.');
      await loadVideos();
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Thumbnail upload failed.');
    } finally {
      setThumbBusyId(null);
    }
  };

  const handleDelete = async (video: AdminDemoVideo) => {
    if (!supabase) return;
    const msg = video.is_active
      ? `WARNING: "${video.title}" is currently the ACTIVE ₹29 demo video! Deleting it will leave paying customers without an active video until you activate another one. Continue?`
      : `Delete "${video.title}" permanently from private storage?`;

    if (!window.confirm(msg)) return;

    try {
      const paths = [video.storage_path];
      if (video.thumbnail_path) paths.push(video.thumbnail_path);
      await supabase.storage.from(PRIVATE_BUCKET).remove(paths);

      const { error } = await supabase.from('demo_videos').delete().eq('id', video.id);
      if (error) throw error;

      onToast('ok', 'Video deleted from private storage.');
      await loadVideos();
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not delete video.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-on-surface-variant">
          Direct authenticated uploads to private bucket{' '}
          <code className="bg-white border border-outline/20 px-1.5 py-0.5 rounded text-[12px]">
            {PRIVATE_BUCKET}
          </code>
          . Only one video can be active for ₹29 demo customers at a time.
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadVideos()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-outline/20 px-3.5 py-2 text-[12px] font-semibold text-on-surface-variant hover:text-primary"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reload</span>
          </button>
          <button
            type="button"
            onClick={openNewUploadModal}
            className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-[13px] font-semibold shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Video</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-[13px] text-red-700">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white border border-outline/15 p-12 flex items-center justify-center gap-2 text-on-surface-variant text-[14px]">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span>Loading videos from private storage…</span>
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-2xl bg-white border border-outline/15 p-12 text-center flex flex-col items-center gap-3">
          <Film className="w-10 h-10 text-primary/60" />
          <h3 className="font-title text-title-lg">No demo videos uploaded yet</h3>
          <p className="text-[14px] text-on-surface-variant max-w-sm">
            Upload your first MP4 Zumba demo video (e.g. vp dance.mp4) to make it available to verified ₹29 customers.
          </p>
          <button
            type="button"
            onClick={openNewUploadModal}
            className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary text-white px-5 py-2.5 text-[13px] font-semibold"
          >
            <Upload className="w-4 h-4" />
            <span>Upload First Video</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {videos.map((v) => (
            <div
              key={v.id}
              className={`rounded-2xl bg-white border shadow-sm overflow-hidden flex flex-col ${
                v.is_active ? 'border-primary ring-2 ring-primary/20' : 'border-outline/15'
              }`}
            >
              <div className="aspect-video bg-glow-dark/90 relative overflow-hidden">
                {v.thumbnailUrl ? (
                  <img src={v.thumbnailUrl} alt={v.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/50">
                    <Film className="w-10 h-10" />
                  </div>
                )}
                <span
                  className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                    v.is_active
                      ? 'bg-accent text-on-accent'
                      : 'bg-white/90 text-on-surface-variant'
                  }`}
                >
                  {v.is_active ? 'Active Demo Video' : 'Inactive'}
                </span>
              </div>

              <div className="p-5 flex flex-col gap-3 flex-1">
                <div>
                  <h3 className="font-title text-title-md text-on-surface">{v.title}</h3>
                  <p className="text-[13px] text-on-surface-variant line-clamp-2 mt-1">
                    {v.description || 'No description'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-on-surface-variant bg-surface/60 rounded-xl p-3 border border-outline/10">
                  <span className="truncate">
                    <strong className="text-on-surface">File:</strong>{' '}
                    {getFileNameFromPath(v.storage_path)}
                  </span>
                  <span className="tabular-nums">
                    <strong className="text-on-surface">Size:</strong>{' '}
                    {formatBytes(v.file_size_bytes)}
                  </span>
                  <span className="col-span-2 tabular-nums">
                    <strong className="text-on-surface">Uploaded:</strong>{' '}
                    {new Date(v.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="mt-auto pt-3 border-t border-outline/10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(v)}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-container px-3 py-1.5 text-[12px] font-semibold text-primary"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openReplaceModal(v)}
                    className="inline-flex items-center gap-1 rounded-full border border-outline/20 px-3 py-1.5 text-[12px] font-semibold hover:border-primary"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Replace</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingVideo(v);
                      setEditTitle(v.title);
                      setEditDesc(v.description);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-outline/20 px-3 py-1.5 text-[12px] font-semibold hover:border-primary"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <label className="inline-flex items-center gap-1 rounded-full border border-outline/20 px-3 py-1.5 text-[12px] font-semibold cursor-pointer hover:border-primary">
                    {thumbBusyId === v.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>Thumbnail</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleChangeThumbnail(v, file);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleToggleActive(v, !v.is_active)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold ${
                      v.is_active
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-primary text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{v.is_active ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(v)}
                    className="ml-auto inline-flex items-center gap-1 rounded-full text-red-600 hover:bg-red-50 px-2.5 py-1.5 text-[12px] font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload / Replace Video Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleUploadSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg text-on-surface">
                {replaceTarget ? 'Replace Demo Video' : 'Upload Demo Video (MP4)'}
              </h3>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setUploadModalOpen(false)}
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-[12px]">Video Title *</label>
              <input
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="e.g. Full 45-Min Zumba Demo Session"
                className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-[12px]">Video Description</label>
              <textarea
                rows={3}
                value={uploadDesc}
                onChange={(e) => setUploadDesc(e.target.value)}
                placeholder="Describe what customers will experience…"
                className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <div className="flex flex-col gap-1 text-[12px]">
              <label className="font-semibold">MP4 Video File * (max 500 MB)</label>
              <input
                type="file"
                accept="video/mp4,.mp4"
                required
                disabled={uploading}
                onChange={(e) => setUploadVideoFile(e.target.files?.[0] ?? null)}
              />
              {uploadVideoFile && (
                <div className="rounded-lg bg-surface/70 border border-outline/15 px-3 py-2 text-[11px] flex flex-col gap-0.5 tabular-nums">
                  <span className="text-primary font-semibold">
                    Selected: {uploadVideoFile.name}
                  </span>
                  <span className="text-on-surface-variant">
                    Exact size:{' '}
                    <strong className="text-on-surface">
                      {(uploadVideoFile.size / (1024 * 1024)).toFixed(2)} MB
                    </strong>{' '}
                    ({uploadVideoFile.size.toLocaleString()} bytes)
                  </span>
                  {uploadVideoFile.size > 50 * 1024 * 1024 && (
                    <span className="text-amber-700 font-medium mt-0.5">
                      Note: Exceeds Supabase Free plan&apos;s 50 MB project-wide global limit. If upload fails with HTTP 413, compress below 50 MB or increase the global limit in Supabase Storage Settings.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1 text-[12px]">
              <label className="font-semibold">Custom Thumbnail (optional, max 10 MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(e) => setUploadThumbFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={uploadSetActive}
                disabled={uploading}
                onChange={(e) => setUploadSetActive(e.target.checked)}
              />
              <span>Set as active ₹29 demo video</span>
            </label>

            {uploading && (
              <div className="flex flex-col gap-1.5 rounded-xl bg-surface-container/60 border border-outline/15 p-3">
                <div className="flex items-center justify-between text-[12px] font-semibold text-on-surface">
                  <span>{uploadStage || 'Uploading…'}</span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[12px] text-red-700 leading-relaxed">
                {uploadError}
              </p>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white py-3 font-label text-label-sm disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading ({uploadProgress}%)…</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{replaceTarget ? 'Replace & Save Video' : 'Upload Video'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">Edit Video Details</h3>
              <button type="button" onClick={() => setEditingVideo(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
            />
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
            />
            <button
              type="submit"
              className="rounded-full bg-primary text-white py-2.5 font-label text-label-sm"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Preview Modal */}
      {previewVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-4 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md">{previewVideo.title}</h3>
              <button type="button" onClick={() => setPreviewVideo(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewVideo.previewUrl ? (
              <video
                controls
                playsInline
                src={previewVideo.previewUrl}
                poster={previewVideo.thumbnailUrl ?? undefined}
                className="w-full aspect-video rounded-xl bg-black"
              />
            ) : (
              <p className="py-10 text-center text-[13px] text-on-surface-variant">
                Signed preview URL unavailable. Check private bucket storage policies.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

