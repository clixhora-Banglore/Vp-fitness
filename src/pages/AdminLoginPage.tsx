import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Backdrop } from '../components/Backdrop';
import { STUDIO_INFO } from '../data/studioData';
import { navigateTo, ROUTES } from '../lib/router';
import { isDashboardUrlError, isSupabaseConfigured, supabase } from '../lib/supabase';

interface AdminCheckResult {
  authorized: boolean;
  errorMessage?: string;
}

async function verifyAdminProfile(userId: string): Promise<AdminCheckResult> {
  if (!supabase) {
    return { authorized: false, errorMessage: 'Supabase client is not configured.' };
  }

  const { data: profile, error } = await supabase
    .from('admin_profiles')
    .select('user_id, full_name, role')
    .eq('user_id', userId)
    .in('role', ['super_admin', 'admin'])
    .maybeSingle();

  if (error) {
    // PostgREST PGRST205 / 42P01 = table does not exist yet
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return {
        authorized: false,
        errorMessage:
          'Database table "admin_profiles" was not found. Please run supabase/schema.sql in your Supabase SQL Editor and link your admin user UUID.',
      };
    }
    return {
      authorized: false,
      errorMessage: `Unable to verify admin permissions: ${error.message}`,
    };
  }

  if (!profile) {
    return {
      authorized: false,
      errorMessage:
        'Your account signed in successfully, but it does not have an admin role in public.admin_profiles yet.',
    };
  }

  return { authorized: true };
}

function formatAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Network error: Unable to reach the Supabase Auth server. Check that VITE_SUPABASE_URL uses your Project API URL (https://<project-ref>.supabase.co) and that you are connected to the internet.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please verify your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your admin email is not confirmed yet. Confirm the user in Supabase Dashboard → Authentication → Users.';
  }
  return message || 'Unable to sign in.';
}

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const checkExisting = async () => {
      if (!supabase) {
        setCheckingSession(false);
        return;
      }
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          const check = await verifyAdminProfile(data.session.user.id);
          if (check.authorized) {
            navigateTo(ROUTES.adminDashboard);
            return;
          }
        }
      } catch {
        // Ignore silent session check failures and let user sign in manually
      }
      setCheckingSession(false);
    };
    void checkExisting();
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (isDashboardUrlError) {
      setError(
        'VITE_SUPABASE_URL is set to the Supabase Dashboard URL instead of the Project API URL (https://<project-ref>.supabase.co). Update .env and restart the dev server.'
      );
      return;
    }

    if (!supabase) {
      setError(
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are missing or invalid.'
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        throw signInError;
      }

      if (!data.session || !data.user) {
        throw new Error('Authentication succeeded without a valid session.');
      }

      // Verify admin role directly via Supabase Auth + RLS policy on admin_profiles
      const check = await verifyAdminProfile(data.user.id);
      if (!check.authorized) {
        await supabase.auth.signOut();
        setError(check.errorMessage || 'This account is not authorized as an administrator.');
        return;
      }

      navigateTo(ROUTES.adminDashboard);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/admin/login` }
      );
      if (resetError) throw resetError;
      setMessage('Password reset instructions have been sent to your admin email.');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-5 overflow-x-hidden">
      <Backdrop />

      <div className="w-full max-w-md flex flex-col gap-5">
        <a
          href={ROUTES.home}
          onClick={(e) => {
            e.preventDefault();
            navigateTo(ROUTES.home);
          }}
          className="inline-flex self-start items-center gap-2 rounded-full bg-white/90 hover:bg-primary hover:text-on-primary text-on-surface border border-outline/20 px-4 py-2 font-label text-label-sm shadow-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Website</span>
        </a>

        <div className="rounded-2xl glass-card shadow-lg p-7 sm:p-9 flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-3">
            <img
              src="/images/logo.png"
              alt={STUDIO_INFO.name}
              className="h-12 w-auto object-contain mix-blend-multiply"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent text-on-accent px-3 py-1 font-label text-[11px] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Portal</span>
            </span>
            <h1 className="font-headline text-[24px] font-bold text-on-surface">
              {mode === 'login' ? 'Sign In to Admin Dashboard' : 'Reset Admin Password'}
            </h1>
            <p className="font-body text-[13px] text-on-surface-variant">
              Authorized administrators only. Public registration is disabled.
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-[12px] text-amber-900">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {isDashboardUrlError
                  ? 'VITE_SUPABASE_URL points to the Supabase Dashboard URL. Replace it with https://<project-ref>.supabase.co and restart Vite.'
                  : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file to enable admin login.'}
              </span>
            </div>
          )}

          {checkingSession ? (
            <div className="py-8 flex items-center justify-center gap-2 text-on-surface-variant text-[14px]">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>Checking session…</span>
            </div>
          ) : mode === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-email" className="font-label text-label-sm text-on-surface">
                  Admin Email
                </label>
                <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary">
                  <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-password"
                  className="font-label text-label-sm text-on-surface"
                >
                  Password
                </label>
                <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary">
                  <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13px] text-red-700 leading-relaxed">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-lg bg-surface-container/70 px-3.5 py-2.5 text-[13px] text-on-surface">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-6 py-3.5 font-label text-label-lg transition-colors disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError(null);
                  setMessage(null);
                }}
                className="text-[13px] font-semibold text-primary hover:underline text-center"
              >
                Forgot password?
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reset-email" className="font-label text-label-sm text-on-surface">
                  Admin Email
                </label>
                <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary">
                  <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13px] text-red-700 leading-relaxed">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-lg bg-surface-container/70 px-3.5 py-2.5 text-[13px] text-on-surface">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-6 py-3.5 font-label text-label-lg transition-colors disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send Reset Link</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setMessage(null);
                }}
                className="text-[13px] font-semibold text-primary hover:underline text-center"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
