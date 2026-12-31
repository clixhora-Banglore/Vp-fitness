import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Film,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { downloadCsv } from '../components/admin/CsvExport';
import { STUDIO_INFO } from '../data/studioData';
import { navigateTo, ROUTES } from '../lib/router';
import { supabase } from '../lib/supabase';

type TabKey =
  | 'dashboard'
  | 'customers'
  | 'payments'
  | 'videos'
  | 'bookings'
  | 'reports'
  | 'settings';

interface CustomerRow {
  id: string;
  full_name: string;
  mobile_number: string;
  whatsapp_number: string;
  email: string;
  created_at: string;
}

interface PaymentRow {
  id: string;
  customer_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  payment_status: 'pending' | 'successful' | 'failed' | 'refunded';
  failure_reason?: string | null;
  created_at: string;
  verified_at: string | null;
}

interface VideoAccessRow {
  id: string;
  customer_id: string;
  payment_id: string;
  video_id: string | null;
  access_status: 'active' | 'revoked';
  granted_at: string;
  revoked_at: string | null;
}

interface BookingRow {
  id: string;
  customer_id: string;
  payment_id: string | null;
  preferred_date: string | null;
  preferred_slot: string | null;
  booking_status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  admin_notes: string;
  created_at: string;
}

interface DemoVideoRow {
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

interface OverviewResponse {
  ok: boolean;
  admin: { userId: string; email: string; fullName: string; role: string };
  stats: {
    totalCustomers: number;
    totalPayments: number;
    successfulPayments: number;
    failedPayments: number;
    pendingPayments: number;
    refundedPayments: number;
    totalRevenueInr: number;
    todaysRevenueInr: number;
    totalVideoUnlocks: number;
  };
  charts: {
    dailyRevenue: { date: string; amount: number }[];
    monthlyRevenue: { month: string; amount: number }[];
  };
  customers: CustomerRow[];
  payments: PaymentRow[];
  videoAccess: VideoAccessRow[];
  bookings: BookingRow[];
}

const SIDEBAR_ITEMS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'videos', label: 'Video Management', icon: Film },
  { key: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { key: 'settings', label: 'Settings', icon: Settings },
];

function statusBadge(status: string) {
  switch (status) {
    case 'successful':
    case 'active':
    case 'confirmed':
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'failed':
    case 'revoked':
    case 'cancelled':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'refunded':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function AdminDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [videos, setVideos] = useState<DemoVideoRow[]>([]);
  const [businessEmail, setBusinessEmail] = useState('');
  const [demoPriceInr, setDemoPriceInr] = useState(29);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerStatusFilter, setCustomerStatusFilter] = useState('all');
  const [customerDateFilter, setCustomerDateFilter] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(null);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  // Video upload / edit modals
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadVideoFile, setUploadVideoFile] = useState<File | null>(null);
  const [uploadThumbFile, setUploadThumbFile] = useState<File | null>(null);
  const [uploadSetActive, setUploadSetActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<DemoVideoRow | null>(null);
  const [editingVideo, setEditingVideo] = useState<DemoVideoRow | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchAll = useCallback(async (jwt: string) => {
    setLoadingData(true);
    try {
      const headers = { Authorization: `Bearer ${jwt}` };
      const [ovRes, vidRes, setRes] = await Promise.all([
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/videos', { headers }),
        fetch('/api/admin/settings', { headers }),
      ]);

      if (ovRes.status === 401) {
        navigateTo(ROUTES.adminLogin);
        return;
      }

      if (ovRes.ok) {
        setOverview((await ovRes.json()) as OverviewResponse);
      }
      if (vidRes.ok) {
        const vData = (await vidRes.json()) as { videos?: DemoVideoRow[] };
        setVideos(vData.videos ?? []);
      }
      if (setRes.ok) {
        const sData = (await setRes.json()) as {
          settings?: { business_email?: string; demo_price_inr?: number };
        };
        setBusinessEmail(sData.settings?.business_email ?? '');
        setDemoPriceInr(sData.settings?.demo_price_inr ?? 29);
      }
    } catch {
      showToast('err', 'Failed to refresh dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const verify = async () => {
      if (!supabase) {
        navigateTo(ROUTES.adminLogin);
        return;
      }
      const { data } = await supabase.auth.getSession();
      const jwt = data.session?.access_token ?? null;
      if (!jwt) {
        navigateTo(ROUTES.adminLogin);
        return;
      }
      setToken(jwt);
      setAuthChecking(false);
      await fetchAll(jwt);
    };
    void verify();
  }, [fetchAll]);

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    navigateTo(ROUTES.adminLogin);
  };

  // Lookup maps
  const customerMap = useMemo(() => {
    const map = new Map<string, CustomerRow>();
    for (const c of overview?.customers ?? []) map.set(c.id, c);
    return map;
  }, [overview]);

  const paymentByCustomerMap = useMemo(() => {
    const map = new Map<string, PaymentRow[]>();
    for (const p of overview?.payments ?? []) {
      const list = map.get(p.customer_id) ?? [];
      list.push(p);
      map.set(p.customer_id, list);
    }
    return map;
  }, [overview]);

  const accessByCustomerMap = useMemo(() => {
    const map = new Map<string, VideoAccessRow>();
    for (const a of overview?.videoAccess ?? []) {
      if (a.access_status === 'active') map.set(a.customer_id, a);
    }
    return map;
  }, [overview]);

  const paymentByIdMap = useMemo(() => {
    const map = new Map<string, PaymentRow>();
    for (const p of overview?.payments ?? []) map.set(p.id, p);
    return map;
  }, [overview]);

  // Filtered lists
  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return (overview?.customers ?? []).filter((c) => {
      const custPayments = paymentByCustomerMap.get(c.id) ?? [];
      const latestStatus = custPayments[0]?.payment_status ?? 'pending';
      if (customerStatusFilter !== 'all' && latestStatus !== customerStatusFilter) return false;
      if (customerDateFilter && !c.created_at.startsWith(customerDateFilter)) return false;
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.mobile_number.includes(q) ||
        c.whatsapp_number.includes(q)
      );
    });
  }, [overview, customerSearch, customerStatusFilter, customerDateFilter, paymentByCustomerMap]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return (overview?.payments ?? []).filter((p) => {
      if (paymentStatusFilter !== 'all' && p.payment_status !== paymentStatusFilter) return false;
      if (!q) return true;
      const c = customerMap.get(p.customer_id);
      return (
        p.razorpay_order_id.toLowerCase().includes(q) ||
        (p.razorpay_payment_id ?? '').toLowerCase().includes(q) ||
        (c?.full_name ?? '').toLowerCase().includes(q) ||
        (c?.email ?? '').toLowerCase().includes(q) ||
        (c?.mobile_number ?? '').includes(q)
      );
    });
  }, [overview, paymentSearch, paymentStatusFilter, customerMap]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return (overview?.bookings ?? []).filter((b) => {
      if (bookingStatusFilter !== 'all' && b.booking_status !== bookingStatusFilter) return false;
      if (!q) return true;
      const c = customerMap.get(b.customer_id);
      return (
        (c?.full_name ?? '').toLowerCase().includes(q) ||
        (c?.email ?? '').toLowerCase().includes(q) ||
        (c?.mobile_number ?? '').includes(q)
      );
    });
  }, [overview, bookingSearch, bookingStatusFilter, customerMap]);

  // Video upload via signed upload URL directly to PRIVATE bucket
  const handleUploadVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !supabase || !uploadVideoFile || !uploadTitle.trim()) return;

    if (!uploadVideoFile.name.toLowerCase().endsWith('.mp4')) {
      showToast('err', 'Please select an MP4 video file.');
      return;
    }

    setUploading(true);
    try {
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      // 1. Get signed upload URL for MP4
      const vUrlRes = await fetch('/api/admin/videos', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'create-upload-url',
          filename: uploadVideoFile.name,
          folder: 'videos',
        }),
      });
      const vUrlData = (await vUrlRes.json()) as {
        ok?: boolean;
        path?: string;
        token?: string;
        error?: string;
      };
      if (!vUrlRes.ok || !vUrlData.path || !vUrlData.token) {
        throw new Error(vUrlData.error || 'Could not initialize video upload.');
      }

      const { error: vUpErr } = await supabase.storage
        .from('zumba-demo-videos')
        .uploadToSignedUrl(vUrlData.path, vUrlData.token, uploadVideoFile, {
          contentType: 'video/mp4',
        });
      if (vUpErr) throw vUpErr;

      // 2. Optional thumbnail upload
      let thumbPath: string | null = null;
      if (uploadThumbFile) {
        const tUrlRes = await fetch('/api/admin/videos', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'create-upload-url',
            filename: uploadThumbFile.name,
            folder: 'thumbnails',
          }),
        });
        const tUrlData = (await tUrlRes.json()) as {
          ok?: boolean;
          path?: string;
          token?: string;
        };
        if (tUrlRes.ok && tUrlData.path && tUrlData.token) {
          const { error: tErr } = await supabase.storage
            .from('zumba-demo-videos')
            .uploadToSignedUrl(tUrlData.path, tUrlData.token, uploadThumbFile, {
              contentType: uploadThumbFile.type || 'image/jpeg',
            });
          if (!tErr) thumbPath = tUrlData.path;
        }
      }

      // 3. Register metadata in demo_videos
      const regRes = await fetch('/api/admin/videos', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'register',
          title: uploadTitle.trim(),
          description: uploadDesc.trim(),
          storagePath: vUrlData.path,
          thumbnailPath: thumbPath,
          fileSizeBytes: uploadVideoFile.size,
          setActive: uploadSetActive,
        }),
      });
      if (!regRes.ok) throw new Error('Failed to save video metadata.');

      showToast('ok', 'Video uploaded to private storage successfully!');
      setUploadModalOpen(false);
      setUploadTitle('');
      setUploadDesc('');
      setUploadVideoFile(null);
      setUploadThumbFile(null);
      await fetchAll(token);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSetActiveVideo = async (id: string) => {
    if (!token) return;
    const res = await fetch('/api/admin/videos', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, setActive: true }),
    });
    if (res.ok) {
      showToast('ok', 'Active ₹29 demo video updated!');
      await fetchAll(token);
    } else {
      showToast('err', 'Could not activate video.');
    }
  };

  const handleSaveVideoEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingVideo) return;
    const res = await fetch('/api/admin/videos', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingVideo.id, title: editTitle, description: editDesc }),
    });
    if (res.ok) {
      showToast('ok', 'Video details updated.');
      setEditingVideo(null);
      await fetchAll(token);
    } else {
      showToast('err', 'Could not update video.');
    }
  };

  const handleDeleteVideo = async (id: string) => {
    if (!token) return;
    if (!window.confirm('Delete this video permanently from private storage?')) return;
    const res = await fetch('/api/admin/videos', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      showToast('ok', 'Video deleted.');
      await fetchAll(token);
    } else {
      showToast('err', 'Could not delete video.');
    }
  };

  const handleUpdateBooking = async (
    id: string,
    updates: { bookingStatus?: BookingRow['booking_status']; adminNotes?: string }
  ) => {
    if (!token) return;
    const res = await fetch('/api/admin/bookings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates }),
    });
    if (res.ok) {
      showToast('ok', 'Booking updated.');
      setEditingNotesId(null);
      await fetchAll(token);
    } else {
      showToast('err', 'Failed to update booking.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessEmail, demoPriceInr: Number(demoPriceInr) || 29 }),
    });
    if (res.ok) {
      showToast('ok', 'Studio settings saved.');
    } else {
      showToast('err', 'Could not save settings.');
    }
  };

  const exportCustomersCsv = () => {
    downloadCsv(
      `vp-fitness-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Customer ID',
        'Full Name',
        'Mobile',
        'WhatsApp',
        'Email',
        'Registered At',
        'Payment Status',
        'Amount Paid (INR)',
        'Video Access',
      ],
      filteredCustomers.map((c) => {
        const ps = paymentByCustomerMap.get(c.id) ?? [];
        const latest = ps[0];
        const totalPaid = ps
          .filter((p) => p.payment_status === 'successful')
          .reduce((s, p) => s + p.amount, 0);
        return [
          c.id,
          c.full_name,
          c.mobile_number,
          c.whatsapp_number,
          c.email,
          c.created_at,
          latest?.payment_status ?? 'none',
          (totalPaid / 100).toFixed(2),
          accessByCustomerMap.has(c.id) ? 'Unlocked' : 'Locked',
        ];
      })
    );
  };

  const exportPaymentsCsv = () => {
    downloadCsv(
      `vp-fitness-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Transaction ID',
        'Customer Name',
        'Mobile',
        'Email',
        'Razorpay Payment ID',
        'Order ID',
        'Amount (INR)',
        'Payment Date',
        'Status',
      ],
      filteredPayments.map((p) => {
        const c = customerMap.get(p.customer_id);
        return [
          p.id,
          c?.full_name ?? '',
          c?.mobile_number ?? '',
          c?.email ?? '',
          p.razorpay_payment_id ?? '',
          p.razorpay_order_id,
          (p.amount / 100).toFixed(2),
          p.verified_at ?? p.created_at,
          p.payment_status,
        ];
      })
    );
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span>Verifying admin access…</span>
      </div>
    );
  }

  const stats = overview?.stats;
  const maxDaily = Math.max(1, ...(overview?.charts.dailyRevenue ?? []).map((d) => d.amount));

  return (
    <div className="min-h-screen flex bg-[#F4F8F2] text-on-surface">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[110] rounded-xl px-4 py-3 text-[13px] font-semibold shadow-lg border ${
            toast.type === 'ok'
              ? 'bg-primary text-white border-primary'
              : 'bg-red-600 text-white border-red-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-primary text-white flex flex-col justify-between transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 flex flex-col gap-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-white p-1.5">
                <img
                  src="/images/logo.png"
                  alt={STUDIO_INFO.name}
                  className="h-7 w-auto object-contain"
                />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-[14px] block">VP Fitness</span>
                <span className="text-[11px] text-accent">Admin Portal</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-white/80 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.key);
                    setSidebarOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-label text-[14px] text-left transition-colors ${
                    isActive
                      ? 'bg-accent text-on-accent font-semibold'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/15 flex flex-col gap-3">
          {overview?.admin && (
            <div className="text-[12px] text-white/80 truncate">
              <strong className="text-white block truncate">{overview.admin.fullName}</strong>
              {overview.admin.email}
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2.5 text-[13px] font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-outline/15 px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-outline/20 bg-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-headline text-[20px] sm:text-[24px] font-bold text-on-surface capitalize">
              {SIDEBAR_ITEMS.find((i) => i.key === activeTab)?.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => token && void fetchAll(token)}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline/20 px-3.5 py-2 text-[12px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </header>

        <main className="p-5 sm:p-8 flex-1 flex flex-col gap-6 max-w-7xl w-full mx-auto">
          {/* A. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Customers', value: stats?.totalCustomers ?? 0, icon: Users },
                  { label: 'Total Payments', value: stats?.totalPayments ?? 0, icon: CreditCard },
                  {
                    label: 'Successful Payments',
                    value: stats?.successfulPayments ?? 0,
                    icon: CheckCircle2,
                  },
                  { label: 'Failed Payments', value: stats?.failedPayments ?? 0, icon: XCircle },
                  { label: 'Pending Payments', value: stats?.pendingPayments ?? 0, icon: Clock },
                  {
                    label: 'Total Revenue',
                    value: `₹${(stats?.totalRevenueInr ?? 0).toFixed(0)}`,
                    icon: IndianRupee,
                  },
                  {
                    label: "Today's Revenue",
                    value: `₹${(stats?.todaysRevenueInr ?? 0).toFixed(0)}`,
                    icon: IndianRupee,
                  },
                  {
                    label: 'Total Video Unlocks',
                    value: stats?.totalVideoUnlocks ?? 0,
                    icon: Unlock,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-2xl bg-white border border-outline/15 shadow-sm p-5 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between text-on-surface-variant text-[12px] font-semibold">
                        <span>{card.label}</span>
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="font-display text-[28px] font-bold text-on-surface tabular-nums">
                        {card.value}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Daily Revenue Chart */}
              <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-6 flex flex-col gap-4">
                <h2 className="font-title text-title-lg text-on-surface">
                  Revenue — Last 14 Days (INR)
                </h2>
                <div className="h-52 flex items-end gap-2 pt-4">
                  {(overview?.charts.dailyRevenue ?? []).map((item) => {
                    const heightPct = Math.max(4, Math.round((item.amount / maxDaily) * 100));
                    return (
                      <div
                        key={item.date}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                      >
                        <span className="text-[10px] font-semibold text-on-surface-variant opacity-0 group-hover:opacity-100 tabular-nums">
                          ₹{item.amount}
                        </span>
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full rounded-t-lg bg-primary group-hover:bg-accent transition-colors"
                          title={`${item.date}: ₹${item.amount}`}
                        />
                        <span className="text-[10px] text-on-surface-variant tabular-nums">
                          {item.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* B. CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="flex items-center gap-2 rounded-xl border border-outline/20 px-3 py-2 bg-surface/50 min-w-[210px] flex-1 max-w-xs">
                    <Search className="w-4 h-4 text-on-surface-variant" />
                    <input
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search name, email, mobile…"
                      className="w-full bg-transparent text-[13px] focus:outline-none"
                    />
                  </div>
                  <select
                    value={customerStatusFilter}
                    onChange={(e) => setCustomerStatusFilter(e.target.value)}
                    className="rounded-xl border border-outline/20 px-3 py-2 text-[13px] bg-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="successful">Successful</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                  <input
                    type="date"
                    value={customerDateFilter}
                    onChange={(e) => setCustomerDateFilter(e.target.value)}
                    className="rounded-xl border border-outline/20 px-3 py-2 text-[13px] bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportCustomersCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-white px-4 py-2 text-[12px] font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] min-w-[820px]">
                  <thead className="border-b border-outline/15 text-on-surface-variant">
                    <tr>
                      <th className="py-3 pr-3">Customer</th>
                      <th className="py-3 pr-3">Mobile / WhatsApp</th>
                      <th className="py-3 pr-3">Email</th>
                      <th className="py-3 pr-3">Registered</th>
                      <th className="py-3 pr-3">Payment</th>
                      <th className="py-3 pr-3">Paid</th>
                      <th className="py-3 pr-3">Video Access</th>
                      <th className="py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-on-surface-variant">
                          No customers match your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => {
                        const ps = paymentByCustomerMap.get(c.id) ?? [];
                        const latestStatus = ps[0]?.payment_status ?? 'pending';
                        const paid =
                          ps
                            .filter((p) => p.payment_status === 'successful')
                            .reduce((s, p) => s + p.amount, 0) / 100;
                        const unlocked = accessByCustomerMap.has(c.id);
                        return (
                          <tr key={c.id}>
                            <td className="py-3 pr-3 font-semibold">{c.full_name}</td>
                            <td className="py-3 pr-3 tabular-nums">
                              {c.mobile_number}
                              {c.whatsapp_number !== c.mobile_number && (
                                <span className="block text-[11px] text-on-surface-variant">
                                  WA: {c.whatsapp_number}
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-3">{c.email}</td>
                            <td className="py-3 pr-3 tabular-nums">
                              {c.created_at.slice(0, 10)}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(latestStatus)}`}
                              >
                                {latestStatus}
                              </span>
                            </td>
                            <td className="py-3 pr-3 tabular-nums">₹{paid.toFixed(0)}</td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(unlocked ? 'active' : 'pending')}`}
                              >
                                {unlocked ? 'Unlocked' : 'Locked'}
                              </span>
                            </td>
                            <td className="py-3">
                              <button
                                type="button"
                                onClick={() => setSelectedCustomer(c)}
                                className="text-primary font-semibold hover:underline"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* C. PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="flex items-center gap-2 rounded-xl border border-outline/20 px-3 py-2 bg-surface/50 min-w-[220px] flex-1 max-w-xs">
                    <Search className="w-4 h-4 text-on-surface-variant" />
                    <input
                      value={paymentSearch}
                      onChange={(e) => setPaymentSearch(e.target.value)}
                      placeholder="Search order ID, payment ID, name…"
                      className="w-full bg-transparent text-[13px] focus:outline-none"
                    />
                  </div>
                  <select
                    value={paymentStatusFilter}
                    onChange={(e) => setPaymentStatusFilter(e.target.value)}
                    className="rounded-xl border border-outline/20 px-3 py-2 text-[13px] bg-white"
                  >
                    <option value="all">All Payments</option>
                    <option value="successful">Successful</option>
                    <option value="failed">Failed</option>
                    <option value="pending">Pending</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={exportPaymentsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-white px-4 py-2 text-[12px] font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] min-w-[860px]">
                  <thead className="border-b border-outline/15 text-on-surface-variant">
                    <tr>
                      <th className="py-3 pr-3">Customer</th>
                      <th className="py-3 pr-3">Mobile / Email</th>
                      <th className="py-3 pr-3">Razorpay Payment ID</th>
                      <th className="py-3 pr-3">Order ID</th>
                      <th className="py-3 pr-3">Amount</th>
                      <th className="py-3 pr-3">Date</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-on-surface-variant">
                          No transactions found.
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((p) => {
                        const c = customerMap.get(p.customer_id);
                        return (
                          <tr key={p.id}>
                            <td className="py-3 pr-3 font-semibold">{c?.full_name ?? '—'}</td>
                            <td className="py-3 pr-3">
                              <span className="block tabular-nums">{c?.mobile_number ?? ''}</span>
                              <span className="text-[11px] text-on-surface-variant">
                                {c?.email ?? ''}
                              </span>
                            </td>
                            <td className="py-3 pr-3 font-mono text-[12px]">
                              {p.razorpay_payment_id ?? '—'}
                            </td>
                            <td className="py-3 pr-3 font-mono text-[12px]">
                              {p.razorpay_order_id}
                            </td>
                            <td className="py-3 pr-3 font-semibold tabular-nums">
                              ₹{(p.amount / 100).toFixed(0)}
                            </td>
                            <td className="py-3 pr-3 tabular-nums">
                              {(p.verified_at ?? p.created_at).slice(0, 10)}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(p.payment_status)}`}
                              >
                                {p.payment_status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* D. VIDEO MANAGEMENT */}
          {activeTab === 'videos' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] text-on-surface-variant">
                  Videos are stored in the private Supabase bucket{' '}
                  <code className="bg-white border border-outline/20 px-1.5 py-0.5 rounded text-[12px]">
                    zumba-demo-videos
                  </code>
                  . Only one video can be active for ₹29 demo customers at a time.
                </p>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-[13px] font-semibold shadow-sm"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload / Replace Video</span>
                </button>
              </div>

              {videos.length === 0 ? (
                <div className="rounded-2xl bg-white border border-outline/15 p-12 text-center flex flex-col items-center gap-3">
                  <Film className="w-10 h-10 text-primary/60" />
                  <h3 className="font-title text-title-lg">No demo videos uploaded yet</h3>
                  <p className="text-[14px] text-on-surface-variant max-w-sm">
                    Upload your first MP4 Zumba demo video to make it available to verified ₹29 customers.
                  </p>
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
                          <img
                            src={v.thumbnailUrl}
                            alt={v.title}
                            className="w-full h-full object-cover"
                          />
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
                          {v.is_active ? 'Active Demo Video' : 'Archived'}
                        </span>
                      </div>

                      <div className="p-5 flex flex-col gap-3 flex-1">
                        <div>
                          <h3 className="font-title text-title-md text-on-surface">{v.title}</h3>
                          <p className="text-[13px] text-on-surface-variant line-clamp-2 mt-1">
                            {v.description || 'No description'}
                          </p>
                        </div>

                        <div className="text-[11px] text-on-surface-variant tabular-nums">
                          Uploaded: {v.created_at.slice(0, 10)}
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
                            onClick={() => {
                              setEditingVideo(v);
                              setEditTitle(v.title);
                              setEditDesc(v.description);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-outline/20 px-3 py-1.5 text-[12px] font-semibold"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          {!v.is_active && (
                            <button
                              type="button"
                              onClick={() => void handleSetActiveVideo(v.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-primary text-white px-3 py-1.5 text-[12px] font-semibold"
                            >
                              Set Active
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteVideo(v.id)}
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
            </div>
          )}

          {/* E. BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-outline/20 px-3 py-2 bg-surface/50 min-w-[220px] max-w-xs flex-1">
                  <Search className="w-4 h-4 text-on-surface-variant" />
                  <input
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search bookings…"
                    className="w-full bg-transparent text-[13px] focus:outline-none"
                  />
                </div>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="rounded-xl border border-outline/20 px-3 py-2 text-[13px] bg-white"
                >
                  <option value="all">All Bookings</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] min-w-[820px]">
                  <thead className="border-b border-outline/15 text-on-surface-variant">
                    <tr>
                      <th className="py-3 pr-3">Customer</th>
                      <th className="py-3 pr-3">Contact</th>
                      <th className="py-3 pr-3">Date</th>
                      <th className="py-3 pr-3">Payment</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                          No bookings found.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => {
                        const c = customerMap.get(b.customer_id);
                        const p = b.payment_id ? paymentByIdMap.get(b.payment_id) : undefined;
                        return (
                          <tr key={b.id}>
                            <td className="py-3 pr-3 font-semibold">{c?.full_name ?? '—'}</td>
                            <td className="py-3 pr-3 text-[12px]">
                              <span className="block tabular-nums">{c?.mobile_number ?? ''}</span>
                              <span className="text-on-surface-variant">{c?.email ?? ''}</span>
                            </td>
                            <td className="py-3 pr-3 tabular-nums">
                              {b.preferred_date || b.created_at.slice(0, 10)}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(p?.payment_status ?? 'pending')}`}
                              >
                                {p?.payment_status ?? 'pending'}
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <select
                                value={b.booking_status}
                                onChange={(e) =>
                                  void handleUpdateBooking(b.id, {
                                    bookingStatus: e.target.value as BookingRow['booking_status'],
                                  })
                                }
                                className="rounded-lg border border-outline/20 px-2 py-1 text-[12px] bg-white capitalize"
                              >
                                <option value="pending">pending</option>
                                <option value="confirmed">confirmed</option>
                                <option value="completed">completed</option>
                                <option value="cancelled">cancelled</option>
                              </select>
                            </td>
                            <td className="py-3">
                              {editingNotesId === b.id ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    value={notesDraft}
                                    onChange={(e) => setNotesDraft(e.target.value)}
                                    className="rounded-lg border border-outline/20 px-2 py-1 text-[12px] w-40"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleUpdateBooking(b.id, { adminNotes: notesDraft })
                                    }
                                    className="rounded-lg bg-primary text-white px-2.5 py-1 text-[11px] font-semibold"
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNotesId(b.id);
                                    setNotesDraft(b.admin_notes ?? '');
                                  }}
                                  className="text-[12px] text-primary hover:underline text-left"
                                >
                                  {b.admin_notes || '+ Add note'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* F. REPORTS & ANALYTICS */}
          {activeTab === 'reports' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-6 flex flex-col gap-4">
                <h2 className="font-title text-title-lg">Monthly Revenue (INR)</h2>
                {(overview?.charts.monthlyRevenue ?? []).length === 0 ? (
                  <p className="text-[13px] text-on-surface-variant">No verified revenue yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {(overview?.charts.monthlyRevenue ?? []).map((m) => (
                      <div key={m.month} className="flex items-center justify-between gap-4">
                        <span className="font-label text-[13px] tabular-nums">{m.month}</span>
                        <span className="font-bold text-primary tabular-nums">
                          ₹{m.amount.toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-outline/15 shadow-sm p-6 flex flex-col gap-4">
                <h2 className="font-title text-title-lg">Payment Breakdown</h2>
                <div className="grid grid-cols-2 gap-3 text-[13px]">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                    <span className="block text-emerald-700">Successful</span>
                    <strong className="text-[24px] tabular-nums">
                      {stats?.successfulPayments ?? 0}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-red-50 border border-red-200 p-4">
                    <span className="block text-red-700">Failed</span>
                    <strong className="text-[24px] tabular-nums">
                      {stats?.failedPayments ?? 0}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <span className="block text-slate-700">Pending</span>
                    <strong className="text-[24px] tabular-nums">
                      {stats?.pendingPayments ?? 0}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
                    <span className="block text-amber-800">Refunded</span>
                    <strong className="text-[24px] tabular-nums">
                      {stats?.refundedPayments ?? 0}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* G. SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-white border border-outline/15 shadow-sm p-6 sm:p-8 max-w-2xl flex flex-col gap-5"
            >
              <div>
                <h2 className="font-title text-title-lg">Studio Business Settings</h2>
                <p className="text-[13px] text-on-surface-variant mt-1">
                  Configure your official business email and ₹29 demo video price.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm">Official Business Email</label>
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="Enter your real business email"
                  className="rounded-xl border border-outline/20 px-4 py-2.5 text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm">Demo Session Price (INR)</label>
                <input
                  type="number"
                  min={1}
                  value={demoPriceInr}
                  onChange={(e) => setDemoPriceInr(Number(e.target.value))}
                  className="rounded-xl border border-outline/20 px-4 py-2.5 text-[14px] w-40 tabular-nums"
                />
              </div>

              <div className="rounded-xl bg-surface-container/60 border border-outline/15 p-4 text-[13px] flex flex-col gap-1">
                <strong>{STUDIO_INFO.name}</strong>
                <span>Contact: {STUDIO_INFO.contactPerson}</span>
                <span>Mobile / WhatsApp: {STUDIO_INFO.phoneDisplay}</span>
                <span>{STUDIO_INFO.address}</span>
              </div>

              <button
                type="submit"
                className="self-start rounded-full bg-primary hover:bg-primary-hover text-white px-6 py-2.5 font-label text-label-sm"
              >
                Save Settings
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">{selectedCustomer.full_name}</h3>
              <button type="button" onClick={() => setSelectedCustomer(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-[13px] flex flex-col gap-1 text-on-surface-variant">
              <p>Mobile: {selectedCustomer.mobile_number}</p>
              <p>WhatsApp: {selectedCustomer.whatsapp_number}</p>
              <p>Email: {selectedCustomer.email}</p>
            </div>
            <div className="border-t border-outline/15 pt-3">
              <h4 className="font-semibold text-[13px] mb-2">Payment History</h4>
              {(paymentByCustomerMap.get(selectedCustomer.id) ?? []).length === 0 ? (
                <p className="text-[12px] text-on-surface-variant">No payments yet.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {(paymentByCustomerMap.get(selectedCustomer.id) ?? []).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg bg-surface/70 border border-outline/15 p-3 flex items-center justify-between text-[12px]"
                    >
                      <span className="font-mono">{p.razorpay_order_id}</span>
                      <span className="font-semibold capitalize">{p.payment_status}</span>
                      <span className="tabular-nums">₹{(p.amount / 100).toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload Video Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleUploadVideo}
            className="w-full max-w-md rounded-2xl bg-white p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">Upload Demo Video (MP4)</h3>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setUploadModalOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              required
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Video title"
              className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
            />
            <textarea
              rows={3}
              value={uploadDesc}
              onChange={(e) => setUploadDesc(e.target.value)}
              placeholder="Video description"
              className="rounded-xl border border-outline/20 px-3.5 py-2.5 text-[14px]"
            />
            <div className="flex flex-col gap-1 text-[12px]">
              <label className="font-semibold">MP4 Video File *</label>
              <input
                type="file"
                accept="video/mp4"
                required
                onChange={(e) => setUploadVideoFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="flex flex-col gap-1 text-[12px]">
              <label className="font-semibold">Custom Thumbnail (optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setUploadThumbFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={uploadSetActive}
                onChange={(e) => setUploadSetActive(e.target.checked)}
              />
              <span>Set as active ₹29 demo video immediately</span>
            </label>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-white py-3 font-label text-label-sm disabled:opacity-60"
            >
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{uploading ? 'Uploading to private storage…' : 'Upload Video'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Edit Video Modal */}
      {editingVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSaveVideoEdit}
            className="w-full max-w-md rounded-2xl bg-white p-6 flex flex-col gap-4"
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

      {/* Video Preview Modal */}
      {previewVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-4 flex flex-col gap-3">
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
                Preview URL unavailable.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

