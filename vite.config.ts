import { createClient } from '@supabase/supabase-js';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Local dev middleware for GET /api/public-demo-preview so localhost:5173
 * behaves identically to Vercel production.
 *
 * Security: SUPABASE_SERVICE_ROLE_KEY is read strictly in Node (never bundled).
 * Only returns active video metadata and a 15-min signed THUMBNAIL URL.
 */
function localPublicDemoPreviewPlugin(mode: string): Plugin {
  return {
    name: 'local-public-demo-preview',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      server.middlewares.use('/api/public-demo-preview', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store, max-age=0');

        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
        const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !serviceRoleKey) {
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, configured: false, preview: null }));
          return;
        }

        try {
          const supabase = createClient(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });

          const { data: activeVideo, error } = await supabase
            .from('demo_videos')
            .select('id, title, description, thumbnail_path, duration_seconds, updated_at, is_active')
            .eq('is_active', true)
            .maybeSingle();

          if (error) throw error;

          if (!activeVideo) {
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, configured: true, preview: null }));
            return;
          }

          let thumbnailUrl: string | null = null;
          const rawThumbPath = (activeVideo.thumbnail_path ?? '').trim();

          if (
            rawThumbPath &&
            !rawThumbPath.toLowerCase().endsWith('.mp4') &&
            !rawThumbPath.startsWith('videos/')
          ) {
            const { data: signedData } = await supabase.storage
              .from('zumba-demo-videos')
              .createSignedUrl(rawThumbPath, 900);
            thumbnailUrl = signedData?.signedUrl ?? null;
          }

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              configured: true,
              expiresInSeconds: 900,
              preview: {
                id: activeVideo.id,
                title: activeVideo.title,
                description: activeVideo.description,
                durationSeconds: activeVideo.duration_seconds,
                updatedAt: activeVideo.updated_at,
                thumbnailUrl,
              },
            })
          );
        } catch (err) {
          console.error('[vite public-demo-preview] error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: 'Unable to load active demo preview.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localPublicDemoPreviewPlugin(mode)],
  server: {
    port: 5173,
    open: false,
  },
}));
