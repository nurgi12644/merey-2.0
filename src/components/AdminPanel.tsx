import {
  BarChart3,
  Calendar,
  CalendarOff,
  Check,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  buildWhatsAppUrl,
  formatDateKk,
  formatPrice,
  formatServicePrice,
  formatShortDateKk,
  getStatusClasses,
  getStatusLabel,
} from '../lib/format';
import { getApiFailureMessage, parseJsonSafe } from '../lib/http';
import type {
  AuthStatusResponse,
  BlockedSlotItem,
  BookingItem,
  BookingStatus,
  ReviewItem,
  ServiceCategory,
  ServiceItem,
  StudioInfo,
} from '../types';

interface AdminPanelProps {
  onDataMutated: () => void;
}

type AdminTab =
  | 'bookings'
  | 'services'
  | 'schedule'
  | 'analytics'
  | 'reviews'
  | 'settings';

const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Кірпік өсіру',
  'Қосымша эффектілер',
  'Ламинация және күтім',
  'Шешу және түзету',
];

const DEFAULT_MASTERS = [
  'Топ Мастер Мерей',
  'Мастер Нарқыз',
  'Мастер Аңсаған',
];

export function AdminPanel({ onDataMutated }: AdminPanelProps) {
  // Auth token kept strictly in React memory state
  const [token, setToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login / First-Run Claim / Recovery form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [claimRecoveryWord, setClaimRecoveryWord] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryWord, setRecoveryWord] = useState('');
  const [recoveryNewUser, setRecoveryNewUser] = useState('');
  const [recoveryNewPass, setRecoveryNewPass] = useState('');
  const [recoveryConfirmPass, setRecoveryConfirmPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin data state
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [loadingData, setLoadingData] = useState(false);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [studio, setStudio] = useState<StudioInfo | null>(null);
  const [envManaged, setEnvManaged] = useState(false);
  const [hasRecovery, setHasRecovery] = useState(false);

  // Filters & search
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [bookingMasterFilter, setBookingMasterFilter] = useState<string>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [serviceMasterFilter, setServiceMasterFilter] = useState<string>('all');
  const [statsPeriod, setStatsPeriod] = useState<'month' | '30d' | 'all'>('all');

  // Schedule blocking form state
  const [blkMaster, setBlkMaster] = useState('all');
  const [blkDate, setBlkDate] = useState(new Date().toISOString().slice(0, 10));
  const [blkTime, setBlkTime] = useState('all');
  const [blkReason, setBlkReason] = useState('');

  // Service Editor modal / state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [srvMasterName, setSrvMasterName] = useState('Топ Мастер Мерей');
  const [srvName, setSrvName] = useState('');
  const [srvCategory, setSrvCategory] = useState<ServiceCategory>('Кірпік өсіру');
  const [srvPrice, setSrvPrice] = useState('7000');
  const [srvDuration, setSrvDuration] = useState('120');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvIsAddon, setSrvIsAddon] = useState(false);
  const [srvPopular, setSrvPopular] = useState(false);
  const [srvActive, setSrvActive] = useState(true);

  // Manual Booking modal state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bkServiceId, setBkServiceId] = useState('');
  const [bkDate, setBkDate] = useState(new Date().toISOString().slice(0, 10));
  const [bkTime, setBkTime] = useState('12:00');
  const [bkName, setBkName] = useState('');
  const [bkPhone, setBkPhone] = useState('');
  const [bkNotes, setBkNotes] = useState('');

  // Studio Settings form state
  const [stName, setStName] = useState('');
  const [stTagline, setStTagline] = useState('');
  const [stAddress, setStAddress] = useState('');
  const [stTwoGisUrl, setStTwoGisUrl] = useState('');
  const [stEntranceText, setStEntranceText] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stWhatsappPhone, setStWhatsappPhone] = useState('');
  const [stInstagram, setStInstagram] = useState('');
  const [stHours, setStHours] = useState('');
  const [stSlotsText, setStSlotsText] = useState('');
  const [stNotice, setStNotice] = useState('');

  // Change password form state
  const [curPass, setCurPass] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRecoveryWord, setNewRecoveryWord] = useState('');

  const [toastMsg, setToastMsg] = useState('');
  const [actionError, setActionError] = useState('');

  function notify(msg: string) {
    setActionError('');
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr));
    }, 3500);
  }

  const fetchAuthStatus = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const res = await fetch('/api/auth/status');
      const data = await parseJsonSafe<AuthStatusResponse>(res);
      if (!res.ok || !data) {
        setAuthStatus({ configured: true, envManaged: false });
        setAuthError(
          res.status === 404
            ? 'Сервер API бағыты табылмады (404). Хостингке /api функциясы орналасқанын тексеріңіз.'
            : `Сервермен байланыс орнатылмады (${res.status}).`,
        );
        return;
      }
      setAuthError('');
      setAuthStatus(data);
      if (!data.configured && !data.envManaged) {
        setRecoveryMode(false);
      }
    } catch {
      setAuthStatus({ configured: true, envManaged: false });
      setAuthError('Сервермен байланысу мүмкін болмады. Интернет немесе сервер күйін тексеріңіз.');
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  const loadOverview = useCallback(
    async (bearerToken: string) => {
      setLoadingData(true);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${bearerToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setAuthError('Сессия мерзімі аяқталды. Қайта кіріңіз.');
          return;
        }
        const data = await parseJsonSafe<{
          studio: StudioInfo;
          services: ServiceItem[];
          bookings: BookingItem[];
          blockedSlots?: BlockedSlotItem[];
          reviews: ReviewItem[];
          envManaged: boolean;
          hasRecovery?: boolean;
          adminUsername: string;
          error?: string;
        }>(res);
        if (!res.ok || !data) {
          setActionError(
            getApiFailureMessage(res, data, 'Деректерді жүктеу мүмкін болмады.'),
          );
          return;
        }
        setStudio(data.studio);
        setServices(data.services);
        setBookings(data.bookings);
        setBlockedSlots(Array.isArray(data.blockedSlots) ? data.blockedSlots : []);
        setReviews(data.reviews);
        setEnvManaged(data.envManaged);
        setHasRecovery(Boolean(data.hasRecovery));
        setAdminUsername(data.adminUsername);

        setStName(data.studio.name);
        setStTagline(data.studio.tagline);
        setStAddress(data.studio.address);
        setStTwoGisUrl(data.studio.twoGisUrl || '');
        setStEntranceText((data.studio.entranceGuide || []).join('\n'));
        setStPhone(data.studio.phone);
        setStWhatsappPhone(data.studio.whatsappPhone || data.studio.phone);
        setStInstagram(data.studio.instagram);
        setStHours(data.studio.workingHours);
        setStSlotsText(data.studio.timeSlots.join(', '));
        setStNotice(data.studio.notice);
        setNewUser(data.adminUsername);
        if (data.services[0]) {
          setBkServiceId(data.services[0].id);
        }
      } catch {
        setActionError('Деректерді жүктеу мүмкін болмады.');
      } finally {
        setLoadingData(false);
      }
    },
    [],
  );

  async function handleClaimSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (loginPassword !== confirmPassword) {
      setAuthError('Құпиясөздер сәйкес келмейді.');
      return;
    }
    setAuthBusy(true);
    try {
      const trimmedRecovery = claimRecoveryWord.trim();
      const res = await fetch('/api/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
          recoveryWord: trimmedRecovery || undefined,
        }),
      });
      const data = await parseJsonSafe<{
        token?: string;
        username?: string;
        error?: string;
      }>(res);
      if (!res.ok || !data?.token) {
        setAuthError(
          getApiFailureMessage(res, data, 'Тіркелгіні бекіту мүмкін болмады.'),
        );
        return;
      }
      setToken(data.token);
      setAdminUsername(data.username ?? loginUsername.trim());
      setAuthStatus({
        configured: true,
        envManaged: false,
        hasRecovery: Boolean(trimmedRecovery),
      });
      setLoginUsername('');
      setLoginPassword('');
      setConfirmPassword('');
      setClaimRecoveryWord('');
      await loadOverview(data.token);
    } catch {
      setAuthError('Сервермен байланыс қатесі.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleRecoverSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (recoveryNewPass !== recoveryConfirmPass) {
      setAuthError('Жаңа құпиясөздер сәйкес келмейді.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryWord: recoveryWord.trim(),
          newUsername: recoveryNewUser.trim(),
          newPassword: recoveryNewPass,
        }),
      });
      const data = await parseJsonSafe<{
        token?: string;
        username?: string;
        error?: string;
      }>(res);
      if (!res.ok || !data?.token) {
        setAuthError(
          getApiFailureMessage(
            res,
            data,
            'Құпиясөзді қалпына келтіру сәтсіз аяқталды.',
          ),
        );
        return;
      }
      setToken(data.token);
      setAdminUsername(data.username ?? recoveryNewUser.trim());
      setRecoveryMode(false);
      setRecoveryWord('');
      setRecoveryNewUser('');
      setRecoveryNewPass('');
      setRecoveryConfirmPass('');
      await loadOverview(data.token);
    } catch {
      setAuthError('Сервермен байланыс қатесі.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await parseJsonSafe<{
        token?: string;
        username?: string;
        error?: string;
      }>(res);
      if (!res.ok || !data?.token) {
        setAuthError(
          getApiFailureMessage(res, data, 'Логин немесе құпиясөз қате.'),
        );
        return;
      }
      setToken(data.token);
      setAdminUsername(data.username ?? loginUsername.trim());
      setLoginUsername('');
      setLoginPassword('');
      await loadOverview(data.token);
    } catch {
      setAuthError('Сервермен байланыс қатесі.');
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    setToken(null);
    setAdminUsername('');
    setLoginUsername('');
    setLoginPassword('');
    setShowPassword(false);
    setRecoveryMode(false);
    setBookings([]);
    setBlockedSlots([]);
    setServices([]);
    setReviews([]);
  }

  async function handleBookingStatus(id: string, status: BookingStatus) {
    if (!token) return;
    setActionError('');
    const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setActionError('Күйді жаңарту мүмкін болмады.');
      return;
    }
    const { booking } = (await res.json()) as { booking: BookingItem };
    setBookings((prev) => prev.map((b) => (b.id === id ? booking : b)));
    notify(`Жазылу күйі жаңартылды: ${getStatusLabel(status)}`);
    onDataMutated();
  }

  async function handleDeleteBooking(id: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setActionError('Жазылуды өшіру мүмкін болмады.');
      return;
    }
    setBookings((prev) => prev.filter((b) => b.id !== id));
    notify('Жазылу өшірілді.');
    onDataMutated();
  }

  async function handleCreateManualBooking(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setActionError('');
    const res = await fetch('/api/admin/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        serviceId: bkServiceId,
        date: bkDate,
        time: bkTime,
        clientName: bkName,
        clientPhone: bkPhone,
        notes: bkNotes,
        status: 'confirmed',
      }),
    });
    const data = (await res.json()) as { booking?: BookingItem; error?: string };
    if (!res.ok || !data.booking) {
      setActionError(data.error || 'Жазылуды қосу мүмкін болмады.');
      return;
    }
    setBookings((prev) => [data.booking!, ...prev]);
    setShowBookingModal(false);
    setBkName('');
    setBkPhone('');
    setBkNotes('');
    notify('Жаңа жазылу қосылды.');
    onDataMutated();
  }

  function openNewServiceModal() {
    setEditingService(null);
    setSrvMasterName(
      serviceMasterFilter !== 'all' ? serviceMasterFilter : DEFAULT_MASTERS[0],
    );
    setSrvName('');
    setSrvCategory('Кірпік өсіру');
    setSrvPrice('7000');
    setSrvDuration('120');
    setSrvDesc('');
    setSrvIsAddon(false);
    setSrvPopular(false);
    setSrvActive(true);
    setShowServiceModal(true);
  }

  function openEditServiceModal(s: ServiceItem) {
    setEditingService(s);
    setSrvMasterName(s.masterName || DEFAULT_MASTERS[0]);
    setSrvName(s.name);
    setSrvCategory(s.category);
    setSrvPrice(String(s.price));
    setSrvDuration(String(s.durationMinutes));
    setSrvDesc(s.description);
    setSrvIsAddon(Boolean(s.isAddon));
    setSrvPopular(s.popular);
    setSrvActive(s.active);
    setShowServiceModal(true);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setActionError('');

    const payload = {
      masterName: srvMasterName,
      name: srvName,
      category: srvCategory,
      price: Number(srvPrice),
      durationMinutes: Number(srvDuration),
      description: srvDesc,
      isAddon: srvIsAddon,
      popular: srvPopular,
      active: srvActive,
    };

    const url = editingService
      ? `/api/admin/services/${encodeURIComponent(editingService.id)}`
      : '/api/admin/services';
    const method = editingService ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { service?: ServiceItem; error?: string };
    if (!res.ok || !data.service) {
      setActionError(data.error || 'Қызметті сақтау мүмкін болмады.');
      return;
    }

    if (editingService) {
      setServices((prev) =>
        prev.map((s) => (s.id === editingService.id ? data.service! : s)),
      );
      notify('Қызмет жаңартылды.');
    } else {
      setServices((prev) => [...prev, data.service!]);
      notify('Жаңа қызмет қосылды.');
    }
    setShowServiceModal(false);
    onDataMutated();
  }

  async function handleToggleServiceActive(s: ServiceItem) {
    if (!token) return;
    const res = await fetch(`/api/admin/services/${encodeURIComponent(s.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ active: !s.active }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { service: ServiceItem };
    setServices((prev) => prev.map((item) => (item.id === s.id ? data.service : item)));
    notify(data.service.active ? 'Қызмет сайтта көрсетілді.' : 'Қызмет уақытша жасырылды.');
    onDataMutated();
  }

  async function handleDeleteService(id: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setActionError('Қызметті өшіру мүмкін болмады.');
      return;
    }
    setServices((prev) => prev.filter((s) => s.id !== id));
    notify('Қызмет өшірілді.');
    onDataMutated();
  }

  async function handleToggleReviewApproval(r: ReviewItem) {
    if (!token) return;
    const res = await fetch(`/api/admin/reviews/${encodeURIComponent(r.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ approved: !r.approved }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { review: ReviewItem };
    setReviews((prev) => prev.map((item) => (item.id === r.id ? data.review : item)));
    notify(data.review.approved ? 'Пікір жарияланды.' : 'Пікір жасырылды.');
    onDataMutated();
  }

  async function handleDeleteReview(id: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    setReviews((prev) => prev.filter((r) => r.id !== id));
    notify('Пікір өшірілді.');
    onDataMutated();
  }

  async function handleAddBlockedSlot(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setActionError('');
    const res = await fetch('/api/admin/blocked-slots', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        masterName: blkMaster,
        date: blkDate,
        time: blkTime,
        reason: blkReason.trim() || 'Демалыс / Уақыт жабық',
      }),
    });
    const data = (await res.json()) as {
      blockedSlot?: BlockedSlotItem;
      error?: string;
    };
    if (!res.ok || !data.blockedSlot) {
      setActionError(data.error || 'Уақытты жабу мүмкін болмады.');
      return;
    }
    setBlockedSlots((prev) => [data.blockedSlot!, ...prev]);
    setBlkReason('');
    notify('Кесте шектеуі сақталды.');
    onDataMutated();
  }

  async function handleDeleteBlockedSlot(id: string) {
    if (!token) return;
    const res = await fetch(`/api/admin/blocked-slots/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setActionError('Шектеуді өшіру мүмкін болмады.');
      return;
    }
    setBlockedSlots((prev) => prev.filter((b) => b.id !== id));
    notify('Күн/уақыт қайта ашылды.');
    onDataMutated();
  }

  async function handleSaveStudio(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setActionError('');
    const parsedSlots = stSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{2}:\d{2}$/.test(s));

    const parsedEntrance = stEntranceText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const res = await fetch('/api/admin/studio', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: stName,
        tagline: stTagline,
        address: stAddress,
        twoGisUrl: stTwoGisUrl,
        entranceGuide: parsedEntrance,
        phone: stPhone,
        whatsappPhone: stWhatsappPhone,
        instagram: stInstagram,
        workingHours: stHours,
        timeSlots: parsedSlots,
        notice: stNotice,
      }),
    });

    if (!res.ok) {
      setActionError('Студия деректерін сақтау мүмкін болмады.');
      return;
    }
    const data = (await res.json()) as { studio: StudioInfo };
    setStudio(data.studio);
    notify('Студия баптаулары сақталды.');
    onDataMutated();
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setActionError('');
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentPassword: curPass,
        newUsername: newUser.trim(),
        newPassword: newPass,
        recoveryWord: newRecoveryWord.trim() || undefined,
      }),
    });
    const data = (await res.json()) as {
      token?: string;
      username?: string;
      hasRecovery?: boolean;
      error?: string;
    };
    if (!res.ok || !data.token) {
      setActionError(data.error || 'Құпиясөзді жаңарту сәтсіз аяқталды.');
      return;
    }
    setToken(data.token);
    setAdminUsername(data.username ?? newUser);
    if (data.hasRecovery !== undefined) {
      setHasRecovery(data.hasRecovery);
    }
    setCurPass('');
    setNewPass('');
    setNewRecoveryWord('');
    notify('Логин және құпиясөз сәтті жаңартылды.');
  }

  // Auth Gate Screen
  if (!token) {
    const isClaimMode = authStatus && !authStatus.configured && !authStatus.envManaged;
    const isRecoveryView = recoveryMode && !isClaimMode;

    return (
      <section className="py-12 sm:py-20">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[#FCE8EE] border border-[#EAC5D3] flex items-center justify-center text-[#B8336A] shrink-0">
                {isRecoveryView ? (
                  <KeyRound className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                  {isRecoveryView
                    ? 'Құпиясөзді қалпына келтіру'
                    : isClaimMode
                      ? 'Админ жүйесін баптау'
                      : 'Админ панельге кіру'}
                </h1>
                <p className="text-xs text-[#6E4A59]">
                  Merey Beauty Studia · Қорғалған басқару аймағы
                </p>
              </div>
            </div>

            {checkingAuth ? (
              <div className="py-8 text-center text-sm text-[#6E4A59]">
                Қауіпсіздік күйі тексерілуде...
              </div>
            ) : isRecoveryView ? (
              authStatus?.envManaged ? (
                <div className="space-y-4">
                  <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4 text-xs sm:text-sm text-[#2B141D] space-y-2.5 leading-relaxed">
                    <p className="font-semibold text-[#8F2438]">
                      Қазір кіру деректері AI Studio Secrets арқылы басқарылады
                    </p>
                    <p className="text-[#5A3646]">
                      Жүйеде <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_PASSWORD</code> құпия
                      айнымалысы орнатылғандықтан, сайт ішінен құпиясөзді тікелей өшіруге рұқсат жоқ.
                    </p>
                    {!authStatus.hasEnvUsername && (
                      <p className="text-[#5A3646]">
                        Маңызды: <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_USERNAME</code> көрсетілмеген,
                        сондықтан жүйе логин ретінде әдепкі <strong className="text-[#2B141D]">admin</strong> сөзін күтеді.
                      </p>
                    )}
                    <div className="pt-1 space-y-1.5 text-[#5A3646]">
                      <p className="font-semibold text-[#2B141D]">Қалпына келтірудің 2 жолы:</p>
                      <p>
                        1. AI Studio жоғарғы оң бұрышындағы <strong>Settings → Secrets</strong> бөлімінен{' '}
                        <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_USERNAME</code> және{' '}
                        <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_PASSWORD</code> мәндерін
                        жаңартып, бетті қайта жүктеңіз.
                      </p>
                      <p>
                        2. Немесе Secrets ішінен <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_PASSWORD</code> айнымалысын
                        өшіріп, төмендегі <strong>«Күйді тексеру»</strong> түймесін басыңыз — сонда осы экранда жаңа логин мен құпиясөз қоятын форма ашылады.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => fetchAuthStatus()}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Күйді тексеру
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode(false);
                        setAuthError('');
                      }}
                      className="py-2.5 px-4 text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] hover:bg-[#FCE8EE] border border-[#EAC5D3] rounded-xl transition-colors cursor-pointer"
                    >
                      Кіруге оралу
                    </button>
                  </div>
                </div>
              ) : authStatus?.hasRecovery ? (
                <form onSubmit={handleRecoverSubmit} autoComplete="off" className="space-y-4">
                  <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-3.5 text-xs sm:text-sm text-[#5A3646] leading-relaxed">
                    Тіркеу кезінде бекіткен қалпына келтіру сөзін енгізіп, жаңа
                    логин мен құпиясөз орнатыңыз.
                  </div>

                  <div>
                    <label
                      htmlFor="recover-word"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Қалпына келтіру құпия сөзі
                    </label>
                    <input
                      id="recover-word"
                      type="text"
                      value={recoveryWord}
                      onChange={(e) => setRecoveryWord(e.target.value)}
                      placeholder="Құпия сөзіңізді енгізіңіз"
                      autoComplete="off"
                      required
                      className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="recover-username"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Жаңа логин (бос қалдырсаңыз бұрынғысы қалады)
                    </label>
                    <input
                      id="recover-username"
                      type="text"
                      value={recoveryNewUser}
                      onChange={(e) => setRecoveryNewUser(e.target.value)}
                      placeholder="мысалы: merey"
                      autoComplete="off"
                      className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="recover-pass"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Жаңа құпиясөз
                    </label>
                    <div className="relative">
                      <input
                        id="recover-pass"
                        type={showPassword ? 'text' : 'password'}
                        value={recoveryNewPass}
                        onChange={(e) => setRecoveryNewPass(e.target.value)}
                        placeholder="Кемінде 4 таңба"
                        autoComplete="new-password"
                        required
                        className="w-full px-4 py-2.5 pr-11 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Жасыру' : 'Көрсету'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E4A59] hover:text-[#2B141D] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="recover-confirm"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Жаңа құпиясөзді растау
                    </label>
                    <input
                      id="recover-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={recoveryConfirmPass}
                      onChange={(e) => setRecoveryConfirmPass(e.target.value)}
                      placeholder="Құпиясөзді қайталаңыз"
                      autoComplete="new-password"
                      required
                      className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="px-4 py-2.5 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                    >
                      {authError}
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                    >
                      {authBusy ? 'Жаңартылуда...' : 'Құпиясөзді жаңартып кіру'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode(false);
                        setAuthError('');
                      }}
                      className="w-full py-2.5 text-sm font-medium text-[#5A3646] hover:text-[#2B141D] cursor-pointer"
                    >
                      Кіруге оралу
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4 text-xs sm:text-sm text-[#5A3646] space-y-2 leading-relaxed">
                    <p className="font-semibold text-[#2B141D]">
                      Қалпына келтіру сөзі орнатылмаған
                    </p>
                    <p>
                      Қауіпсіздік үшін құпиясөзді қалпына келтіру сөзінсіз өзгертуге болмайды.
                      Қолжетімділікті қайтару үшін AI Studio жоғарғы оң бұрышынан{' '}
                      <strong>Settings → Secrets</strong> бөлімін ашып,{' '}
                      <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_USERNAME</code> және{' '}
                      <code className="font-mono text-xs px-1 py-0.5 bg-[#FCE8EE] rounded">ADMIN_PASSWORD</code> орнатыңыз.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => fetchAuthStatus()}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Күйді тексеру
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode(false);
                        setAuthError('');
                      }}
                      className="py-2.5 px-4 text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] hover:bg-[#FCE8EE] border border-[#EAC5D3] rounded-xl transition-colors cursor-pointer"
                    >
                      Кіруге оралу
                    </button>
                  </div>
                </div>
              )
            ) : isClaimMode ? (
              <form onSubmit={handleClaimSubmit} className="space-y-4">
                <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-3.5 text-xs sm:text-sm text-[#5A3646] leading-relaxed">
                  Алғашқы іске қосу: админ панеліне тек өзіңіз кіруіңіз үшін
                  логин мен құпиясөзіңізді бекітіңіз. Бұл деректер серверде
                  шифрланған түрде сақталады.
                </div>

                <div>
                  <label
                    htmlFor="claim-username"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Логин
                  </label>
                  <input
                    id="claim-username"
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="мысалы: merey"
                    autoComplete="username"
                    required
                    className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="claim-password"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Құпиясөз
                  </label>
                  <div className="relative">
                    <input
                      id="claim-password"
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Кемінде 4 таңба"
                      autoComplete="new-password"
                      required
                      className="w-full px-4 py-2.5 pr-11 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Жасыру' : 'Көрсету'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E4A59] hover:text-[#2B141D] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="claim-confirm"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Құпиясөзді растау
                  </label>
                  <input
                    id="claim-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Құпиясөзді қайталаңыз"
                    autoComplete="new-password"
                    required
                    className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="claim-recovery"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Қалпына келтіру құпия сөзі (ұмытып қалған жағдайда)
                  </label>
                  <input
                    id="claim-recovery"
                    type="text"
                    value={claimRecoveryWord}
                    onChange={(e) => setClaimRecoveryWord(e.target.value)}
                    placeholder="Кемінде 4 таңба (қалауыңызша)"
                    autoComplete="off"
                    className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                  />
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="px-4 py-2.5 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                  >
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {authBusy ? 'Сақталуда...' : 'Тіркелгіні бекітіп кіру'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-username"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Логин
                  </label>
                  <input
                    id="admin-username"
                    name="admin-login-user"
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    autoComplete="off"
                    required
                    className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Құпиясөз
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      name="admin-login-pass"
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                      className="w-full px-4 py-2.5 pr-11 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Жасыру' : 'Көрсету'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E4A59] hover:text-[#2B141D] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="px-4 py-2.5 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                  >
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {authBusy ? 'Тексерілуде...' : 'Кіру'}
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryMode(true);
                      setAuthError('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A4E67] hover:text-[#B8336A] transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Құпиясөзді ұмыттыңыз ба? / Қалпына келтіру
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Authenticated Dashboard
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const activeRevenue = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((acc, b) => acc + b.servicePrice, 0);

  const mastersList =
    studio?.masters && studio.masters.length > 0 ? studio.masters : DEFAULT_MASTERS;

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = bookingFilter === 'all' || b.status === bookingFilter;
    const matchesMaster =
      bookingMasterFilter === 'all' || b.masterName === bookingMasterFilter;
    const q = bookingSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.clientName.toLowerCase().includes(q) ||
      b.clientPhone.toLowerCase().includes(q) ||
      b.bookingCode.toLowerCase().includes(q) ||
      b.serviceName.toLowerCase().includes(q) ||
      b.masterName.toLowerCase().includes(q);
    return matchesStatus && matchesMaster && matchesSearch;
  });

  const filteredServices =
    serviceMasterFilter === 'all'
      ? services
      : services.filter((s) => s.masterName === serviceMasterFilter);

  return (
    <section className="py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Admin Header */}
        <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#8A4E67]">
              <ShieldCheck className="w-4 h-4 text-[#B8336A]" />
              <span>Админ: {adminUsername}</span>
              <span aria-hidden="true">·</span>
              <span>Қорғалған сессия</span>
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#2B141D] mt-1">
              Merey Beauty Studia — Басқару панелі
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#6E2947] bg-[#FCE8EE] hover:bg-[#F7D7E3] border border-[#EAC5D3] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Шығу
          </button>
        </div>

        {/* Notifications */}
        {toastMsg && (
          <div className="px-4 py-3 text-sm font-medium text-[#1F6144] bg-[#EDF8F2] border border-[#BBE2CD] rounded-xl">
            {toastMsg}
          </div>
        )}
        {actionError && (
          <div
            role="alert"
            className="px-4 py-3 text-sm font-medium text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
          >
            {actionError}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl p-5">
            <div className="text-xs text-[#6E4A59]">Барлық жазылулар</div>
            <div className="font-display text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
              {bookings.length}
            </div>
          </div>
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl p-5">
            <div className="text-xs text-[#6E4A59]">Жаңа / Күтілуде</div>
            <div className="font-display text-3xl font-semibold text-[#B8336A] mt-1 tabular-nums">
              {pendingCount}
            </div>
          </div>
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl p-5">
            <div className="text-xs text-[#6E4A59]">Расталған сома</div>
            <div className="font-display text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
              {formatPrice(activeRevenue)}
            </div>
          </div>
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl p-5">
            <div className="text-xs text-[#6E4A59]">Қызметтер / Пікірлер</div>
            <div className="font-display text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
              {services.length} / {reviews.length}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F9E3EB] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Жазылулар ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('services')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'services'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Бағалар ({services.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'schedule'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <CalendarOff className="w-4 h-4" />
            Демалыс күндері ({blockedSlots.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Статистика
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'reviews'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <Star className="w-4 h-4" />
            Пікірлер ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                : 'text-[#6E4A59] hover:text-[#2B141D]'
            }`}
          >
            <Settings className="w-4 h-4" />
            Студия
          </button>
        </div>

        {loadingData ? (
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-10 text-center text-sm text-[#6E4A59]">
            Басқару деректері жүктелуде...
          </div>
        ) : (
          <>
            {/* TAB 1: BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        ['all', 'Барлығы'],
                        ['pending', 'Күтілуде'],
                        ['confirmed', 'Расталды'],
                        ['completed', 'Аяқталды'],
                        ['cancelled', 'Бас тартылды'],
                      ] as const
                    ).map(([statusKey, label]) => (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => setBookingFilter(statusKey)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          bookingFilter === statusKey
                            ? 'bg-[#B8336A] text-white border-[#B8336A]'
                            : 'bg-[#FDF2F5] text-[#5A3646] border-[#EAC5D3] hover:border-[#B8336A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <select
                      aria-label="Шебер бойынша сүзгі"
                      value={bookingMasterFilter}
                      onChange={(e) => setBookingMasterFilter(e.target.value)}
                      className="px-3 py-2 text-xs sm:text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-lg text-[#2B141D]"
                    >
                      <option value="all">Барлық шеберлер</option>
                      {mastersList.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>

                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-4 h-4 text-[#8A4E67] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bookingSearch}
                        onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Іздеу (аты, тел, код)..."
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-lg text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowBookingModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Қолмен қосу
                    </button>
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#6E4A59]">
                    Көрсетілген сүзгі бойынша жазылулар табылмады.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F3DCE4]">
                    {filteredBookings.map((bk) => (
                      <div
                        key={bk.id}
                        className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A4E67]">
                            <span className="font-semibold text-[#2B141D] tabular-nums">
                              {bk.bookingCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#B8336A]">
                              {bk.masterName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatDateKk(bk.date)}, {bk.time}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold border rounded-md ${getStatusClasses(bk.status)}`}
                            >
                              {getStatusLabel(bk.status)}
                            </span>
                          </div>

                          <div className="text-base font-semibold text-[#2B141D]">
                            {bk.clientName}{' '}
                            <span className="font-normal text-sm text-[#5A3646] tabular-nums">
                              ({bk.clientPhone})
                            </span>
                          </div>

                          <div className="text-sm text-[#5A3646]">
                            {bk.serviceName} —{' '}
                            <span className="font-semibold text-[#2B141D] tabular-nums">
                              {bk.servicePrice === 0 ? 'Тегін' : formatPrice(bk.servicePrice)}
                            </span>
                          </div>

                          {bk.notes && (
                            <p className="text-xs text-[#6E4A59]">Ескерту: {bk.notes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {(() => {
                            const studioAddress =
                              studio?.address ||
                              'Ақтөбе қ., Әбілқайыр хан даңғылы, 88 (Неке Сарайы), 2-қабат, 15-кабинет';
                            const msg =
                              bk.status === 'completed'
                                ? `Сәлеметсіз бе, ${bk.clientName}! Merey Beauty Studia-ға келгеніңізге рақмет! Нәтиже көңіліңізден шықты деп үміттенеміз.`
                                : `Сәлеметсіз бе, ${bk.clientName}! Merey Beauty Studia-ға жазылуыңыз (${bk.bookingCode}) ${bk.status === 'confirmed' ? 'расталды' : 'күтілуде'}: ${formatDateKk(bk.date)}, сағат ${bk.time}, шебер — ${bk.masterName} (${bk.serviceName}). Мекенжайымыз: ${studioAddress}.`;
                            const waUrl = buildWhatsAppUrl(bk.clientPhone, msg);
                            if (!waUrl) return null;
                            return (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1F6144] bg-[#EDF8F2] hover:bg-[#DCF1E5] border border-[#BBE2CD] rounded-lg"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            );
                          })()}
                          {bk.status !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(bk.id, 'confirmed')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1F6144] bg-[#EDF8F2] hover:bg-[#DCF1E5] border border-[#BBE2CD] rounded-lg cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Растау
                            </button>
                          )}
                          {bk.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(bk.id, 'completed')}
                              className="px-3 py-1.5 text-xs font-semibold text-[#5A2D46] bg-[#F7E9EF] hover:bg-[#EFD7E1] border border-[#E7C6D4] rounded-lg cursor-pointer"
                            >
                              Аяқталды
                            </button>
                          )}
                          {bk.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(bk.id, 'cancelled')}
                              className="px-3 py-1.5 text-xs font-semibold text-[#8F4D1E] bg-[#FDF3E8] hover:bg-[#FAE6CF] border border-[#ECCFA8] rounded-lg cursor-pointer"
                            >
                              Бас тарту
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(bk.id)}
                            aria-label="Жазылуды өшіру"
                            className="p-2 text-[#8F2438] bg-[#FCEEEF] hover:bg-[#F7D7DC] border border-[#F0C2CB] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SERVICES / PRICE LIST */}
            {activeTab === 'services' && (
              <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                      Қызметтер мен бағаларды басқару
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6E4A59]">
                      Қосылған немесе өзгертілген бағалар сайтта бірден жаңарады.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewServiceModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Жаңа қызмет қосу
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['all', ...mastersList] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setServiceMasterFilter(m)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        serviceMasterFilter === m
                          ? 'bg-[#B8336A] text-white border-[#B8336A]'
                          : 'bg-[#FDF2F5] text-[#5A3646] border-[#EAC5D3] hover:border-[#B8336A]'
                      }`}
                    >
                      {m === 'all' ? 'Барлық шеберлер' : m}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-[#F3DCE4]">
                  {filteredServices.map((s) => (
                    <div
                      key={s.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A4E67]">
                          <span className="font-semibold text-[#B8336A]">
                            {s.masterName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{s.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{s.durationMinutes} мин</span>
                          {s.popular && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#B8336A]">Танымал</span>
                            </>
                          )}
                          {!s.active && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#8F2438]">Жасырылған</span>
                            </>
                          )}
                        </div>
                        <div className="text-base font-semibold text-[#2B141D]">
                          {s.name}
                        </div>
                        <p className="text-xs sm:text-sm text-[#5A3646] max-w-xl">
                          {s.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-lg font-bold text-[#2B141D] tabular-nums mr-2">
                          {formatServicePrice(s.price, s.isAddon)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleServiceActive(s)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#5A3646] bg-[#FDF2F5] border border-[#EAC5D3] rounded-lg hover:border-[#B8336A] cursor-pointer"
                        >
                          {s.active ? 'Жасыру' : 'Көрсету'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditServiceModal(s)}
                          aria-label="Өңдеу"
                          className="p-2 text-[#2B141D] bg-[#FCE8EE] hover:bg-[#F5D0DC] border border-[#EAC5D3] rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(s.id)}
                          aria-label="Өшіру"
                          className="p-2 text-[#8F2438] bg-[#FCEEEF] hover:bg-[#F7D7DC] border border-[#F0C2CB] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2B: SCHEDULE / DAYS OFF */}
            {activeTab === 'schedule' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleAddBlockedSlot}
                  className="lg:col-span-5 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4"
                >
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                      Демалыс немесе уақытты жабу
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6E4A59] mt-1">
                      Жабылған күндер мен сағаттарға клиенттер онлайн жазыла алмайды.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Шебер
                    </label>
                    <select
                      value={blkMaster}
                      onChange={(e) => setBlkMaster(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    >
                      <option value="all">Барлық шеберлер (Студия демалысы)</option>
                      {mastersList.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Күні
                      </label>
                      <input
                        type="date"
                        value={blkDate}
                        onChange={(e) => setBlkDate(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Уақыты
                      </label>
                      <select
                        value={blkTime}
                        onChange={(e) => setBlkTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                      >
                        <option value="all">Бүкіл күн (Демалыс)</option>
                        {(studio?.timeSlots ?? []).map((slot) => (
                          <option key={slot} value={slot}>
                            Тек {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Себебі (міндетті емес)
                    </label>
                    <input
                      type="text"
                      value={blkReason}
                      onChange={(e) => setBlkReason(e.target.value)}
                      placeholder="Мысалы: Демалыс, Түскі үзіліс, Оқу..."
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                  >
                    Күнді / Уақытты жабу
                  </button>
                </form>

                <div className="lg:col-span-7 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                    Белсенді демалыс және жабық уақыттар
                  </h2>

                  {blockedSlots.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#6E4A59]">
                      Қазірше жабық күндер мен сағаттар жоқ — барлық слоттар ашық.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F3DCE4]">
                      {blockedSlots.map((blk) => (
                        <div
                          key={blk.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A4E67]">
                              <span className="font-semibold text-[#B8336A]">
                                {blk.masterName === 'all' ? 'Барлық шеберлер' : blk.masterName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#2B141D] tabular-nums">
                                {formatDateKk(blk.date)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#FCEEEF] text-[#8F2438] border border-[#F0C2CB] rounded-md tabular-nums">
                                {blk.time === 'all' ? 'Бүкіл күн' : `Сағат ${blk.time}`}
                              </span>
                            </div>
                            {blk.reason && (
                              <p className="text-xs sm:text-sm text-[#5A3646]">{blk.reason}</p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteBlockedSlot(blk.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1F6144] bg-[#EDF8F2] hover:bg-[#DCF1E5] border border-[#BBE2CD] rounded-lg shrink-0 cursor-pointer"
                          >
                            Қайта ашу
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2C: ANALYTICS / STATISTICS */}
            {activeTab === 'analytics' && (() => {
              const now = new Date();
              const currentMonthPrefix = now.toISOString().slice(0, 7);
              const thirtyDaysAgoStr = new Date(now.getTime() - 30 * 86400000)
                .toISOString()
                .slice(0, 10);

              const periodBookings = bookings.filter((b) => {
                if (statsPeriod === 'month') return b.date.startsWith(currentMonthPrefix);
                if (statsPeriod === '30d') return b.date >= thirtyDaysAgoStr;
                return true;
              });

              const earnedBookings = periodBookings.filter(
                (b) => b.status === 'confirmed' || b.status === 'completed',
              );
              const completedBookings = periodBookings.filter(
                (b) => b.status === 'completed',
              );
              const cancelledBookings = periodBookings.filter(
                (b) => b.status === 'cancelled',
              );

              const totalRevenue = earnedBookings.reduce(
                (acc, b) => acc + b.servicePrice,
                0,
              );
              const completedRevenue = completedBookings.reduce(
                (acc, b) => acc + b.servicePrice,
                0,
              );
              const avgCheck =
                earnedBookings.length > 0
                  ? Math.round(totalRevenue / earnedBookings.length)
                  : 0;
              const cancelRate =
                periodBookings.length > 0
                  ? Math.round((cancelledBookings.length / periodBookings.length) * 100)
                  : 0;

              const masterStats = mastersList.map((master) => {
                const mBookings = earnedBookings.filter((b) => b.masterName === master);
                const mRevenue = mBookings.reduce((sum, b) => sum + b.servicePrice, 0);
                return {
                  master,
                  count: mBookings.length,
                  revenue: mRevenue,
                };
              });
              const maxMasterRevenue = Math.max(
                1,
                ...masterStats.map((m) => m.revenue),
              );

              const serviceMap = new Map<
                string,
                { name: string; count: number; revenue: number }
              >();
              for (const b of earnedBookings) {
                const prev = serviceMap.get(b.serviceName) ?? {
                  name: b.serviceName,
                  count: 0,
                  revenue: 0,
                };
                prev.count += 1;
                prev.revenue += b.servicePrice;
                serviceMap.set(b.serviceName, prev);
              }
              const topServices = Array.from(serviceMap.values())
                .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
                .slice(0, 6);

              return (
                <div className="space-y-6">
                  <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                          Кіріс және қызметтер статистикасы
                        </h2>
                        <p className="text-xs sm:text-sm text-[#6E4A59]">
                          Шеберлер жүктемесі мен ең танымал процедуралар есебі
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 p-1 bg-[#F9E3EB] rounded-xl w-fit">
                        {(
                          [
                            ['month', 'Осы ай'],
                            ['30d', '30 күн'],
                            ['all', 'Барлығы'],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setStatsPeriod(key)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              statsPeriod === key
                                ? 'bg-[#FFF9FB] text-[#2B141D] shadow-xs'
                                : 'text-[#6E4A59] hover:text-[#2B141D]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4">
                        <div className="text-xs text-[#6E4A59]">Жоспарлы / Нақты кіріс</div>
                        <div className="font-display text-2xl sm:text-3xl font-semibold text-[#B8336A] mt-1 tabular-nums">
                          {formatPrice(totalRevenue)}
                        </div>
                      </div>
                      <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4">
                        <div className="text-xs text-[#6E4A59]">Аяқталған табыс</div>
                        <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
                          {formatPrice(completedRevenue)}
                        </div>
                      </div>
                      <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4">
                        <div className="text-xs text-[#6E4A59]">Орташа чек</div>
                        <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
                          {formatPrice(avgCheck)}
                        </div>
                      </div>
                      <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4">
                        <div className="text-xs text-[#6E4A59]">Бас тарту үлесі</div>
                        <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] mt-1 tabular-nums">
                          {cancelRate}%
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Master Revenue Breakdown */}
                    <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-2xl font-semibold text-[#2B141D]">
                        Шеберлер бойынша нәтиже
                      </h3>
                      <div className="space-y-4">
                        {masterStats.map((m) => {
                          const widthPct = Math.round(
                            (m.revenue / maxMasterRevenue) * 100,
                          );
                          return (
                            <div key={m.master} className="space-y-1.5">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-semibold text-[#2B141D]">
                                  {m.master}
                                </span>
                                <span className="text-xs sm:text-sm text-[#5A3646] tabular-nums">
                                  {m.count} жазылу ·{' '}
                                  <strong className="text-[#B8336A]">
                                    {formatPrice(m.revenue)}
                                  </strong>
                                </span>
                              </div>
                              <div className="h-2.5 bg-[#F5E4EB] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#B8336A] rounded-full transition-all"
                                  style={{ width: `${m.revenue > 0 ? Math.max(8, widthPct) : 0}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Top Services */}
                    <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-2xl font-semibold text-[#2B141D]">
                        Ең танымал қызметтер
                      </h3>
                      {topServices.length === 0 ? (
                        <p className="text-sm text-[#6E4A59] py-4">
                          Таңдалған кезеңде расталған жазылулар жоқ.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#F3DCE4]">
                          {topServices.map((item, idx) => (
                            <div
                              key={item.name}
                              className="py-3 flex items-center justify-between gap-4 text-sm"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-xs font-bold text-[#B8336A] tabular-nums shrink-0">
                                  #{idx + 1}
                                </span>
                                <span className="font-medium text-[#2B141D] truncate">
                                  {item.name}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm text-[#5A3646] tabular-nums shrink-0">
                                {item.count} рет ·{' '}
                                <strong className="text-[#2B141D]">
                                  {formatPrice(item.revenue)}
                                </strong>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* TAB 3: REVIEWS MODERATION */}
            {activeTab === 'reviews' && (
              <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                  Клиенттер пікірлерін басқару
                </h2>

                {reviews.length === 0 ? (
                  <p className="text-sm text-[#6E4A59] py-6 text-center">
                    Әзірге пікірлер жоқ.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F3DCE4]">
                    {reviews.map((r) => (
                      <div
                        key={r.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A4E67]">
                            <span className="font-semibold text-[#2B141D]">
                              {r.authorName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{r.serviceName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{r.rating} / 5</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatShortDateKk(r.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                r.approved
                                  ? 'text-[#1F6144] font-semibold'
                                  : 'text-[#8F2438] font-semibold'
                              }
                            >
                              {r.approved ? 'Жарияланған' : 'Жасырылған'}
                            </span>
                          </div>
                          <p className="text-sm text-[#4B2C38] max-w-2xl">{r.comment}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleReviewApproval(r)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#5A3646] bg-[#FDF2F5] border border-[#EAC5D3] rounded-lg hover:border-[#B8336A] cursor-pointer"
                          >
                            {r.approved ? 'Жасыру' : 'Жариялау'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            aria-label="Пікірді өшіру"
                            className="p-2 text-[#8F2438] bg-[#FCEEEF] hover:bg-[#F7D7DC] border border-[#F0C2CB] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: STUDIO SETTINGS & SECURITY */}
            {activeTab === 'settings' && studio && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveStudio}
                  className="lg:col-span-7 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                    Студия ақпараты және жұмыс кестесі
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Студия атауы
                      </label>
                      <input
                        type="text"
                        value={stName}
                        onChange={(e) => setStName(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Телефон нөмірі
                      </label>
                      <input
                        type="text"
                        value={stPhone}
                        onChange={(e) => {
                          const nextPhone = e.target.value;
                          if (!stWhatsappPhone.trim() || stWhatsappPhone === stPhone) {
                            setStWhatsappPhone(nextPhone);
                          }
                          setStPhone(nextPhone);
                        }}
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        WhatsApp нөмірі (хабарлама қабылдау)
                      </label>
                      <input
                        type="text"
                        value={stWhatsappPhone}
                        onChange={(e) => setStWhatsappPhone(e.target.value)}
                        placeholder="+7 705 387 4945"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Ұран / Қысқа сипаттама
                      </label>
                      <input
                        type="text"
                        value={stTagline}
                        onChange={(e) => setStTagline(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Мекенжай
                    </label>
                    <input
                      type="text"
                      value={stAddress}
                      onChange={(e) => setStAddress(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      2GIS сілтемесі (https://2gis.kz/...)
                    </label>
                    <input
                      type="url"
                      value={stTwoGisUrl}
                      onChange={(e) => setStTwoGisUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Студияға кіру тәртібі (әр жол — бөлек тармақ)
                    </label>
                    <textarea
                      rows={4}
                      value={stEntranceText}
                      onChange={(e) => setStEntranceText(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Instagram
                      </label>
                      <input
                        type="text"
                        value={stInstagram}
                        onChange={(e) => setStInstagram(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                        Жұмыс уақыты
                      </label>
                      <input
                        type="text"
                        value={stHours}
                        onChange={(e) => setStHours(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Қолжетімді уақыт слоттары (үтір арқылы, HH:mm)
                    </label>
                    <input
                      type="text"
                      value={stSlotsText}
                      onChange={(e) => setStSlotsText(e.target.value)}
                      placeholder="10:00, 11:30, 13:00, 14:30, 16:00, 17:30, 19:00"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                      Жазылу ережесі / Ескерту
                    </label>
                    <textarea
                      rows={3}
                      value={stNotice}
                      onChange={(e) => setStNotice(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                  >
                    Баптауларды сақтау
                  </button>
                </form>

                {/* Security Card */}
                <div className="lg:col-span-5 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#2B141D]">
                    Қауіпсіздік және кіру деректері
                  </h2>

                  {envManaged ? (
                    <div className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4 text-sm text-[#5A3646] leading-relaxed">
                      Логин мен құпиясөз орта айнымалылары (Secrets) арқылы
                      қорғалған. Өзгерту үшін жоба баптауларындағы Secrets
                      бөлімін қолданыңыз.
                    </div>
                  ) : (
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                          Қазіргі құпиясөз
                        </label>
                        <input
                          type="password"
                          value={curPass}
                          onChange={(e) => setCurPass(e.target.value)}
                          required
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                          Жаңа логин
                        </label>
                        <input
                          type="text"
                          value={newUser}
                          onChange={(e) => setNewUser(e.target.value)}
                          required
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                          Жаңа құпиясөз
                        </label>
                        <input
                          type="password"
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          required
                          minLength={4}
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                          Қалпына келтіру сөзі ({hasRecovery ? 'жаңарту үшін' : 'орнату үшін'})
                        </label>
                        <input
                          type="text"
                          value={newRecoveryWord}
                          onChange={(e) => setNewRecoveryWord(e.target.value)}
                          placeholder="Кемінде 4 таңба (бос қалдыруға болады)"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 text-sm font-semibold text-white bg-[#2B141D] hover:bg-[#42202E] rounded-xl transition-colors cursor-pointer"
                      >
                        Кіру деректерін жаңарту
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-[#2B141D]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#2B141D]">
                {editingService ? 'Қызметті өңдеу' : 'Жаңа қызмет қосу'}
              </h3>
              <button
                type="button"
                onClick={() => setShowServiceModal(false)}
                className="p-1.5 text-[#6E4A59] hover:text-[#2B141D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Шебер
                  </label>
                  <select
                    value={srvMasterName}
                    onChange={(e) => setSrvMasterName(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                  >
                    {mastersList.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Қызмет атауы
                  </label>
                  <input
                    type="text"
                    value={srvName}
                    onChange={(e) => setSrvName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Санаты
                  </label>
                  <select
                    value={srvCategory}
                    onChange={(e) => setSrvCategory(e.target.value as ServiceCategory)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Бағасы (₸)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={srvPrice}
                    onChange={(e) => setSrvPrice(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Уақыты (мин)
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={srvDuration}
                    onChange={(e) => setSrvDuration(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                  Сипаттамасы
                </label>
                <textarea
                  rows={3}
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 text-sm text-[#2B141D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={srvIsAddon}
                    onChange={(e) => setSrvIsAddon(e.target.checked)}
                    className="accent-[#B8336A]"
                  />
                  Қосымша опция (+баға)
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#2B141D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={srvPopular}
                    onChange={(e) => setSrvPopular(e.target.checked)}
                    className="accent-[#B8336A]"
                  />
                  Танымал қызмет
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#2B141D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={srvActive}
                    onChange={(e) => setSrvActive(e.target.checked)}
                    className="accent-[#B8336A]"
                  />
                  Сайтта көрсету
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl cursor-pointer"
                >
                  Бас тарту
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl cursor-pointer"
                >
                  Сақтау
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-[#2B141D]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#2B141D]">
                Қолмен жазылу қосу
              </h3>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="p-1.5 text-[#6E4A59] hover:text-[#2B141D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualBooking} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                  Қызмет
                </label>
                <select
                  value={bkServiceId}
                  onChange={(e) => setBkServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.masterName} · {s.name} ({formatServicePrice(s.price, s.isAddon)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Күні
                  </label>
                  <input
                    type="date"
                    value={bkDate}
                    onChange={(e) => setBkDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                    Уақыты (HH:mm)
                  </label>
                  <input
                    type="text"
                    value={bkTime}
                    onChange={(e) => setBkTime(e.target.value)}
                    placeholder="12:00"
                    pattern="\d{2}:\d{2}"
                    required
                    className="w-full px-3 py-2 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                  Клиент аты
                </label>
                <input
                  type="text"
                  value={bkName}
                  onChange={(e) => setBkName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                  Телефоны
                </label>
                <input
                  type="text"
                  value={bkPhone}
                  onChange={(e) => setBkPhone(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B141D] mb-1">
                  Ескерту
                </label>
                <input
                  type="text"
                  value={bkNotes}
                  onChange={(e) => setBkNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl cursor-pointer"
                >
                  Жабу
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl cursor-pointer"
                >
                  Қосу
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
