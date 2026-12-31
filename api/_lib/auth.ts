import { getHeader, type ServerlessRequest } from './http';
import { getSupabaseAdmin } from './supabaseAdmin';

export interface VerifiedAdmin {
  userId: string;
  email: string;
  fullName: string;
  role: string;
}

/**
 * Verifies the Bearer JWT via Supabase Auth and ensures the user has
 * an active record in `public.admin_profiles` with role admin/super_admin.
 */
export async function requireAdmin(req: ServerlessRequest): Promise<VerifiedAdmin | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const authHeader = getHeader(req, 'authorization');
  if (!authHeader.startsWith('Bearer ')) return null;

  const jwt = authHeader.slice(7).trim();
  if (!jwt) return null;

  const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
  if (userError || !userData?.user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('admin_profiles')
    .select('user_id, full_name, role')
    .eq('user_id', userData.user.id)
    .in('role', ['super_admin', 'admin'])
    .maybeSingle();

  if (profileError || !profile) return null;

  return {
    userId: userData.user.id,
    email: userData.user.email ?? '',
    fullName: profile.full_name,
    role: profile.role,
  };
}

